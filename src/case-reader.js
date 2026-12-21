import { prepareNarrativeCases } from "./case-content.js";
import { setupPlayfulReader } from "./playful-motion.js";

const SECTION_NAMES = {
  "page-featured": "重点项目",
  "page-events": "活动策划与执行",
  "page-content": "内容运营",
};

const CONTENT_COMPANIES = [
  { id: "ant", name: "蚂蚁集团", fullName: "蚂蚁集团（外包）", role: "内容运营", period: "2025.12 至今", projects: ["ant-content"] },
  { id: "daguangming", name: "大光明眼镜", fullName: "浙江大光明眼镜有限公司", role: "新媒体策划", period: "2024.08—2025.10", projects: ["hotel-content"] },
  { id: "shang", name: "商商查", fullName: "杭州商商查网络科技有限公司", role: "内容运营", period: "2023.08—2024.07", projects: ["shang-content"] },
];

const CONTENT_LABELS = {
  "ant-content": "品牌内容运营与 AI 提效",
  "hotel-content": "酒店及马会新媒体与直播运营",
  "shang-content": "多平台内容运营",
};

const SECTION_INTROS = {
  "page-featured": ["从活动策划到落地，再到内容传播", "先看上海外滩大会的展台策划、筹备与现场协作，再看小红书矩阵中的内容传播、团队协同和数据复盘能力。"],
  "page-events": ["活动策划与执行", "小小视光师展示任务地图与集章规则策划；酒店模特大赛及活动合集展示现场执行。各项目按实际职责呈现。"],
  "page-content": ["内容作品与传播能力", "品牌账号、图文视频和 AI 工具是我的另一项优势，可用于活动预热、内容传播与用户承接。以下按公司展示具体作品。"],
};

