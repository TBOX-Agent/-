import "./styles.css";
import "./case-reader.css";
import "./playful-motion.css";
import { setupPlayfulHome, setupPlayfulText } from "./playful-motion.js";
import { setupCaseReader, setupPortfolioImageMotion } from "./case-reader.js";
import { renderIcons } from "./icons.js";
import { loadProject, saveProject } from "./storage.js";

const STARTER_ASSETS = [
  ["starter-id-card", "个人工牌", "./assets/starter/business-card.webp"],
  ["starter-computer", "电脑", "./assets/starter/computer.webp"],
  ["starter-camera", "相机", "./assets/starter/camera.webp"],
  ["starter-folder", "文件夹", "./assets/starter/folder.webp"],
  ["starter-plush", "玩偶", "./assets/starter/plush-rabbit.webp"],
  ["starter-palette", "画笔与调色盘", "./assets/starter/palette.webp"],
  ["starter-notebook", "便签本", "./assets/starter/notebook.webp"],
  ["stationery-laptop-v2", "贴纸笔记本电脑 · 新版", "./assets/stationery-v2/laptop-stickers-v2.webp"],
  ["stationery-ruler-v2", "透明刻度尺 · 新版", "./assets/stationery-v2/ruler-v2.webp"],
  ["stationery-camera-v2", "复古胶片相机 · 新版", "./assets/stationery-v2/camera-v2.webp"],
  ["stationery-teddy-v2", "棕色泰迪熊 · 新版", "./assets/stationery-v2/teddy-bear-v2.webp"],
  ["stationery-folder-v2", "A4 文件夹 · 新版", "./assets/stationery-v2/folder-v2.webp"],
  ["stationery-notes-v2", "多款小便签 · 新版", "./assets/stationery-v2/sticky-notes-v2.webp"],
  ["stationery-brushes-v2", "木柄画笔组 · 新版", "./assets/stationery-v2/paint-brushes-v2.webp"],
  ["stationery-palette-v2", "木质调色盘 · 新版", "./assets/stationery-v2/wood-palette-v2.webp"],
];

const PROJECT_VERSION = 9;
const TEMPLATE_HOME_ID = "page-home-layout-v2";
const HOME_INTRO_BOARD = {
  centerX: 1062.5,
  centerY: 502.5,
  stageCenterX: 700,
  stageCenterY: 500,
  scale: 1.22,
};
const HOME_INTRO_TOOLS = {
  "home-folder": { group: "one", x: 330, y: 120, rotation: -12 },
  "home-computer": { group: "one", x: 650, y: 145, rotation: 8 },
  "home-ruler": { group: "one", x: 365, y: 700, rotation: -16 },
  "home-camera": { group: "two", x: 1035, y: 105, rotation: -10 },
  "home-palette": { group: "two", x: 900, y: 660, rotation: 14 },
  "home-brushes": { group: "two", x: 1260, y: 405, rotation: -12 },
  "home-plush": { group: "three", x: 1170, y: 675, rotation: -10 },
  "home-notebook": { group: "three", x: 725, y: 705, rotation: 12 },
};
const HOME_INTRO_METRICS = {
  "home-note-one": { group: "one", x: 110, y: 120, rotation: -10 },
  "home-note-three": { group: "two", x: 150, y: 775, rotation: 8 },
  "home-note-four": { group: "three", x: 830, y: 820, rotation: -9 },
  "home-note-two": { group: "three", x: 1360, y: 145, rotation: 10 },
};
const HOME_INTRO_DURATION_MS = 2050;
const PORTFOLIO_SECTIONS = [
  ["01", "重点项目", "page-featured"],
  ["02", "内容作品", "page-content"],
  ["03", "活动策划与执行", "page-events"],
  ["04", "关于我", "page-about"],
];
const HOME_SECTION_LABELS = {
  "page-featured": "精选项目",
  "page-events": "活动策划与执行",
  "page-content": "内容作品",
  "page-about": "关于我",
};
const HOME_FOCUS_TARGETS = {
  "page-featured": ["home-folder"],
  "page-events": ["home-camera"],
  "page-content": ["home-computer"],
  "page-about": ["home-plush"],
};
const HOME_FOCUS_PAGE_BY_ELEMENT = Object.fromEntries(
  Object.entries(HOME_FOCUS_TARGETS).flatMap(([pageId, elementIds]) =>
    elementIds.map((elementId) => [elementId, pageId]),
  ),
);
const PORTFOLIO_SECTION_NAMES = Object.fromEntries(
  PORTFOLIO_SECTIONS.map(([, name, pageId]) => [pageId, name]),
);
const PORTFOLIO_DETAIL_PAGE_IDS = new Set([
  "page-featured",
  "page-events",
  "page-content",
  "page-about",
]);
const HOME_FOCUS_EXIT_DELAY_MS = 250;
const HOME_OBJECT_CLICK_MOVE_THRESHOLD_PX = 7;

const app = document.querySelector("#app");
const IS_PUBLISHED = import.meta.env.MODE === "published";
let syncingPublicRoute = false;
const channel = !IS_PUBLISHED && "BroadcastChannel" in window
  ? new BroadcastChannel("liang-liyue-layout-editor-sync")
  : null;

let project;
let selectedElementId = null;
let undoStack = [];
let saveTimer = null;
let toastTimer = null;
let interaction = null;
let draggedLayerId = null;
let previewOpen = false;
let projectDetailOpen = false;
let activeModal = null;
let homeIntroPlaying = false;
let homeIntroTimer = null;

function uid(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function clone(value) {
  return structuredClone(value);
}

function layoutElement(id, kind, name, values) {
  return {
    id,
    kind,
    name,
    x: 0,
    y: 0,
    width: 260,
    height: 260,
    rotation: 0,
    hidden: false,
    locked: false,
    ...values,
  };
}

function createHomeLayoutPage() {
  return {
    id: TEMPLATE_HOME_ID,
    name: "首页排版",
    width: 1600,
    height: 1000,
    elements: [
      layoutElement("home-basket", "basket", "蓝色网格灵感板", {
        x: 575,
        y: 145,
        width: 975,
        height: 715,
        rotation: 1,
        locked: true,
      }),
      layoutElement("home-folder", "image", "文件夹", {
        assetId: "stationery-folder-v2",
        x: 625,
        y: 270,
        width: 290,
        height: 290,
        rotation: -9,
      }),
      layoutElement("home-computer", "image", "电脑", {
        assetId: "stationery-laptop-v2",
        x: 760,
        y: 430,
        width: 330,
        height: 330,
        rotation: -5,
      }),
      layoutElement("home-camera", "image", "相机", {
        assetId: "stationery-camera-v2",
        x: 1015,
        y: 400,
        width: 285,
        height: 285,
        rotation: 6,
      }),
      layoutElement("home-plush", "image", "玩偶", {
        assetId: "stationery-teddy-v2",
        x: 1295,
        y: 255,
        width: 220,
        height: 220,
        rotation: 8,
      }),
      layoutElement("home-palette", "image", "画笔与调色盘", {
        assetId: "stationery-palette-v2",
        x: 1000,
        y: 195,
        width: 250,
        height: 250,
        rotation: -10,
      }),
      layoutElement("home-notebook", "image", "便签本", {
        assetId: "stationery-notes-v2",
        x: 1190,
        y: 555,
        width: 220,
        height: 220,
        rotation: -4,
      }),
      layoutElement("home-ruler", "image", "透明刻度尺", {
        assetId: "stationery-ruler-v2",
        x: 605,
        y: 540,
        width: 330,
        height: 150,
        rotation: 12,
      }),
      layoutElement("home-brushes", "image", "木柄画笔组", {
        assetId: "stationery-brushes-v2",
        x: 1225,
        y: 345,
        width: 280,
        height: 310,
        rotation: 12,
      }),
      layoutElement("home-note-one", "note", "800+ 产品注册", {
        x: 620,
        y: 180,
        width: 176,
        height: 114,
        rotation: -6,
        tone: "lime",
        kicker: "PRODUCT",
        value: "800+",
        text: "产品注册",
      }),
      layoutElement("home-note-two", "note", "10,690 赛品账号涨粉", {
        x: 1300,
        y: 665,
        width: 210,
        height: 126,
        rotation: 6,
        tone: "orange",
        kicker: "CONTENT",
        value: "10,690",
        text: "赛品账号涨粉",
      }),
      layoutElement("home-note-three", "note", "70,000+ 直播成交", {
        x: 690,
        y: 700,
        width: 216,
        height: 128,
        rotation: -4,
        tone: "pink",
        kicker: "LIVE",
        value: "70,000+",
        text: "直播成交",
      }),
      layoutElement("home-note-four", "note", "50+ AI Skills", {
        x: 1000,
        y: 715,
        width: 188,
        height: 116,
        rotation: 3,
        tone: "blue",
        kicker: "AI",
        value: "50+",
        text: "AI SKILLS",
      }),
      layoutElement("home-badge", "badge", "分段导航工牌", {
        x: 88,
        y: 92,
        width: 420,
        height: 790,
        rotation: -1.5,
      }),
    ],
  };
}

function createPortfolioPages() {
  return [
    createHomeLayoutPage(),
    ...PORTFOLIO_SECTIONS.map(([, name, id]) => ({
      id,
      name,
      width: 1600,
      height: 1000,
      elements: [],
    })),
  ];
}

async function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function urlToDataUrl(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`无法读取素材：${url}`);
  }
  return fileToDataUrl(await response.blob());
}

function createInitialProject() {
  const assets = STARTER_ASSETS.map(([id, name, url]) => ({
    id,
    name,
    dataUrl: url,
    createdAt: Date.now(),
  }));
  return {
    format: "liang-liyue-layout-project",
    version: PROJECT_VERSION,
    revision: 1,
    updatedAt: Date.now(),
    activePageId: TEMPLATE_HOME_ID,
    assets,
    pages: createPortfolioPages(),
  };
}

function normalizeProject(input) {
  if (
    !input ||
    input.format !== "liang-liyue-layout-project" ||
    !Array.isArray(input.pages) ||
    !Array.isArray(input.assets)
  ) {
    throw new Error("不是有效的画布间项目文件");
  }

  const normalized = clone(input);
  const incomingVersion = Number(normalized.version) || 1;
  normalized.version = PROJECT_VERSION;
  normalized.revision = Number(normalized.revision) || 1;
  normalized.updatedAt = Number(normalized.updatedAt) || Date.now();
  const existingAssetIds = new Set(normalized.assets.map((asset) => asset.id));
  for (const [id, name, dataUrl] of STARTER_ASSETS) {
    if (!existingAssetIds.has(id)) {
      normalized.assets.push({
        id,
        name,
        dataUrl,
        createdAt: Date.now(),
      });
    }
  }
  normalized.pages = normalized.pages.map((page, pageIndex) => ({
    id: page.id || uid("page"),
    name: page.name || `页面 ${pageIndex + 1}`,
    width: Number(page.width) || 1600,
    height: Number(page.height) || 1000,
    elements: Array.isArray(page.elements)
      ? page.elements.map((element) => ({
          id: element.id || uid("element"),
          assetId: element.assetId,
          kind: element.kind || "image",
          name: element.name || "",
          tone: element.tone || "",
          kicker: element.kicker || "",
          value: element.value || "",
          text: element.text || "",
          x: Number(element.x) || 0,
          y: Number(element.y) || 0,
          width: Math.max(20, Number(element.width) || 260),
          height: Math.max(20, Number(element.height) || 260),
          rotation: Number(element.rotation) || 0,
          hidden: Boolean(element.hidden),
          locked: Boolean(element.locked),
        }))
      : [],
  }));

  if (
    incomingVersion < PROJECT_VERSION &&
    !normalized.pages.some((page) => page.id === TEMPLATE_HOME_ID)
  ) {
    const existingIds = new Set(normalized.pages.map((page) => page.id));
    const templatePages = createPortfolioPages().filter(
      (page) => !existingIds.has(page.id),
    );
    normalized.pages.unshift(...templatePages);
    normalized.activePageId = TEMPLATE_HOME_ID;
  }

  if (incomingVersion < 3) {
    const homePage = normalized.pages.find((page) => page.id === TEMPLATE_HOME_ID);
    if (homePage) {
      const replacements = new Map([
        ["home-folder", "stationery-folder-v2"],
        ["home-computer", "stationery-laptop-v2"],
        ["home-camera", "stationery-camera-v2"],
        ["home-plush", "stationery-teddy-v2"],
        ["home-palette", "stationery-palette-v2"],
        ["home-notebook", "stationery-notes-v2"],
      ]);
      for (const element of homePage.elements) {
        if (replacements.has(element.id)) {
          element.assetId = replacements.get(element.id);
        }
      }
      const updatedTemplate = createHomeLayoutPage();
      for (const templateElement of updatedTemplate.elements) {
        if (!homePage.elements.some((element) => element.id === templateElement.id)) {
          homePage.elements.push(templateElement);
        }
      }
    }
  }

  if (incomingVersion < 4) {
    const homePage = normalized.pages.find((page) => page.id === TEMPLATE_HOME_ID);
    const basket = homePage?.elements.find((element) => element.id === "home-basket");
    if (basket) {
      Object.assign(basket, {
        x: 600,
        y: 160,
        width: 930,
        height: 700,
        rotation: 3,
      });
    }
  }

  if (incomingVersion < 5) {
    const homePage = normalized.pages.find((page) => page.id === TEMPLATE_HOME_ID);
    const tableLayout = new Map(
      createHomeLayoutPage().elements
        .filter((element) => element.id !== "home-badge")
        .map((element) => [element.id, element]),
    );
    for (const element of homePage?.elements || []) {
      const next = tableLayout.get(element.id);
      if (next) {
        Object.assign(element, {
          name: next.name,
          x: next.x,
          y: next.y,
          width: next.width,
          height: next.height,
          rotation: next.rotation,
        });
      }
    }
  }

  if (incomingVersion < 6) {
    const homePage = normalized.pages.find((page) => page.id === TEMPLATE_HOME_ID);
    const deskLayout = new Map(
      createHomeLayoutPage().elements
        .filter((element) => element.id !== "home-badge")
        .map((element) => [element.id, element]),
    );
    for (const element of homePage?.elements || []) {
      const next = deskLayout.get(element.id);
      if (next) {
        Object.assign(element, next);
      }
    }
  }

  if (incomingVersion < 7) {
    const homePage = normalized.pages.find((page) => page.id === TEMPLATE_HOME_ID);
    const boardLayout = new Map(
      createHomeLayoutPage().elements
        .filter((element) => element.id !== "home-badge")
        .map((element) => [element.id, element]),
    );
    for (const element of homePage?.elements || []) {
      const next = boardLayout.get(element.id);
      if (next) {
        Object.assign(element, next);
      }
    }
  }

  if (incomingVersion < 8) {
    normalized.pages = normalized.pages.filter((page) => page.id !== "page-skills");
    if (normalized.activePageId === "page-skills") {
      normalized.activePageId = TEMPLATE_HOME_ID;
    }
  }

  if (incomingVersion < 9) {
    normalized.pages = normalized.pages.filter((page) => page.id !== "page-growth");
    if (normalized.activePageId === "page-growth") {
      normalized.activePageId = TEMPLATE_HOME_ID;
    }
  }

  if (!normalized.pages.length) {
    normalized.pages.push({
      id: uid("page"),
      name: "首页",
      width: 1600,
      height: 1000,
      elements: [],
    });
  }

  if (!normalized.pages.some((page) => page.id === normalized.activePageId)) {
    normalized.activePageId = normalized.pages[0].id;
  }

  return normalized;
}

function getActivePage() {
  return project.pages.find((page) => page.id === project.activePageId);
}

function getSelectedElement() {
  return getActivePage()?.elements.find(
    (element) => element.id === selectedElementId,
  );
}

function getAsset(assetId) {
  return project.assets.find((asset) => asset.id === assetId);
}

function getElementName(element, asset) {
  return element.name || asset?.name || "未命名图层";
}

function renderElementBody(element, asset, { interactive = false } = {}) {
  if (element.kind === "basket") {
    return `
      <div class="basket-graphic element-content" aria-label="${escapeHtml(getElementName(element, asset))}">
        <span class="collage-tape tape-one"></span>
        <span class="collage-tape tape-two"></span>
        <span class="board-pin"></span>
        <span class="board-clip"></span>
        <span class="board-doodle doodle-one">✦</span>
        <span class="board-doodle doodle-two">♡</span>
        <span class="basket-label">CREATIVE<br />IDEA BOARD</span>
      </div>
    `;
  }

  if (element.kind === "badge") {
    return `
      <div class="id-badge element-content">
        <div class="badge-clip"><span></span></div>
        <div class="badge-brand">
          <span class="badge-brand-dot"></span>
          <span>梁丽月的作品集</span>
          <small>二〇二六 · 个人作品</small>
        </div>
        <div class="badge-title">
          <span>从策划到落地</span>
          <strong>把想法<br />做成现场</strong>
          <small>活动策划 · 活动运营</small>
        </div>
        <div class="badge-nav">
          ${PORTFOLIO_SECTIONS.map(
            ([index, name, pageId]) => `
              ${
                interactive
                  ? `<button type="button" class="badge-nav-row" data-preview-page-id="${pageId}" data-focus-page-id="${pageId}">`
                  : `<div class="badge-nav-row" data-focus-page-id="${pageId}" role="button" tabindex="0">`
              }
                <b>${index}</b>
                <span>${escapeHtml(HOME_SECTION_LABELS[pageId] || name)}</span>
                <i aria-hidden="true">→</i>
              ${interactive ? "</button>" : "</div>"}
            `,
          ).join("")}
        </div>
        <div class="badge-footer">
          <span>点击栏目，查看作品</span>
        </div>
      </div>
    `;
  }

  if (element.kind === "note") {
    return `
      <div class="metric-note tone-${escapeHtml(element.tone || "lime")} element-content">
        <small>${escapeHtml(element.kicker || "")}</small>
        <strong>${escapeHtml(element.value || "")}</strong>
        <span>${escapeHtml(element.text || "")}</span>
      </div>
    `;
  }

  if (!asset) {
    return "";
  }

  const responsive = asset.srcSet
    ? `srcset="${escapeHtml(asset.srcSet)}" sizes="${escapeHtml(asset.sizes)}" width="${asset.width}" height="${asset.height}"`
    : "";
  const priority = ["home-folder", "home-computer", "home-camera"].includes(element.id) ? "high" : "auto";
  return `<img class="element-content" ${responsive} src="${asset.dataUrl}" loading="eager" decoding="async" fetchpriority="${priority}" alt="${escapeHtml(getElementName(element, asset))}" draggable="false" />`;
}

