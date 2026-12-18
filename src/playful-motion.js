const REDUCED = "(prefers-reduced-motion: reduce)";
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

function motionScope() {
  const events = new AbortController();
  const preference = matchMedia(REDUCED);
  const animations = new Set();
  const play = (element, frames, options = {}) => {
    if (preference.matches || !element?.animate) return;
    const animation = element.animate(frames, { duration: 360, easing: EASE, ...options });
    animations.add(animation);
    animation.finished.catch(() => {}).finally(() => animations.delete(animation));
    return animation;
  };
  const stop = () => { animations.forEach((animation) => animation.cancel()); animations.clear(); };
  preference.addEventListener("change", stop, { signal: events.signal });
  return { preference, play, stop, signal: events.signal, cleanup() { events.abort(); stop(); } };
}

function burst(event, scope) {
  if (scope.preference.matches) return;
  const rect = event.target.closest("button,a").getBoundingClientRect();
  const x = event.detail ? event.clientX : rect.x + rect.width / 2;
  const y = event.detail ? event.clientY : rect.y + rect.height / 2;
  const layer = document.createElement("span");
  layer.className = "playful-burst";
  layer.setAttribute("aria-hidden", "true");
  layer.style.left = `${x}px`;
  layer.style.top = `${y}px`;
  document.body.append(layer);
  const colors = ["#ef91b1", "#72bde3", "#efd16c", "#80cfb9"];
  const effects = colors.map((color, index) => {
    const dot = document.createElement("i");
    dot.style.background = color;
    layer.append(dot);
    const angle = (index * 90 - 45) * Math.PI / 180;
    return scope.play(dot, [
      { transform: "translate(-50%, -50%) scale(0.3)", opacity: 0 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * 14}px), calc(-50% + ${Math.sin(angle) * 14}px)) scale(1.1)`, opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * 35}px), calc(-50% + ${Math.sin(angle) * 35}px)) scale(0.2)`, opacity: 0 },
    ], { duration: 440 });
  });
  Promise.allSettled(effects.map((effect) => effect?.finished)).then(() => layer.remove());
}

export function setupPlayfulHome(frame) {
  const scope = motionScope();
  const images = [...frame.querySelectorAll('.kind-image img')];
  const rows = [...frame.querySelectorAll('.badge-nav-row')];
  let pointerFrame = 0;
  let complete = false;
  images.forEach((image, index) => image.style.setProperty("--sticker-depth", index % 2 ? "0.55" : "1"));
  const resetPointer = () => {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    frame.style.setProperty("--home-parallax-x", "0px");
    frame.style.setProperty("--home-parallax-y", "0px");
  };
  const onState = () => {
    const next = frame.classList.contains("is-intro-complete");
    frame.classList.toggle("has-playful-motion", next);
    if (next && !complete) {
      images.filter((_, index) => [1, 3, 5].includes(index)).forEach((image, index) => {
        scope.play(image, [
          { translate: "0 0", rotate: "0deg" },
          { translate: `0 ${index % 2 ? 5 : -5}px`, rotate: `${index % 2 ? -1 : 1}deg`, offset: 0.5 },
          { translate: "0 0", rotate: "0deg" },
        ], { duration: 2100, iterations: 2 });
      });
      rows.forEach((row, index) => scope.play(row, [
        { opacity: 0, translate: "-12px 0" }, { opacity: 1, translate: "0 0" },
      ], { duration: 280, delay: index * 45 }));
    }
    complete = next;
    if (!next) { scope.stop(); resetPointer(); }
  };
  const observer = new MutationObserver(onState);
  observer.observe(frame, { attributes: true, attributeFilter: ["class"] });
  onState();
  frame.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || scope.preference.matches || !complete || pointerFrame || !frame.closest('.preview-overlay')) return;
    const { clientX, clientY } = event;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      const rect = frame.getBoundingClientRect();
      frame.style.setProperty("--home-parallax-x", `${Math.max(-6, Math.min(6, (clientX - rect.x - rect.width / 2) / rect.width * 12))}px`);
      frame.style.setProperty("--home-parallax-y", `${Math.max(-4, Math.min(4, (clientY - rect.y - rect.height / 2) / rect.height * 8))}px`);
    });
  }, { signal: scope.signal });
  frame.addEventListener("pointerleave", resetPointer, { signal: scope.signal });
  scope.preference.addEventListener("change", resetPointer, { signal: scope.signal });
  rows.forEach((row) => {
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch" || !complete) return;
      scope.play(row.querySelector('i'), [{ translate: "0 0" }, { translate: "8px 0", offset: 0.55 }, { translate: "3px 0" }], { duration: 320 });
    }, { signal: scope.signal });
    row.addEventListener("click", (event) => burst(event, scope), { signal: scope.signal, capture: true });
  });
  return () => { observer.disconnect(); resetPointer(); scope.cleanup(); };
}

