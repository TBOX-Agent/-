// Recompose the original evidence nodes; keep picture sources and links intact.
function paragraph(html, className = "case-story-paragraph") {
  const p = document.createElement("p");
  p.className = className;
  p.innerHTML = html;
  return p;
}

function media(figures, className = "") {
  const group = document.createElement("div");
  group.className = `case-story-media case-evidence-media ${className}`;
  group.append(...figures);
  return group;
}

function row(figures, paragraphs, className = "") {
  const group = document.createElement("div");
  group.className = "case-story-row";
  const copy = document.createElement("div");
  copy.className = "case-story-copy";
  paragraphs.forEach((text) => copy.append(paragraph(text)));
  group.append(media(figures, className), copy);
  return group;
}

function compose(section, intro, cover, rows) {
  const heading = section.querySelector(".project-detail-section-heading");
  section.classList.add("case-narrative-source", "case-photo-story");
  section.replaceChildren(...[heading, cover, paragraph(intro, "case-narrative"), ...rows].filter(Boolean));
}

export function prepareNarrativeCases(overlay, pageId) {
  if (pageId === "page-featured") {
    const section = overlay.querySelector('[data-detail-project="matrix"]');
    const dashboards = [...section.querySelectorAll(".project-matrix-dashboards figure")];
    const accounts = [...section.querySelectorAll(".project-matrix-accounts figure")];
    const accountProfiles = {
      "account-history.webp": { id: "6534f9f3000000000d007dbb", name: "等等啊等啊等" },
      "account-ai-tools.webp": { id: "69800d04000000001903384b", name: "AI提示词收藏夹" },
      "account-travel.webp": { id: "5c2b569a0000000006024a9a", name: "小新到处跑" },
      "account-food.webp": { id: "5e6c831800000000010067fe", name: "吃啥就画啥" },
      "account-character.webp": { id: "648b16f10000000025036eae", name: "摸鱼画手芙小二" },
      "account-game.webp": { id: "5f1af3d6000000000100a6a5", name: "方舟庄园主" },
    };
    accounts.forEach((figure) => {
      const filename = figure.querySelector("img").getAttribute("src").split("/").pop()
        .replace(/\.w\d+(?=\.webp$)/, "");
      const profile = accountProfiles[filename];
      if (!profile) return;
      const link = document.createElement("a");
      link.className = "case-account-profile-link";
      link.href = `https://www.xiaohongshu.com/user/profile/${profile.id}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.innerHTML = '<span>查看小红书主页</span><span class="case-account-profile-arrow" aria-hidden="true">↗</span>';
      link.setAttribute("aria-label", `查看${profile.name}的小红书主页`);
      figure.querySelector("figcaption").append(link);
    });
    const evidenceNote = section.querySelector(".project-matrix-data-note");
    const examples = document.createElement("div");
    examples.className = "case-example-group";
    examples.append(
      paragraph('围绕餐饮美食、人物设定、游戏与 AIGC、旅行插画、历史科普和 AI 工具等方向开展测试，根据账号定位策划专属内容 Skill，并结合互动数据筛选潜力笔记进行投流。项目运营三个月累计涨粉 <strong>超 1.5 万</strong>，产出数十篇千赞笔记及多篇万赞爆款内容，总曝光量达 <strong>百万级</strong>；投流 ROI 表现优异，投流成本控制在 <strong>1 万元以内</strong>，定期完成数据复盘并持续优化内容策略，形成可复制的账号运营方法论。'),
      media(accounts, "case-evidence-examples"),
    );
    compose(section,
      '为扩大产品曝光、测试不同人设与内容方向，我统筹 <strong>13 名成员、22 个账号</strong>的小红书矩阵运营，负责内容方向、发布进度、质量审核、投流筛选及阶段复盘，并通过内容 Skill 与管理工具支持多人、多账号协作。',
      dashboards[0],
      [row([dashboards[1]], ['我使用 <strong>WeaveFox</strong>搭建矩阵管理系统，集中管理成员投稿、账号归属、内容链接、笔记流量及投流申请情况。通过“账号定位—Skill 辅助生产—内容审核—数据筛选—投流复盘”的流程，将内容生产、质量检查与投放决策串联起来。']), evidenceNote, examples],
    );
  }

  if (pageId !== "page-content") return;

  const brand = overlay.querySelector('[data-detail-project="ant-content"]');
  const channels = [...brand.querySelectorAll(".ant-channel-gallery figure")];
  compose(brand,
    '我独立运营蚂蚁百宝箱微信公众号与小红书品牌账号，负责选题策划、编辑排版、发布和日常维护。围绕用户高频需求与节日热点，将产品能力转化为易理解、可使用的内容，并配合外滩大会等活动进行预热与传播，微信公众号粉丝达到 <strong>10,850</strong>。',
    channels[0],
    [row(channels.slice(1), ['小红书内容围绕产品使用场景展开，结合平台形式呈现工具体验与应用方法；动漫垂类账号则展示面向特定兴趣人群的内容。公众号承担更完整的功能介绍与活动信息，两类渠道共同支持品牌日常更新和活动传播。点击账号图片可访问原账号或文章。'], "case-evidence-accounts")],
  );

  const ai = overlay.querySelector('[data-detail-project="ai-skill"]');
  const aiFigures = [...ai.querySelectorAll(".ai-case-gallery article")].map((article) => {
    const figure = document.createElement("figure");
    const caption = document.createElement("figcaption");
    caption.textContent = article.querySelector("strong").textContent;
    figure.append(article.querySelector("a"), caption);
    return figure;
  });
  compose(ai,
    '我将 AI 工具用于真实的内容与设计工作，独立策划、测试并上架 <strong>50+ AI Skill</strong>。在公众号排版中，由 AI 完成基础排版，再由人工核对品牌规范与发布细节，将单篇排版时间从约 <strong>3 小时缩短至 30 分钟</strong>；工具承担重复制作，我负责判断、检查与优化。',
    aiFigures[0],
    [row([aiFigures[1]], ['在小红书内容生产中，根据选题和核心信息，使用 AI 辅助生成笔记文案与配图初稿，再结合账号定位与发布要求进行人工调整，将选题、文案和视觉制作衔接起来。点击案例图可查看完整原图。']),
      row([aiFigures[2]], ['在周边设计中，先使用 AI 完成初稿，再通过 Lovart 将位图转为更平滑的矢量图，并独立完成设计与交付。人工设计时间由约 <strong>1.5 天缩短至 0.5 天</strong>，设计效率提升 <strong>60%+</strong>。'])],
  );

  // Introduce the company once, then show the work and the tools used to do it.
  brand.classList.add("case-company-overview");
  brand.querySelector(".project-detail-section-heading").append(paragraph(
    '在蚂蚁集团（外包）的内容运营工作中，我负责蚂蚁百宝箱公众号与小红书品牌账号的内容策划、编辑发布和日常维护，并将 AI 工具用于公众号排版、小红书图文及周边设计，在人工审核与调整的基础上提高制作效率。以下依次展示品牌账号运营和 AI 提效案例，说明我如何完成内容传播，并优化制作过程。',
    "case-company-lead",
  ));
  const brandNarrative = brand.querySelector(":scope > .case-narrative");
  brandNarrative.className = "case-story-paragraph";
  const brandRow = row([channels[0]], []);
  brandRow.querySelector(".case-story-copy").append(brandNarrative);
  brand.insertBefore(brandRow, brand.querySelector(":scope > .case-story-row"));

  const aiTitle = document.createElement("h4");
  aiTitle.textContent = ai.querySelector("h3").textContent;
  const aiLabel = document.createElement("span");
  aiLabel.textContent = "工作方法 / AI 辅助内容制作与提效";
  const aiCopy = document.createElement("div");
  aiCopy.className = "case-chapter-copy";
  aiCopy.append(aiLabel, aiTitle, ai.querySelector(":scope > .case-narrative"));
  const aiVisual = document.createElement("div");
  aiVisual.className = "case-chapter-visual";
  aiVisual.append(ai.querySelector(":scope > figure"));
  const aiIntro = document.createElement("div");
  aiIntro.className = "case-chapter-intro";
  aiIntro.append(aiCopy, aiVisual);
  const aiChapter = document.createElement("article");
  aiChapter.className = "case-company-chapter case-ai-chapter";
  aiChapter.dataset.companyChapter = "ai-skill";
  aiChapter.append(aiIntro, ...ai.querySelectorAll(":scope > .case-story-row"));
  brand.append(aiChapter);
  ai.remove();

  const hotel = overlay.querySelector('[data-detail-project="hotel-content"]');
  const hotelFigures = [...hotel.querySelectorAll("figure")];
  const hotelAccountGroup = media(hotelFigures.slice(0, 3), "case-evidence-accounts case-evidence-hotel-accounts");
  const hotelAccountRow = document.createElement("div");
  hotelAccountRow.className = "case-story-row case-hotel-account-row";
  const hotelAccountCopy = document.createElement("div");
  hotelAccountCopy.className = "case-story-copy";
  compose(hotel,
    '我从 0 到 1 搭建酒店、度假村与马会账号，围绕住宿体验、餐饮活动、周边游与马术内容建立栏目，并独立完成选题、文案、拍摄、剪辑和发布。',
    null,
    [hotelAccountRow,
      row(hotelFigures.slice(4), ['公众号内容结合产品上线、节气主题与品牌活动展开，将信息整理为可阅读、可传播的图文。图示为酒店小程序上线与春日主题文章，呈现从内容策划到编辑发布的实际作品。'], "case-evidence-articles")],
  );
  const hotelIntro = hotel.querySelector(":scope > .case-narrative");
  hotelIntro?.remove();
  hotelAccountCopy.append(hotelIntro || paragraph('我从 0 到 1 搭建祺悦酒店及杭州马会俱乐部的新媒体矩阵，独立完成抖音、微信公众号、小红书和视频号的选题策划、文案撰写、拍摄剪辑与发布，累计精准增粉 <strong>3,000+</strong>，为活动宣传和品牌曝光提供内容支持。'));
  hotelAccountRow.append(hotelAccountCopy, hotelAccountGroup);
  hotel.classList.add("case-hotel-narrative");
  hotel.querySelector(".project-detail-section-heading").append(paragraph(
    '在浙江大光明眼镜有限公司任职期间，我负责祺悦酒店及杭州马会俱乐部的新媒体运营，从账号矩阵搭建、图文与短视频内容制作，到酒店本地生活直播与团购运营，将品牌和活动传播延伸至消费转化。以下依次展示账号矩阵、公众号作品和本地生活直播，呈现从内容传播到交易转化的工作过程。',
    "case-company-lead",
  ));

  // Keep both parts of the Daguangming experience on one continuous page.
  const live = overlay.querySelector('[data-detail-project="local-live"]');
  const liveHeading = live.querySelector(".project-detail-section-heading");
  const liveTitle = document.createElement("h4");
  liveTitle.textContent = liveHeading.querySelector("h3").textContent;
  const liveCopy = document.createElement("div");
  liveCopy.className = "case-chapter-copy";
  const liveLabel = document.createElement("span");
  liveLabel.textContent = "本地生活运营 / 直播与团购转化";
  liveCopy.append(liveLabel, liveTitle, live.querySelector(":scope > .case-narrative"));
  const liveVisual = document.createElement("div");
  liveVisual.className = "case-chapter-visual";
  liveVisual.append(live.querySelector(":scope > figure"));
  const liveIntro = document.createElement("div");
  liveIntro.className = "case-chapter-intro";
  liveIntro.append(liveCopy, liveVisual);
  const liveChapter = document.createElement("article");
  liveChapter.className = "case-company-chapter case-local-life";
  liveChapter.dataset.companyChapter = "local-live";
  liveChapter.append(liveIntro, live.querySelector(".case-local-life-evidence"));
  hotel.append(liveChapter);
  live.remove();

  const shang = overlay.querySelector('[data-detail-project="shang-content"]');
  const shangFigures = [...shang.querySelectorAll("figure")];
  const platformDetails = [...shang.querySelectorAll(".shang-platform-results article")].map((article) => {
    const p = document.createElement("p");
    p.className = "case-story-paragraph case-platform-paragraph";
    const name = article.querySelector(".shang-platform-label span").textContent;
    const total = article.querySelector(":scope > strong").textContent;
    const metrics = [...article.querySelectorAll("dl div")].map((item) => `${item.querySelector("dt").textContent} ${item.querySelector("dd").textContent}`).join("，");
    p.append(article.querySelector(".shang-platform-label img"), document.createTextNode(`${name}总曝光量${total}，${metrics}。`));
    return p;
  });
  const performance = document.createElement("div");
  performance.className = "case-platform-copy";
  performance.append(...platformDetails);
  const dashboardRow = row(shangFigures.slice(2), [], "case-evidence-dashboards");
  dashboardRow.lastElementChild.append(performance);
  compose(shang,
    '我负责商商查多平台内容的选题策划、创意图文和短视频生产，参与公众号、小红书、抖音、搜狐号、百家号等账号的搭建与维护。围绕行业资讯、产品功能和热点话题，将信息改写为适合不同平台的内容，同时处理用户咨询与反馈，并维护官网内容。',
    shangFigures[0],
    [row([shangFigures[1]], ['任职期间，独立运营的抖音账号粉丝增长至 <strong>2,000</strong>、累计获赞 <strong>3.5 万</strong>；小红书账号粉丝增长至 <strong>600</strong>、累计获赞 <strong>1.5 万</strong>；百家号累计阅读量达到 <strong>300 万</strong>。下方后台截图与平台表现，补充展示多平台内容分发和单篇内容的触达情况。']), dashboardRow],
  );
}