function snapshot() {
  undoStack.push(clone(project));
  if (undoStack.length > 60) {
    undoStack.shift();
  }
  updateUndoButton();
}

function updateUndoButton() {
  const undoButton = document.querySelector('[data-action="undo"]');
  if (undoButton) {
    undoButton.disabled = !undoStack.length;
  }
}

function touchProject({ broadcast = true } = {}) {
  project.revision += 1;
  project.updatedAt = Date.now();
  scheduleSave(broadcast);
}

function scheduleSave(broadcast = true) {
  clearTimeout(saveTimer);
  setSaveStatus("正在保存");
  saveTimer = setTimeout(async () => {
    await saveProject(project);
    setSaveStatus("已自动保存");
    if (broadcast) {
      channel?.postMessage({
        revision: project.revision,
        updatedAt: project.updatedAt,
      });
      localStorage.setItem(
        "liang-liyue-layout-editor-sync",
        String(project.updatedAt),
      );
    }
  }, 180);
}

function setSaveStatus(text) {
  const status = document.querySelector(".save-status");
  if (status) {
    status.textContent = text;
  }
}

function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.append(toast);
  }
  toast.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.remove(), 2400);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function iconButton(icon, label, action, extra = "") {
  return `
    <button class="icon-button ${extra}" type="button" data-action="${action}" title="${label}" aria-label="${label}">
      <i data-lucide="${icon}"></i>
    </button>
  `;
}

function renderShell() {
  app.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand">
          <span class="brand-mark">画</span>
          <span>画布间</span>
        </div>
        <nav class="page-tabs" aria-label="页面"></nav>
        <div class="top-actions">
          ${iconButton("panel-left", "素材库", "toggle-assets")}
          ${iconButton("plus", "新建页面", "new-page")}
          ${iconButton("pencil", "重命名页面", "rename-page")}
          ${iconButton("trash-2", "删除页面", "delete-page")}
          ${iconButton("undo-2", "撤销", "undo")}
          ${iconButton("eye", "预览", "preview")}
          ${iconButton("download", "导出项目", "export-project")}
          ${iconButton("upload", "导入项目", "import-project")}
          ${iconButton("panel-right", "图层", "toggle-layers")}
        </div>
      </header>

      <main class="workspace">
        <aside class="panel assets-panel">
          <div class="panel-heading">
            <h2>美术资产库</h2>
            <div class="asset-actions">
              ${iconButton("image-plus", "上传透明图片", "upload-assets")}
            </div>
          </div>
          <div class="asset-grid"></div>
        </aside>

        <section class="canvas-panel">
          <div class="canvas-toolbar">
            <div class="canvas-meta">
              <strong class="current-page-name"></strong>
              <span>1600 × 1000</span>
            </div>
            <div class="canvas-toolbar-actions">
              ${iconButton("rotate-ccw", "重播首页开场", "replay-home-intro", "replay-intro-button")}
              <span class="save-status">已自动保存</span>
            </div>
          </div>
          <div class="canvas-scroller">
            <div class="canvas" role="application" aria-label="排版画布"></div>
          </div>
        </section>

        <aside class="panel layers-panel">
          <div class="panel-heading">
            <h2>图层</h2>
            <div class="layer-actions">
              ${iconButton("trash-2", "删除所选元素", "delete-element")}
            </div>
          </div>
          <div class="layers-list"></div>
        </aside>
      </main>

      <input id="asset-upload" type="file" accept="image/png,image/webp,image/gif,image/jpeg" multiple hidden />
      <input id="project-import" type="file" accept="application/json,.json,.huabu" hidden />
    </div>
  `;
  renderIcons();
}

function renderPageTabs() {
  const tabs = document.querySelector(".page-tabs");
  tabs.innerHTML = project.pages
    .map(
      (page) => `
        <button
          class="page-tab ${page.id === project.activePageId ? "is-active" : ""}"
          type="button"
          data-page-id="${page.id}"
          title="${escapeHtml(page.name)}"
        >${escapeHtml(page.name)}</button>
      `,
    )
    .join("");
  document.querySelector(".current-page-name").textContent = getActivePage().name;
  const replayButton = document.querySelector(".replay-intro-button");
  if (replayButton) {
    replayButton.hidden = getActivePage().id !== TEMPLATE_HOME_ID;
  }
}

function renderAssets() {
  const grid = document.querySelector(".asset-grid");
  if (!project.assets.length) {
    grid.innerHTML =
      '<p class="empty-state">上传透明 PNG 后，点击缩略图即可添加到当前页面。</p>';
    return;
  }

  grid.innerHTML = project.assets
    .map(
      (asset) => `
        <button class="asset-card" type="button" data-asset-id="${asset.id}" title="添加 ${escapeHtml(asset.name)}">
          <img src="${asset.dataUrl}" alt="" />
          <span class="asset-name">${escapeHtml(asset.name)}</span>
        </button>
      `,
    )
    .join("");
}

function elementStyle(element, page) {
  return [
    `left:${(element.x / page.width) * 100}%`,
    `top:${(element.y / page.height) * 100}%`,
    `width:${(element.width / page.width) * 100}%`,
    `height:${(element.height / page.height) * 100}%`,
    `--element-rotation:${element.rotation}deg`,
    "transform:rotate(var(--element-rotation))",
  ].join(";");
}

function homeIntroMetadata(element) {
  if (element.id === "home-badge") {
    return {
      className: "intro-badge",
      attributes: 'data-intro-role="badge"',
      style: "",
    };
  }

  const isBoard = element.id === "home-basket";
  const tool = HOME_INTRO_TOOLS[element.id];
  const metric = HOME_INTRO_METRICS[element.id];
  const introItem = tool || metric;
  if (!isBoard && !introItem) {
    return { className: "", attributes: "", style: "" };
  }

  const centerX = element.x + element.width / 2;
  const centerY = element.y + element.height / 2;
  const stageX =
    HOME_INTRO_BOARD.stageCenterX +
    HOME_INTRO_BOARD.scale * (centerX - HOME_INTRO_BOARD.centerX);
  const stageY =
    HOME_INTRO_BOARD.stageCenterY +
    HOME_INTRO_BOARD.scale * (centerY - HOME_INTRO_BOARD.centerY);
  const groupTranslateX = ((stageX - centerX) / element.width) * 100;
  const groupTranslateY = ((stageY - centerY) / element.height) * 100;
  const styleParts = [
    `--intro-group-x:${groupTranslateX.toFixed(3)}%`,
    `--intro-group-y:${groupTranslateY.toFixed(3)}%`,
  ];

  if (introItem) {
    const scatterX = ((introItem.x - element.x) / element.width) * 100;
    const scatterY = ((introItem.y - element.y) / element.height) * 100;
    styleParts.push(
      `--intro-scatter-x:${scatterX.toFixed(3)}%`,
      `--intro-scatter-y:${scatterY.toFixed(3)}%`,
      `--intro-scatter-rotation:${introItem.rotation}deg`,
    );
  }

  return {
    className: isBoard
      ? "intro-board"
      : `intro-tool ${metric ? "intro-metric" : ""}`,
    attributes: `data-intro-role="${isBoard ? "board" : metric ? "metric" : "tool"}"`,
    style: styleParts.join(";"),
  };
}

function renderCanvas() {
  const page = getActivePage();
  const canvas = document.querySelector(".canvas");
  const hasHomeIntro = page.id === TEMPLATE_HOME_ID;
  canvas.classList.toggle("home-intro-frame", hasHomeIntro);
  canvas.classList.toggle(
    "is-intro-playing",
    hasHomeIntro && homeIntroPlaying,
  );
  canvas.classList.toggle(
    "is-intro-complete",
    hasHomeIntro && !homeIntroPlaying,
  );
  canvas.cleanupPlayfulMotion?.();
  canvas.cleanupPlayfulMotion = null;
  canvas.innerHTML = page.elements
    .map((element, index) => {
      const asset = getAsset(element.assetId);
      if (!asset && (!element.kind || element.kind === "image")) {
        return "";
      }
      const isSelected = element.id === selectedElementId;
      const intro = hasHomeIntro
        ? homeIntroMetadata(element)
        : { className: "", attributes: "", style: "" };
      const homeFocusPageId = hasHomeIntro
        ? HOME_FOCUS_PAGE_BY_ELEMENT[element.id]
        : "";
      return `
        <div
          class="canvas-element kind-${element.kind || "image"} ${element.hidden ? "is-hidden" : ""} ${intro.className}"
          data-element-id="${element.id}"
          ${hasHomeIntro ? `data-home-element-id="${element.id}"` : ""}
          ${
            homeFocusPageId
              ? `data-focus-object-page-id="${homeFocusPageId}" data-editor-locked="${element.locked}" role="button" tabindex="0" aria-label="打开${escapeHtml(PORTFOLIO_SECTION_NAMES[homeFocusPageId])}"`
              : ""
          }
          ${intro.attributes}
          style="${elementStyle(element, page)};${intro.style};z-index:${index + 1}"
        >
          ${renderElementBody(element, asset)}
          ${
            isSelected && !element.locked
              ? `
                <span class="selection-box" aria-hidden="true"></span>
                <span class="rotation-handle" data-handle="rotate" title="旋转"></span>
                <span class="resize-handle" data-handle="resize" title="缩放"></span>
              `
              : ""
          }
        </div>
      `;
    })
    .join("");
  if (hasHomeIntro) {
    canvas.cleanupPlayfulMotion = setupPlayfulHome(canvas);
    bindHomeFocusFrame(canvas, {
      onNavigate: (pageId) => navigateFromHomeCanvas(canvas, pageId),
    });
  }
}

function settleHomeIntroFrame(frame) {
  frame?.classList.remove("is-intro-playing");
  frame?.classList.add("is-intro-complete");
}

function finishHomeIntroOnCanvas() {
  clearTimeout(homeIntroTimer);
  homeIntroTimer = null;
  homeIntroPlaying = false;
  const canvas = document.querySelector(".canvas.home-intro-frame");
  if (!canvas) {
    return;
  }
  settleHomeIntroFrame(canvas);
}

function setHomeFocus(frame, pageId) {
  const targetIds = HOME_FOCUS_TARGETS[pageId];
  if (!frame || !targetIds) {
    return;
  }
  if (frame.matches(".canvas")) {
    finishHomeIntroOnCanvas();
  } else {
    settleHomeIntroFrame(frame);
  }
  frame.dataset.homeFocusPageId = pageId;
  frame.classList.add("is-home-focus-active");
  frame.querySelectorAll("[data-focus-page-id]").forEach((row) => {
    row.classList.toggle("is-home-focus-row", row.dataset.focusPageId === pageId);
  });
  frame.querySelectorAll("[data-home-element-id]").forEach((element) => {
    element.classList.toggle(
      "is-home-focus-target",
      targetIds.includes(element.dataset.homeElementId),
    );
  });
}

function clearHomeFocus(frame) {
  if (!frame) {
    return;
  }
  delete frame.dataset.homeFocusPageId;
  frame.classList.remove("is-home-focus-active");
  frame
    .querySelectorAll(".is-home-focus-row, .is-home-focus-target")
    .forEach((element) => {
      element.classList.remove("is-home-focus-row", "is-home-focus-target");
    });
}

function navigateFromHomeCanvas(frame, pageId) {
  if (PORTFOLIO_DETAIL_PAGE_IDS.has(pageId)) {
    openPortfolioProjectDetail(pageId);
  } else {
    setHomeFocus(frame, pageId);
  }
}

function triggerHomeTarget(
  frame,
  pageId,
  { onNavigate, pointerType = "", twoStepOnCoarsePointer = true } = {},
) {
  const isCoarsePointer =
    pointerType === "touch" ||
    window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  if (
    onNavigate &&
    twoStepOnCoarsePointer &&
    isCoarsePointer &&
    frame.dataset.homeFocusPageId !== pageId
  ) {
    setHomeFocus(frame, pageId);
    return;
  }
  if (onNavigate) {
    onNavigate(pageId);
  } else {
    setHomeFocus(frame, pageId);
  }
}

function bindHomeFocusFrame(frame, { onNavigate } = {}) {
  const badge = frame.querySelector(".intro-badge .id-badge");
  const rows = [...frame.querySelectorAll("[data-focus-page-id]")];
  const targetsByPage = Object.entries(HOME_FOCUS_TARGETS).map(
    ([pageId, targetIds]) => ({
      pageId,
      elements: targetIds
        .map((targetId) =>
          frame.querySelector(`[data-home-element-id="${targetId}"]`),
        )
        .filter(Boolean),
    }),
  );
  if (!badge || !rows.length) {
    return;
  }

  let clearTimer = null;
  const cancelClear = () => {
    clearTimeout(clearTimer);
    clearTimer = null;
  };
  const scheduleClear = (event) => {
    if (event.pointerType === "touch") {
      return;
    }
    cancelClear();
    clearTimer = setTimeout(
      () => clearHomeFocus(frame),
      HOME_FOCUS_EXIT_DELAY_MS,
    );
  };
  const activateFocus = (pageId) => {
    cancelClear();
    setHomeFocus(frame, pageId);
  };

  rows.forEach((row) => {
    const pageId = row.dataset.focusPageId;
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") {
        activateFocus(pageId);
      }
    });
    row.addEventListener("focus", () => activateFocus(pageId));
    row.addEventListener("click", (event) => {
      event.preventDefault();
      triggerHomeTarget(frame, pageId, {
        onNavigate,
        pointerType: event.pointerType,
      });
    });
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        triggerHomeTarget(frame, pageId, {
          onNavigate,
          twoStepOnCoarsePointer: false,
        });
      }
    });
  });

  targetsByPage.forEach(({ pageId, elements }) => {
    elements.forEach((element) => {
      element.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") {
          activateFocus(pageId);
        }
      });
      element.addEventListener("pointerleave", scheduleClear);
      element.addEventListener("click", (event) => {
        if (
          frame.matches(".canvas") &&
          element.dataset.editorLocked !== "true"
        ) {
          return;
        }
        event.preventDefault();
        triggerHomeTarget(frame, pageId, {
          onNavigate,
          pointerType: event.pointerType,
        });
      });
      element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          triggerHomeTarget(frame, pageId, {
            onNavigate,
            twoStepOnCoarsePointer: false,
          });
        }
      });
    });
  });

  badge.addEventListener("pointerenter", cancelClear);
  badge.addEventListener("pointerleave", scheduleClear);
  badge.addEventListener("focusout", (event) => {
    if (
      !(event.relatedTarget instanceof Node) ||
      !badge.contains(event.relatedTarget)
    ) {
      cancelClear();
      clearHomeFocus(frame);
    }
  });
}

function playHomeIntroOnCanvas() {
  if (getActivePage().id !== TEMPLATE_HOME_ID) {
    return;
  }
  clearTimeout(homeIntroTimer);
  homeIntroPlaying = true;
  const canvas = document.querySelector(".canvas.home-intro-frame");
  if (!canvas) {
    return;
  }
  canvas.classList.remove("is-intro-complete", "is-intro-playing");
  void canvas.offsetWidth;
  canvas.classList.add("is-intro-playing");
  homeIntroTimer = setTimeout(
    finishHomeIntroOnCanvas,
    HOME_INTRO_DURATION_MS + 80,
  );
}

function renderLayers() {
  const page = getActivePage();
  const list = document.querySelector(".layers-list");
  if (!page.elements.length) {
    list.innerHTML =
      '<p class="empty-state">点击左侧素材，将它添加到画布和图层列表。</p>';
    return;
  }

  list.innerHTML = [...page.elements]
    .reverse()
    .map((element) => {
      const asset = getAsset(element.assetId);
      if (!asset && (!element.kind || element.kind === "image")) {
        return "";
      }
      const name = getElementName(element, asset);
      const thumb = asset
        ? `<img class="layer-thumb" src="${asset.dataUrl}" alt="" />`
        : `<span class="layer-symbol">${element.kind === "badge" ? "ID" : element.kind === "basket" ? "板" : "#"}</span>`;
      return `
        <div
          class="layer-row ${element.id === selectedElementId ? "is-selected" : ""}"
          data-layer-id="${element.id}"
          draggable="true"
        >
          <span class="drag-grip" title="拖动调整层级"><i data-lucide="grip-vertical"></i></span>
          ${thumb}
          <span class="layer-name">${escapeHtml(name)}</span>
          <button class="layer-button ${element.hidden ? "" : "is-active"}" type="button" data-layer-action="visibility" title="${element.hidden ? "显示" : "隐藏"}">
            <i data-lucide="${element.hidden ? "eye-off" : "eye"}"></i>
          </button>
          <button class="layer-button ${element.locked ? "is-active" : ""}" type="button" data-layer-action="lock" title="${element.locked ? "解锁" : "锁定"}">
            <i data-lucide="${element.locked ? "lock" : "lock-open"}"></i>
          </button>
        </div>
      `;
    })
    .join("");
  renderIcons(list);
}

function renderAll() {
  renderPageTabs();
  renderAssets();
  renderCanvas();
  renderLayers();
  updateUndoButton();
}

function addAssetToCanvas(assetId) {
  const page = getActivePage();
  const size = Math.min(page.width, page.height) * 0.27;
  snapshot();
  const element = {
    id: uid("element"),
    kind: "image",
    name: getAsset(assetId)?.name || "",
    assetId,
    x: page.width / 2 - size / 2 + (page.elements.length % 5) * 22,
    y: page.height / 2 - size / 2 + (page.elements.length % 5) * 22,
    width: size,
    height: size,
    rotation: 0,
    hidden: false,
    locked: false,
  };
  page.elements.push(element);
  selectedElementId = element.id;
  touchProject();
  renderCanvas();
  renderLayers();
}

function deleteSelectedElement() {
  if (!selectedElementId) {
    return;
  }
  const page = getActivePage();
  const index = page.elements.findIndex(
    (element) => element.id === selectedElementId,
  );
  if (index === -1) {
    return;
  }
  snapshot();
  page.elements.splice(index, 1);
  selectedElementId = null;
  touchProject();
  renderCanvas();
  renderLayers();
}

function switchPage(pageId) {
  if (pageId === project.activePageId) {
    return;
  }
  finishHomeIntroOnCanvas();
  project.activePageId = pageId;
  selectedElementId = null;
  touchProject();
  renderAll();
  if (pageId === TEMPLATE_HOME_ID) {
    requestAnimationFrame(playHomeIntroOnCanvas);
  }
}

function openTextModal({ title, value = "", confirmLabel = "确认", onConfirm }) {
  closeModal();
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <form class="modal">
      <h2>${escapeHtml(title)}</h2>
      <input name="value" value="${escapeHtml(value)}" maxlength="40" autocomplete="off" />
      <div class="modal-actions">
        <button class="secondary-button" type="button" data-modal-cancel>取消</button>
        <button class="primary-button" type="submit">${escapeHtml(confirmLabel)}</button>
      </div>
    </form>
  `;
  document.body.append(backdrop);
  activeModal = backdrop;
  const input = backdrop.querySelector("input");
  input.focus();
  input.select();
  backdrop.querySelector("[data-modal-cancel]").addEventListener("click", closeModal);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      closeModal();
    }
  });
  backdrop.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const nextValue = input.value.trim();
    if (!nextValue) {
      input.focus();
      return;
    }
    onConfirm(nextValue);
    closeModal();
  });
}

