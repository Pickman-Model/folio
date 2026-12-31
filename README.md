# Folio（简体中文分支）

这是从上游 [proclus381/folio](https://github.com/proclus381/folio) Fork 而来的仓库 [Pickman-Model/folio](https://github.com/Pickman-Model/folio)。原作是一款可离线使用的三维书架与阅读器，支持 PDF、EPUB 与纯文本，并带有荧光笔、钢笔和铅笔批注。

本分支在尽量少改上游核心代码的前提下增加阅读与备份能力，方便日后继续合并上游更新。新增逻辑放在独立模块中，上游文件只保留少量挂钩。

## Folio V4

新版在保留原 3D 书架的基础上加入网格/列表书库、智能分类、连续滚动和独立笔记中心，并完善本地/云端备份安全、恢复预览和版本历史。查看 [V4 功能与验收说明](docs/v4.md)。

## 新增特性

### 1. 简体中文本地化（zh-CN）

- 默认界面为简体中文。翻译集中在 `js/i18n-zh.js`。
- 打开 **设置**，可在 **简体中文** 与 **English** 之间切换。

### 2. 纯平视角（0° 平铺阅读）

- **灯光与房间**、**设置** 中可开关；快捷键 **F**；状态记在 `folio.flat`。

### 3. 中文字体、行距、复制与搜索

- 文本书（EPUB / TXT / MD）的排版面板和设置中可选：**系统默认**、**思源宋体**、**思源黑体**、**霞鹜文楷**。优先使用本机字体，缺省时再尝试在线字体；离线失败时回退到系统字体，不会报错。
- 中文行距可调，并随文本书重新排版。状态记在 `localStorage`。
- 划词复制中文时去掉跨行和字距造成的多余空格，保留中英文之间和英文单词之间的合理空格。
- 书内搜索对全角/半角标点和中文间空格做归一化，提高中文命中率。

模块：`js/zh-reading.js`。

### 4. 单页 / 双页、裁白边、页面颜色、快捷键

- **单页居中 / 双页摊开**：灯光与房间、设置中切换并持久化。单页时每次翻过一页，左右页可连续切换。原版双页 3D 模式保持不变。
- **PDF 自动裁白边**：检测四周浅色留白后放大正文；关闭后立即恢复完整页边。会尽量避开页码和注释带。
- **页面颜色**：原色 / 护眼米黄 / 夜间柔和反色，只作用于书页图像，工具栏保持可读。
- 快捷键：**J** / **K** 翻页；**+**（**=**）/ **-** 缩放；**0** 复位缩放；**B** 切换当前页书签。原有 **F**、**M**、**L**、**/** 不变。帮助页已列出这些键。

模块：`js/page-layout.js`、`js/pdf-enhance.js`、`js/fork-keys.js`。

### 5. 文字便签与 Markdown 导出

- 阅读工具栏或划词菜单中的 **文字便签**：点击页面添加，图钉可再打开编辑或删除。按书、页码和相对坐标存在本地。
- 书籍详情或阅读笔记中可 **导出笔记（Markdown）**，包含书名、书签、按页排序的高亮和便签。
- 整库 ZIP 备份会带上便签；从备份恢复时会合并便签。

模块：`js/sticky-notes.js`、`js/md-export.js`。

### 6. WebDAV 与 Google Drive 云备份

设置面板中可配置：

- **WebDAV**：服务器地址（如坚果云 `https://dav.jianguoyun.com/dav/`）、用户名、应用密码（可仅本次会话或记住在本机）、远程路径（默认 `Folio/folio-backup.zip`）。提供测试连接、上传、恢复，并显示云端备份时间与大小。
- **Google Drive**：网页版使用 Google Identity Services，桌面版使用系统浏览器回环 OAuth。两者只申请 `https://www.googleapis.com/auth/drive.file`，并读写同一套云端路径：文件夹 `Folio`、最新备份 `folio-backup.zip`、历史快照 `folio-backup-*.zip`。仓库中不包含任何 Client Secret。

Google Cloud 简明步骤（网页与桌面必须在**同一个项目**里，否则 `drive.file` 看不到对方创建的文件）：

1. 打开 [Google Cloud Console](https://console.cloud.google.com/) → 启用 **Google Drive API**。
2. 创建 **Web application** OAuth 客户端。Authorized JavaScript origins 加入实际访问来源，例如 `https://pickman-model.github.io`，本地调试可加 `http://127.0.0.1:8080`。
3. 在同一项目中再创建 **Desktop** OAuth 客户端（桌面应用使用 `http://127.0.0.1:<port>/oauth/google/callback` 回环地址）。
4. 在仓库 **Settings → Secrets and variables → Actions** 添加：
   - `FOLIO_GOOGLE_WEB_CLIENT_ID`（Secret 或 Variable，网页版一键登录）
   - `FOLIO_GOOGLE_CLIENT_ID`（桌面版）
   - `FOLIO_GOOGLE_CLIENT_SECRET`（桌面版，Google Desktop 客户端会给出 secret；流程仍使用 PKCE）
5. GitHub Pages 若使用 **GitHub Actions** 作为发布源，`.github/workflows/pages.yml` 会把 Web Client ID 写入站点。若仍从 `main` 分支根目录发布，可在本地运行 `FOLIO_GOOGLE_WEB_CLIENT_ID=… node tools/inject-web-oauth.mjs && node tools/ensure-fork-sw.mjs` 后提交公开的 Client ID。未注入时，设置里 **高级设置（自定义 OAuth 凭据）** 仍可手动填写。

**CORS 说明：** 纯前端页面直接访问 WebDAV 时，若服务器未返回允许本站来源的 CORS 头，浏览器会拦截请求。这不是 Folio 账号错误。可改用支持 CORS 的网盘/代理，或先在本机下载 ZIP 再手动上传。Google Drive API 本身允许浏览器跨域，但仍需正确的授权来源和用户同意。

模块：`js/cloud-sync.js`。备份仍复用上游的 `makeBackup` / `openBackup` / `restoreBackup`。

### 7. 跟随上游自动同步

工作流：`.github/workflows/sync-upstream.yml`。`sw.js` 由 `tools/ensure-fork-sw.mjs` 生成：合并后把本分支文件和上游新模块写回离线缓存，并保留词典路径不走 Cache Storage 的规则。若冲突只发生在 `sw.js`，工作流会自动重新生成该文件并继续同步。GitHub 不会因为 `GITHUB_TOKEN` 推送到 `main` 而自动部署 Pages，所以同步成功后工作流会再请求一次 Pages 构建（站点仍从 `main` 分支根目录发布）。若还有其他冲突，工作流会把冲突文件写进运行摘要；Issues 可用时再开 Issue，不可用时也不会因此中断报告。

### 8. 界面字体、纸张、书架与三维细节

- 界面默认使用阿里巴巴普惠体（中文模式），展示标题可选得意黑、钉钉进步体。字体经 CDN 分片异步加载，失败时回退系统字体。
- 中文阅读字体增加阿里巴巴普惠体，设置里改为两列按钮，避免挤成多行。
- 纸张增加道林纸、宣纸、竹纸、羊皮纸、墨灰夜读纸、超清纸；中文模式下预览使用中文样张。超清纸使用纯白高对比纸面，并尽量去掉纹理、反光与透印，便于阅读细字和图表。
- 主界面书架条可切换、新建、重命名、删除书架；右键书籍可移至书架。每个书架可设强调色与背景。
- 中文书脊汉字直立竖排；长书名随窗口与侧栏缩放，避免裁切。

## 本分支文件

`js/folio-fork.js`、`js/i18n-zh.js`、`js/flat-view.js`、`js/fork-kit.js`、`js/zh-reading.js`、`js/page-layout.js`、`js/pdf-enhance.js`、`js/fork-keys.js`、`js/sticky-notes.js`、`js/md-export.js`、`js/cloud-sync.js`、`js/fork-fonts.js`、`js/fork-papers.js`、`js/fork-shelves.js`、`css/folio-fork.css`。

合并上游时请留意：`index.html`、`js/reader-common.js`、`js/reader-fit.js`、`js/titles.js`、`js/stamping.js`、`js/paper.js`、`js/textures.js`、`js/marks.js`、`js/table.js`、`js/main.js`、`css/app.css`。`sw.js` 不要手工改，合并后运行 `node tools/ensure-fork-sw.mjs`。

## 开启 GitHub Pages

1. **Settings → Pages**，若要让网页版一键 Google 登录，Source 选 **GitHub Actions**（由 `.github/workflows/pages.yml` 注入 `FOLIO_GOOGLE_WEB_CLIENT_ID`）。
2. 若继续用 **Deploy from a branch**：Branch 选 `main`，文件夹选 `/ (root)`。此时需自行注入或在设置的高级选项中填写 Client ID。
3. 用 `https://<用户名>.github.io/folio/` 访问。更新后如仍是旧界面，请强制刷新或注销旧的 Service Worker。

本地预览：

```bash
python3 -m http.server 8080
```

然后打开 `http://127.0.0.1:8080/?dev`。

## 如何同步上游

```bash
git remote add upstream https://github.com/proclus381/folio.git
git fetch upstream
git checkout main
git merge upstream/main
# 若只有 sw.js 冲突：
# node tools/ensure-fork-sw.mjs --resolve-merge && git add sw.js && git commit --no-edit
node tools/ensure-fork-sw.mjs
git add sw.js
git commit -m "Keep fork files in the offline cache after upstream sync"
git push origin main
```

## 许可与来源

功能与视觉仍以上游 Folio 为准。本 README 只说明此 Fork 增加的能力与同步方式。

### V4.1 · 上游兼容更新
整合上游目录和排版功能，解决阅读方向切换时页码与批注的兼容问题，保持 V4 备份及离线能力。参见 [V4.1 更新说明](docs/v4.1.md)。
