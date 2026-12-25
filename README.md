# Folio（简体中文分支）

这是从上游 [proclus381/folio](https://github.com/proclus381/folio) Fork 而来的仓库 [Pickman-Model/folio](https://github.com/Pickman-Model/folio)。原作是一款可离线使用的三维书架与阅读器，支持 PDF、EPUB 与纯文本，并带有荧光笔、钢笔和铅笔批注。

本分支在尽量少改上游核心代码的前提下，增加了三项能力，方便日后继续合并上游更新。

## 新增特性

### 1. 简体中文本地化（zh-CN）

- 默认界面为简体中文，覆盖工具栏、空书架、添加书籍、分组排序、灯光与房间、跳页、划词菜单、批注工具、书籍详情、设置、备份提示、Toast、帮助手势与快捷键等用户可见文案。
- 翻译集中在独立模块 `js/i18n-zh.js`，由 `js/folio-fork.js` 在原应用启动前加载。上游几十个 `js/*.js` 文件几乎不用改，降低 `git merge` / `rebase` 冲突。
- 打开 **设置**，可在 **简体中文** 与 **English** 之间切换（选择会记在浏览器本地）。
- 中文界面使用系统字体回退：`PingFang SC`、`Hiragino Sans GB`、`Microsoft YaHei`、`Noto Sans SC` 等，以在 Windows、macOS、iOS 浏览器中保持清晰，并尽量不破坏原版拟物风格。

### 2. 纯平视角（0° 平铺阅读）

上游阅读器默认把展开的书本倾斜约 **−22°**（见 `js/reader-common.js` 的阅读俯仰角）。本分支增加 **纯平视角** 开关：

- 打开后，展开的书页以 **0° 正俯视** 平铺显示，减轻透视倾斜造成的变形。
- 关闭后恢复原版 3D 倾斜视角。
- 开关位置：**灯光与房间** 弹窗、**设置** 面板。
- 快捷键：**F**（不与现有快捷键冲突）。
- 状态记在 `localStorage` 的 `folio.flat` 中。
- 翻页、手势、滚轮/捏合缩放平移、划词、手写批注、阅读放大镜与灯光渲染在两种视角下都应可继续使用。

实现上只把 `READ_PITCH` 改成可切换的活绑定，并在 `js/flat-view.js` 中处理开关、记忆与重新拟合画面。

### 3. 跟随上游自动同步

工作流文件：`.github/workflows/sync-upstream.yml`。

- 支持在 GitHub **Actions** 页手动运行（`workflow_dispatch`）。
- 也会每日定时检查上游 [https://github.com/proclus381/folio](https://github.com/proclus381/folio) 的 `main` 分支。
- 上游有新提交时，会尝试合并并打开 Pull Request；无冲突时还会把干净的合并快进到本仓库 `main`。
- **不会** 强制推送覆盖本地改动。若出现冲突，会留下 PR，请人工解决后再合并。
- 合并成功后会运行 `tools/ensure-fork-sw.mjs`，把本分支新增文件重新写入 `sw.js` 离线缓存并更新版本号，避免浏览器继续使用旧缓存。

建议在仓库 **Settings → Actions → General** 中允许工作流读写仓库并创建 Pull Request。

## 开启 GitHub Pages

本应用是纯静态站点，根目录已包含 `.nojekyll`。

1. 打开本仓库的 **Settings → Pages**。
2. **Build and deployment** 的 Source 选 **Deploy from a branch**。
3. Branch 选 `main`，文件夹选 `/ (root)`，保存。
4. 等待部署完成后，用 Pages 提供的 `https://<用户名>.github.io/folio/` 访问。
5. 若更新后仍看到旧界面，请强制刷新，或在开发者工具中注销旧的 Service Worker。

本地预览：

```bash
python3 -m http.server 8080
```

然后打开 `http://127.0.0.1:8080/?dev`（加上 `?dev` 可避免 Service Worker 挡住正在修改的文件）。

## 如何同步上游

### 在 GitHub 上

1. 打开 **Actions → Sync upstream**。
2. 点击 **Run workflow**。
3. 若生成了同步 PR，检查差异后合并。

### 在本地

```bash
git remote add upstream https://github.com/proclus381/folio.git   # 只需做一次
git fetch upstream
git checkout main
git merge upstream/main
node tools/ensure-fork-sw.mjs
git add sw.js
git commit -m "Keep fork files in the offline cache after upstream sync"
git push origin main
```

合并时请特别留意这些本分支改过的文件：`index.html`、`sw.js`、`js/reader-common.js`、`js/reader-fit.js`、`js/shelfdeco.js`、`js/titles.js`、`js/textures.js`、`css/app.css`。本分支自己的文件是 `js/folio-fork.js`、`js/i18n-zh.js`、`js/flat-view.js`、`css/folio-fork.css`。

## 许可与来源

功能与视觉仍以上游 Folio 为准。本 README 只说明此 Fork 增加的中文化、纯平视角与同步方式。