function openConfirmModal({ title, message, confirmLabel, danger = false, onConfirm }) {
  closeModal();
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal">
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(message)}</p>
      <div class="modal-actions">
        <button class="secondary-button" type="button" data-modal-cancel>取消</button>
        <button class="primary-button ${danger ? "danger-button" : ""}" type="button" data-modal-confirm>${escapeHtml(confirmLabel)}</button>
      </div>
    </div>
  `;
  document.body.append(backdrop);
  activeModal = backdrop;
  backdrop.querySelector("[data-modal-cancel]").addEventListener("click", closeModal);
  backdrop.querySelector("[data-modal-confirm]").addEventListener("click", () => {
    onConfirm();
    closeModal();
  });
}

function closeModal() {
  activeModal?.remove();
  activeModal = null;
}

function createPage() {
  openTextModal({
    title: "新建页面",
    value: `页面 ${project.pages.length + 1}`,
    confirmLabel: "新建",
    onConfirm(name) {
      snapshot();
      const page = {
        id: uid("page"),
        name,
        width: 1600,
        height: 1000,
        elements: [],
      };
      project.pages.push(page);
      project.activePageId = page.id;
      selectedElementId = null;
      touchProject();
      renderAll();
    },
  });
}

function renamePage() {
  const page = getActivePage();
  openTextModal({
    title: "重命名页面",
    value: page.name,
    confirmLabel: "保存",
    onConfirm(name) {
      snapshot();
      page.name = name;
      touchProject();
      renderPageTabs();
    },
  });
}

function deletePage() {
  if (project.pages.length === 1) {
    showToast("项目至少需要保留一个页面");
    return;
  }
  const page = getActivePage();
  openConfirmModal({
    title: "删除页面",
    message: `确定删除“${page.name}”及其布局吗？素材库不会受影响。`,
    confirmLabel: "删除页面",
    danger: true,
    onConfirm() {
      snapshot();
      const index = project.pages.findIndex((item) => item.id === page.id);
      project.pages.splice(index, 1);
      project.activePageId =
        project.pages[Math.max(0, index - 1)]?.id ?? project.pages[0].id;
      selectedElementId = null;
      touchProject();
      renderAll();
    },
  });
}

function undo() {
  const previous = undoStack.pop();
  if (!previous) {
    return;
  }
  project = previous;
  selectedElementId = null;
  touchProject();
  renderAll();
}

async function uploadAssets(files) {
  const images = [...files].filter((file) => file.type.startsWith("image/"));
  if (!images.length) {
    return;
  }
  const newAssets = await Promise.all(
    images.map(async (file) => ({
      id: uid("asset"),
      name: file.name.replace(/\.[^.]+$/, ""),
      dataUrl: await fileToDataUrl(file),
      createdAt: Date.now(),
    })),
  );
  snapshot();
  project.assets.push(...newAssets);
  touchProject();
  renderAssets();
  showToast(`已加入 ${newAssets.length} 个素材`);
}

async function exportProject() {
  setSaveStatus("正在整理素材");
  const portableProject = clone(project);
  portableProject.assets = await Promise.all(
    portableProject.assets.map(async (asset) => ({
      ...asset,
      dataUrl: asset.dataUrl.startsWith("data:")
        ? asset.dataUrl
        : await urlToDataUrl(asset.dataUrl),
    })),
  );
  const blob = new Blob([JSON.stringify(portableProject, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `画布间-${new Date().toISOString().slice(0, 10)}.huabu.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  setSaveStatus("已自动保存");
  showToast("完整项目已导出");
}

async function importProject(file) {
  try {
    const imported = normalizeProject(JSON.parse(await file.text()));
    openConfirmModal({
      title: "导入项目",
      message: "导入将替换当前项目，但不会影响已经导出的项目文件。",
      confirmLabel: "替换并导入",
      onConfirm() {
        snapshot();
        project = imported;
        selectedElementId = null;
        undoStack = [];
        touchProject();
        renderAll();
        showToast("项目导入完成");
      },
    });
  } catch (error) {
    showToast(error.message || "项目文件无法读取");
  }
}

function renderPreview() {
  const page = getActivePage();
  if (PORTFOLIO_DETAIL_PAGE_IDS.has(page.id)) {
    openPortfolioProjectDetail(page.id);
    return;
  }
  const hasHomeIntro = page.id === TEMPLATE_HOME_ID;
  const overlay = document.createElement("div");
  overlay.className = `preview-overlay ${hasHomeIntro ? "has-home-intro" : ""}`;
  overlay.innerHTML = `
    <div class="preview-actions">
      ${
        hasHomeIntro
          ? `
            <button class="text-button" type="button" data-replay-intro title="重播开场" aria-label="重播开场">
              <i data-lucide="rotate-ccw"></i>
            </button>
          `
          : ""
      }
      <button class="text-button" type="button" data-close-preview>
        <i data-lucide="x"></i><span>关闭预览</span>
      </button>
    </div>
    <div class="preview-frame ${hasHomeIntro ? "home-intro-frame" : ""}">
      ${page.elements
        .filter((element) => !element.hidden)
        .map((element, index) => {
          const asset = getAsset(element.assetId);
          if (!asset && (!element.kind || element.kind === "image")) {
            return "";
          }
          const intro = hasHomeIntro
            ? homeIntroMetadata(element)
            : { className: "", attributes: "", style: "" };
          const homeFocusPageId = hasHomeIntro
            ? HOME_FOCUS_PAGE_BY_ELEMENT[element.id]
            : "";
          return `
            <div
              class="canvas-element kind-${element.kind || "image"} ${intro.className}"
              ${hasHomeIntro ? `data-home-element-id="${element.id}"` : ""}
              ${
                homeFocusPageId
                  ? `data-focus-object-page-id="${homeFocusPageId}" role="button" tabindex="0" aria-label="打开${escapeHtml(PORTFOLIO_SECTION_NAMES[homeFocusPageId])}"`
                  : ""
              }
              ${intro.attributes}
              style="${elementStyle(element, page)};${intro.style};z-index:${index + 1}"
            >
              ${renderElementBody(element, asset, { interactive: true })}
            </div>
          `;
        })
        .join("")}
    </div>
  `;
  document.body.append(overlay);
  previewOpen = true;
  renderIcons(overlay);
  overlay
    .querySelector("[data-close-preview]")
    .addEventListener("click", closePreview);
  if (hasHomeIntro) {
    const frame = overlay.querySelector(".home-intro-frame");
    overlay.cleanupPlayfulMotion = setupPlayfulHome(frame);
    const replayButton = overlay.querySelector("[data-replay-intro]");
    const playIntro = () => {
      frame.classList.remove("is-intro-complete", "is-intro-playing");
      void frame.offsetWidth;
      frame.classList.add("is-intro-playing");
    };
    const finishIntro = () => {
      settleHomeIntroFrame(frame);
    };
    replayButton.addEventListener("click", playIntro);
    frame.addEventListener("click", (event) => {
      if (
        frame.classList.contains("is-intro-playing") &&
        event.target === frame
      ) {
        finishIntro();
      }
    });
    frame.addEventListener("animationend", (event) => {
      if (
        event.target instanceof Element &&
        event.target.matches(".intro-badge")
      ) {
        finishIntro();
      }
    });
    bindHomeFocusFrame(frame, {
      onNavigate(pageId) {
        if (PORTFOLIO_DETAIL_PAGE_IDS.has(pageId)) {
          openPortfolioProjectDetail(pageId);
          return;
        }
        closePreview();
        switchPage(pageId);
        renderPreview();
      },
    });
    playIntro();
  }
}

function renderLegacyFeaturedProjectDetail() {
  return `
    <div class="project-detail-overlay" role="dialog" aria-modal="true" aria-labelledby="featured-project-title">
      <article class="project-detail-card">
        <button class="project-detail-close" type="button" data-close-project-detail aria-label="关闭项目详情" title="关闭项目详情">
          <i data-lucide="x"></i>
        </button>

        <aside class="project-detail-summary">
          <div class="project-detail-summary-top">
            <span class="project-detail-index">01 / FEATURED PROJECT</span>
            <p class="project-detail-eyebrow">直播运营 · 团购转化</p>
            <h2 id="featured-project-title">抖音本地<br />生活运营</h2>
            <p class="project-detail-lead">
              从 0 到 1 搭建本地生活业务，以内容、直播和团购产品形成完整转化链路。
            </p>
          </div>

          <div class="project-detail-facts">
            <dl>
              <div>
                <dt>时间</dt>
                <dd>2025</dd>
              </div>
              <div>
                <dt>职责</dt>
                <dd>项目主导 / 直播运营</dd>
              </div>
              <div>
                <dt>成果</dt>
                <dd>3 场直播成交 70,000+</dd>
              </div>
            </dl>
            <div class="project-detail-tags" aria-label="能力标签">
              <span>业务搭建</span>
              <span>直播策划</span>
              <span>团购运营</span>
              <span>数据复盘</span>
            </div>
          </div>

          <div class="project-detail-progress" aria-live="polite">
            <span>正在阅读</span>
            <strong data-detail-chapter>项目概览</strong>
            <div><i data-detail-progress></i></div>
          </div>
        </aside>

        <div class="project-detail-scroll" tabindex="0">
          <section class="project-detail-section project-detail-hero" data-detail-section="项目概览">
            <span class="project-detail-section-number">01</span>
            <p class="project-detail-kicker">DOUYIN LOCAL LIFE · CASE STUDY</p>
            <h3>从账号内容到直播成交，<br />跑通本地生活转化链路</h3>
            <p>
              负责线上门店和团购产品搭建、直播策划与执行、短视频引流及后台数据复盘，
              将分散的运营动作组织为可持续迭代的业务流程。
            </p>
            <div class="project-result-strip">
              <div><strong>0 → 1</strong><span>业务搭建</span></div>
              <div><strong>3 场</strong><span>酒店直播</span></div>
              <div><strong>70,000+</strong><span>直接成交</span></div>
            </div>
          </section>

          <section class="project-detail-section" data-detail-section="运营执行">
            <div class="project-detail-section-heading">
              <span>02 / EXECUTION</span>
              <h3>线上门店、直播与内容协同</h3>
              <p>以下内容参考旧版作品集的项目过程页，重新放入网页的纵向阅读结构。</p>
            </div>

            <figure class="project-legacy-full">
              <img width="1800" height="1013" decoding="async" srcset="./assets/legacy-portfolio-page-12.w480.webp 480w, ./assets/legacy-portfolio-page-12.w960.webp 960w, ./assets/legacy-portfolio-page-12.webp 1800w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" src="./assets/legacy-portfolio-page-12.w960.webp" alt="旧版作品集中抖音本地生活运营的线上门店、直播和视频内容创作页面" />
              <figcaption>旧版项目过程总览</figcaption>
            </figure>

            <div class="project-work-streams">
              <article>
                <span>01</span>
                <h4>线上门店搭建</h4>
                <p>完成门店、房型和团购产品配置，建立用户从内容触达到下单核销的基础承接。</p>
                <div class="project-legacy-crop crop-store">
                  <img width="1800" height="1013" decoding="async" srcset="./assets/legacy-portfolio-page-12.w480.webp 480w, ./assets/legacy-portfolio-page-12.w960.webp 960w, ./assets/legacy-portfolio-page-12.webp 1800w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" src="./assets/legacy-portfolio-page-12.w960.webp" alt="" />
                </div>
              </article>
              <article>
                <span>02</span>
                <h4>直播策划与执行</h4>
                <p>围绕酒店产品设计直播内容、商品节奏和转化节点，并结合后台数据持续复盘。</p>
                <div class="project-legacy-crop crop-live">
                  <img width="1800" height="1013" decoding="async" srcset="./assets/legacy-portfolio-page-12.w480.webp 480w, ./assets/legacy-portfolio-page-12.w960.webp 960w, ./assets/legacy-portfolio-page-12.webp 1800w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" src="./assets/legacy-portfolio-page-12.w960.webp" alt="" />
                </div>
              </article>
              <article>
                <span>03</span>
                <h4>视频内容引流</h4>
                <p>通过短视频承担种草和流量入口，为直播间与团购产品持续补充有效触达。</p>
                <div class="project-legacy-crop crop-content">
                  <img width="1800" height="1013" decoding="async" srcset="./assets/legacy-portfolio-page-12.w480.webp 480w, ./assets/legacy-portfolio-page-12.w960.webp 960w, ./assets/legacy-portfolio-page-12.webp 1800w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" src="./assets/legacy-portfolio-page-12.w960.webp" alt="" />
                </div>
              </article>
            </div>
          </section>

          <section class="project-detail-section project-detail-results" data-detail-section="结果复盘">
            <div class="project-detail-section-heading">
              <span>03 / RESULTS</span>
              <h3>形成“内容—直播—团购转化”闭环</h3>
              <p>成果数字采用已确认的最新简历口径，不沿用旧版作品集中的历史数字。</p>
            </div>
            <div class="project-result-main">
              <small>DIRECT TRANSACTION</small>
              <strong>70,000+</strong>
              <span>3 场酒店直播直接成交</span>
            </div>
            <div class="project-result-notes">
              <p><b>业务沉淀</b> 完成本地生活门店及团购产品的基础搭建。</p>
              <p><b>运营闭环</b> 建立内容预热、直播承接、团购转化和数据复盘流程。</p>
              <p><b>能力验证</b> 同时覆盖内容策划、直播执行、商品运营和数据分析。</p>
            </div>
          </section>
        </div>
      </article>
    </div>
  `;
}

function renderBundProjectSection(chapterMarker = "PART 01 / 02") {
  return `
          <section class="project-detail-section project-detail-bund" data-detail-section="上海外滩大会" data-detail-project="bund" data-chapter-marker="${chapterMarker}" data-chapter-tone="blue">
            <div class="project-detail-section-heading">
              <span>01 / OFFLINE EVENT</span>
              <h3>上海外滩大会<br />展台运营</h3>
              <p>2026.09 · 蚂蚁百宝箱 · 活动方案 / 现场运营 / 内容传播</p>
            </div>

            <figure class="project-bund-hero">
              <img width="972" height="646" decoding="async" srcset="./assets/bund-conference/web/booth-front.w480.webp 480w, ./assets/bund-conference/web/booth-front.w960.webp 960w, ./assets/bund-conference/web/booth-front.webp 972w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                src="./assets/bund-conference/web/booth-front.w960.webp"
                alt="上海外滩大会蚂蚁百宝箱展台正面"
              />
              <figcaption>
                <span>现场主展台</span>
                <p>围绕产品体验、注册转化与内容传播搭建现场参与场景。</p>
              </figcaption>
            </figure>

            <div class="project-event-brief">
              <article>
                <span>项目背景</span>
                <h4>让有限的展台停留产生完整转化</h4>
                <p>蚂蚁百宝箱参加上海外滩大会，需要在短时间内完成产品认知、用户注册与内容扩散。</p>
              </article>
              <article>
                <span>个人角色</span>
                <h4>活动方案主导设计</h4>
                <p>主导现场参与路径、分层礼品与分享机制设计，并协同 4 人团队完成用户引导和现场落地。</p>
              </article>
            </div>

            <div class="project-bund-gallery project-bund-gallery-scenes">
              <figure class="is-wide">
                <img width="2200" height="1466" decoding="async" srcset="./assets/bund-conference/web/booth-wide.w480.webp 480w, ./assets/bund-conference/web/booth-wide.w960.webp 960w, ./assets/bund-conference/web/booth-wide.webp 2200w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  src="./assets/bund-conference/web/booth-wide.w960.webp"
                  alt="上海外滩大会蚂蚁百宝箱展台与活动物料全景"
                />
                <figcaption>展台、产品演示屏、互动装置与礼品物料形成完整体验区域。</figcaption>
              </figure>
              <figure>
                <img width="2200" height="1466" decoding="async" srcset="./assets/bund-conference/web/booth-crowd.w480.webp 480w, ./assets/bund-conference/web/booth-crowd.w960.webp 960w, ./assets/bund-conference/web/booth-crowd.webp 2200w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  src="./assets/bund-conference/web/booth-crowd.w960.webp"
                  alt="观众在上海外滩大会蚂蚁百宝箱展台前体验产品"
                />
                <figcaption>高峰时段的现场体验与用户引导。</figcaption>
              </figure>
            </div>

            <div class="project-detail-subheading">
              <span>执行方法 / WHAT I DID</span>
              <h4>按工作类型搭建展台转化方案</h4>
            </div>
            <div class="project-mechanism-grid project-worktype-grid">
              <article>
                <span>营销方案</span>
                <b>把体验设计成转化路径</b>
                <p>串联产品体验、注册、分享与入群，并用注册礼和分享礼推动用户完成关键动作。</p>
              </article>
              <article>
                <span>现场运营</span>
                <b>让 4 人团队按同一流程协作</b>
                <p>拆分产品讲解、注册引导、礼品发放与现场秩序，统一话术并承接高峰人流。</p>
              </article>
              <article>
                <span>内容策划</span>
                <b>用工具降低用户分享门槛</b>
                <p>搭建“碰一碰”文案智能体，自动生成朋友圈或小红书文案与标签。</p>
              </article>
            </div>

            <div class="project-bund-evidence">
              <figure class="project-bund-phone">
                <img width="1000" height="1778" decoding="async" srcset="./assets/bund-conference/web/tap-experience.w480.webp 480w, ./assets/bund-conference/web/tap-experience.w960.webp 960w, ./assets/bund-conference/web/tap-experience.webp 1000w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  src="./assets/bund-conference/web/tap-experience.w960.webp"
                  alt="用户通过支付宝碰一碰进入百宝箱现场打卡页面"
                />
                <figcaption>
                  <span>现场打卡</span>
                  <p>用户碰一碰后进入体验页，填写关键词与感受，一键生成社交分享文案。</p>
                </figcaption>
              </figure>
              <figure class="project-bund-social">
                <img width="1800" height="1046" decoding="async" srcset="./assets/bund-conference/web/xiaohongshu-search.w480.webp 480w, ./assets/bund-conference/web/xiaohongshu-search.w960.webp 960w, ./assets/bund-conference/web/xiaohongshu-search.webp 1800w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  src="./assets/bund-conference/web/xiaohongshu-search.w960.webp"
                  alt="小红书搜索蚂蚁百宝箱后的现场笔记结果"
                />
                <figcaption>
                  <span>内容外溢</span>
                  <p>现场体验转化为小红书笔记，形成展台之外的二次传播与搜索沉淀。</p>
                </figcaption>
              </figure>
            </div>

            <div class="project-detail-subheading project-result-heading">
              <span>数据成果 / RESULTS</span>
              <h4>现场转化与内容传播成果</h4>
            </div>
            <div class="project-metric-grid" aria-label="上海外滩大会项目成果">
              <div><strong>800+</strong><span>产品注册</span></div>
              <div><strong>63</strong><span>公众号新增</span></div>
              <div><strong>近 100</strong><span>社群新增</span></div>
              <div><strong>61</strong><span>小红书笔记</span></div>
              <div><strong>35,000</strong><span>相关曝光</span></div>
            </div>
          </section>
  `;
}