// Reuse the existing case content so roles, evidence and figures keep one source.
export function setupCaseReader(overlay, pageId) {
  prepareNarrativeCases(overlay, pageId);
  const scroller = overlay.querySelector(".project-detail-scroll");
  const card = overlay.querySelector(".project-detail-card");
  const summary = overlay.querySelector(".project-detail-summary");
  const sections = [...scroller.querySelectorAll(":scope > [data-detail-project]")];
  const capabilitySummary = sections.find((section) => section.dataset.detailProject === "summary");
  const cases = sections.filter((section) => section !== capabilitySummary);
  const close = overlay.querySelector("[data-close-project-detail]");
  const sectionName = SECTION_NAMES[pageId];
  const labelledBy = overlay.getAttribute("aria-labelledby");
  const companies = pageId === "page-content" ? CONTENT_COMPANIES : null;
  const companyFor = (section) => companies?.find((company) => company.projects.includes(section.dataset.detailProject));

  overlay.classList.add("case-reader");
  overlay.dataset.caseSection = pageId;
  summary.remove();
  const [introTitle, introCopy] = SECTION_INTROS[pageId];
  const introduction = document.createElement("section");
  introduction.className = "case-section-intro";
  const introductionTitle = document.createElement("h2");
  introductionTitle.textContent = introTitle;
  const introductionCopy = document.createElement("p");
  introductionCopy.textContent = introCopy;
  introduction.append(introductionTitle, introductionCopy);
  scroller.prepend(introduction);

  const toolbar = document.createElement("header");
  toolbar.className = "case-toolbar";
  toolbar.innerHTML = `<span class="case-brand">${companies ? "作品集 / 内容运营" : "PORTFOLIO / 作品集"}</span>
    ${companies ? '<nav class="case-company-tabs" aria-label="按公司查看内容作品"></nav>' : `<label class="case-picker"><span>${sectionName}</span><select aria-label="选择${sectionName}项目"></select></label>`}
    <span class="case-position" aria-live="polite"></span>`;
  toolbar.append(close);
  card.prepend(toolbar);
  const picker = toolbar.querySelector("select");
  const position = toolbar.querySelector(".case-position");
  let companyContext;
  if (companies) {
    companyContext = document.createElement("div");
    companyContext.className = "case-company-context";
    companyContext.innerHTML = '<div class="case-company-info"><strong></strong><span></span></div><nav class="case-company-projects" aria-label="当前公司的项目"></nav>';
    scroller.before(companyContext);
    const tabs = toolbar.querySelector(".case-company-tabs");
    companies.forEach((company) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.company = company.id;
      button.textContent = company.name;
      button.addEventListener("click", () => showCase(cases.findIndex((section) => section.dataset.detailProject === company.projects[0])));
      tabs.append(button);
    });
    // Keep the same buttons mounted when switching projects for keyboard focus.
    cases.forEach((section, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.companyProject = section.dataset.detailProject;
      button.textContent = CONTENT_LABELS[section.dataset.detailProject];
      button.addEventListener("click", () => showCase(index));
      companyContext.querySelector("nav").append(button);
    });
  }

  if (capabilitySummary) {
    capabilitySummary.removeAttribute("data-chapter-marker");
    capabilitySummary.classList.add("case-capability-summary");
    cases.at(-1).append(capabilitySummary);
  }

  cases.forEach((section, index) => {
    section.classList.add("case-project");
    const heading = section.querySelector(".project-detail-section-heading");
    const title = heading.querySelector("h3");
    const name = section.dataset.detailSection;
    const option = new Option(name, String(index));
    picker?.add(option);
    const hero = document.createElement("div");
    hero.className = "case-hero";
    const copy = document.createElement("div");
    copy.className = "case-hero-copy";
    const kicker = heading.querySelector("span");
    if (pageId === "page-events") {
      kicker.textContent = {
        optometrist: "互动策划 / 任务地图与集章规则",
        model: "现场执行 / 直播、拍摄与用餐协调",
        "activity-collection": "执行经验 / 酒店及品牌活动",
      }[section.dataset.detailProject];
    }
    if (companies) kicker.textContent = section.dataset.detailProject === "ai-skill" ? "工作方法 / AI 提效" : CONTENT_LABELS[section.dataset.detailProject];
    const metadata = heading.querySelector("p");
    copy.append(kicker, title);
    if (metadata) copy.append(metadata);
    const overview = heading.querySelector(".case-company-lead");
    if (overview) copy.append(overview);
    const visual = document.createElement("div");
    visual.className = "case-hero-visual";
    const figure = section.matches(".case-company-overview, .case-hotel-narrative") ? null : section.querySelector("figure");
    if (figure) {
      // Keep linked channel images and grouped case studies in their original
      // context. Their cover uses the same asset without copying link controls.
      if (figure.matches(".project-bund-hero") || figure.parentElement.matches(".portfolio-story-grid") || section.matches(".case-concise-source, .case-narrative-source")) {
        const parent = figure.parentElement;
        visual.append(figure);
        if (parent.matches(".portfolio-story-grid")) parent.classList.add("case-story-without-media");
      } else {
        const source = figure.querySelector("img");
        if (source) {
          const cover = source.cloneNode(true);
          cover.loading = "lazy";
          visual.append(cover);
          visual.classList.add("case-hero-contain");
        }
      }
    } else if (!section.matches(".case-company-overview, .case-hotel-narrative")) {
      const source = section.querySelector("img");
      if (source) {
        const cover = source.cloneNode(true);
        cover.loading = "lazy";
        visual.append(cover);
        visual.classList.add("case-hero-contain");
      }
    }
    if (!visual.children.length) hero.classList.add("case-hero-text");
    const narrative = section.matches(".case-company-overview, .case-hotel-narrative") ? null : section.querySelector(".case-narrative");
    if (narrative) {
      section.classList.add("case-concise");
      copy.append(narrative);
    }
    hero.append(copy, visual);
    heading.remove();
    const body = document.createElement("div");
    body.className = "case-body";
    body.append(...section.childNodes);
    section.append(hero);
    if (body.children.length) section.append(body);
    const footer = document.createElement("footer");
    footer.className = "case-next";
    const nextIndex = (index + 1) % cases.length;
    const nextName = cases[nextIndex].dataset.detailSection;
    const company = companyFor(section);
    const nextCompany = companyFor(cases[nextIndex]);
    const changesCompany = company && company !== nextCompany;
    const caption = document.createElement("span");
    caption.textContent = index === cases.length - 1 ? "BACK TO FIRST / 回到首个项目" : "NEXT CASE / 下一个项目";
    const button = document.createElement("button");
    button.type = "button";
    const hint = document.createElement("span");
    hint.className = "case-next-hint";
    hint.textContent = index === cases.length - 1 ? "点击返回首个项目" : "点击查看下一个项目";
    const nextTitle = document.createElement("strong");
    nextTitle.textContent = nextName;
    if (companies) {
      caption.textContent = changesCompany ? (nextIndex === 0 ? "回到首家公司" : "下一家公司") : "同一公司 / 继续阅读";
      hint.textContent = changesCompany ? (nextIndex === 0 ? "点击回到首家公司" : "点击查看下一家公司") : "点击查看该公司的下一项内容";
      nextTitle.textContent = changesCompany ? nextCompany.name : CONTENT_LABELS[cases[nextIndex].dataset.detailProject];
    }
    const arrow = document.createElement("span");
    arrow.className = "case-next-arrow";
    arrow.textContent = "→";
    arrow.setAttribute("aria-hidden", "true");
    button.append(hint, nextTitle, arrow);
    button.setAttribute("aria-label", `${hint.textContent}：${nextTitle.textContent}`);
    button.addEventListener("click", () => showCase(nextIndex));
    footer.append(caption, button);
    section.append(footer);
  });

  function showCase(index) {
    const next = cases[index];
    cases.forEach((section) => { section.hidden = section !== next; });
    cases.forEach((section) => section.querySelector(".case-hero h3").removeAttribute("id"));
    next.querySelector(".case-hero h3").id = labelledBy;
    if (picker) picker.value = String(index);
    position.textContent = `${String(index + 1).padStart(2, "0")} / ${String(cases.length).padStart(2, "0")}`;
    if (companies) {
      const company = companyFor(next);
      const projectId = next.dataset.detailProject;
      companyContext.querySelector("strong").textContent = company.fullName;
      companyContext.querySelector(".case-company-info span").textContent = `${company.period} · ${company.role}`;
      companyContext.querySelector(".case-company-projects").hidden = company.projects.length === 1;
      toolbar.querySelectorAll("[data-company]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.company === company.id)));
      companyContext.querySelectorAll("[data-company-project]").forEach((button) => {
        button.hidden = !company.projects.includes(button.dataset.companyProject);
        button.setAttribute("aria-pressed", String(button.dataset.companyProject === projectId));
      });
      position.textContent = `公司 ${companies.indexOf(company) + 1} / ${companies.length}`;
    }
    scroller.scrollTo({ top: 0, behavior: "instant" });
    // Only the active case's first screen should compete for network priority.
    const visibleBottom = scroller.getBoundingClientRect().bottom + 120;
    [...next.querySelectorAll("img")].forEach((img, imageIndex) => {
      const bounds = img.getBoundingClientRect();
      if (bounds.height && bounds.top < visibleBottom) {
        img.loading = "eager";
        img.fetchPriority = imageIndex < 2 ? "high" : "auto";
      }
    });
    scroller.focus({ preventScroll: true });
    lively.enter(next, index);
  }

  picker?.addEventListener("change", () => showCase(Number(picker.value)));
  const lively = setupPlayfulReader(overlay, scroller);
  overlay.cleanupPlayfulMotion = () => lively.cleanup();
  showCase(0);
  setupPortfolioImageMotion(overlay, scroller);
  // Keep keyboard navigation within the full-screen reader until it closes.
  overlay.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = [...overlay.querySelectorAll('button, select, a[href], summary, [tabindex="0"]')]
      .filter((element) => element.getClientRects().length && !element.disabled);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });
}

