# 梁丽月的作品集

纯静态求职作品集，使用 Vite 构建，部署到 GitHub Pages。

目标网址：https://tbox-agent.github.io/-/

## 本地运行

需要 Node.js 22 或更高版本。

```sh
npm ci
npm run dev
```

构建与预览：

```sh
npm run build
npm run preview
```

## 发布与更新

推送到 `main` 后，GitHub Actions 自动构建和部署。可在仓库的 Actions 页面查看结果；仓库 Settings → Pages 的发布来源应为 GitHub Actions。

```sh
git add .
git commit -m "更新作品集"
git push origin main
```

内容位于 `src/main.js`、`src/case-content.js`；样式位于 `src/*.css`；图片位于 `public/assets/`；首页布局由 `public/home-snapshot.json` 提供。使用相对资源路径，详情页通过 URL 的 hash 导航，可直接刷新。

该仓库是独立发布副本。原工作区仍保留 `layout-editor` 编辑器：在原工作区修改后，运行 `node layout-editor/scripts/prepare-pages.mjs` 更新本目录，再检查差异并提交。首页若在编辑器中重新排版，应先同步 `layout-editor/pages-home-snapshot.json`；本地浏览器中的修改不会自动发布。生成脚本会覆盖对应源码和素材，因此不要在两处同时编辑。

## 公开范围

仅发布网站所需源码、图片和首页快照。不会提交本地编辑器存储、项目记忆、旧简历、环境文件、依赖目录或构建目录。公开副本保留求职邮箱，移除了电话卡片和小红书分享凭据；后台截图成员身份已遮盖。小红书外链是否可访问取决于其登录与访问限制。

GitHub Pages 只托管静态内容，不提供后端和数据库。当前作品集无需服务器接口。