function renderBundNarrativeSection() {
  return `
    <section class="project-detail-section project-detail-bund case-photo-story" data-detail-section="上海外滩大会" data-detail-project="bund" data-chapter-marker="PART 01 / 04" data-chapter-tone="blue">
      <div class="project-detail-section-heading">
        <span>01 / 展会活动</span>
        <h3>上海外滩大会<br />展台策划与运营</h3>
        <p>2026.09 · 蚂蚁百宝箱 · 展台活动统筹</p>
      </div>
      <figure class="project-bund-hero">
        <img width="972" height="646" decoding="async" srcset="./assets/bund-conference/web/booth-front.w480.webp 480w, ./assets/bund-conference/web/booth-front.w960.webp 960w, ./assets/bund-conference/web/booth-front.webp 972w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" src="./assets/bund-conference/web/booth-front.w960.webp" alt="上海外滩大会蚂蚁百宝箱展台正面" />
        <figcaption>上海外滩大会 · 现场展台</figcaption>
      </figure>
      <p class="case-narrative">负责蚂蚁百宝箱参展活动的策划与运营，从展前内容及物料筹备，到互动玩法设计和现场协作，推动产品展示、用户注册与内容传播。</p>
      <div class="case-story-row">
        <div class="case-story-media case-bund-checklist">
          <figure><img width="2048" height="1888" decoding="async" srcset="./assets/bund-conference/web/materials-checklist-color.w480.webp 480w, ./assets/bund-conference/web/materials-checklist-color.w960.webp 960w, ./assets/bund-conference/web/materials-checklist-color.webp 2048w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/bund-conference/web/materials-checklist-color.w960.webp" alt="彩色展前物料清单，列出展台展示、产品资料、宣传物料、互动物料及展区搭建需求" /><figcaption>展前物料筹备清单</figcaption></figure>
        </div>
        <div class="case-story-copy">
          <h4>01 确定目标与需求</h4>
          <p class="case-story-paragraph">明确产品展示、用户注册与内容传播目标，参考历届展会案例，将展示内容、产品资料、宣传及互动物料、展区搭建需求整理成清单。</p>
        </div>
      </div>
      <div class="case-story-row">
        <div class="case-story-media case-story-media-scenes case-bund-materials">
          <figure><img width="2200" height="1466" decoding="async" srcset="./assets/bund-conference/web/booth-wide.w480.webp 480w, ./assets/bund-conference/web/booth-wide.w960.webp 960w, ./assets/bund-conference/web/booth-wide.webp 2200w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/bund-conference/web/booth-wide.w960.webp" alt="外滩大会展台与活动物料全景" /><figcaption>展台与活动物料</figcaption></figure>
        </div>
        <div class="case-story-copy">
          <h4>02 推进内容与设计</h4>
          <p class="case-story-paragraph">明确宣传视频、宣传册、KT板及互动物料需求，推进设计制作、对接展区搭建，并确定展前宣传通稿。</p>
        </div>
      </div>
      <div class="case-story-row">
        <div class="case-story-media case-story-media-evidence case-bund-interaction">
          <figure><img width="2200" height="1466" decoding="async" srcset="./assets/bund-conference/web/booth-crowd.w480.webp 480w, ./assets/bund-conference/web/booth-crowd.w960.webp 960w, ./assets/bund-conference/web/booth-crowd.webp 2200w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/bund-conference/web/booth-crowd.w960.webp" alt="外滩大会展台前观众体验产品" /><figcaption>现场体验与用户引导</figcaption></figure>
          <figure><img width="1000" height="1778" decoding="async" srcset="./assets/bund-conference/web/tap-experience.w480.webp 480w, ./assets/bund-conference/web/tap-experience.w960.webp 960w, ./assets/bund-conference/web/tap-experience.webp 1000w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/bund-conference/web/tap-experience.w960.webp" alt="支付宝碰一碰现场打卡与文案生成页面" /><figcaption>碰一碰 · 现场打卡</figcaption></figure>
        </div>
        <div class="case-story-copy">
          <h4>03 现场互动与执行</h4>
          <p class="case-story-paragraph">设计“讲解—注册—领礼—分享入群”的参与路径，协同 <strong>4 人团队</strong>执行。为减少打卡分享的操作麻烦，我搭建“碰一碰”文案智能体，帮助用户快速生成分享文案及标签。</p>
        </div>
      </div>
      <div class="case-story-row">
        <div class="case-story-media case-story-media-evidence case-bund-results">
          <figure><img width="1800" height="1046" decoding="async" srcset="./assets/bund-conference/web/xiaohongshu-search.w480.webp 480w, ./assets/bund-conference/web/xiaohongshu-search.w960.webp 960w, ./assets/bund-conference/web/xiaohongshu-search.webp 1800w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/bund-conference/web/xiaohongshu-search.w960.webp" alt="小红书搜索蚂蚁百宝箱后的现场笔记" /><figcaption>小红书 · 活动内容传播</figcaption></figure>
        </div>
        <div class="case-story-copy">
          <h4>04 活动成果</h4>
          <p class="case-story-paragraph">项目实现产品注册 <strong>800+</strong>、公众号新增 <strong>63 人</strong>、社群新增<strong>近 100 人</strong>；产生 <strong>61 篇小红书笔记</strong>，关联曝光量达 <strong>3.5 万</strong>。七日内留存率 <strong>80%+</strong>。</p>
        </div>
      </div>
    </section>
  `;
}

function renderFeaturedProjectDetail() {
  return `
    <div class="project-detail-overlay" role="dialog" aria-modal="true" aria-labelledby="featured-project-title">
      <article class="project-detail-card">
        <button class="project-detail-close" type="button" data-close-project-detail aria-label="关闭项目详情" title="关闭项目详情">
          <i data-lucide="x"></i>
        </button>

        <aside class="project-detail-summary">
          <div class="project-detail-summary-top">
            <span class="project-detail-index">FEATURED / 02 PROJECTS</span>
            <p class="project-detail-eyebrow">活动策划 · 活动运营</p>
            <h2 id="featured-project-title">重点<br />项目集</h2>
            <p class="project-detail-lead">
              面向活动策划岗位，展示我如何把活动机制、现场执行与内容传播组织成完整项目。
            </p>
          </div>

          <div class="project-detail-facts">
            <dl>
              <div>
                <dt>方向</dt>
                <dd>活动策划 / 活动运营</dd>
              </div>
              <div>
                <dt>经验</dt>
                <dd>3+ 年品牌内容与项目协同</dd>
              </div>
              <div>
                <dt>重点</dt>
                <dd>现场转化 / 内容传播 / 团队协作</dd>
              </div>
            </dl>
            <div class="project-detail-tags" aria-label="能力标签">
              <span>活动机制</span>
              <span>现场执行</span>
              <span>用户增长</span>
              <span>项目管理</span>
            </div>
          </div>

          <div class="project-detail-directory-heading">
            <span>本页目录</span>
            <strong>2 个项目</strong>
          </div>
          <nav class="project-detail-projects" aria-label="重点项目目录">
            <button type="button" data-project-jump="bund">
              <span>01</span>
              <strong>上海外滩大会<small>展会活动运营</small></strong>
            </button>
            <button type="button" data-project-jump="matrix">
              <span>02</span>
              <strong>小红书矩阵运营<small>内容矩阵管理</small></strong>
            </button>
            <button class="project-detail-summary-link" type="button" data-project-jump="summary">
              <span>结</span>
              <strong>能力总结<small>方法与能力归纳</small></strong>
            </button>
          </nav>

          <div class="project-detail-progress" aria-live="polite">
            <span>正在阅读</span>
            <strong data-detail-chapter>上海外滩大会</strong>
            <div><i data-detail-progress></i></div>
          </div>
        </aside>

        <div class="project-detail-scroll" tabindex="0">
          ${renderBundNarrativeSection()}

          <section class="project-detail-section project-detail-matrix" data-detail-section="小红书矩阵运营" data-detail-project="matrix" data-chapter-marker="PART 02 / 02" data-chapter-tone="pink">
            <div class="project-detail-section-heading">
              <span>02 / CONTENT & GROWTH</span>
              <h3>小红书矩阵运营<br />项目负责人</h3>
              <p>2026.03–2026.06 · 13 人团队 · 22 个账号 · 内容矩阵 / 用户增长 / 团队管理</p>
            </div>

            <div class="project-event-brief project-matrix-brief">
              <article>
                <span>项目目标</span>
                <h4>用多账号并行测试找到有效内容方向</h4>
                <p>扩大产品曝光和粉丝规模，验证不同账号定位、人设、选题与内容形式，并建立稳定的矩阵内容生产流程。</p>
              </article>
              <article>
                <span>个人职责</span>
                <h4>统筹 13 人、22 个账号的内容增长项目</h4>
                <p>负责内容方向、发布进度、质量审核、投流筛选与阶段复盘，并推动专属内容 Skill 和管理工具落地。</p>
              </article>
            </div>

            <div class="project-detail-subheading">
              <span>执行方法 / WHAT I DID</span>
              <h4>用管理系统、标准流程和内容测试推进矩阵增长</h4>
            </div>
            <div class="project-matrix-dashboards">
              <figure>
                <picture>
                  <source
                    media="(max-width: 720px)"
                    srcset="./assets/xiaohongshu-matrix/web/management-overview-mobile.webp"
                  />
                  <img width="1899" height="841" decoding="async" srcset="./assets/xiaohongshu-matrix/web/management-overview.w480.webp 480w, ./assets/xiaohongshu-matrix/web/management-overview.w960.webp 960w, ./assets/xiaohongshu-matrix/web/management-overview.webp 1899w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                    loading="lazy"
                    src="./assets/xiaohongshu-matrix/web/management-overview.w960.webp"
                    alt="小红书矩阵项目成员、账号归属和发布情况管理后台"
                  />
                </picture>
                <figcaption>
                  <span>成员与账号归属</span>
                  <p>集中查看成员、账号交付关系与发布进度，减少多人协作中的信息分散。</p>
                </figcaption>
              </figure>
              <figure>
                <picture>
                  <source
                    media="(max-width: 720px)"
                    srcset="./assets/xiaohongshu-matrix/web/performance-ranking-mobile.webp"
                  />
                  <img width="1898" height="819" decoding="async" srcset="./assets/xiaohongshu-matrix/web/performance-ranking.w480.webp 480w, ./assets/xiaohongshu-matrix/web/performance-ranking.w960.webp 960w, ./assets/xiaohongshu-matrix/web/performance-ranking.webp 1898w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                    loading="lazy"
                    src="./assets/xiaohongshu-matrix/web/performance-ranking.w960.webp"
                    alt="小红书矩阵项目周度发布、点赞和互动表现排名"
                  />
                </picture>
                <figcaption>
                  <span>周度数据排名</span>
                  <p>按发布量、点赞和互动观察内容表现，为选题调整、投放筛选和阶段复盘提供依据。</p>
                </figcaption>
              </figure>
            </div>
            <p class="project-matrix-data-note">后台截图记录项目不同阶段的运行状态；项目总结与简历数据统一使用已确认的最终口径。</p>

            <div class="project-detail-subheading">
              <span>运营流程 / MANAGEMENT WORKFLOW</span>
              <h4>用工具与流程管理 13 人、22 个账号</h4>
            </div>
            <div class="project-matrix-workflow">
              <article><span>01</span><b>账号定位</b><p>明确不同人设、选题方向与内容形式。</p></article>
              <article><span>02</span><b>Skill 辅助生产</b><p>按账号定位创建专属内容 Skill。</p></article>
              <article><span>03</span><b>发布与审核</b><p>统筹进度、质量审核及团队协作。</p></article>
              <article><span>04</span><b>数据筛选</b><p>从互动数据中识别潜力笔记。</p></article>
              <article><span>05</span><b>投放与复盘</b><p>选择优质内容投放并阶段复盘。</p></article>
            </div>

            <div class="project-detail-subheading">
              <span>内容测试 / CONTENT PORTFOLIO</span>
              <h4>同一套流程，适配不同人群与内容垂类</h4>
            </div>
            <div class="project-matrix-accounts">
              <figure>
                <img width="1147" height="829" decoding="async" srcset="./assets/xiaohongshu-matrix/web/account-food.w480.webp 480w, ./assets/xiaohongshu-matrix/web/account-food.w960.webp 960w, ./assets/xiaohongshu-matrix/web/account-food.webp 1147w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  loading="lazy"
                  src="./assets/xiaohongshu-matrix/web/account-food.w960.webp"
                  alt="餐饮美食方向的小红书矩阵账号主页"
                />
                <figcaption><span>餐饮美食</span><p>围绕菜品教程与轻量漫画建立统一视觉记忆。</p></figcaption>
              </figure>
              <figure>
                <img width="1159" height="837" decoding="async" srcset="./assets/xiaohongshu-matrix/web/account-character.w480.webp 480w, ./assets/xiaohongshu-matrix/web/account-character.w960.webp 960w, ./assets/xiaohongshu-matrix/web/account-character.webp 1159w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  loading="lazy"
                  src="./assets/xiaohongshu-matrix/web/account-character.w960.webp"
                  alt="人物角色设定方向的小红书矩阵账号主页"
                />
                <figcaption><span>人物设定</span><p>以角色卡、立绘和设定资料服务二次元兴趣人群。</p></figcaption>
              </figure>
              <figure>
                <img width="1158" height="826" decoding="async" srcset="./assets/xiaohongshu-matrix/web/account-game.w480.webp 480w, ./assets/xiaohongshu-matrix/web/account-game.w960.webp 960w, ./assets/xiaohongshu-matrix/web/account-game.webp 1158w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  loading="lazy"
                  src="./assets/xiaohongshu-matrix/web/account-game.w960.webp"
                  alt="游戏与AIGC视觉方向的小红书矩阵账号主页"
                />
                <figcaption><span>游戏与 AIGC</span><p>结合热点 IP、角色创作和高完成度视觉内容。</p></figcaption>
              </figure>
              <figure>
                <img width="1169" height="813" decoding="async" srcset="./assets/xiaohongshu-matrix/web/account-travel.w480.webp 480w, ./assets/xiaohongshu-matrix/web/account-travel.w960.webp 960w, ./assets/xiaohongshu-matrix/web/account-travel.webp 1169w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  loading="lazy"
                  src="./assets/xiaohongshu-matrix/web/account-travel.w960.webp"
                  alt="小新到处跑的小红书账号主页与旅行场景插画作品"
                />
                <figcaption><span>旅行插画</span><p>小新到处跑 · 旅行场景与角色插画。</p></figcaption>
              </figure>
              <figure>
                <img width="1153" height="820" decoding="async" srcset="./assets/xiaohongshu-matrix/web/account-history.w480.webp 480w, ./assets/xiaohongshu-matrix/web/account-history.w960.webp 960w, ./assets/xiaohongshu-matrix/web/account-history.webp 1153w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  loading="lazy"
                  src="./assets/xiaohongshu-matrix/web/account-history.w960.webp"
                  alt="历史科普方向的小红书矩阵账号主页"
                />
                <figcaption><span>历史科普</span><p>用漫画叙事和信息图降低历史内容的阅读门槛。</p></figcaption>
              </figure>
              <figure class="is-wide">
                <img width="1146" height="826" decoding="async" srcset="./assets/xiaohongshu-matrix/web/account-ai-tools.w480.webp 480w, ./assets/xiaohongshu-matrix/web/account-ai-tools.w960.webp 960w, ./assets/xiaohongshu-matrix/web/account-ai-tools.webp 1146w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px"
                  loading="lazy"
                  src="./assets/xiaohongshu-matrix/web/account-ai-tools.w960.webp"
                  alt="AI提示词与工具教程方向的小红书矩阵账号主页"
                />
                <figcaption><span>AI 工具</span><p>围绕可直接复用的提示词与案例，建立实用型内容栏目。</p></figcaption>
              </figure>
            </div>

            <div class="project-detail-subheading project-result-heading">
              <span>数据成果 / RESULTS</span>
              <h4>内容产量、账号增长与投放效率同步验证</h4>
            </div>
            <div class="project-metric-grid project-metric-grid-matrix" aria-label="小红书矩阵运营项目成果">
              <div><strong>10,690</strong><span>三个月累计涨粉</span></div>
              <div><strong>44+</strong><span>每周稳定产出</span></div>
              <div><strong>40+</strong><span>千赞笔记</span></div>
              <div><strong>100+</strong><span>百赞笔记</span></div>
              <div><strong>&lt; 10,000</strong><span>推广成本 / 元</span></div>
            </div>
          </section>

        </div>
      </article>
    </div>
  `;
}