export function setupPlayfulText(overlay, scroller) {
  const scope = motionScope();
  const targets = [...overlay.querySelectorAll('.case-body h4,.case-body p,.case-body figcaption,.case-hero h3,.case-hero p,[data-detail-section] > h3,.about-profile-copy h3')];
  const reveal = (element, order = 0) => {
    element.classList.add('is-text-visible');
    if (element.closest('.case-hero')) return;
    scope.play(element, [
      { opacity: 0, transform: 'translateY(10px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 340, delay: Math.min(order, 3) * 40 });
  };
  targets.forEach((element) => {
    if (element.matches('h3,h4')) element.classList.add('playful-text-title');
    element.querySelectorAll('strong').forEach((strong) => strong.classList.add('playful-text-highlight'));
  });
  if (typeof window.IntersectionObserver !== 'function') {
    targets.forEach((element) => element.classList.add('is-text-visible'));
    return () => scope.cleanup();
  }
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry, order) => {
      observer.unobserve(entry.target);
      reveal(entry.target, order);
    });
  }, { root: scroller, threshold: 0.06 });
  targets.forEach((element) => observer.observe(element));
  return () => { observer.disconnect(); scope.cleanup(); };
}

export function setupPlayfulReader(overlay, scroller) {
  const scope = motionScope();
  const cleanupText = setupPlayfulText(overlay, scroller);
  const toolbar = overlay.querySelector('.case-toolbar');
  const progress = document.createElement('span');
  progress.className = 'playful-reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  toolbar.append(progress);
  let scrollFrame = 0;
  let previousIndex = -1;
  let sceneAnimations = [];
  const update = () => {
    scrollFrame = 0;
    const range = scroller.scrollHeight - scroller.clientHeight;
    progress.style.transform = `scaleX(${range > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / range)) : 1})`;
  };
  const schedule = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(update); };
  scroller.addEventListener('scroll', schedule, { signal: scope.signal, passive: true });
  window.addEventListener('resize', schedule, { signal: scope.signal });
  overlay.addEventListener('load', schedule, { signal: scope.signal, capture: true });
  overlay.addEventListener('click', (event) => {
    if (event.target.closest('.case-next button,.portfolio-back-button,.case-account-profile-link,.case-company-tabs button')) burst(event, scope);
  }, { signal: scope.signal, capture: true });
  return {
    enter(section, index) {
      sceneAnimations.forEach((animation) => animation?.cancel());
      sceneAnimations = [];
      const direction = previousIndex < 0 || index >= previousIndex ? 1 : -1;
      previousIndex = index;
      section.querySelectorAll('.case-hero-copy > *').forEach((element, order) => {
        sceneAnimations.push(scope.play(element, [
          { opacity: 0, transform: `translate(${direction * 18}px, 10px)` },
          { opacity: 1, transform: 'translate(0, 0)' },
        ], { duration: 370, delay: Math.min(order, 3) * 45 }));
      });
      scope.play(section.querySelector('.case-next-arrow'), [{ transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }]);
      schedule();
    },
    cleanup() { cancelAnimationFrame(scrollFrame); cleanupText(); scope.cleanup(); progress.remove(); },
  };
}
