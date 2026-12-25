# Folio 桌面版

用 [Pake](https://github.com/tw93/Pake)（`pake-cli`，基于 Tauri / 系统 WebView）把线上中文版包成轻量桌面应用。窗口默认 **1280×860**，可把 PDF / EPUB 等文件拖进窗口，与网页版相同。

应用打开的是 [https://pickman-model.github.io/folio/](https://pickman-model.github.io/folio/)。GitHub Pages 重新部署后，下次启动或刷新即可看到新页面，不必重新下载安装包。书架和阅读数据仍存在本机 WebView 存储中。

云备份请优先使用 **WebDAV**。Google OAuth 在桌面 WebView 里经常会被拦截。

## 在 GitHub Actions 里云打包

1. 打开仓库 **Actions** → **Build desktop apps** → **Run workflow**。
2. `version` 默认 `desktop-latest`，也可填 `desktop-v1.0.0` 这类标签名。
3. `publish_release` 默认为开启，成功后会创建或更新同名 GitHub Release。
4. `platforms` 可选 `all` / `windows` / `macos`。
5. 跑完后到该次运行的 **Artifacts** 下载安装包；若发布了 Release，也可到 **Releases** 下载。

推送 `desktop-v*` 或 `v*` 标签时，工作流会自动构建 Windows 与 macOS 安装包并发布 Release。例如：

```bash
git tag desktop-v1.0.0
git push origin desktop-v1.0.0
```

首次构建需要安装 Rust / Tauri 依赖，大约十几分钟；之后会快一些。

## 下载与安装

- **Windows**：Release 中的 `Folio-*-windows-x64.msi`（安装）或 `Folio-*-windows-x64.exe`（便携）。需要系统已安装 Microsoft Edge WebView2（Windows 10/11 通常已自带）。
- **macOS**：`Folio-*-macos-universal.dmg`，同时支持 Apple Silicon 与 Intel。当前构建未做 Apple 公证；若提示无法验证开发者，请在访达中右键应用并选择 **打开**。

未勾选发布 Release 的手动运行，仍可从该次 Actions 的 Artifacts 下载安装包。