function renderActivityProjectDetail() {
  return `
    <div class="project-detail-overlay" role="dialog" aria-modal="true" aria-labelledby="activity-project-title">
      <article class="project-detail-card">
        <button class="project-detail-close" type="button" data-close-project-detail aria-label="关闭项目详情" title="关闭项目详情">
          <i data-lucide="x"></i>
        </button>

        <aside class="project-detail-summary project-detail-summary-events">
          <div class="project-detail-summary-top">
            <span class="project-detail-index">ACTIVITY / 03 PROJECTS</span>
            <p class="project-detail-eyebrow">活动策划 · 现场执行</p>
            <h2 id="activity-project-title">活动策划<br />与执行</h2>
            <p class="project-detail-lead">
              以活动策划为主线，覆盖目标拆解、流程设计、物料准备、现场协同与活动复盘；内容作品作为活动传播与用户承接的补充能力。
            </p>
          </div>

          <div class="project-detail-facts">
            <dl>
              <div><dt>方向</dt><dd>活动策划 / 活动运营</dd></div>
              <div><dt>场景</dt><dd>展会 / 亲子 / 赛事 / 酒店</dd></div>
              <div><dt>能力</dt><dd>流程设计 / 用户引导 / 现场协同</dd></div>
            </dl>
            <div class="project-detail-tags" aria-label="能力标签">
              <span>活动机制</span>
              <span>现场执行</span>
              <span>物料协同</span>
              <span>内容传播</span>
            </div>
          </div>

          <div class="project-detail-directory-heading">
            <span>本页目录</span>
            <strong>3 个项目</strong>
          </div>
          <nav class="project-detail-projects" aria-label="活动运营项目目录">
<button type="button" data-project-jump="optometrist">
              <span>01</span>
              <strong>小小视光师<small>任务地图与集章策划</small></strong>
            </button>
            <button type="button" data-project-jump="model">
              <span>02</span>
              <strong>酒店模特大赛<small>直播拍摄与用餐服务</small></strong>
            </button>
            <button type="button" data-project-jump="activity-collection">
              <span>03</span>
              <strong>活动执行合集<small>多场景执行物料</small></strong>
            </button>
          </nav>

          <div class="project-detail-progress" aria-live="polite">
            <span>正在阅读</span>
            <strong data-detail-chapter>小小视光师</strong>
            <div><i data-detail-progress></i></div>
          </div>
        </aside>

        <div class="project-detail-scroll" tabindex="0">
<section class="project-detail-section project-detail-activity-case case-concise-source" data-detail-section="小小视光师" data-detail-project="optometrist" data-chapter-marker="PART 01 / 03" data-chapter-tone="pink">
            <div class="project-detail-section-heading">
              <span>02 / FAMILY EXPERIENCE</span>
              <h3>小小视光师<br />亲子体验活动</h3>
            </div>
            <figure class="case-media-item">
              <img width="1184" height="932" decoding="async" srcset="./assets/activity-cases/optometrist-event.w480.webp 480w, ./assets/activity-cases/optometrist-event.w960.webp 960w, ./assets/activity-cases/optometrist-event.webp 1184w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/activity-cases/optometrist-event.w960.webp" alt="小小视光师亲子体验活动现场合影" />
              <figcaption>小小视光师 · 现场合影</figcaption>
            </figure>
            <p class="case-narrative">围绕儿童护眼知识体验与用户信息收集，参与面向 <strong>40+ 组家庭</strong>的“小小视光师”活动。我负责任务地图与集章规则策划，将五项体验、集章和礼品兑换串联起来，并完成物料准备、签到引导、任务卡发放及现场集章管理。活动结束后，将收集的用户信息交由眼镜业务团队跟进。</p>
          </section>

          <section class="project-detail-section project-detail-activity-case project-detail-model case-concise-source" data-detail-section="酒店模特大赛" data-detail-project="model" data-chapter-marker="PART 02 / 03" data-chapter-tone="green">
            <div class="project-detail-section-heading">
              <span>03 / EVENT RECEPTION</span>
              <h3>酒店模特大赛<br />接待与现场执行</h3>
            </div>
            <figure class="case-media-item">
              <img width="984" height="1052" decoding="async" srcset="./assets/activity-cases/model-contest-event.w480.webp 480w, ./assets/activity-cases/model-contest-event.w960.webp 960w, ./assets/activity-cases/model-contest-event.webp 984w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/activity-cases/model-contest-event.w960.webp" alt="酒店模特大赛参赛人员现场合影" />
              <figcaption>酒店模特大赛 · 参赛人员</figcaption>
            </figure>
            <p class="case-narrative">在约 <strong>300 人规模</strong>的酒店模特赛事中，我负责现场直播、活动拍摄与宣传素材采集，同时承担参赛人员用餐引导及餐费管理，并与音响、直播和后勤人员协同完成现场工作，为赛事记录、后续宣传和用餐服务提供支持。</p>
          </section>

          <section class="project-detail-section project-detail-activity-collection" data-detail-section="活动执行合集" data-detail-project="activity-collection" data-chapter-marker="PART 03 / 03" data-chapter-tone="yellow">
            <div class="project-detail-section-heading">
              <span>03 / ACTIVITY COLLECTION</span>
              <h3>酒店及品牌活动<br />执行经验合集</h3>
              <p>以绘画体验、会议服务场景和活动物料，补充展示不同活动触点。</p>
            </div>
            <div class="portfolio-story-grid">
              <figure class="case-media-item case-media-item-landscape">
                <img width="1184" height="932" decoding="async" srcset="./assets/activity-cases/salon-event.w480.webp 480w, ./assets/activity-cases/salon-event.w960.webp 960w, ./assets/activity-cases/salon-event.webp 1184w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/activity-cases/salon-event.w960.webp" alt="绘画体验活动现场，参与者围桌创作" />
                <figcaption>绘画体验 · 现场记录</figcaption>
              </figure>
              <div class="project-story-copy">
                <span class="project-story-label">绘画体验 · 流程草稿</span>
                <h4>自由绘画，带走自己的作品</h4>
                <p>参与者签到后领取绘画材料，自由完成涂鸦创作，并将作品带回家留作纪念。</p>
                <p>签到 → 领取画笔 → 自由绘画 → 作品带回家保存</p>
                <details class="activity-draft-note">
                  <summary>角色与职责草稿</summary>
                  <p>活动执行与现场服务：参与活动签到接待、绘画材料准备与发放，负责现场引导，协助参与者完成绘画体验并将作品带回家留存。</p>
                </details>
              </div>
            </div>
            <div class="project-detail-subheading">
              <span>SUPPORTING MATERIALS</span>
              <h4>其他活动场景与宣传物料</h4>
            </div>
            <div class="case-media-grid case-media-grid-activity">
              <figure class="case-media-item">
                <img width="824" height="1052" decoding="async" srcset="./assets/activity-cases/conference-reception.w480.webp 480w, ./assets/activity-cases/conference-reception.webp 824w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/activity-cases/conference-reception.webp" alt="会议护眼服务现场记录" />
                <figcaption>会议服务 · 现场记录</figcaption>
              </figure>
              <figure class="case-media-item">
                <img width="680" height="960" decoding="async" srcset="./assets/activity-cases/hotel-member-poster.w480.webp 480w, ./assets/activity-cases/hotel-member-poster.webp 680w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/activity-cases/hotel-member-poster.webp" alt="酒店会员权益主题海报" />
                <figcaption>会员权益 · 主题海报</figcaption>
              </figure>
              <figure class="case-media-item">
                <img width="730" height="950" decoding="async" srcset="./assets/activity-cases/hotel-day2-poster.w480.webp 480w, ./assets/activity-cases/hotel-day2-poster.webp 730w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/activity-cases/hotel-day2-poster.webp" alt="酒店周边游玩攻略海报" />
                <figcaption>住客内容 · 游玩攻略</figcaption>
              </figure>
              <figure class="case-media-item">
                <img width="740" height="966" decoding="async" srcset="./assets/activity-cases/hotel-member-day-poster.w480.webp 480w, ./assets/activity-cases/hotel-member-day-poster.webp 740w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/activity-cases/hotel-member-day-poster.webp" alt="酒店会员日活动海报" />
                <figcaption>会员日 · 招募海报</figcaption>
              </figure>
              <figure class="case-media-item">
                <img width="676" height="960" decoding="async" srcset="./assets/activity-cases/hotel-benefits.w480.webp 480w, ./assets/activity-cases/hotel-benefits.webp 676w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/activity-cases/hotel-benefits.webp" alt="酒店会员福利说明物料" />
                <figcaption>会员体系 · 权益说明</figcaption>
              </figure>
            </div>
          </section>
        </div>
      </article>
    </div>
  `;
}