export function setupPortfolioImageMotion(overlay, scroller) {
  const images = [...overlay.querySelectorAll("img")];
  const previewData = document.getElementById("portfolio-image-previews");
  const previews = previewData ? JSON.parse(previewData.textContent) : {};
  images.forEach((img) => {
    const source = [...(img.closest("picture")?.querySelectorAll("source") || [])]
      .find((item) => !item.media || matchMedia(item.media).matches);
    const key = (source?.getAttribute("srcset")?.split(/[,\s]/)[0] || img.getAttribute("src"))
      ?.replace(/\.w\d+(?=\.webp$)/, "");
    const preview = previews[key];
    if (!img.complete && preview) {
      img.style.backgroundImage = `url("${preview.dataUrl}")`;
      img.style.aspectRatio = `${preview.width} / ${preview.height}`;
      img.classList.add("case-has-preview");
    }
  });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const settle = (img) => {
    const clearPreview = () => {
      img.style.removeProperty("background-image");
      img.style.removeProperty("aspect-ratio");
      img.classList.remove("case-has-preview");
    };
    if (img.naturalWidth) clearPreview();
    else if (img.classList.contains("case-has-preview")) img.addEventListener("load", clearPreview, { once: true });
    img.classList.remove("case-image-pending", "case-image-entering");
    img.classList.add("case-image-ready");
  };
  images.forEach((img) => img.classList.add("case-image-motion"));
  if (typeof window.IntersectionObserver !== "function") {
    images.forEach(settle);
    return;
  }
  // Decode nearby images ahead of scrolling, while hidden cases stay deferred.
  const preload = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({ target: img }) => {
      preload.unobserve(img);
      img.loading = "eager";
      img.decode().catch(() => {});
    });
  }, { root: scroller, rootMargin: "1000px 0px", threshold: 0 });
  images.forEach((img) => preload.observe(img));
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry, index) => {
      const img = entry.target;
      observer.unobserve(img);
      const reveal = () => {
        if (!img.isConnected || overlay.classList.contains("is-closing")) return;
        if (!img.naturalWidth) return;
        img.style.removeProperty("background-image");
        img.style.removeProperty("aspect-ratio");
        img.classList.remove("case-has-preview");
        if (reducedMotion.matches) {
          settle(img);
          return;
        }
        img.style.setProperty("--image-arrival-delay", `${Math.min(index, 2) * 60}ms`);
        img.classList.remove("case-image-pending");
        img.classList.add("case-image-entering");
      };
      img.decode().catch(() => {}).then(reveal);
    });
  }, { root: scroller, threshold: 0.04 });
  images.forEach((img) => {
    if (reducedMotion.matches) settle(img);
    else {
      img.classList.add("case-image-pending");
      observer.observe(img);
    }
  });
  const onAnimationEnd = (event) => {
    if (event.target.matches("img.case-image-motion") && event.animationName === "case-image-arrive") {
      settle(event.target);
    }
  };
  const onMotionPreferenceChange = () => {
    if (!reducedMotion.matches) return;
    observer.disconnect();
    images.forEach(settle);
  };
  overlay.addEventListener("animationend", onAnimationEnd);
  reducedMotion.addEventListener("change", onMotionPreferenceChange);
  overlay.cleanupImageMotion = () => {
    preload.disconnect();
    observer.disconnect();
    overlay.removeEventListener("animationend", onAnimationEnd);
    reducedMotion.removeEventListener("change", onMotionPreferenceChange);
  };
}
