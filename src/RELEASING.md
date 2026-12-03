# 二进制构建与发布入口

更新日期：2026-10-25。完整命令、平台依赖、全部验收、公开源码授权、发布后检查和故障恢复，统一维护在 [编译、打包与发布操作指南](../docs/Build_Package_Release_Guide.md)。本页为摘要，实际执行以该指南及 [release.yml](../.github/workflows/release.yml) 为准。

| 用途 | 位置 |
| --- | --- |
| 源码与构建 | `codehubcloud/hornet-remote-suite`，分支 `master` |
| 公开安装包 | [codehubcloud/hornet-remote-suite-release](https://github.com/codehubcloud/hornet-remote-suite-release/releases) |
| 版本来源 | package.json、package-lock.json 与 release-notes.json，三者保持一致 |
| 核对基线 | 0.0.35；后续版本以实际源码为准 |

## 本地安装包

使用 Node 24.x（工作流固定 24.21.0），在与目标相同的系统和 CPU 架构下打包。Windows PowerShell 进入 `src`，在关闭本仓库开发/测试应用后执行：

```powershell
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw '依赖安装失败。' }
npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw '源码检查失败。' }
npm.cmd run test:release
if ($LASTEXITCODE -ne 0) { throw '发布配置检查失败。' }
npm.cmd run package
if ($LASTEXITCODE -ne 0) { throw '打包失败。' }
npm.cmd run test:package
if ($LASTEXITCODE -ne 0) { throw '打包应用验收失败。' }
```

Windows 安装程序在 `src/release/Hornet-Remote-Suite-<版本>-windows-x64.exe`。上述为基础本机检查；正式发布须完成详细指南中的全部验收。`package` 不上传文件；`package:dir` 只生成解包程序，`test:package` 不会重新构建。独立输出目录、EBUSY 和 Electron 下载故障见详细指南第 3、5、9 章。

## 全平台发布

1. 准备尚未公开的新版本，更新 package.json、lockfile、八语 release-notes.json 与中文概要；完成本地检查，提交并推送完整源码，记录 SHA。
2. 在源码仓库 Actions secrets 中配置 `RELEASE_TOKEN`，授权其对公开下载仓库写入 Release 和附件。不要写入源码或日志。
3. 选择一种触发方式：私有源码仓库可推送 `v<版本>` 标签；公开源码仓库优先使用 workflow_dispatch，填写匹配版本并将 `allow_public_source_release` 设为 true。当前仅 v0.0.35 有精确的公开标签授权例外；未来版本不会自动继承。详见指南 6.3 节。
4. 等待 verify、Windows x64、macOS x64/ARM64、Linux x64/ARM64 五个 build 及 publish 全部成功。任一失败都会阻止发布；同一版本不要重复触发。
5. 发布脚本只接受完整七个安装包，生成 SHA256SUMS，并另行上传当前源码中的 release-notes.json。九个附件上传并核对完成后才公开草稿、设为 latest。公开正文仅使用英文，八语通过 JSON 附件提供。
6. 核对公开版本、附件、哈希、语言与旧客户端更新流程；在 VALIDATION.md 记录提交和 run 链接，在下载仓库独立更新 README。已公开版本不能覆盖，应修复后发布新版本。

下载仓库的源码归档来自下载仓库自身；源码仓库是否公开是独立设置。不要假定发布到另一个仓库就隐藏了公开源码，也不要将可见性切换写成自动发布步骤。

## 验收与限制

### Windows 便携版补充附件

Windows x64 便携 ZIP 从同版本已公开、已验收的标准 Windows EXE 中提取程序文件，不重新编译或修改应用运行时。先下载原安装包并对照公开 SHA-256，再执行：

```powershell
npm.cmd run package:portable -- <原安装包路径> <安装包SHA256> <新的输出目录>
npm.cmd run test:portable -- <输出的portable.zip路径>
```

仅生成本地便携包时，可使用同版本已完成实际包验收的本地安装器，并在构建命令末尾添加 `--local`。仍须校对原 EXE 的 SHA-256 并运行便携验收；清单记录本地安装器文件名及 `sourceKind=local-validated-installer`，不宣称来源已经公开。本地打包不执行上传。正式公开的便携附件仍遵循上述已公开安装器来源与全平台发布要求。

解压后运行根目录 `Hornet Remote Suite Portable.exe`，默认将连接、配置和缓存保存于相邻的 `data` 目录；不注册安装项、创建快捷方式或请求提权。显式的 `HORNET_USER_DATA` 仍可覆盖默认目录。Windows 保存的密码受当前账户保护，换机或换账户后可能需要重输。程序内更新提供标准安装包，便携版使用新 ZIP 更新并保留 `data`。

验收包括 ZIP 解压后实际启动、参数/中文路径、普通用户令牌、配置持久化及整个目录移动后重启、原应用档案摘要不变、安装注册项不变；通过便携启动器运行实际包 SSH/SFTP、原生辅助程序与本地终端回归。发布使用独立的 `*-windows-x64-portable.zip` 和 `.zip.sha256` 新附件，保留原有版本、九个标准附件、SHA256SUMS 及说明 JSON，不覆盖公开文件。补充附件不混入标准全平台发布集合，也不改变更新器选择的标准 EXE。验收记录、来源摘要与独立便携下载链接写入 VALIDATION.md 和下载仓 README。

所有平台在真实打包程序中检查 LF/CRLF 历史数据库升级、SSH/SFTP、剪贴板、分屏标签、断线恢复、凭据、帮助更新、传输校验、退出和高级菜单。Windows 另有安装器运行占用提示及延后安装验证。完整命令和测试边界见详细指南第 5 章。

当前提供 EXE、DMG、AppImage、DEB，不捆绑 VcXsrv；未配置 Windows 商业签名及 Apple 签名/公证。Windows 专用功能不会因跨平台打包自动转换。ASAR 是打包格式，编译后 JavaScript 仍可提取。安装器的暂缓安装不要求重启电脑，已校验下载可在下次软件启动或检查更新时复用。