function renderContentProjectDetail() {
  return `
    <div class="project-detail-overlay" role="dialog" aria-modal="true" aria-labelledby="content-project-title">
      <article class="project-detail-card">
        <button class="project-detail-close" type="button" data-close-project-detail aria-label="关闭项目详情" title="关闭项目详情">
          <i data-lucide="x"></i>
        </button>

        <aside class="project-detail-summary project-detail-summary-content">
          <div class="project-detail-summary-top">
            <span class="project-detail-index">内容运营 / 3 家公司</span>
            <p class="project-detail-eyebrow">品牌内容 · 新媒体矩阵</p>
            <h2 id="content-project-title">内容<br />运营</h2>
            <p class="project-detail-lead">
              内容作品作为活动策划的传播补充，展示如何把活动前后的选题、生产、分发和用户承接做成可持续内容。
            </p>
          </div>

          <div class="project-detail-facts">
            <dl>
              <div><dt>平台</dt><dd>公众号 / 小红书 / 抖音 / 视频号</dd></div>
              <div><dt>经验</dt><dd>品牌内容 / 矩阵搭建 / 图文视频</dd></div>
              <div><dt>方法</dt><dd>用户场景 / 热点选题 / 工具提效</dd></div>
            </dl>
            <div class="project-detail-tags" aria-label="能力标签">
              <span>内容策划</span>
              <span>账号运营</span>
              <span>拍摄剪辑</span>
              <span>AI Skill</span>
            </div>
          </div>

          <div class="project-detail-directory-heading">
            <span>本页目录</span>
            <strong>5 个项目</strong>
          </div>
          <nav class="project-detail-projects" aria-label="内容运营项目目录">
            <button type="button" data-project-jump="ant-content">
              <span>01</span>
              <strong>蚂蚁百宝箱内容<small>品牌内容生产</small></strong>
            </button>
            <button type="button" data-project-jump="ai-skill">
              <span>02</span>
              <strong>AI 辅助内容制作与提效<small>蚂蚁集团 · 工作方法与效率优化</small></strong>
            </button>
            <button type="button" data-project-jump="hotel-content">
              <span>03</span>
              <strong>酒店及马会矩阵<small>多账号矩阵搭建</small></strong>
            </button>
            <button type="button" data-project-jump="local-live">
              <span>04</span>
              <strong>抖音本地生活业务从 0 到 1<small>门店搭建、直播与团购转化</small></strong>
            </button>
            <button type="button" data-project-jump="shang-content">
              <span>05</span>
              <strong>商商查多平台运营<small>多平台内容分发</small></strong>
            </button>
          </nav>

          <div class="project-detail-progress" aria-live="polite">
            <span>正在阅读</span>
            <strong data-detail-chapter>蚂蚁百宝箱品牌内容</strong>
            <div><i data-detail-progress></i></div>
          </div>
        </aside>

        <div class="project-detail-scroll" tabindex="0">
          <section class="project-detail-section project-detail-content-case project-detail-ant-content" data-detail-section="蚂蚁百宝箱品牌内容与 AI 提效" data-detail-project="ant-content" data-chapter-marker="PART 01 / 05" data-chapter-tone="pink">
            <div class="project-detail-section-heading">
              <span>01 / BRAND CONTENT</span>
              <h3>蚂蚁百宝箱<br />品牌内容与 AI 提效</h3>
              <p>2025.12 至今 · 微信公众号 / 小红书 · 内容运营</p>
            </div>
            <div class="portfolio-story-grid portfolio-story-grid-copy">
              <div class="project-content-focus">
                <small>CONTENT PRINCIPLE</small>
                <h4>从用户要完成的任务出发，把产品能力写成能理解、能使用的内容。</h4>
                <p>
                  我负责选题、编辑、排版、发布与账号维护，并将外滩大会等活动转化为可持续传播的品牌内容。
                </p>
              </div>
              <div class="project-mini-facts project-mini-facts-vertical" aria-label="蚂蚁百宝箱内容运营成果">
                <div><strong>10,850</strong><span>微信公众号粉丝</span></div>
                <div><strong>双平台</strong><span>公众号与小红书</span></div>
                <div><strong>联动</strong><span>日常内容与活动传播</span></div>
              </div>
            </div>
            <div class="project-detail-subheading">
              <span>CONTENT CHANNELS</span>
              <h4>公众号与小红书共同承接品牌内容</h4>
            </div>
            <div class="ant-channel-gallery" aria-label="蚂蚁百宝箱公众号与小红书账号截图">
              <figure class="case-media-item ant-channel-item ant-channel-item-wechat">
                <a
                  class="ant-channel-link"
                  href="https://mp.weixin.qq.com/s/xlN96nhbJwW52lAA7zn-LQ"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="查看蚂蚁百宝箱 Tbox 微信公众号文章"
                >
                  <span class="ant-channel-action">查看文章 ↗</span>
                  <img width="1440" height="2560" decoding="async" srcset="./assets/content-cases/ant-wechat-service-account.w480.webp 480w, ./assets/content-cases/ant-wechat-service-account.w960.webp 960w, ./assets/content-cases/ant-wechat-service-account.webp 1440w" sizes="(max-width: 720px) 32vw, 260px"
                    loading="lazy"
                    src="./assets/content-cases/ant-wechat-service-account.w960.webp"
                    alt="蚂蚁百宝箱 Tbox 微信服务号主页"
                  />
                  <figcaption><span>微信公众号</span><strong>蚂蚁百宝箱 Tbox 服务号</strong></figcaption>
                </a>
              </figure>
              <figure class="case-media-item ant-channel-item">
                <a
                  class="ant-channel-link"
                  href="https://www.xiaohongshu.com/user/profile/66a6fb68000000001d0208d5"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="访问蚂蚁百宝箱小红书品牌账号"
                >
                  <span class="ant-channel-action">访问账号 ↗</span>
                  <img width="1440" height="2560" decoding="async" srcset="./assets/content-cases/ant-xhs-main-account.w480.webp 480w, ./assets/content-cases/ant-xhs-main-account.w960.webp 960w, ./assets/content-cases/ant-xhs-main-account.webp 1440w" sizes="(max-width: 720px) 32vw, 260px"
                    loading="lazy"
                    src="./assets/content-cases/ant-xhs-main-account.w960.webp"
                    alt="蚂蚁百宝箱小红书品牌账号主页"
                  />
                  <figcaption><span>小红书</span><strong>蚂蚁百宝箱品牌账号</strong></figcaption>
                </a>
              </figure>
              <figure class="case-media-item ant-channel-item">
                <a
                  class="ant-channel-link"
                  href="https://www.xiaohongshu.com/user/profile/67bffc2f00000000040321e6"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="访问 AI 动漫垂类小红书账号"
                >
                  <span class="ant-channel-action">访问账号 ↗</span>
                  <img width="1440" height="2560" decoding="async" srcset="./assets/content-cases/ant-xhs-anime-account.w480.webp 480w, ./assets/content-cases/ant-xhs-anime-account.w960.webp 960w, ./assets/content-cases/ant-xhs-anime-account.webp 1440w" sizes="(max-width: 720px) 32vw, 260px"
                    loading="lazy"
                    src="./assets/content-cases/ant-xhs-anime-account.w960.webp"
                    alt="宝藏小姐姐玩转 AI 动漫小红书账号主页"
                  />
                  <figcaption><span>小红书</span><strong>AI 动漫垂类内容账号</strong></figcaption>
                </a>
              </figure>
            </div>
          </section>

          <section class="project-detail-section project-detail-content-case project-detail-ai-skill" data-detail-section="AI 辅助内容制作与提效" data-detail-project="ai-skill" data-chapter-marker="PART 02 / 05" data-chapter-tone="blue">
            <div class="project-detail-section-heading">
              <span>02 / AI CONTENT TOOLS</span>
              <h3>AI 辅助内容制作<br />与提效</h3>
              <p>公众号排版 / 小红书图文 / 周边设计</p>
            </div>
            <div class="project-content-focus project-content-focus-skill">
              <small>AI-ASSISTED WORKFLOW</small>
              <h4>把 AI 用进真实的内容与设计流程</h4>
              <p>将高频、重复的制作任务沉淀为可复用工具，由 AI 完成基础生成，人工负责判断、核对与优化。</p>
            </div>
            <div class="ai-case-gallery">
              <article>
                <a href="./assets/content-cases/ai-wechat-layout-case.webp" target="_blank" rel="noopener noreferrer" aria-label="查看公众号排版提效案例原图">
                  <img width="2048" height="1152" decoding="async" srcset="./assets/content-cases/ai-wechat-layout-case.w480.webp 480w, ./assets/content-cases/ai-wechat-layout-case.w960.webp 960w, ./assets/content-cases/ai-wechat-layout-case.webp 2048w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/ai-wechat-layout-case.w960.webp" alt="公众号排版提效案例图，展示 AI 基础排版与人工品牌规范核对流程" />
                </a>
                <div>
                  <span>WECHAT</span>
                  <strong>公众号排版提效</strong>
                  <p>AI 完成文章基础排版，人工核对品牌规范与发布细节。</p>
                  <b>3 小时 → 30 分钟</b>
                </div>
              </article>
              <article>
                <a href="./assets/content-cases/ai-xhs-content-case.webp" target="_blank" rel="noopener noreferrer" aria-label="查看小红书图文生成案例原图">
                  <img width="2048" height="1152" decoding="async" srcset="./assets/content-cases/ai-xhs-content-case.w480.webp 480w, ./assets/content-cases/ai-xhs-content-case.w960.webp 960w, ./assets/content-cases/ai-xhs-content-case.webp 2048w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/ai-xhs-content-case.w960.webp" alt="小红书图文生成案例图，展示从选题和核心信息到笔记文案与配图初稿的流程" />
                </a>
                <div>
                  <span>XIAOHONGSHU</span>
                  <strong>小红书图文生成</strong>
                  <p>根据选题与核心信息，辅助生成笔记文案和配图初稿。</p>
                  <b>文案 + 配图</b>
                </div>
              </article>
              <article>
                <a href="./assets/content-cases/ai-merch-design-case.webp" target="_blank" rel="noopener noreferrer" aria-label="查看周边设计提效案例原图">
                  <img width="2048" height="1152" decoding="async" srcset="./assets/content-cases/ai-merch-design-case.w480.webp 480w, ./assets/content-cases/ai-merch-design-case.w960.webp 960w, ./assets/content-cases/ai-merch-design-case.webp 2048w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/ai-merch-design-case.w960.webp" alt="周边设计提效案例图，展示 AI 初稿和 Lovart 位图转矢量的设计流程" />
                </a>
                <div>
                  <span>MERCH DESIGN</span>
                  <strong>周边设计提效</strong>
                  <p>使用 AI 完成设计初稿，再通过 Lovart 将位图转为更平滑的矢量图，可独立完成设计与交付。</p>
                  <b>1.5 天 → 0.5 天</b>
                </div>
              </article>
            </div>
            <div class="ai-efficiency-summary" aria-label="AI 内容与设计提效成果">
              <div><strong>50+</strong><span>策划、测试并上架的 AI Skill</span></div>
              <div><strong>60%+</strong><span>周边设计效率提升</span></div>
            </div>
          </section>

          <section class="project-detail-section project-detail-content-case project-detail-hotel-content" data-detail-section="酒店及马会新媒体与直播运营" data-detail-project="hotel-content" data-chapter-marker="PART 03 / 05" data-chapter-tone="green">
            <div class="project-detail-section-heading">
              <span>03 / MEDIA MATRIX</span>
              <h3>酒店及马会<br />新媒体与直播运营</h3>
              <p>2024.08–2025.10 · 抖音 / 微信公众号 / 小红书 / 视频号</p>
            </div>
            <div class="project-section-intro">
              <p>
                从零搭建酒店、度假村与马会账号，独立完成选题、文案、拍摄、剪辑和发布。
                不同账号分别围绕住宿体验、餐饮活动、周边游与马术内容建立栏目。
              </p>
              <strong>累计精准增粉 3,000+</strong>
            </div>
            <div class="case-media-grid case-media-grid-accounts">
              <figure class="case-media-item case-media-item-phone">
                <img width="658" height="1170" decoding="async" srcset="./assets/content-cases/hotel-xhs-account.w480.webp 480w, ./assets/content-cases/hotel-xhs-account.webp 658w" sizes="(max-width: 720px) 32vw, 260px" loading="lazy" src="./assets/content-cases/hotel-xhs-account.webp" alt="祺悦酒店小红书账号页面" />
                <figcaption>祺悦酒店 · 小红书</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-phone">
                <img width="740" height="1380" decoding="async" srcset="./assets/content-cases/hotel-douyin-account.w480.webp 480w, ./assets/content-cases/hotel-douyin-account.webp 740w" sizes="(max-width: 720px) 32vw, 260px" loading="lazy" src="./assets/content-cases/hotel-douyin-account.webp" alt="杭州栖悦西湖文化酒店抖音账号页面" />
                <figcaption>西湖文化酒店 · 抖音</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-phone">
                <img width="770" height="1480" decoding="async" srcset="./assets/content-cases/resort-douyin-account.w480.webp 480w, ./assets/content-cases/resort-douyin-account.webp 770w" sizes="(max-width: 720px) 32vw, 260px" loading="lazy" src="./assets/content-cases/resort-douyin-account.webp" alt="千岛湖祺悦度假村抖音账号页面" />
                <figcaption>千岛湖度假村 · 抖音</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-phone">
                <img width="890" height="1640" decoding="async" srcset="./assets/content-cases/equestrian-douyin-account.w480.webp 480w, ./assets/content-cases/equestrian-douyin-account.webp 890w" sizes="(max-width: 720px) 32vw, 260px" loading="lazy" src="./assets/content-cases/equestrian-douyin-account.webp" alt="杭州马会俱乐部抖音账号页面" />
                <figcaption>杭州马会俱乐部 · 抖音</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-article">
                <img width="670" height="1380" decoding="async" srcset="./assets/content-cases/article-hotel-miniprogram.w480.webp 480w, ./assets/content-cases/article-hotel-miniprogram.webp 670w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/article-hotel-miniprogram.webp" alt="祺悦酒店小程序上线公众号文章页面" />
                <figcaption>产品上线 · 公众号文章</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-article">
                <img width="714" height="1380" decoding="async" srcset="./assets/content-cases/article-seasonal-story.w480.webp 480w, ./assets/content-cases/article-seasonal-story.webp 714w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/article-seasonal-story.webp" alt="祺悦酒店春日主题公众号文章页面" />
                <figcaption>节气内容 · 品牌文章</figcaption>
              </figure>
            </div>
          </section>

          <section class="project-detail-section project-detail-content-case case-narrative-source case-photo-story case-local-life" data-detail-section="抖音本地生活业务从 0 到 1" data-detail-project="local-live" data-chapter-marker="PART 04 / 05" data-chapter-tone="blue">
            <div class="project-detail-section-heading">
              <span>04 / 抖音本地生活</span>
              <h3>抖音本地生活业务<br />从 0 到 1</h3>
              <p>2025 · 祺悦酒店 · 业务搭建 / 直播运营 / 团购转化</p>
            </div>
            <figure>
              <a href="./assets/content-cases/local-life-overview.webp" target="_blank" rel="noopener noreferrer" aria-label="放大查看直播后台流量来源与转化截图">
                <img width="852" height="520" decoding="async" srcset="./assets/content-cases/local-life-overview.w480.webp 480w, ./assets/content-cases/local-life-overview.webp 852w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/local-life-overview.webp" alt="酒店抖音本地生活后台，展示流量来源与成交路径" />
              </a>
              <figcaption>直播后台 · 流量来源与成交路径</figcaption>
            </figure>
            <p class="case-narrative">从线上门店搭建、团购商品上架，到短视频内容预热、直播策划执行和后台数据复盘，逐步搭建酒店本地生活业务链路，三个月实现直播直接成交额 <strong>70,000+</strong>。</p>
            <div class="case-local-life-evidence" aria-label="门店搭建、直播执行和视频引流过程截图，点击图片可放大查看">
              <figure>
                <a href="./assets/content-cases/local-life-store.webp" target="_blank" rel="noopener noreferrer" aria-label="放大查看线上门店及团购商品截图">
                  <img width="435" height="805" decoding="async" srcset="./assets/content-cases/local-life-store.webp 435w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/local-life-store.webp" alt="酒店抖音线上门店中的客房套餐与团购商品列表" />
                </a>
                <figcaption>门店搭建 · 团购商品上架</figcaption>
              </figure>
              <figure>
                <a href="./assets/content-cases/local-life-live.webp" target="_blank" rel="noopener noreferrer" aria-label="放大查看直播阶段后台数据截图">
                  <img width="562" height="736" decoding="async" srcset="./assets/content-cases/local-life-live.w480.webp 480w, ./assets/content-cases/local-life-live.webp 562w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/local-life-live.webp" alt="直播阶段后台记录，展示直播成交与流量转化数据" />
                </a>
                <figcaption>直播执行 · 阶段后台记录</figcaption>
              </figure>
              <figure>
                <a href="./assets/content-cases/local-life-video.webp" target="_blank" rel="noopener noreferrer" aria-label="放大查看视频引流阶段后台数据截图">
                  <img width="686" height="587" decoding="async" srcset="./assets/content-cases/local-life-video.w480.webp 480w, ./assets/content-cases/local-life-video.webp 686w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/local-life-video.webp" alt="短视频阶段后台记录，展示内容播放与视频成交数据" />
                </a>
                <figcaption>视频引流 · 内容播放与成交</figcaption>
              </figure>
            </div>
          </section>

          <section class="project-detail-section project-detail-content-case project-detail-shang-content" data-detail-section="商商查多平台运营" data-detail-project="shang-content" data-chapter-marker="PART 05 / 05" data-chapter-tone="yellow">
            <div class="project-detail-section-heading">
              <span>05 / MULTI-PLATFORM CONTENT</span>
              <h3>商商查<br />多平台内容运营</h3>
              <p>2023.08–2024.07 · 公众号 / 小红书 / 抖音 / 头条号 / 搜狐号 / 雪球 / 百家号等</p>
            </div>
            <div class="project-section-intro">
              <p>
                负责多平台账号日常更新，将行业资讯、产品功能和热点话题改写成适合不同渠道的图文或短视频，
                同时处理用户咨询并维护官网内容。
              </p>
              <strong>7+ 平台矩阵</strong>
            </div>
            <div class="case-media-grid case-media-grid-content">
              <figure class="case-media-item case-media-item-phone">
                <img width="1440" height="2560" decoding="async" srcset="./assets/content-cases/shang-xhs-profile.w480.webp 480w, ./assets/content-cases/shang-xhs-profile.w960.webp 960w, ./assets/content-cases/shang-xhs-profile.webp 1440w" sizes="(max-width: 720px) 32vw, 260px" loading="lazy" src="./assets/content-cases/shang-xhs-profile.w960.webp" alt="商商查小红书账号主页" />
                <figcaption>小红书 · 商商查主页</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-phone">
                <img width="1440" height="2560" decoding="async" srcset="./assets/content-cases/shang-douyin-profile.w480.webp 480w, ./assets/content-cases/shang-douyin-profile.w960.webp 960w, ./assets/content-cases/shang-douyin-profile.webp 1440w" sizes="(max-width: 720px) 32vw, 260px" loading="lazy" src="./assets/content-cases/shang-douyin-profile.w960.webp" alt="商商查小助手抖音账号主页" />
                <figcaption>抖音 · 商商查小助手</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-wide case-media-item-platform">
                <img width="1858" height="550" decoding="async" srcset="./assets/content-cases/shang-toutiao-dashboard.w480.webp 480w, ./assets/content-cases/shang-toutiao-dashboard.w960.webp 960w, ./assets/content-cases/shang-toutiao-dashboard.webp 1858w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/shang-toutiao-dashboard.w960.webp" alt="商商查头条号内容后台及单篇文章曝光阅读数据" />
                <figcaption>头条号 · 内容后台与单篇数据</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-wide case-media-item-platform">
                <img width="1852" height="495" decoding="async" srcset="./assets/content-cases/shang-sohu-dashboard.w480.webp 480w, ./assets/content-cases/shang-sohu-dashboard.w960.webp 960w, ./assets/content-cases/shang-sohu-dashboard.webp 1852w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/shang-sohu-dashboard.w960.webp" alt="商商查搜狐号内容后台及文章阅读数据" />
                <figcaption>搜狐号 · 内容后台与文章阅读</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-wide case-media-item-platform">
                <img width="1206" height="564" decoding="async" srcset="./assets/content-cases/shang-douyin-dashboard.w480.webp 480w, ./assets/content-cases/shang-douyin-dashboard.w960.webp 960w, ./assets/content-cases/shang-douyin-dashboard.webp 1206w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/shang-douyin-dashboard.w960.webp" alt="商商查抖音创作者中心作品后台及单篇播放数据" />
                <figcaption>抖音 · 创作者中心与作品数据</figcaption>
              </figure>
            </div>
            <div class="project-detail-subheading">
              <span>PLATFORM PERFORMANCE</span>
              <h4>从多平台分发到单篇爆款，持续放大内容覆盖</h4>
            </div>
            <div class="shang-platform-results" aria-label="商商查多平台内容运营成果">
              <article>
                <div class="shang-platform-label">
                  <img width="256" height="256" decoding="async" srcset="./assets/content-cases/logo-toutiao.webp 256w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/logo-toutiao.webp" alt="" />
                  <span>头条号</span>
                </div>
                <strong>千万+</strong>
                <p>总曝光量</p>
                <dl>
                  <div><dt>最高单篇曝光</dt><dd>21.5 万</dd></div>
                  <div><dt>最高单篇阅读</dt><dd>2.3 万</dd></div>
                </dl>
              </article>
              <article>
                <div class="shang-platform-label">
                  <img width="256" height="256" decoding="async" srcset="./assets/content-cases/logo-sohu.webp 256w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/logo-sohu.webp" alt="" />
                  <span>搜狐号</span>
                </div>
                <strong>千万+</strong>
                <p>总曝光量</p>
                <dl>
                  <div><dt>最高单篇浏览</dt><dd>55 万+</dd></div>
                </dl>
              </article>
              <article>
                <div class="shang-platform-label">
                  <img width="256" height="256" decoding="async" srcset="./assets/content-cases/logo-xueqiu.webp 256w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/logo-xueqiu.webp" alt="" />
                  <span>雪球</span>
                </div>
                <strong>百万+</strong>
                <p>总曝光量</p>
                <dl>
                  <div><dt>最高单篇浏览</dt><dd>4 万+</dd></div>
                </dl>
              </article>
              <article>
                <div class="shang-platform-label">
                  <img width="256" height="256" decoding="async" srcset="./assets/content-cases/logo-douyin.webp 256w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/content-cases/logo-douyin.webp" alt="" />
                  <span>抖音</span>
                </div>
                <strong>百万+</strong>
                <p>总曝光量</p>
                <dl>
                  <div><dt>最高单篇浏览</dt><dd>92 万+</dd></div>
                </dl>
              </article>
            </div>
          </section>
        </div>
      </article>
    </div>
  `;
}

function renderGrowthProjectDetail() {
  return `
    <div class="project-detail-overlay" role="dialog" aria-modal="true" aria-labelledby="growth-project-title">
      <article class="project-detail-card">
        <button class="project-detail-close" type="button" data-close-project-detail aria-label="关闭项目详情" title="关闭项目详情">
          <i data-lucide="x"></i>
        </button>

        <aside class="project-detail-summary project-detail-summary-growth">
          <div class="project-detail-summary-top">
            <span class="project-detail-index">GROWTH / 04 PROJECTS</span>
            <p class="project-detail-eyebrow">用户拉新 · 转化闭环</p>
            <h2 id="growth-project-title">用户<br />增长</h2>
            <p class="project-detail-lead">
              从账号涨粉、活动注册到直播成交，展示我如何把流量组织成可执行、可复盘的转化路径。
            </p>
          </div>

          <div class="project-detail-facts">
            <dl>
              <div><dt>场景</dt><dd>内容矩阵 / 直播 / 活动拉新</dd></div>
              <div><dt>方法</dt><dd>人群匹配 / 路径设计 / 数据复盘</dd></div>
              <div><dt>结果</dt><dd>涨粉 / 注册 / 社群 / 成交</dd></div>
            </dl>
            <div class="project-detail-tags" aria-label="增长能力标签">
              <span>矩阵增长</span>
              <span>直播转化</span>
              <span>KOC 合作</span>
              <span>用户拉新</span>
            </div>
          </div>

          <div class="project-detail-directory-heading">
            <span>本页目录</span>
            <strong>4 个项目</strong>
          </div>
          <nav class="project-detail-projects" aria-label="用户增长项目目录">
            <button class="project-detail-overview-link" type="button" data-project-jump="overview">
              <span>00</span>
              <strong>板块概览<small>增长方法与范围</small></strong>
            </button>
            <button type="button" data-project-jump="matrix-growth">
              <span>01</span>
              <strong>小红书矩阵增长<small>内容测试与投流</small></strong>
            </button>
            <button type="button" data-project-jump="local-live">
              <span>02</span>
              <strong>抖音本地生活<small>直播与团购转化</small></strong>
            </button>
            <button type="button" data-project-jump="koc">
              <span>03</span>
              <strong>KOC 种草合作<small>达人筛选与发布</small></strong>
            </button>
            <button type="button" data-project-jump="user-acquisition">
              <span>04</span>
              <strong>线上线下拉新<small>注册与社群沉淀</small></strong>
            </button>
          </nav>

          <div class="project-detail-progress" aria-live="polite">
            <span>正在阅读</span>
            <strong data-detail-chapter>板块概览</strong>
            <div><i data-detail-progress></i></div>
          </div>
        </aside>

        <div class="project-detail-scroll" tabindex="0">
          <section class="project-detail-section project-detail-hero project-detail-hero-growth" data-detail-section="板块概览" data-detail-project="overview">
            <span class="project-detail-section-number">04</span>
            <p class="project-detail-kicker">GROWTH & CONVERSION · SELECTED WORK</p>
            <div class="portfolio-intro-layout">
              <div>
                <h3>增长不是单个数字，<br />而是一条连续路径</h3>
                <p>
                  从内容触达到用户行动，再到注册、入群、成交与复盘。四个项目分别对应账号增长、
                  直播转化、KOC 种草和活动拉新，体现不同场景下的增长组织能力。
                </p>
              </div>
              <div class="portfolio-scope-list" aria-label="用户增长能力范围">
                <article><span>01</span><strong>触达</strong><p>用内容、达人与活动找到目标人群。</p></article>
                <article><span>02</span><strong>转化</strong><p>设计注册、入群、团购和分享路径。</p></article>
                <article><span>03</span><strong>复盘</strong><p>依据互动、涨粉与成交数据持续调整。</p></article>
              </div>
            </div>
            <div class="project-result-strip project-result-strip-four">
              <div><strong>10,690</strong><span>矩阵累计涨粉</span></div>
              <div><strong>70,000+</strong><span>直播直接成交</span></div>
              <div><strong>40+</strong><span>KOC 合作建联</span></div>
              <div><strong>800+</strong><span>外滩大会注册</span></div>
            </div>
          </section>

          <section class="project-detail-section project-detail-growth-case" data-detail-section="小红书矩阵增长" data-detail-project="matrix-growth" data-chapter-marker="PART 01 / 04" data-chapter-tone="pink">
            <div class="project-detail-section-heading">
              <span>01 / MATRIX GROWTH</span>
              <h3>小红书矩阵<br />内容测试与增长</h3>
              <p>2026.03–2026.06 · 13 人团队 · 22 个账号</p>
            </div>
            <div class="project-section-intro">
              <p>
                通过多账号并行测试人设、选题与内容形式，集中管理发布进度和互动数据，
                筛选高潜笔记进行投流加热，并按阶段复盘不同方向的表现。
              </p>
              <strong>3 个月涨粉 10,690</strong>
            </div>
            <div class="case-media-grid case-media-grid-content">
              <figure class="case-media-item case-media-item-landscape">
                <img width="1899" height="841" decoding="async" srcset="./assets/xiaohongshu-matrix/web/management-overview.w480.webp 480w, ./assets/xiaohongshu-matrix/web/management-overview.w960.webp 960w, ./assets/xiaohongshu-matrix/web/management-overview.webp 1899w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/xiaohongshu-matrix/web/management-overview.w960.webp" alt="小红书矩阵成员与账号管理后台" />
                <figcaption>协作管理 · 成员、账号与发布进度</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-landscape">
                <img width="1898" height="819" decoding="async" srcset="./assets/xiaohongshu-matrix/web/performance-ranking.w480.webp 480w, ./assets/xiaohongshu-matrix/web/performance-ranking.w960.webp 960w, ./assets/xiaohongshu-matrix/web/performance-ranking.webp 1898w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/xiaohongshu-matrix/web/performance-ranking.w960.webp" alt="小红书矩阵内容表现排名后台" />
                <figcaption>数据筛选 · 互动表现与投流判断</figcaption>
              </figure>
            </div>
            <div class="project-metric-grid project-metric-grid-matrix" aria-label="小红书矩阵增长成果">
              <div><strong>3 个</strong><span>账号突破千粉</span></div>
              <div><strong>6 个</strong><span>账号突破 500 粉</span></div>
              <div><strong>44+</strong><span>每周稳定发布</span></div>
              <div><strong>1 万内</strong><span>投流成本</span></div>
            </div>
          </section>

          <section class="project-detail-section project-detail-growth-case" data-detail-section="抖音本地生活" data-detail-project="local-live" data-chapter-marker="PART 02 / 04" data-chapter-tone="blue">
            <div class="project-detail-section-heading">
              <span>02 / LOCAL LIVE COMMERCE</span>
              <h3>抖音本地生活<br />从 0 到 1 搭建</h3>
              <p>2025 · 酒店业务 · 直播运营 / 团购转化</p>
            </div>
            <div class="project-content-focus project-content-focus-skill">
              <small>CONVERSION LOOP</small>
              <h4>内容预热 → 直播承接 → 团购转化 → 数据复盘</h4>
              <p>
                负责直播策划与执行、团购商品上架、后台管理和数据复盘，
                并通过短视频及日常内容为直播引流，形成完整的本地生活转化链路。
              </p>
            </div>
            <div class="content-system-grid">
              <article><span>01</span><strong>业务搭建</strong><p>完成线上门店与团购商品配置。</p></article>
              <article><span>02</span><strong>内容预热</strong><p>以短视频和日常内容承接兴趣人群。</p></article>
              <article><span>03</span><strong>直播执行</strong><p>组织直播节奏、产品讲解与转化动作。</p></article>
              <article><span>04</span><strong>数据复盘</strong><p>依据成交与直播表现调整后续方案。</p></article>
            </div>
            <p class="project-single-result"><strong>70,000+</strong><span>3 个月直播直接成交额</span></p>
          </section>

          <section class="project-detail-section project-detail-growth-case" data-detail-section="KOC 种草合作" data-detail-project="koc" data-chapter-marker="PART 03 / 04" data-chapter-tone="green">
            <div class="project-detail-section-heading">
              <span>03 / KOC COLLABORATION</span>
              <h3>小红书 KOC<br />种草合作</h3>
              <p>商商查 · 达人筛选 / 建联沟通 / 内容审核</p>
            </div>
            <div class="project-section-intro">
              <p>
                主动挖掘并对接符合产品调性的 KOC，根据账号内容、受众与产品匹配度筛选合作对象，
                跟进报价、笔记审核、发布进度和数据统计。
              </p>
              <strong>40+ KOC 建联</strong>
            </div>
            <div class="project-case-grid">
              <article><span>01</span><strong>账号筛选</strong><p>判断账号调性、内容质量与目标人群匹配度。</p></article>
              <article><span>02</span><strong>合作推进</strong><p>完成建联、报价沟通、内容要求与发布时间确认。</p></article>
              <article><span>03</span><strong>审核复盘</strong><p>跟进笔记审核、发布效果与互动数据统计。</p></article>
            </div>
            <div class="project-result-strip">
              <div><strong>20+</strong><span>APP 体验笔记</span></div>
              <div><strong>1,000+</strong><span>点赞收藏合计</span></div>
              <div><strong>全流程</strong><span>筛选至数据统计</span></div>
            </div>
          </section>

          <section class="project-detail-section project-detail-growth-case" data-detail-section="线上线下用户拉新" data-detail-project="user-acquisition" data-chapter-marker="PART 04 / 04" data-chapter-tone="yellow">
            <div class="project-detail-section-heading">
              <span>04 / USER ACQUISITION</span>
              <h3>线上线下<br />用户拉新与沉淀</h3>
              <p>外滩大会 / 商商查 · 注册引导 / 权益激励 / 社群沉淀</p>
            </div>
            <div class="project-content-focus">
              <small>ACQUISITION PATH</small>
              <h4>讲解 → 注册 → 激励 → 分享 → 沉淀</h4>
              <p>
                在线下展台用礼品和内容工具推动用户完成注册与分享；在线上通过邀请新用户注册领取权益，
                配合多平台内容宣传、用户咨询与权益发放，降低参与门槛。
              </p>
            </div>
            <div class="case-media-grid case-media-grid-content">
              <figure class="case-media-item case-media-item-landscape">
                <img width="1000" height="1778" decoding="async" srcset="./assets/bund-conference/web/tap-experience.w480.webp 480w, ./assets/bund-conference/web/tap-experience.w960.webp 960w, ./assets/bund-conference/web/tap-experience.webp 1000w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/bund-conference/web/tap-experience.w960.webp" alt="上海外滩大会碰一碰产品体验现场" />
                <figcaption>线下转化 · 产品体验与注册引导</figcaption>
              </figure>
              <figure class="case-media-item case-media-item-landscape">
                <img width="1800" height="1046" decoding="async" srcset="./assets/bund-conference/web/xiaohongshu-search.w480.webp 480w, ./assets/bund-conference/web/xiaohongshu-search.w960.webp 960w, ./assets/bund-conference/web/xiaohongshu-search.webp 1800w" sizes="(max-width: 720px) 92vw, (max-width: 1200px) 60vw, 900px" loading="lazy" src="./assets/bund-conference/web/xiaohongshu-search.w960.webp" alt="上海外滩大会小红书内容传播结果" />
                <figcaption>内容外溢 · 社交分享与搜索沉淀</figcaption>
              </figure>
            </div>
            <div class="project-metric-grid" aria-label="用户拉新成果">
              <div><strong>800+</strong><span>产品注册</span></div>
              <div><strong>63</strong><span>公众号新增</span></div>
              <div><strong>近 100</strong><span>社群新增</span></div>
              <div><strong>61</strong><span>小红书笔记</span></div>
              <div><strong>3.5 万</strong><span>关联曝光</span></div>
            </div>
          </section>
        </div>
      </article>
    </div>
  `;
}

function renderAboutDetail() {
  return `
    <div class="project-detail-overlay" role="dialog" aria-modal="true" aria-labelledby="about-detail-title">
      <article class="project-detail-card">
        <button class="project-detail-close" type="button" data-close-project-detail aria-label="关闭关于我" title="关闭关于我">
          <i data-lucide="x"></i>
        </button>

        <aside class="project-detail-summary project-detail-summary-about">
          <div class="project-detail-summary-top">
            <span class="project-detail-index">PROFILE / 04 SECTIONS</span>
            <p class="project-detail-eyebrow">活动策划 · 活动运营</p>
            <h2 id="about-detail-title">关于<br />梁丽月</h2>
            <p class="project-detail-lead">
              3 年以上品牌内容、活动运营及项目协同经验，擅长把活动流程、内容传播和用户承接组织成可执行的完整路径。
            </p>
          </div>

          <div class="project-detail-facts">
            <dl>
              <div><dt>经验</dt><dd>3 年以上</dd></div>
              <div><dt>院校</dt><dd>防灾科技学院</dd></div>
              <div><dt>专业</dt><dd>网络与新媒体</dd></div>
              <div><dt>年龄</dt><dd>25 岁</dd></div>
            </dl>
            <div class="project-detail-tags" aria-label="个人能力标签">
              <span>活动策划</span>
              <span>现场执行</span>
              <span>内容运营</span>
              <span>项目协同</span>
            </div>
          </div>

          <div class="project-detail-directory-heading">
            <span>页面目录</span>
            <strong>个人档案</strong>
          </div>
          <nav class="project-detail-projects" aria-label="关于我页面目录">
            <button class="project-detail-overview-link" type="button" data-project-jump="profile">
              <span>00</span>
              <strong>个人概况<small>定位与经验</small></strong>
            </button>
            <button type="button" data-project-jump="experience">
              <span>01</span>
              <strong>工作经历<small>三段职业履历</small></strong>
            </button>
            <button type="button" data-project-jump="education">
              <span>02</span>
              <strong>教育背景<small>院校与校园经历</small></strong>
            </button>
            <button type="button" data-project-jump="contact">
              <span>03</span>
              <strong>联系与爱好<small>联系方式与个人兴趣</small></strong>
            </button>
          </nav>

          <div class="project-detail-progress" aria-live="polite">
            <span>当前阅读</span>
            <strong data-detail-chapter>个人概况</strong>
            <div><i data-detail-progress></i></div>
          </div>
        </aside>

        <div class="project-detail-scroll" tabindex="0">
          <section class="project-detail-section project-detail-hero project-detail-hero-about" data-detail-section="个人概况" data-detail-project="profile">
            <span class="project-detail-section-number">04</span>
            <p class="project-detail-kicker">PROFILE · EVENT PLANNING & OPERATIONS</p>
            <div class="about-profile-grid">
              <div class="about-profile-copy">
                <span>HELLO, I AM</span>
                <h3>梁丽月</h3>
                <p>
                  求职方向聚焦活动策划与活动运营，能够覆盖活动方案、流程设计、现场执行、内容传播、
                  用户承接和项目复盘，并以内容运营、用户增长及项目协同作为辅助能力。
                </p>
              </div>
              <dl class="about-profile-list">
                <div><dt>求职方向</dt><dd>活动策划 / 活动运营</dd></div>
                <div><dt>工作经验</dt><dd>3 年以上</dd></div>
                <div><dt>毕业院校</dt><dd>防灾科技学院</dd></div>
                <div><dt>学历专业</dt><dd>本科 · 网络与新媒体</dd></div>
                <div><dt>年龄</dt><dd>25 岁</dd></div>
              </dl>
            </div>
            <div class="about-stat-grid" aria-label="个人经历概览">
              <article><strong>3 年+</strong><span>相关工作经验</span></article>
              <article><strong>3 段</strong><span>正式工作经历</span></article>
              <article><strong>前 10%</strong><span>专业成绩排名</span></article>
              <article><strong>4 类</strong><span>核心能力覆盖</span></article>
            </div>
          </section>

          <section class="project-detail-section project-detail-about-section" data-detail-section="工作经历" data-detail-project="experience" data-chapter-marker="PART 01 / 03" data-chapter-tone="blue">
            <div class="project-detail-section-heading">
              <span>01 / EXPERIENCE</span>
              <h3>从内容运营到活动执行，<br />逐步形成完整项目能力</h3>
              <p>以下经历、任职时间和岗位名称均来自当前确认的简历事实底稿。</p>
            </div>
            <div class="about-timeline">
              <article>
                <time>2025.12 — 至今</time>
                <div>
                  <span>蚂蚁集团（外包）</span>
                  <h4>内容运营</h4>
                  <p>负责品牌账号内容运营、AI Skill 策划与效率工具建设，并参与上海外滩大会活动运营支持。</p>
                </div>
              </article>
              <article>
                <time>2024.08 — 2025.10</time>
                <div>
                  <span>浙江大光明眼镜有限公司</span>
                  <h4>新媒体策划</h4>
                  <p>从 0 到 1 搭建新媒体矩阵，参与酒店、亲子、赛事及品牌活动策划执行，并拓展本地生活直播业务。</p>
                </div>
              </article>
              <article>
                <time>2023.08 — 2024.07</time>
                <div>
                  <span>杭州商商查网络科技有限公司</span>
                  <h4>内容运营</h4>
                  <p>负责多平台内容运营、KOC 种草合作，以及线上线下用户拉新活动的策划与执行。</p>
                </div>
              </article>
            </div>
          </section>

          <section class="project-detail-section project-detail-about-section" data-detail-section="教育背景" data-detail-project="education" data-chapter-marker="PART 02 / 03" data-chapter-tone="green">
            <div class="project-detail-section-heading">
              <span>02 / EDUCATION</span>
              <h3>网络与新媒体专业，<br />把内容表达转化为实际项目能力</h3>
              <p>2019.09—2023.06 · 本科</p>
            </div>
            <div class="about-education-grid">
              <div class="about-education-main">
                <span>毕业院校</span>
                <h4>防灾科技学院</h4>
                <p>网络与新媒体 · 本科</p>
              </div>
              <dl>
                <div><dt>专业成绩</dt><dd>专业前 10%</dd></div>
                <div><dt>校园职务</dt><dd>校宣传部副部长</dd></div>
                <div><dt>校园荣誉</dt><dd>优秀学生干部</dd></div>
                <div><dt>主要经历</dt><dd>公众号内容编辑、审核与每周选题策划</dd></div>
              </dl>
            </div>
          </section>

          <section class="project-detail-section project-detail-about-section" data-detail-section="联系与爱好" data-detail-project="contact" data-chapter-marker="PART 03 / 03" data-chapter-tone="yellow">
            <div class="project-detail-section-heading">
              <span>03 / CONTACT & INTERESTS</span>
              <h3>联系我，<br />也认识工作之外的我</h3>
              <p>当前简历尚未提供以下具体内容，页面先保留位置，待你确认后再替换。</p>
            </div>
            <div class="about-contact-grid">

              <article>
                <span>EMAIL</span>
                <strong>邮箱</strong>
                <p>2839470280@qq.com</p>
              </article>

              <article class="about-contact-interests">
                <span>INTERESTS</span>
                <strong>兴趣爱好</strong>
                <p>羽毛球 · 摄影<br />在运动里保持节奏，在镜头里观察细节。</p>
              </article>
            </div>
          </section>
        </div>
      </article>
    </div>
  `;
}

function setupProjectDetailMotion(overlay, scroller) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const itemContainers = [
    ".project-result-strip",
    ".project-capability-row",
    ".project-bund-gallery",
    ".project-event-brief",
    ".project-mechanism-grid",
    ".project-event-flow",
    ".project-matrix-dashboards",
    ".project-matrix-workflow",
    ".project-matrix-accounts",
    ".project-metric-grid",
    ".portfolio-scope-list",
    ".project-mini-facts",
    ".case-media-grid",
    ".project-activity-role-grid",
    ".project-case-grid",
    ".content-system-grid",
    ".content-skill-grid",
    ".ai-case-gallery",
    ".project-platform-grid",
    ".shang-platform-results",
    ".about-stat-grid",
    ".about-timeline",
    ".about-education-grid",
    ".about-contact-grid",
  ].join(",");
  const targets = [];

  const registerTarget = (element, order = 0) => {
    if (!element || targets.includes(element)) {
      return;
    }
    element.dataset.motionReveal = "";
    element.style.setProperty("--motion-order", Math.min(order, 5));
    if (element.matches("figure")) {
      element.dataset.motionSide = order % 2 === 0 ? "left" : "right";
    }
    targets.push(element);
  };

  overlay.querySelectorAll("[data-detail-section]").forEach((section) => {
    let sectionOrder = 0;
    [...section.children].forEach((child) => {
      if (child.matches(itemContainers)) {
        [...child.children].forEach((item, index) => registerTarget(item, index));
        return;
      }
      registerTarget(child, sectionOrder);
      sectionOrder += 1;
    });
  });

  scroller.classList.add("is-motion-ready");

  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    targets.forEach((target) => {
      target.classList.add("is-visible", "is-motion-settled");
    });
    return null;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        const target = entry.target;
        const order = Number(target.style.getPropertyValue("--motion-order")) || 0;
        target.classList.add("is-visible");
        window.setTimeout(
          () => target.classList.add("is-motion-settled"),
          460 + order * 42,
        );
        observer.unobserve(target);
      });
    },
    {
      root: scroller,
      threshold: 0.12,
      rootMargin: "0px 0px -8% 0px",
    },
  );

  targets.forEach((target) => observer.observe(target));
  return observer;
}

function openPortfolioProjectDetail(pageId = "page-featured") {
  if (projectDetailOpen) {
    return;
  }
  const detailRenderers = {
    "page-featured": renderFeaturedProjectDetail,
    "page-events": renderActivityProjectDetail,
    "page-content": renderContentProjectDetail,
    "page-about": renderAboutDetail,
  };
  const renderDetail = detailRenderers[pageId];
  if (!renderDetail) {
    return;
  }
  if (IS_PUBLISHED && !syncingPublicRoute && location.hash !== `#${pageId.slice(5)}`) {
    history.pushState(null, "", `#${pageId.slice(5)}`);
  }
  document.body.insertAdjacentHTML("beforeend", renderDetail());
  const overlay = document.querySelector(".project-detail-overlay");
  const scroller = overlay.querySelector(".project-detail-scroll");
  const backButton = overlay.querySelector("[data-close-project-detail]");
  backButton.classList.add("portfolio-back-button");
  backButton.innerHTML = '<span class="portfolio-back-arrow" aria-hidden="true">←</span><span>返回首页</span>';
  backButton.setAttribute("aria-label", "返回首页");
  backButton.title = "返回首页（Esc）";
  const chapter = overlay.querySelector("[data-detail-chapter]");
  const progress = overlay.querySelector("[data-detail-progress]");
  const sections = [...overlay.querySelectorAll("[data-detail-section]")];
  const projectButtons = [...overlay.querySelectorAll("[data-project-jump]")];

  projectDetailOpen = true;
  document.body.classList.add("has-project-detail");
  if (["page-featured", "page-events", "page-content"].includes(pageId)) {
    setupCaseReader(overlay, pageId);
    renderIcons(overlay);
    requestAnimationFrame(() => overlay.classList.add("is-open"));
    overlay.querySelector("[data-close-project-detail]").addEventListener("click", closeProjectDetail);
    scroller.focus({ preventScroll: true });
    return;
  }
  renderIcons(overlay);
  overlay.projectDetailMotionObserver = setupProjectDetailMotion(overlay, scroller);
  setupPortfolioImageMotion(overlay, scroller);
  overlay.cleanupPlayfulMotion = setupPlayfulText(overlay, scroller);
  requestAnimationFrame(() => overlay.classList.add("is-open"));

  const updateReadingState = () => {
    const scrollRange = scroller.scrollHeight - scroller.clientHeight;
    const ratio = scrollRange > 0 ? scroller.scrollTop / scrollRange : 0;
    progress.style.transform = `scaleX(${Math.max(0.04, ratio)})`;
    const readingLine = scroller.scrollTop + scroller.clientHeight * 0.32;
    let activeSection = sections[0];
    for (const section of sections) {
      if (section.offsetTop <= readingLine) {
        activeSection = section;
      }
    }
    chapter.textContent = activeSection.dataset.detailSection;
    const activeProject = activeSection.dataset.detailProject;
    projectButtons.forEach((button) => {
      const isActive = button.dataset.projectJump === activeProject;
      button.classList.toggle("is-active", isActive);
      if (isActive) {
        button.setAttribute("aria-current", "location");
      } else {
        button.removeAttribute("aria-current");
      }
    });
  };

  overlay
    .querySelector("[data-close-project-detail]")
    .addEventListener("click", closeProjectDetail);
  overlay.addEventListener("click", (event) => {
    const button = event.target.closest("[data-project-jump]");
    if (!button || !overlay.contains(button)) {
      return;
    }
    const target = overlay.querySelector(
      `[data-detail-project="${button.dataset.projectJump}"]`,
    );
    if (!target) {
      return;
    }
    event.preventDefault();
    scroller.scrollTo({
      top: Math.max(0, target.offsetTop - 8),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  });
  scroller.addEventListener("scroll", updateReadingState, { passive: true });
  updateReadingState();
  scroller.focus({ preventScroll: true });
}

function closeProjectDetail() {
  const overlay = document.querySelector(".project-detail-overlay");
  if (!overlay) {
    projectDetailOpen = false;
    document.body.classList.remove("has-project-detail");
    return;
  }
  overlay.projectDetailMotionObserver?.disconnect();
  overlay.cleanupImageMotion?.();
  overlay.cleanupPlayfulMotion?.();
  overlay.classList.remove("is-open");
  overlay.classList.add("is-closing");
  projectDetailOpen = false;
  document.body.classList.remove("has-project-detail");
  setTimeout(() => overlay.remove(), 260);
  if (IS_PUBLISHED && !syncingPublicRoute) history.pushState(null, "", "#home");
}

function closePreview() {
  if (IS_PUBLISHED) return;
  document.querySelector(".preview-overlay")?.cleanupPlayfulMotion?.();
  document.querySelector(".preview-overlay")?.remove();
  previewOpen = false;
}

function getCanvasPoint(event) {
  const canvas = document.querySelector(".canvas");
  const rect = canvas.getBoundingClientRect();
  const page = getActivePage();
  return {
    x: ((event.clientX - rect.left) / rect.width) * page.width,
    y: ((event.clientY - rect.top) / rect.height) * page.height,
  };
}

function startElementInteraction(
  event,
  elementId,
  mode,
  { suppressHomeNavigation = false } = {},
) {
  finishHomeIntroOnCanvas();
  const element = getActivePage().elements.find((item) => item.id === elementId);
  if (!element || element.locked) {
    return;
  }
  event.preventDefault();
  const homeFocusPageId =
    mode === "move" && getActivePage().id === TEMPLATE_HOME_ID
      ? HOME_FOCUS_PAGE_BY_ELEMENT[elementId] || ""
      : "";
  if (!homeFocusPageId) {
    snapshot();
  }
  selectedElementId = elementId;
  const point = getCanvasPoint(event);
  interaction = {
    pointerId: event.pointerId,
    elementId,
    mode,
    startPoint: point,
    startElement: clone(element),
    center: {
      x: element.x + element.width / 2,
      y: element.y + element.height / 2,
    },
    homeFocusPageId,
    startClientPoint: { x: event.clientX, y: event.clientY },
    didMove: false,
    snapshotTaken: !homeFocusPageId,
    suppressHomeNavigation,
  };
  event.currentTarget.setPointerCapture?.(event.pointerId);
  renderCanvas();
  renderLayers();
}

function moveInteraction(event) {
  if (!interaction || interaction.pointerId !== event.pointerId) {
    return;
  }
  const page = getActivePage();
  const element = page.elements.find(
    (item) => item.id === interaction.elementId,
  );
  if (!element) {
    return;
  }
  const point = getCanvasPoint(event);
  const start = interaction.startElement;

  if (interaction.mode === "move") {
    if (interaction.homeFocusPageId && !interaction.didMove) {
      const clientDistance = Math.hypot(
        event.clientX - interaction.startClientPoint.x,
        event.clientY - interaction.startClientPoint.y,
      );
      if (clientDistance <= HOME_OBJECT_CLICK_MOVE_THRESHOLD_PX) {
        return;
      }
      interaction.didMove = true;
      snapshot();
      interaction.snapshotTaken = true;
    }
    element.x = Math.min(
      page.width - element.width,
      Math.max(0, start.x + point.x - interaction.startPoint.x),
    );
    element.y = Math.min(
      page.height - element.height,
      Math.max(0, start.y + point.y - interaction.startPoint.y),
    );
  }

  if (interaction.mode === "resize") {
    const startDistance = Math.hypot(
      interaction.startPoint.x - interaction.center.x,
      interaction.startPoint.y - interaction.center.y,
    );
    const nextDistance = Math.hypot(
      point.x - interaction.center.x,
      point.y - interaction.center.y,
    );
    const scale = Math.max(0.08, nextDistance / Math.max(1, startDistance));
    const nextWidth = Math.max(24, start.width * scale);
    const nextHeight = Math.max(24, start.height * scale);
    element.width = nextWidth;
    element.height = nextHeight;
    element.x = interaction.center.x - nextWidth / 2;
    element.y = interaction.center.y - nextHeight / 2;
  }

  if (interaction.mode === "rotate") {
    const startAngle = Math.atan2(
      interaction.startPoint.y - interaction.center.y,
      interaction.startPoint.x - interaction.center.x,
    );
    const angle = Math.atan2(
      point.y - interaction.center.y,
      point.x - interaction.center.x,
    );
    element.rotation =
      start.rotation + ((angle - startAngle) * 180) / Math.PI;
  }

  renderCanvas();
}

function endInteraction(event) {
  if (!interaction || interaction.pointerId !== event.pointerId) {
    return;
  }
  const completedInteraction = interaction;
  interaction = null;
  if (completedInteraction.snapshotTaken) {
    touchProject();
  }
  renderLayers();
  if (
    event.type === "pointerup" &&
    completedInteraction.homeFocusPageId &&
    !completedInteraction.didMove &&
    !completedInteraction.suppressHomeNavigation
  ) {
    const frame = document.querySelector(".canvas.home-intro-frame");
    if (frame) {
      triggerHomeTarget(frame, completedInteraction.homeFocusPageId, {
        onNavigate: (pageId) => navigateFromHomeCanvas(frame, pageId),
        pointerType: event.pointerType,
      });
    }
  }
}

function reorderLayer(draggedId, targetId) {
  if (!draggedId || !targetId || draggedId === targetId) {
    return;
  }
  const page = getActivePage();
  const draggedIndex = page.elements.findIndex(
    (element) => element.id === draggedId,
  );
  const targetIndex = page.elements.findIndex(
    (element) => element.id === targetId,
  );
  if (draggedIndex === -1 || targetIndex === -1) {
    return;
  }
  snapshot();
  const [dragged] = page.elements.splice(draggedIndex, 1);
  page.elements.splice(targetIndex, 0, dragged);
  touchProject();
  renderCanvas();
  renderLayers();
}

function toggleLayerProperty(elementId, property) {
  const element = getActivePage().elements.find((item) => item.id === elementId);
  if (!element) {
    return;
  }
  snapshot();
  element[property] = !element[property];
  if (property === "hidden" && element.hidden) {
    selectedElementId = null;
  }
  touchProject();
  renderCanvas();
  renderLayers();
}

function toggleMobilePanel(panelName) {
  const panel = document.querySelector(`.${panelName}-panel`);
  const other = document.querySelector(
    panelName === "assets" ? ".layers-panel" : ".assets-panel",
  );
  other.classList.remove("is-open");
  panel.classList.toggle("is-open");
}

function handleAction(action) {
  const actions = {
    "new-page": createPage,
    "rename-page": renamePage,
    "delete-page": deletePage,
    undo,
    preview: renderPreview,
    "replay-home-intro": playHomeIntroOnCanvas,
    "export-project": exportProject,
    "import-project": () => document.querySelector("#project-import").click(),
    "upload-assets": () => document.querySelector("#asset-upload").click(),
    "delete-element": deleteSelectedElement,
    "toggle-assets": () => toggleMobilePanel("assets"),
    "toggle-layers": () => toggleMobilePanel("layers"),
  };
  actions[action]?.();
}

function bindEvents() {
  document.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
      handleAction(actionButton.dataset.action);
      return;
    }

    const pageTab = event.target.closest("[data-page-id]");
    if (pageTab) {
      switchPage(pageTab.dataset.pageId);
      return;
    }

    const assetCard = event.target.closest("[data-asset-id]");
    if (assetCard) {
      addAssetToCanvas(assetCard.dataset.assetId);
      return;
    }

    const layerAction = event.target.closest("[data-layer-action]");
    if (layerAction) {
      const row = layerAction.closest("[data-layer-id]");
      toggleLayerProperty(
        row.dataset.layerId,
        layerAction.dataset.layerAction === "visibility" ? "hidden" : "locked",
      );
      return;
    }

    const layerRow = event.target.closest("[data-layer-id]");
    if (layerRow) {
      selectedElementId = layerRow.dataset.layerId;
      renderCanvas();
      renderLayers();
      return;
    }

    if (event.target.classList.contains("canvas")) {
      selectedElementId = null;
      renderCanvas();
      renderLayers();
    }
  });

  document.addEventListener("pointerdown", (event) => {
    const interruptedHomeIntro =
      homeIntroPlaying &&
      Boolean(event.target.closest(".canvas.home-intro-frame"));
    if (interruptedHomeIntro) {
      finishHomeIntroOnCanvas();
    }
    if (event.target.closest("[data-focus-page-id]")) {
      return;
    }
    const canvasElement = event.target.closest("[data-element-id]");
    if (!canvasElement) {
      return;
    }
    const handle = event.target.closest("[data-handle]");
    const mode = handle?.dataset.handle || "move";
    startElementInteraction(event, canvasElement.dataset.elementId, mode, {
      suppressHomeNavigation: interruptedHomeIntro,
    });
  });
  document.addEventListener("pointermove", moveInteraction);
  document.addEventListener("pointerup", endInteraction);
  document.addEventListener("pointercancel", endInteraction);

  document.addEventListener("dragstart", (event) => {
    const row = event.target.closest("[data-layer-id]");
    if (!row) {
      return;
    }
    draggedLayerId = row.dataset.layerId;
    row.classList.add("is-dragging");
    event.dataTransfer.effectAllowed = "move";
  });

  document.addEventListener("dragover", (event) => {
    if (event.target.closest("[data-layer-id]")) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
    }
  });

  document.addEventListener("drop", (event) => {
    const row = event.target.closest("[data-layer-id]");
    if (!row) {
      return;
    }
    event.preventDefault();
    reorderLayer(draggedLayerId, row.dataset.layerId);
    draggedLayerId = null;
  });

  document.addEventListener("dragend", () => {
    draggedLayerId = null;
    document
      .querySelectorAll(".layer-row.is-dragging")
      .forEach((row) => row.classList.remove("is-dragging"));
  });

  document.querySelector("#asset-upload").addEventListener("change", (event) => {
    uploadAssets(event.target.files);
    event.target.value = "";
  });
  document
    .querySelector("#project-import")
    .addEventListener("change", (event) => {
      const [file] = event.target.files;
      if (file) {
        importProject(file);
      }
      event.target.value = "";
    });

  document.addEventListener("keydown", (event) => {
    const isTyping =
      event.target instanceof Element &&
      (event.target.matches("input, textarea") ||
        event.target.isContentEditable);
    if (isTyping) {
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undo();
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteSelectedElement();
    }
    if (event.key === "Escape") {
      if (projectDetailOpen) {
        closeProjectDetail();
      } else if (previewOpen) {
        closePreview();
      } else if (activeModal) {
        closeModal();
      } else {
        selectedElementId = null;
        renderCanvas();
        renderLayers();
      }
    }
  });

  channel?.addEventListener("message", async (event) => {
    const remote = event.data;
    if (
      remote.updatedAt > project.updatedAt ||
      (remote.updatedAt === project.updatedAt &&
        remote.revision > project.revision)
    ) {
      const latest = await loadProject();
      if (latest && latest.updatedAt >= project.updatedAt) {
        project = normalizeProject(latest);
        selectedElementId = null;
        undoStack = [];
        renderAll();
        showToast("已同步另一窗口的最新修改");
      }
    }
  });

  window.addEventListener("storage", async (event) => {
    if (event.key !== "liang-liyue-layout-editor-sync") {
      return;
    }
    const latest = await loadProject();
    if (latest && latest.updatedAt > project.updatedAt) {
      project = normalizeProject(latest);
      selectedElementId = null;
      undoStack = [];
      renderAll();
      showToast("已同步另一窗口的最新修改");
    }
  });
}

async function initialize() {
  renderShell();
  project = createInitialProject();
  renderAll();
  bindEvents();

  const saved = await Promise.race([
    loadProject(),
    new Promise((resolve) => setTimeout(() => resolve(null), 1200)),
  ]);
  if (saved) {
    const needsUpgrade = (Number(saved.version) || 1) < PROJECT_VERSION;
    project = normalizeProject(saved);
    renderAll();
    if (needsUpgrade) {
      touchProject();
    }
  } else {
    saveProject(project).catch(() => {
      showToast("本地存储暂不可用，建议及时导出项目备份");
    });
  }
  requestAnimationFrame(playHomeIntroOnCanvas);
}

async function initializePublished() {
  document.body.classList.add("portfolio-public");
  app.replaceChildren();
  const embeddedHome = document.getElementById("portfolio-home-data");
  let snapshot;
  if (embeddedHome) {
    snapshot = JSON.parse(embeddedHome.textContent);
    embeddedHome.remove();
  } else {
    const response = await fetch(`${import.meta.env.BASE_URL}home-snapshot.json?v=0e2ae82885c6`, { cache: "no-cache" });
    if (!response.ok) throw new Error("首页资料加载失败，请刷新页面");
    snapshot = await response.json();
  }
  if (snapshot.format !== "portfolio-home-snapshot" || !snapshot.home || !Array.isArray(snapshot.assets)) {
    throw new Error("首页资料格式不正确");
  }
  project = {
    assets: snapshot.assets,
    activePageId: TEMPLATE_HOME_ID,
    pages: [snapshot.home, ...createPortfolioPages().filter((page) => page.id !== TEMPLATE_HOME_ID)],
  };
  renderPreview();
  const home = document.querySelector(".preview-overlay");
  home.setAttribute("role", "main");
  home.setAttribute("aria-label", "梁丽月作品集首页");
  home.querySelector("[data-close-preview]")?.remove();
  setupPublishedImageWarmup(home);
  setupPublishedHomeImageUpgrades(home);
  const syncRoute = () => {
    syncingPublicRoute = true;
    try {
      if (projectDetailOpen) closeProjectDetail();
      document.querySelectorAll(".project-detail-overlay.is-closing").forEach((overlay) => overlay.remove());
      const requested = `page-${location.hash.slice(1)}`;
      if (PORTFOLIO_DETAIL_PAGE_IDS.has(requested)) openPortfolioProjectDetail(requested);
    } finally {
      syncingPublicRoute = false;
    }
  };
  window.addEventListener("popstate", syncRoute);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && projectDetailOpen) closeProjectDetail();
  });
  syncRoute();
}

function setupPublishedHomeImageUpgrades(home) {
  if (navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType || "")) return;
  const queue = project.assets.filter((asset) => asset.upgradeSrc);
  const worker = async () => {
    while (queue.length) {
      const asset = queue.shift();
      const element = project.pages[0].elements.find((item) => item.assetId === asset.id);
      const img = home.querySelector(`[data-home-element-id="${element.id}"] img`);
      if (!img) continue;
      const next = new Image();
      next.fetchPriority = "low";
      next.decoding = "async";
      next.sizes = asset.sizes;
      next.srcset = asset.upgradeSrcSet;
      next.src = asset.upgradeSrc;
      try {
        await next.decode();
        // Keep the complete inline image visible until the sharper version is ready.
        img.sizes = asset.sizes;
        img.srcset = asset.upgradeSrcSet;
        img.src = asset.upgradeSrc;
      } catch { /* The embedded preview remains usable on a failed connection. */ }
    }
  };
  setTimeout(() => {
    if ("requestIdleCallback" in window) requestIdleCallback(() => { worker(); worker(); }, { timeout: 2000 });
    else { worker(); worker(); }
  }, 750);
}

function setupPublishedImageWarmup(home) {
  const embeddedHints = document.getElementById("portfolio-image-hints");
  if (!embeddedHints || navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType || "")) return;
  const hints = JSON.parse(embeddedHints.textContent);
  embeddedHints.remove();
  const warmed = new Set();
  const pending = new Set();
  let hoverTimer;
  const prepare = (id) => {
    if (!hints[id] || warmed.has(id)) return;
    warmed.add(id);
    hints[id].forEach((hint) => {
      const image = new Image();
      image.decoding = "async";
      image.fetchPriority = "low";
      image.sizes = hint.sizes;
      image.srcset = hint.srcSet;
      image.src = hint.src;
      pending.add(image);
      image.decode().catch(() => {}).finally(() => pending.delete(image));
    });
  };
  const targetId = (event) => {
    const target = event.target.closest?.("[data-preview-page-id], [data-focus-object-page-id]");
    return target?.dataset.previewPageId || target?.dataset.focusObjectPageId;
  };
  home.addEventListener("pointerover", (event) => {
    clearTimeout(hoverTimer);
    const id = targetId(event);
    if (id) hoverTimer = setTimeout(() => prepare(id), 100);
  });
  home.addEventListener("focusin", (event) => prepare(targetId(event)));
  home.addEventListener("pointerdown", (event) => prepare(targetId(event)), { passive: true });
}

(IS_PUBLISHED ? initializePublished() : initialize()).catch((error) => {
  app.innerHTML = `
    <div class="empty-state">
      ${IS_PUBLISHED ? "作品集加载失败" : "编辑器启动失败"}：${escapeHtml(error.message || String(error))}
    </div>
  `;
  console.error(error);
});
