# 核心版本验证记录

### 2026-11-16：0.0.42 已正式发布并核对公开附件

源码仓库 codehubcloud/hornet-remote-suite，分支 release/0.0.42，构建提交 f29cd4e20422d55de9d4b7b265a19687000835c8。通过 workflow_dispatch 请求 0.0.42，按用户发布授权设置 allow_public_source_release=true。[成功任务](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/43843436098) attempt 1 的 verify、Windows x64、macOS x64/ARM64、Linux x64/ARM64、publish 全部成功。完整检查为 65 个测试文件、301 项通过、2 项按平台跳过；4 项发布脚本检查通过。五个实际打包程序的新增侧栏与混合网格验收日志均逐项核对成功（各 5 次），包括文件窗格位于视口内、5 至 9 个混合窗口、空格移动、位置交换、行列鼠标调整、关闭后自动适配、原页面与终端实例保留。原有全部打包回归保留并通过。

首轮 [43840788101](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/43840788101) 的 macOS ARM64 全部功能检查通过，但上传报 Artifact storage quota。用户调整源码仓库属性并要求重启流程；核对仓库为 public 后取消首轮，使用相同提交重新启动标准完整工作流。未提交的草稿暂存替代方案已撤回，未使用替代上传路径。新任务安装包上传和发布均成功；macOS ARM64 等待运行器后正常完成，没有跳过平台或验收。

[公开 v0.0.42](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.42) 已确认 stable / latest，七个安装包及大小如下；另有 SHA256SUMS 和 release-notes.json，共九个非空附件。

| 安装包 | 大小（字节） |
| --- | ---: |
| Hornet-Remote-Suite-0.0.42-windows-x64.exe | 105590613 |
| Hornet-Remote-Suite-0.0.42-macos-x64.dmg | 141126278 |
| Hornet-Remote-Suite-0.0.42-macos-arm64.dmg | 137231340 |
| Hornet-Remote-Suite-0.0.42-linux-x86_64.AppImage | 132876601 |
| Hornet-Remote-Suite-0.0.42-linux-arm64.AppImage | 134179177 |
| Hornet-Remote-Suite-0.0.42-linux-amd64.deb | 103391880 |
| Hornet-Remote-Suite-0.0.42-linux-arm64.deb | 98917556 |

下载公开 SHA256SUMS 与 release-notes.json，七个安装包清单摘要均与 GitHub 附件 digest 一致，两个元数据附件自身摘要也一致。八语说明逐项匹配构建源码，无编码损坏，公开正文仅英文。Linux x86_64 AppImage 的公开 SHA-256 为 41216a6545ca624597e5a4c785b09a4b501190436dd596d0a3f5576e98aa4448，公开下载地址响应 HTTP 200；本机大文件下载过慢，停止下载并移除不完整文件，未将本机二进制下载校验记录为通过。各目标运行验收使用云端真实打包程序。

旧 v0.0.41 九个附件的名称、大小和摘要与发布前快照保持一致。下载仓 README 以 e948c43 更新至 0.0.42，已读取远端逐字核对。公开元数据、校验结果、首轮失败日志及成功任务日志保存在 src/.cache/release-0042/，公开校验清单与说明在 src/release/0.0.42/。本机未对用户真实安装进行覆盖升级；旧客户端更新、下载校验和安装恢复使用工作流隔离夹具验收。商业签名、Apple 公证和真实远端硬件不在本次验收范围。

### 2026-11-16：0.0.42 侧栏调整与混合网格发布准备

基于远端 release/0.0.41 的 d3506d2 拉取最新代码，新增工作台连接管理栏拖动调整及宽度记忆、键盘调整与双击复位。按用户后续要求加入混合网格：远程/本地终端与文件页签共同计数，5、6 个为 2×3，7～9 个为 3×3，空格接收页签，已有格子交换位置，行列边界可拖动调整宽高。开关任意类型页签自动适配，同样行列数时保留调整的轨道尺寸；不移动 React 实例或重建终端连接。保留原水平/垂直分屏与取消分屏。

本机 Windows 完整 check 通过（65 个测试文件、301 项通过、2 项按平台跳过），4 项发布脚本测试通过。新增混合网格实际桌面回归覆盖 SSH/本地终端、远端/本地文件、5 至 9 个窗口及关闭后回退、空格移动、已有格子交换、鼠标行列调整、所有窗格在工作区内、实例保留及本地 Shell 命令；侧栏鼠标双向调整、边界限制、键盘、复位、隐藏恢复、刷新持久化、窗口尺寸限制及活动终端回归通过。原有 tab-reorder 和 terminal-tabs 回归通过。截图复核修正文件格子的绝对定位，补充窗格必须在视口与工作区内的检查后通过；拖动边界测试避开横纵交点。网格布局保持键盘广播状态提示可见。

用户已授权发布，将版本、lockfile、八语说明和正式工作流同步至未公开的 0.0.42。在五个目标的实际打包程序中加入侧栏与混合网格回归，沿用全部原有验收。此条为发布准备，公开结果随后补充。

### 2026-11-14：补充 Ubuntu AppImage FUSE 依赖与启动指引

用户反馈公开 0.0.41 x86_64 AppImage 在 Ubuntu 启动时报 `dlopen(): error loading libfuse.so.2`。这是 AppImage 运行时在应用启动之前加载系统 FUSE 2 兼容库失败。现有 Linux 构建机安装了 libfuse2，实际程序回归主要使用解包后的可执行文件；此前五目标通过并不涵盖缺少 FUSE 的 Ubuntu 直接启动场景。

根据 AppImage 官方 FUSE 与解包运行指引，公开下载 README 和源码文档补充 Ubuntu 24.04 及以上的 libfuse2t64、22.04 的 libfuse2、universe 软件源、保留 fuse3 的要求，以及 DEB 和 --appimage-extract / AppRun 两种绕过 FUSE 挂载的方式。文档检查及公开 README 回读核对通过。本次只改安装说明，不递增版本、不更换已发布安装包；本机为 Windows，未宣称已在用户 Ubuntu 上实测。尝试获取公开 AppImage 运行时以核对 --appimage-extract-and-run 支持时网络超时，因此正式文档采用报错中已明确支持的 --appimage-extract，并运行完整解包目录中的 AppRun。

### 2026-11-13：0.0.41 已完成全平台发布与公开附件核对

源码分支 release/0.0.41，应用及测试提交 d77bd986e89fcca770fb349cdd795d5db32374f8。[发布任务 43456469432](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/43456469432) 在 attempt 2 全部成功：verify、Windows x64、macOS x64/ARM64、Linux x64/ARM64 及 publish。所有安装包来自该提交的原生构建，未复用此前候选的应用载荷。

Windows 完整 check 通过 64 个测试文件，296 个通过、2 个按平台跳过；四个 Unix 目标各通过 9 个驱动/凭据测试文件，51 个通过、1 个按平台跳过。五个目标的实际打包程序均通过起始目录、中文空格路径、初始目录之外的位置、关闭/恢复跟随，以及复制后切换目录再粘贴并核对实际文件内容。Windows 覆盖真实 PowerShell 和 CMD，PowerShell 主动使用 ASCII 输出编码；macOS 两种架构覆盖 Bash、Zsh、sh，Linux 两种架构覆盖 Bash、sh。WSL 仅记录单元测试覆盖，本机及云端未进行真实发行版验收。

保留并通过原有打包、旧数据库升级、双侧文件菜单和传输、终端标签、断线、保存凭据、帮助、退出和高级菜单检查，以及 Windows 真实安装器启动取消流程。首次 attempt 的 Linux x64 在既有传输测试中，上传尚未进入 SHA-256 阶段便达到默认 5 秒断言等待上限；保留日志后对同一提交完整重跑失败目标，全部通过，断言及应用代码均未改变。其余四目标的同提交成功结果由 GitHub 重跑机制保留。第三份候选 43454680602 曾因补充剪贴板来源授权保留而主动取消，未发布。

[公开 v0.0.41](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.41) 已确认是 stable / latest，共九个非空附件，包括七个安装包、SHA256SUMS 和八语 release-notes.json：

| 安装包 | 大小（字节） |
| --- | ---: |
| Hornet-Remote-Suite-0.0.41-windows-x64.exe | 105589704 |
| Hornet-Remote-Suite-0.0.41-macos-x64.dmg | 141106321 |
| Hornet-Remote-Suite-0.0.41-macos-arm64.dmg | 137231553 |
| Hornet-Remote-Suite-0.0.41-linux-x86_64.AppImage | 132876519 |
| Hornet-Remote-Suite-0.0.41-linux-arm64.AppImage | 134174920 |
| Hornet-Remote-Suite-0.0.41-linux-amd64.deb | 103389876 |
| Hornet-Remote-Suite-0.0.41-linux-arm64.deb | 98914808 |

已下载并核对校验清单及说明元数据自身的 SHA-256，清单中的七个安装包摘要与 GitHub 附件摘要全部一致，八语说明与源码字节一致。v0.0.40 的九个附件名称、大小和摘要保持不变。公开下载 README 以 017b9efebf761a3cd2fbc8f26941df4e6a179b13 更新至 0.0.41。

本机同提交生成的 Windows 包通过四项主要实际包回归及真实安装器启动取消检查，另通过传输 SHA-256/后台响应检查；本机安装包 SHA-256 为 18d555c645568ccc6870fcabfab411d8072281d38f6c0245f647e787d713cdf2，公开安装包由云端独立构建。最终任务元数据、日志、公开附件核对和校验文件保存在 src/.cache/release-0041/，本机包检查结果保存在 src/.cache/release-0041-validated-windows/。

### 2026-11-13：0.0.41 本地终端文件跟随实现与候选验收

Windows PowerShell、CMD 通过提示符报告真实 Shell 位置，Linux 读取 /proc/<pid>/cwd，macOS 使用系统 lsof 读取 Shell 进程工作目录。WSL 启动时记录被 exec 保留的 Linux PID 和发行版，通过独立进程读取工作目录并映射为该发行版的 UNC 路径。目录探测不向终端输入流写入命令，不干扰编辑器或密码输入。目录授权只接受后端确认属于当前用户本地终端的目录，渲染层不能提供任意绝对路径。

本地文件栏默认开启跟随，启动时定位起始目录；切换目录、停用和恢复跟随时同步文件栏，关闭跟随后保留手动浏览。目录变更期间的异步结果有序号和生命周期检查，过期授权及时释放；文件操作或重命名对话框期间延后跟随以保留操作目标。原有默认侧栏、右键菜单和远端 SFTP 跟随保留。

本机完整 check 通过：64 个测试文件，296 个通过、2 个按平台跳过；类型、八语目录检查和构建通过。真实 PowerShell 与 CMD UI 通过，覆盖起始目录、移到初始授权之外的中文空格目录、关闭跟随后切换目录、重新开启跟随恢复当前目录，以及原有侧栏菜单操作。额外覆盖 macOS lsof 在 C locale 下转义 UTF-8 字节和反斜杠的解析。设备终端保留最多 256 条、60 秒内的拥有者及最终输出序号，允许退出时已在途的合法 ACK，避免终端关闭后的误报；不会保留设备或输出数据，也不会接受其他用户或超出最终序号的确认。

WSL 在本机未安装，使用单元测试验证 PID 标记解析、命令参数及 UNC 映射；不将其记录为真实 WSL 验收。发布工作流增加目录检测测试，并要求五个原生目标的实际包执行所有已安装本地 Shell 的相同目录跟随回归。最终发布结果见上节。

首轮 [43445627428](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/43445627428) 的 verify 与 macOS x64/ARM64、Linux x64/ARM64 全部通过。Windows 已通过通用包、双侧传输、安装器启动、旧数据库升级及标签等检查，在新增本地 Shell 循环用例中因 getByLabel 严格文本匹配失败。通过本机诊断确认对话框、选项及后端均正常；隐式 label 的 textContent 包含异步加载的 option 文字，而选择框的可访问名称保持“本地 Shell”。测试改为等待打开按钮启用并使用 getByRole('combobox')，与首个启动对话框一致，保留所有真实目录切换和跟随断言，并增加失败时的对话框、告警及截图诊断。应用代码不变；后续从新测试提交重新执行完整五目标流程。

第二轮 [43450266162](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/43450266162) 的 Windows 用例进入中文目录检查后，暴露英文系统默认控制台代码页无法表示中文的真实兼容问题。通过本机将 PowerShell Console.OutputEncoding 设为 ASCII 精确复现：Shell 已进入中文目录，原目录报告却变为“?? ??”，导致主进程无法授权目录。修复为在提示符中发送 UTF-8 Base64 的 ASCII 包装报告，后端恢复完整 Unicode 路径；不修改用户控制台编码。真实 UI 回归主动切换为 ASCII 后再切入中文空格目录，保证不再依赖本机中文环境。应用代码已变化，下一轮重新构建并验收五个目标，不复用此前安装包。

自动跟随切换目录时，若剪贴板仍引用原目录，则保留该目录授权，直到剪贴板被替换或文件视图关闭后释放，避免复制文件后切换目录再粘贴失效。真实 Shell 回归增加跨跟随目录的复制/粘贴，并核对实际文件内容。

### 2026-11-12：0.0.40 已正式发布并核对公开附件

源码仓库 codehubcloud/hornet-remote-suite，分支 release/0.0.40。应用基线提交为 8676c4127e0d9e7036c209da46eeb6f15516da0e，[原任务](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/43259938067) 的 verify 与 macOS x64/ARM64、Linux x64/ARM64 完整构建和实际包验收通过。Windows 测试补全提交为 a66a8fb1cc12713ebfee400a7d0a824e7e5d4b57，[补全任务](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/43269800194) 在 attempt 2 成功：构建输入核对、完整 Windows 构建验收及 publish 全部通过。补全任务严格限制与应用基线的差异只涉及两份测试脚本、补全工作流和本验证记录，应用源码、依赖、版本、运行时及打包输入保持一致。

原任务曾遇到 Windows 安装器夹具关闭测试进程失败，本机相同生命周期检查通过后，原提交重跑 verify 成功。Windows 实际包的文件栏检查随后在主目录尚未读完时达到新增断言的默认 5 秒上限；重跑后文件栏通过，既有帮助测试又出现模拟大文件进度被真实夹具后续进度覆盖的竞态。测试脚本将启动断言等待与其他检查统一为 30 秒，并在检查模拟进度时暂停字节流，完成检查后继续真实下载和校验。本机帮助与本地终端完整流程通过。补全首轮在真实安装器启动探测达到 90 秒等待上限，本机最终包的同项及全部 17 项实际包检查通过后，对同一补全提交重跑失败目标，全部检查通过。未跳过失败检查，四个原生平台只复用相同应用输入且已通过完整验收的产物。

五个目标的实际程序均通过默认本地文件栏、目录操作、Shift+F10、双侧重命名/删除/传输及 400 毫秒目录读取延迟回归，并保留完整原生 Shell、升级、断线、凭据、帮助、退出和菜单验收。所有检查成功后，使用原发布脚本汇总七个安装包，生成校验清单、上传八语说明并公开为 stable / latest。

[公开 v0.0.40](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.40) 已完成核对，安装包如下；另含 SHA256SUMS 和 release-notes.json，共九个非空附件。

| 安装包 | 大小（字节） |
| --- | ---: |
| Hornet-Remote-Suite-0.0.40-linux-amd64.deb | 103388076 |
| Hornet-Remote-Suite-0.0.40-linux-arm64.AppImage | 134175084 |
| Hornet-Remote-Suite-0.0.40-linux-arm64.deb | 98913532 |
| Hornet-Remote-Suite-0.0.40-linux-x86_64.AppImage | 132872492 |
| Hornet-Remote-Suite-0.0.40-macos-arm64.dmg | 137229553 |
| Hornet-Remote-Suite-0.0.40-macos-x64.dmg | 141100364 |
| Hornet-Remote-Suite-0.0.40-windows-x64.exe | 105586731 |

已下载并核对 SHA256SUMS 和 release-notes.json 自身的 SHA-256；清单中的七个安装包摘要与 GitHub 附件摘要全部一致，八语说明与源码逐项一致，公开正文仅英文。再次读取 v0.0.39，其九个附件的名称、大小和摘要保持不变。公开下载 README 以 b6cc14f4d60a02c723ac208db7ec60ee1ed05f97 更新至 0.0.40，并读取远端确认内容一致。

元数据、失败日志、任务日志和公开核对结果保存在 src/.cache/release-0040/。本机另从相同应用输入构建 Windows 包，并通过与云端一致的全部 17 项实际包回归；最终公开包的运行验收在各目标云端执行，测试使用隔离配置与临时操作目录。商业签名、Apple 公证和真实远端硬件沿用既有发布范围。


### 2026-11-12：0.0.40 文件栏与右键菜单发布准备

以已发布的 release/0.0.39 为基线合入本地终端文件栏与文件菜单修复，保留 Unix 本地 Shell、macOS PTY 辅助程序和 Linux 主密码存储修复。Windows、Linux、macOS 本地终端默认显示用户主目录文件栏，按终端保留显示状态；本地文件页及侧栏共用右键菜单，重命名/删除绑定点击目标，远端增加目录下载菜单并遵守协议及忙碌状态限制。

本机 Windows 的完整 check 通过：63 个文件、287 项通过、2 项按平台跳过，类型、语言及构建检查通过；4 项发布脚本测试通过，0.0.40 版本、锁文件和八语说明一致。新增通用本地终端桌面验收通过默认目录、侧栏隐藏/恢复、创建/重命名/打开/删除、Shift+F10 和真实 PowerShell 输出。此前本次修复的真实文件传输回归通过了两侧菜单、上传/下载、重命名、远端权限、删除、冲突处理和目录传输。

五个原生平台构建增加实际打包程序的双侧文件菜单/传输检查；原有跨平台本地 Shell 验收增加本地侧栏操作。保留所有既有打包、升级、凭据、原生目录选择器及安装器验收，七个安装包全部通过后才公开。此记录仅为准备，最终发布任务及公开附件核对结果随后补充。

本机已从当前应用代码生成独立 Windows 0.0.40 安装包，原生适配器验证和包内容审计通过；实际打包程序的通用本地终端及完整文件传输/双侧菜单回归均通过。验收时发现任务中心展开后分次读取布局会混用两个帧，改为同帧读取并等待展开；静态文件页在 Windows 遮挡窗口中截图重复超时，改为截图前显式显示并聚焦测试窗口后通过。保留全部操作、布局和截图检查，应用载荷未因这两项验收修正发生变化。之前两轮候选已取消，后续从包含验收修正的新提交重新执行完整发布。

候选任务 43252665248 的 verify 和 macOS ARM64 完整验收通过，macOS Intel 的双侧菜单等检查通过；两种 Linux 架构分别暴露了刷新期间忽略右键以及同目录刷新清空上传目标的竞态，发布未执行。修复为读取时保持菜单可见、暂时禁用动作并在读取后恢复键盘焦点；同目录刷新保留已解析的目标，导航新目录时才清空。增加 400 毫秒真实 SFTP 目录读取延迟及刷新时右键操作，本机完整文件传输回归通过。后续须从新源码提交重新构建全部平台，不能复用此前应用载荷。

同一延迟用例另发现同目录刷新时拖放入口被关闭；现仅在尚未解析目录或导航到新目录时等待，已解析的同目录刷新继续接受上传拖放。切换连接显式清空旧目标，目录未就绪时禁用上传及同步按钮。更新后类型、构建与包含真实延迟的完整传输回归通过；此前完整 check 及发布脚本检查仍通过，下一轮使用新提交重新执行全平台验收。

任务 43256816107 中 Linux ARM64 的双侧菜单、完整传输和本地 Shell/侧栏验收已通过；Mac 两个目标及 Linux x64 的新增用例暴露测试未等待首次目录加载的前置条件问题：默认侧栏未列出文件就拖入，或远端目标未就绪就要求“上传”为首个聚焦动作。脚本改为分别等待侧栏和双栏远端实际文件可见，再开始这些操作；后续显式的刷新中右键及延迟传输仍然保留。该前置条件修正后的本机完整用例通过，应用代码保持 56fc79d 的实现；下一轮从新测试提交重新构建全部平台。

任务 43259938067 的 verify 与四个 macOS/Linux 目标均完整通过。Windows 第一次在主目录读取尚未完成时达到新增检查的默认 5 秒等待，重跑后本地文件栏通过；随后既有帮助脚本注入的大文件进度被仍在下载的夹具下一次进度覆盖。将本地终端断言等待与其他启动检查统一为 30 秒；帮助夹具在检查模拟大文件进度时暂停真实字节流，检查后继续下载并保留最终 SHA-256、缓存恢复及安装入口断言，本机完整帮助检查通过。两项均只修改测试脚本。

沿用仓库 complete-0038 的受保护补全方式，新增 complete-0040：严格要求与 8676c4127e0d9e7036c209da46eeb6f15516da0e 的差异仅限两份测试、该补全工作流及验证记录，核对原 verify 和四个目标全部成功、原运行提交匹配、四份产物齐全且未过期，再完整重建和验收 Windows。应用源码、依赖锁、版本、原生运行时准备、打包配置和发布脚本均不变；补全流程只有在 Windows 全部检查通过后才汇总七个安装包，并使用原发布脚本完成九附件及版本保护。

日期：2026-09-24。环境：Windows x64、Node.js 24.21.0、Electron 44.4.5。

| 检查 | 结果 |
|---|---|
| TypeScript strict 检查 | 通过 |
| Vitest 单元/集成测试 | 7个测试文件，33个用例全部通过 |
| 生产构建 | 通过；主进程、Preload、协议服务及React资源已生成 |
| Electron 桌面流程 | 隐藏窗口端到端测试通过 |
| Windows 实际启动入口 | `npm run test:startup` 通过：正常显示主窗口，重复启动恢复已最小化的窗口 |
| Renderer 隔离 | 无window.require、window.process或通用invoke入口 |
| VNC 内嵌桌面 | RFB 3.8真实握手、Canvas像素值和键盘回传通过 |
| Windows 原生适配 | RDP控件和安全设置初始化成功；成功枚举6台系统打印机，未打印文档 |

协议集成使用真实SSH握手及SFTP消息，测试服务只绑定127.0.0.1。覆盖并发连接共用一次认证、独立租约、关闭终端不影响文件视图、主机密钥变化拒绝、实际上传/下载内容一致、请求去重、不覆盖目标、源变化拒绝续传、持久化任务重载后的成功续传及零字节文件。

新增6个隧道用例覆盖本地/远程二进制转发、TCP半关闭后回包、字节统计、自动分配端口、所有者隔离、端口冲突、独立租约、活动流停止与SSH断线后监听回收。SSH测试服务使用显式EOF保留反向通道，避免服务端 `.end()` 提前关闭完整通道掩盖半关闭语义。

另有2个SOCKS5集成用例，覆盖分片IPv4请求、域名由SSH测试服务处理、握手和业务数据连发、目标地址/端口白名单、IPv6报文解析及压缩地址匹配、不支持的认证/BIND/UDP/地址类型拒绝、握手中停止、统计不计握手字节。IPv6仅验证解析和转发拒绝，未验证IPv6目标实际连通；真实服务端及慢连接超时矩阵仍待补充。

新增原生协议测试包括：LPD两种文件顺序及逐字节分片、路径/长度/远程删除拒绝、落盘持久化、待处理作业取消、重复提交拒绝、submitting恢复为unknown；VNC桥错误Origin、token、重复token拒绝及真实SSH传输/关闭；X11大小端cookie替换、错误cookie拒绝、Xauthority选择与损坏输入、分片握手后的本地TCP转发。Windows提交仅使用夹具验证状态语义，没有实际纸张/分页结果。

`npm run test:native` 验证自编译NativeHost及系统RDP ActiveX安全配置、打印机枚举，不建立RDP连接。X11真实X Server应用、RDP登录/NLA/证书矩阵、VNC密码与各种编码/服务器、实体打印和长时性能仍未验证。当前RDP为实验独立窗口、X11依赖用户管理的显示服务器，不是完整M2验收。

桌面测试覆盖新建配置、密码输入、指纹确认、终端与文件视图复用连接、关闭终端后刷新文件视图，以及通过表单创建本地/远程/SOCKS5隧道、真实TCP收发、认证复用和停止。截图在本地生成的 `test-results/workbench.png`，不提交测试产物。隧道尚未通过真实OpenSSH、IPv6、GatewayPorts策略或长时性能矩阵。

启动回归直接执行 `tools/start.mjs`，通过 Windows 窗口 API 检查窗口可见与最小化恢复，使用独立临时用户目录。它覆盖隐藏窗口端到端测试无法发现的启动窗口问题；修复了启动器误设 `windowsHide: true`，并在页面加载后显式显示主窗口。

当前构建存在非阻塞的前端单包体积提示，以及Vitest配置加载器未来版本提示。尚未执行设计第12章的长时性能/10GiB/100终端测试、跨平台测试、真实目标服务器矩阵、Agent/MFA/硬件密钥互通和签名安装包测试；不能据此认定M1完整验收或M2套件已完成。

复现命令与功能边界见 [README](README.md)。

本轮终端侧栏验证：28 个测试通过；新增真实 SFTP 权限读回、非法权限、跨所有者访问和不存在路径拒绝。桌面流程验证默认左侧文件布局、主机栏自动收起、名称筛选、权限对话框、终端搜索定位、键盘调宽、隐藏/恢复及单次 SSH 认证复用。截图 `test-results/terminal-sidebar.png` 已人工检查。没有验证 Shell 当前目录自动同步（尚未实现）。

紧凑布局增量验证：类型检查、生产构建和 Electron 桌面流程通过。桌面用例验证任务中心默认在文件列表下方、顶部高度上限与折叠后空间回收、搜索按需展开、任务中心键盘调高、真实鼠标拖出浮动/拖回底部及左侧、浮动尺寸调整、任务折叠恢复和 localStorage 保存。拖动测试容许系统 DPI 换算造成的亚像素差异。原 SSH/SFTP、三个隧道模式、VNC 像素与键盘回传测试仍通过。已检查 `test-results/terminal-sidebar.png`、`terminal-collapsed.png`、`tasks-floating.png`。本次未变更协议服务，未重复运行协议单元测试。

连接分组树增量验证：类型检查、生产构建与完整 Electron 桌面流程通过。新增 UI 流程覆盖三级分组创建、组内新建连接并自动带入路径、父分组折叠、搜索自动展开、清空搜索恢复折叠、页面重新加载后的分组和折叠偏好恢复、无匹配提示。`test-results/connection-tree.png` 已检查。原 SSH/SFTP、任务面板布局、隧道及 VNC 流程均通过；本轮未变更协议服务和数据库格式。

右键分组菜单验证：类型检查、构建及完整桌面回归通过。新增覆盖列表空白处右键新建根分组、折叠分组右键新建子分组并自动展开、三级父路径自动带入、菜单新建连接、Shift+F10/方向键/Esc 与焦点恢复。已检查 `test-results/group-context-menu.png`；原 SSH/SFTP、任务面板、隧道和 VNC 流程仍通过。

分组删除验证：29 个单元/集成用例、类型检查、构建及完整桌面回归通过。数据库用例验证子树连接保留并归入默认分组、相近前缀分组不受影响、成员变化/版本冲突时不产生部分更新、默认分组不可删除。桌面用例验证加号只含新建菜单、取消删除不改变分组、删除有连接的子树后连接仍可用、父分组保留、空组删除、重新加载后的结果及默认组保护；随后完成 SSH/SFTP、隧道和 VNC 回归。

分组删除语义调整：按最新需求，删除分组不再保留或迁移其连接，而是在一个事务内删除子树全部连接配置及关联主机/凭据记录；活动连接和传输会阻止删除。类型检查、29 个单元/集成测试及构建通过，存储用例已改为验证实际删除、邻近分组保留和过期快照拒绝。桌面脚本已同步调整为验证删除后无连接并重新创建回归连接，本次未重复运行完整桌面流程；前述迁移默认分组的验证仅代表旧行为。

终端分屏与目录跟随验证：类型检查、33 个单元/集成用例、构建及最终 Electron 桌面回归通过。新增覆盖：混合上下/左右分屏几何、分隔条键盘调整、独立 Shell/输入序号、切换活动分屏后文件路径变化、含空格路径、失败 cd、关闭跟随后保持浏览位置、关闭两个分屏后原 Shell ID/认证不变。协议用例验证 cwd 查询所有者隔离、兄弟 Shell 生命周期和 /proc 不可访问时普通 Shell 回退；PID 标识单元用例覆盖分片、错误标识和大量无关输出。

本地 Git Bash 执行包装命令验证了引号及 exec 后 PID 不变；SSH/SFTP 夹具模拟 Linux /proc 链接与 cd 结果，尚未完成实际 Linux/OpenSSH、各类登录 Shell、chroot/tmux 环境的互通矩阵。`test-results/terminal-splits.png` 已检查。最终桌面回归也覆盖了此前分组删除新语义（连接配置一并删除）、SSH/SFTP、任务停靠、三个隧道模式及 VNC。

终端标题右键交互调整：类型检查、34 个单元/集成测试、生产构建和最终完整 Electron 桌面回归通过。验证单终端禁用分割、工具栏无分割按钮、显式打开三个终端后右键上下/左右排列、标签和分屏标题重命名、取消分屏后原滚屏内容可搜索、目录跟随切换、关闭分屏后原 Shell ID 保留；Shell 数为 3、SSH 认证次数为 1，布局操作未创建新 Shell。分组、任务停靠、SSH/SFTP、三个隧道模式与 VNC 回归通过。已检查最终 terminal-splits.png，侧栏任务中心仍在文件列表下方。新行为取代前述单标签创建额外 Shell 的旧分屏语义；临时标题和分屏布局不跨重启保存。

目录跟随误判修复验证：类型检查、37 个单元/集成测试与生产构建通过。新增真实回环 SSH 场景覆盖 SFTP /proc 查询禁止但 SSH exec 可用、探测延迟 2200ms、跟踪 exec 拒绝时普通 Shell 可交互。回退查询能跳过登录横幅并跟随含空格目录，未创建额外交互 Shell。本次未在用户截图中的远端主机验证，也未重复执行 UI 桌面回归（渲染层未变更）。现有终端需重新打开以初始化跟踪。

本机套件功能参考与统一菜单：逐个启动 Xshell、Xftp、Xlpd、Xmanager/Classic、Xconfig、Xstart 与 Passive；主界面观察记录见 docs/Xmanager_Power_Suite_8_Local_Reference.md，没有执行远端登录或打印互通测试。类型检查、47 个单元/集成用例、生产构建、完整桌面回归及 session-commands-smoke.mjs 专项桌面验证通过。新增验证快速地址/IPv6 解析与非法输入拒绝、保存并连接、已保存会话名称连接、菜单搜索/重命名/分屏、折叠恢复；已检查 session-commands.png。分屏保持两个 Shell 和单次 SSH 认证；原 SSH/SFTP、任务停靠、隧道、VNC 回归仍通过。

X11 会话管理增量（2026-10-01，Windows x64、Node.js 24.13.1）：`npm run typecheck`、`npm test`（10 个文件、64 个用例）及 `npm run build` 通过。新增 17 个用例覆盖配置失败回滚、所有者隔离、状态快照、命令退出/信号失败、取消等待中的 SSH/exec、迟到资源回收、启动超时、SSH 断开、失败重试和记录上限、32 通道限制、服务停止，以及非法 cookie 长度、非 ASCII 认证名、握手 EOF 和超时。

新增真实回环 SSH 集成验证 X11 请求、分片握手、伪 cookie 到本地 cookie 的替换、双向 TCP 数据、命令退出后已有通道继续收发、停止转发释放租约，以及原 SSH 连接仍能执行新命令。本地显示端使用 TCP 协议夹具，不是真实 X Server；尚未执行真实图形应用、OpenSSH/桌面环境互通及本轮 Electron UI 端到端回归。界面通过类型检查与生产构建；XDMCP、引擎管理和显示隔离仍未交付。保留原有 Vite 配置加载、前端包体积和 Node SQLite 实验性提示。

### 受管理 X Server、XDMCP 与图形 UI（2026-10-01）

本次结果更新上段的未交付状态。Windows x64、Node.js 24.13.1、Electron 44.4.5、官方 VcXsrv 21.1.16.1 环境下，类型检查、生产构建和 11 个文件中的 71 个单元/集成用例全部通过。新增覆盖独立 SSH 连接及租约释放、受管理显示故障回收、XDMCP 报文校验、来源检查、取消和显式启用条件。

全量检查曾触发已有 SFTP 续传用例的 20 秒总超时；单独诊断时功能通过，耗时 19.3 秒。仅将该多阶段用例的总时限调整至 40 秒，保留每阶段 12 秒等待上限；之后完整 71 项回归通过，未修改文件传输实现。

| 实际验证 | 结果 |
|---|---|
| `node tools/x11-engine-smoke.mjs` | 两个真实 VcXsrv 显示分别映射 xclock；交叉 cookie 被拒绝；停止其中一个不影响另一个；认证目录回收 |
| `node tools/xdmcp-smoke.mjs` | VcXsrv 与本机 UDP 显示管理器夹具完成 Query/Request/Accept/Manage，真实 xclock 窗口映射成功 |
| `node tools/x11-ui-smoke.mjs` | 实际 Electron 表单选择引擎、明确启用监听、两条独立 SSH X11 通道运行 xclock、独立停止、XDMCP 查询与桌面启动通过；带活动图形会话退出应用后，显示端口已关闭 |
| `node tools/smoke.mjs` | 完整桌面回归通过：分组、终端分屏与目录跟随、文件侧栏、任务面板拖动、SSH/SFTP 认证复用、三种隧道、内嵌 VNC 像素与键盘输入、关闭隔离及 Renderer 沙箱 |

已检查 `test-results/x11-managed-ui.png` 与 `test-results/xdmcp-ui.png`，会话状态、显示号、活动通道和停止操作可见。原生图形窗口独立于工作台；截图记录工作台管理界面，窗口映射另由 X11 查询验证。测试配置、引擎下载及截图均位于忽略目录，不提交生成产物。

本轮使用真实 X Server、真实图形客户端及真实 SSH 传输，但 SSH 服务端和 XDMCP 显示管理器为本机协议夹具；尚未获得实际 Linux/OpenSSH/显示管理器目标，不能认定 Linux 桌面登录、跨机器连接或长时运行已验收。VcXsrv TCP 使用 IPv4 通配监听，必须明确启用；独立显示/cookie 隔离不等同于仅回环可达。引擎及网络边界见 [适配决策](../docs/ADR-X11-VcXsrv.md)。

2026-10-10 套件工作区增量：类型检查、74 个单元/集成测试和生产构建通过；完整 desktop smoke 与最终 test:suite-ui 专项流程通过。新增服务用例覆盖本地目录所有者、越界路径、Windows 设备名/备用流、目录联接拒绝、同名下载拒绝和授权释放；LPD 用例验证同端口多队列映射、暂停、接收元数据、队列恢复、删除保护与暂存作业打印机快照。桌面验证实际 SFTP 上传下载内容、列表自动刷新、创建/进入本地目录、打印队列保存/暂停/启动/停止、LPD 作业入队和取消、X11 预设跨页面恢复。已检查 file-workspace.png、print-center.png。测试使用临时目录和本地 SSH/LPD 测试服务，未提交真实打印；本轮未修改 X11 协议引擎，未重复执行实际 X Server 测试。

2026-10-10 目录传输与终端工具增量：类型检查、13个测试文件中的78个单元/集成用例、生产构建通过。新增回环 SSH/SFTP 测试验证多层目录上传/下载、空目录、中文文件内容、重复执行幂等、已有目标不覆盖及排队源元数据变化拒绝；扫描器用例验证截断/重复/越界名称、深度与条目上限、目录联接、计划所有者、过期内容快照和 Windows 名称碰撞。

三组桌面验证通过：test:suite-ui 实际操作递归上传下载与目录比较预览，并回归打印队列和 X11 预设；test:terminal-ui 验证配色/字号应用不重建 Shell、偏好恢复、命令库恢复、多行命令只送达选中的第二个 Shell（首个 Shell 未收输入）及实际 UTF-8 文本导出；test:desktop 验证原有分组、分屏、目录跟随、任务停靠、SSH/SFTP、三种隧道、内嵌 VNC 和沙箱。新增目录夹具使原“权限”按钮定位不再唯一，桌面用例已改为定位 hello.txt 行；终端配色验证改为检查 xterm 实际绘制背景的滚动容器，未弱化色值断言。已检查 directory-transfer-preview.png 与 terminal-tools.png。最后的并发扫描收尾与导出名称修正后，类型检查、目录计划专项用例和生产构建再次通过。

本轮均使用本机测试服务和临时目录；未访问用户远端主机或提交实体打印。目录同步仅为缺失项补齐，终端导出仅为当前缓冲区快照；完整功能差距见第24章更新。


2026-10-10 Telnet 与持续日志增量：类型检查、16个测试文件中的87个单元/集成用例、生产构建通过。独立回环 TCP 夹具验证两条 Telnet 会话、TTYPE/NAWS、双向二进制协商、IAC 与 CRNUL 跨块处理、未知选项拒绝、重复协商、子协商长度限制、输入序号/所有者隔离、2MiB 输出背压与 ACK 恢复。存储用例验证 SSH/Telnet 编辑切换、配置导入导出和 SSH 服务在访问凭据前拒绝 Telnet 配置。

日志用例写入真实临时文件，验证 UTF-8/控制序列跨块、文本与原始字节结果、已有文件拒绝、重复开始/所有者隔离、终端关闭自动停止，以及文件大小/磁盘积压达到上限后仅停止日志。`npm run test:telnet-logs` 桌面专项通过：Telnet 无 SSH 认证提示、隐藏 SFTP 侧栏、任务中心仍可见；两条独立会话分别记录两种格式，隐藏标签仍有日志，命令只送达选中终端；分屏复用原会话，关闭一个终端自动结束其日志，手动停止另一日志后仍可交互且文件不再追加；日志管理和配置重新加载通过。已检查 telnet-split.png、terminal-logs.png。

`npm run test:desktop` 完整回归通过：分组、终端分屏/目录跟随、任务面板、SSH/SFTP、三种隧道、VNC 像素与键盘、关闭隔离及 Renderer 沙箱。所有新增验证使用本机测试服务和隔离临时用户目录；没有访问用户保存的远端主机。本轮未覆盖真实 Telnet 设备、传统编码、长时吞吐、磁盘掉电恢复或日志回放，不宣称完整套件验收。

最后复核补充了 Telnet 本地回显的退格字节膨胀额度检查，避免一次输入使未确认输出越过1MiB。扩展现有背压用例验证拒绝时不发送输入、不消耗序号，ACK 恢复后可继续输入；Telnet 集成用例、类型检查及生产构建再次通过。构建仍有既有的大块体积提示，不影响构建成功。


2026-10-10 本地与串口终端增量：类型检查、18个文件的93个单元/集成测试及生产构建通过。DeviceTerminals 用例覆盖 attach 前缓冲、512KiB ACK额度、1MiB硬上限、结束尾部、所有者/序号隔离、串口独占与重开、关闭幂等，以及服务停止期间晚到驱动的回收。

Windows集成测试使用真实 ConPTY PowerShell/CMD，验证独立会话、101×35尺寸查询、指定临时起始目录、Shell自行退出和显式关闭。串口使用官方 SerialPortMock 硬件绑定验证参数传递、分块中文接收、CRLF发送、本地回显、端口独占、设备移除及释放后重开；不代表真实串口线缆/驱动/流控验收。

`npm run test:device-terminals` 通过实际 Electron/utilityProcess 加载原生模块，验证文件菜单创建两种本地Shell、中文输出、Ctrl+C中断等待、参数恢复、已有终端分屏、独立命令路由、持续文本日志、关闭后原Shell进程不存在、CMD仍可继续交互及自然退出。桌面测试只枚举实际COM设备并检查配置表单，没有打开或写入这些设备；本地会话未污染远端主机列表和布局引用。已检查 local-terminals.png 与 serial-settings.png。初次桌面用例过早读取第二终端ID，已改为等待创建对话框关闭和两个终端挂载；串口选择框补充明确的可访问标签后完整重跑通过。

`npm run test:telnet-logs` 与 `npm run test:desktop` 回归通过：Telnet/日志、SSH/SFTP、原有分组/分屏/目录跟随、任务面板、三种隧道、内嵌VNC及Renderer隔离。本轮数据均位于独立临时用户目录，不访问用户远端主机。构建仍有既有的大块体积提示。

依赖锁定 node-pty 1.1.0 和 serialport 13.0.0；使用随 node-pty 包提供的 ConPTY DLL，避免系统ConPTY清理辅助进程路径的问题。相关原生模块由构建external保留，必须保留node_modules及其worker/native资源。未验收WSL、其他平台、传统设备编码、串口信号手动控制和长时吞吐。

分屏截图最初捕获到 ResizeObserver 尚未完成适配及 ConPTY 重绘中的瞬间；诊断显示第二终端仍使用原窗口宽度。桌面用例增加尺寸稳定、分屏内执行命令及可见行断言，避免把缓冲中有文本等同于屏幕已显示。最后的本地终端状态文案调整后，类型检查与构建再次通过。

最终含尺寸稳定及分屏可见行检查的 test:device-terminals 已完整通过，截图可见两个实际终端及分屏内命令结果。


2026-10-10 紧凑工作区调整：类型检查、93个单元/集成测试与生产构建通过。首页替换为快速连接，工具配置拆成专用标签，X11 子页与打印配置展开均使用现有服务接口。

更新后的 test:desktop 通过 SSH/SFTP、分组/子分组、双击会话、目录跟随、终端分屏与任务面板、三种隧道、VNC 像素/键盘及 Renderer 隔离回归。原行内按钮回归暴露悬停覆盖名称的问题，已移除覆盖层并通过实际双击路径验证；主机列表开关移到紧凑工具栏。

test:suite-ui 通过递归上传/下载、中文/空目录、冲突预览、打印队列启动/停止/持久化与 X11 预设恢复。新增关闭打印管理标签后的持续监听断言，重新打开管理页后通过真实回环 LPD 连接接收作业，确认关闭页面不结束后台服务。测试只使用本机夹具和临时用户目录，没有访问用户保存的远端主机或提交实体打印。

本轮未修改 X11 协议引擎，未重新执行真实 X Server 互通测试；X11 图形应用/显示/XDMCP 子页导航及启动预设由 UI 测试覆盖，不能据此新增真实远端兼容性声明。构建保留已有大块体积提示。

最终 test:workspace-navigation 通过：主页地址预填、主机列表显隐、紧凑行高度、键盘右键菜单/Escape 焦点恢复、复制配置 ID 隔离、工具标签复用/上下切换、X11 子页输入保留、打印配置默认收起、能力页面、管理标签关闭，以及 CMD 在工具切换后保持输出并继续接收命令；最后显式关闭 CMD 标签。已检查 compact-workbench.png、compact-x11.png、compact-print.png。最终类型检查与构建通过，git diff --check 无错误。


2026-10-10 菜单、本地化与主题：最终类型检查、英文资源覆盖检查、19 个文件的 104 项单元/集成测试及生产构建通过。新增偏好校验/损坏恢复/保存失败不发布、翻译占位符、用户数据保留、SSH 服务端提示与主机指纹保留用例；npm run check 已纳入资源检查。

五组桌面回归通过：test:appearance、test:suite-ui、test:terminal-ui、test:workspace-navigation、test:desktop。菜单和外观用例验证 Alt 访问键、子菜单左右导航、灰色不可用命令、折叠后用访问键重新打开、关于对话框、四种配色与系统主题变化、中英文持久化、名为“文件”的用户连接不被翻译，以及现有 CMD 在语言/主题切换后保持 terminalId 和输出并继续交互。剪贴板通过固定 IPC 测试粘贴，测试替换 Electron clipboard 方法，不修改用户真实剪贴板。

套件用例通过“命令 → 向右/向左传输”执行实际回环 SSH/SFTP 上传下载，并检查无选择时的禁用状态；通过“文件 → 新建队列”和“队列 → 启用 / 暂停”验证打印菜单与原队列服务一致。继续覆盖递归/空目录/中文、冲突预览、关闭打印页后持续监听、X11 预设恢复。终端工具测试验证子菜单文本导出、快速命令路由、独立终端配色保存。完整桌面回归保留分组、目录跟随、分屏、任务面板、三种隧道、SSH 内嵌 VNC 和 Renderer 隔离检查。

参考观察与桌面测试分开执行：最初一轮桌面运行被本机参考窗口交互干扰后中断；关闭本轮参考进程后顺序重跑通过。最终仅认证文案、关于窗口和折叠菜单恢复的小修改完成后，类型检查、资源检查、构建及 appearance 回归再次通过。已查看 appearance-light.png、appearance-contrast.png、appearance-english-menu.png、workbench.png 和 file-workspace.png。构建仍有既有大块体积提示，不影响产物生成。

此轮没有增加真实远端 Xmanager/FTP/RDP 或实体打印兼容性结论；系统对话框/协议诊断仍可能使用原语言。自动审批以策略禁止为由拦截了中断测试临时目录 hornet-ui-Ok5gWE 的清理，该目录保留，未绕过拦截。


2026-10-11 启动会话窗口：类型检查、英文资源覆盖、20 个测试文件的 106 项单元/集成测试及构建通过。说明使用既有 options_json，修改时间取后端 updated_at，无 schema.sql 改动；新增测试验证旧配置、说明保存/清空/导入、其他 options 保留及客户端时间戳不被信任，启动设置仅显式 false 才关闭。最后的存储返回值归一化调整后，类型检查、资源检查和 7 项相关测试再次通过。

新增 test:sessions-ui 通过默认弹出、关闭后仍默认弹出、不自动连接、取消启动显示后的刷新持久化、Alt+O/工具按钮重开、实际新建/编辑/复制/删除、父子分组筛选及创建、搜索/排序、中英文切换、Enter 连接本机 SSH 夹具和认证/指纹核验。已检查 sessions-startup-empty.png、sessions-populated.png，七列表和浅灰/白/蓝配色布局正确。首轮仅因测试误用既有英文译名 Sessions（实际为 Session）失败，修正定位后通过。

外观回归 test:appearance 通过：菜单访问键和子菜单、四套配色/系统跟随、语言持久化、剪贴板粘贴及切换外观后本地终端连续运行。现有 UI 测试通过统一辅助函数显式关闭启动选项，以正常用户操作进入原场景；生产代码不使用测试标志隐藏启动窗口。

工作区导航 test:workspace-navigation 通过：紧凑布局、复制配置身份隔离、键盘菜单、工具页表单保留和本地终端连续运行。构建仍存在既有大块体积提示；本轮未增加真实远端或实体打印兼容性结论。

最终会话窗口补入 Alt+S 切换启动显示、Alt+C 连接、Alt+N 新建，Escape 优先关闭新建下拉菜单。类型检查、生产构建和 test:sessions-ui 再次通过，新增 Alt+S 切换往返断言；最终 git diff --check 无错误。


2026-10-11 会话功能补齐：严格类型检查、英文文案覆盖、23 个文件的 117 项单元/集成测试及生产构建通过。新增同标签重连成功/失败、迟到资源回收、重复重连抑制、广播关闭目标移除、录制字节/时间/尺寸和损坏格式拒绝、跳板引用事务/导入重映射，以及真实两级 SSH 跳板 SFTP、逐跳指纹、认证失败、指纹改变拒绝、认证超时取消。补充精确的录制时间 0/50/300ms 断言和文件格式错误文案后，录制测试再次通过。

桌面 test:session-advanced 已验证选择两个终端广播而第三个不接收、重连保留标题/分屏/标签总数且不增加共享 SSH 握手、重连后退出广播、真实录制文件离线回放和定位时无服务器输入、全部重连、关闭其他/全部标签，以及通过新建连接表单添加跳板后完成逐跳认证和 SFTP 浏览。首轮录制断言错误地假定夹具逐键回显不插入 echo:，改用一次性文本输入后通过；不是将失败测试标记为成功。已查看 recording-playback.png。测试使用独立临时目录及回环服务器，无用户主机/实体打印操作。

最终 test:session-advanced 通过，包括录制时间间隔不少于 200ms、实际拖动回放和跳板表单连接。test:telnet-logs 修正沿用旧菜单名“快速命令”的定位为“快速命令管理器”后通过：原文本/原始日志、隐藏终端持续记录、停止不影响交互，以及新增同标签 Telnet 重连和新连接实际输入断言。最终类型检查、英文资源检查、生产构建与 git diff --check 通过。构建仍有既有大块体积提示。此次未验证实体设备，也未交付 FTP/FTPS、完整双向同步、脚本自动化、多编码或 RDP 内嵌，不能声明全部缺口关闭。


## 2026-10-11 多编码与脚本自动化

新增终端编码单元测试覆盖 9 种双向编码和逐字节分片、Telnet IAC/NVT、切换时残留字符；SSH/Telnet 回环协议和 SerialPortMock 集成覆盖存储/导入、原始发送字节、运行中编码隔离、所有权/版本拒绝、串口回显及 .hrec UTF-8 内容。发现 iconv-lite 0.7.3 的流式 GB18030 四字节字符在最后一个单字节块解码时仅产生高代理项，实际接收改为 ICU TextDecoder；ISO-8859-1 单独 Latin-1 处理以避免浏览器别名。GB18030 emoji 的固定字节回归已通过。另验证非法 UTF-8 转为替换字符后体积膨胀仍限制在 1 MiB，ACK 后继续排空无丢字节。

脚本测试覆盖同步快速回包、跨包 UTF-8/ANSI、顺序消费匹配、不匹配超时、暂停期间取消、发送未完成时取消、关闭/注销目标、重复运行拒绝、128 KiB 输出与 30 分钟时限。运行不执行代码字符串，只解释 send/wait/delay；没有跨终端自动重定向或自动重发。

test:terminal-automation 已通过，实际 Electron 界面保存 GBK 配置、新建两个终端、编辑保存中文脚本、发送/等待/延时执行、重开读取、超时及停止、切换 UTF-8、重连恢复 GBK、终端关闭停止运行并禁用再次执行；断言另一个终端未收到输入。查看 terminal-automation.png 后压缩步骤选择框、扩展命令输入区，修正后的桌面测试再次通过并复查截图。test:session-advanced 与 test:telnet-logs 亦通过，覆盖此前跳板、广播、重连、录制/离线回放和日志能力。均使用独立临时用户目录/回环服务/虚拟串口，没有连接用户保存的真实主机或访问实体打印机。

依赖新增 iconv-lite 0.7.3（发送编码），文档参考 https://github.com/pillarjs/iconv-lite 。npm audit 报告已有构建依赖 source-map-js <1.2.2 的 1 项 high（GHSA-68fv-2mgg-jv7q），不是新编码依赖；本轮未执行全局 audit fix。构建仍有既有包体积提示。真实设备验收、全部专有脚本 API 和套件剩余协议功能未宣称完成。

最终 npm run check 通过：类型检查、英文资源检查、26 个文件 / 137 项单元和集成测试、生产构建；git diff --check 通过。输出膨胀防护修改后对应 Telnet/编码 6 项集成测试及完整检查均重新通过。


## 2026-10-11 双向文件同步与覆盖策略

本轮 npm run check 通过：28 个文件 / 146 项单元与集成测试、类型检查、英文资源检查、生产构建。新增规划器验证双向并集、内容相等、时间容差、单向约束、明确优先侧、双方副本编号、链接/临时文件/Windows 名称冲突与后代阻断。首轮发现大小写冲突仅显示一个代表名称，已修复为预览列出全部冲突名称，原有目录预览测试恢复通过。

集成使用真实回环 SSH/SFTP。测试夹具在 SFTP VERSION 帧中声明 posix-rename 并处理实际扩展请求，未在生产代码伪造扩展能力。验证上传和下载覆盖、两侧独有文件/空目录、mtime 保留、再次比较没有重复文件任务、同大小同时间外部修改拒绝、缺少原子扩展原件保持、传输中目标改变拒绝、提交前取消原件保持和双方另存副本。

npm run test:file-sync 通过实际 Electron 操作：双向预览的逐项方向、关闭预览无写入、改变策略重新比较、两向覆盖、相同内容跳过、时间接近保留冲突、保留双方生成不同副本并保留两侧原名。首轮测试脚本误用了不存在的 tasks.list，改为实际 task.list 后完整通过；不属于产品路径失败。已查看 file-sync-preview.png，表格、策略选择与执行按钮正常。npm run test:suite-ui 通过原本地/远端传输、递归目录、空目录/中文名、冲突预览、打印队列接收取消/持久化、X11 预设恢复。全部使用临时授权目录和回环服务，不访问用户主机、不提交实体打印。

覆盖前进行 SHA-256/元数据复核并原子替换；文件系统及 SFTP 未提供条件式 rename，因此不能保证外部写入者在最后复核与提交之间不发生竞争。当前服务对同一目标任务串行调度。目录批次不是事务，已有任务/目录不回滚，.part 可能保留。没有删除传播、同步基线、定时同步、逐文件策略；FTP/FTPS、高级图形/打印、RDP 内嵌仍待完成。构建保留既有大块体积提示。


## 2026-10-14 更多语言与主题

最终 npm run check 通过：28 个文件 / 148 项单元与集成测试、类型检查、语言目录检查及生产构建。新增语言/主题组合偏好恢复与系统跟随、非法字段单独恢复、原偏好兼容、八种菜单语言、英文回退、日期 locale、完整繁体目录、全部词典占位符及终端配色 schema 检查。语言资源完全本地，五种新增非中文语言各 267 条常用 UI 文案；详细帮助仍回退英文，不宣称完整翻译。

生成繁体目录时最初使用 Windows 转换 API 的非终止缓冲区导致末尾多余字符，菜单固定预期测试发现后已修正为显式包含字符串终止符并按返回长度读取。初次完整检查还发现已有 FTP 配置保存会给 SSH options_json 加入 ftpSecurity:null，已修正为仅 FTP 保存此字段、其他协议移除此字段，存储回归及最终完整检查通过。

npm run test:appearance 最终通过：实际 Electron 切换八种语言菜单、十一套不同界面背景色和系统深浅跟随；运行中的 CMD 终端逐一应用新增八套终端配色并检查实际绘制背景，terminalId 和输出不变且继续输入。语言快捷键可达、中文用户连接名不变、剪贴板测试、打印上下文、旧偏好及新增法语/Nord 重启恢复通过。最初终端颜色断言选择了旧 viewport/透明 screen 容器，改为当前 xterm-scrollable-element 实际背景节点后完整通过；截图可见 Dracula 终端颜色本已正确。

已查看 appearance-nord.png 及失败阶段的终端截图：设置页选择框、提示、按钮和终端内容正常。截图与测试均使用临时用户目录，未连接用户真实主机。构建仍报告既有大块体积提示。根目录运行的一次单测生成 node_modules/.vite 缓存；自动审批拒绝清理该缓存（blocked by policy），未重试或绕过，保留该非源码文件。


## 2026-10-14 GitHub / VS Code / Visual Studio 配色

增加七个界面与终端主题：GitHub Light/Dark、VS Code Light/Dark Modern、Visual Studio Light/Dark/Blue。所有新增终端方案包含 ANSI 16 色；三个系列的标签补齐八种语言，五种非中文语言的本地 UI 目录增至 274 条。VS Code Modern 背景及强调色参考官方内置主题源文件：https://github.com/microsoft/vscode/blob/main/extensions/theme-defaults/themes/dark_modern.json 与 light_modern.json。本软件按现有控件适配这些配色，未导入扩展或第三方样式脚本。

类型检查、语言目录检查、13 项 appearance 单测及最终生产构建通过。npm run test:appearance 通过：18 个固定界面方案颜色组合不同，新增七个方案的背景色及 color-scheme 符合预期；Visual Studio Blue 深蓝菜单栏实际渲染。七套新增终端配色逐一在运行中 CMD 热更新并校验背景，原 terminalId 与输出保留，后续输入成功。八种语言菜单、系统跟随及新增 Visual Studio Blue / 法语重启恢复均通过。浅色方案允许背景同为白色，以正文、面板和主按钮的联合颜色区别，而非人为改变参考背景。

已查看 appearance-visual-studio-blue.png 和 appearance-github-dark.png，选择框、焦点、正文与按钮显示正常；测试使用独立临时用户目录。构建保留既有包体积提示。

## 2026-10-14：0.0.1 二进制发布

- `npm run check` 通过：类型、语言目录、28 个测试文件 / 148 项测试及构建。
- `npm run test:release` 通过：稳定版本输入校验、完整七安装包集合、校验文件生成、额外源码归档及空文件拒绝。
- Windows `npm run package:dir` 通过；afterPack 检查首方运行文件白名单、源码及 source map 排除、后台与原生辅助程序解包位置。
- `npm run test:package` 使用真实打包 EXE、独立临时数据与回环 SSH fixture；验证沙箱 preload、SQLite、utility process、SSH/SFTP、原生 RDP 探测及 ConPTY 打开关闭。测试不连接用户已有主机或进行实体打印。
- 初次 Electron 原生重建因本机没有 Python 失败；适配器使用 Node-API，改为目标 Electron 加载验证，依赖包预构建/本机生成内容随包解包。
- 隐藏打包窗口截图曾超时；验收脚本保留功能断言，去掉截图依赖，并在清理时绕过交互退出确认。
- 私有仓库新增版本标签/手动发布工作流，五个本机架构 runner；公开 release 仅接收七个精确安装包与 SHA256SUMS，全部上传后公开草稿。
- 公开仓库只初始化下载 README；RELEASE_TOKEN 通过 GitHub API 加密保存为私有仓库 Actions secret，没有写入源码或日志。
- 首版无商业签名/Apple 公证，Windows 专用适配器支持范围已写入公开说明；ASAR 不作为源码加密。跨平台云端构建结果另行核验。

- 云端 Windows 首轮检查暴露测试 fixture 的 8.3 短路径差异：RUNNER~1 与 runneradmin。三个测试文件的临时根目录改用 realpath；文件授权与传输目录身份检查保持不变。针对性 16 项测试和 typecheck 再次通过。
- 本机 Windows NSIS 安装包已生成：Hornet-Remote-Suite-0.0.1-windows-x64.exe（104214841 字节）。

- 云端完整检查已通过（148 项现有测试 + 发布校验）。首轮跨平台打包识别并修正 macOS Electron.app 分发根路径、DEB 必需 homepage 元数据；发布白名单按 Linux 目标实际架构名称使用 x86_64.AppImage / amd64.deb。

### 0.0.1 正式发布结果

- 私有 Actions [38531383165](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38531383165) 全部成功：verify、Windows x64、macOS x64/arm64、Linux x64/arm64 与 publish。
- 五个平台均通过目标 Electron 原生适配器加载、首方包内容白名单检查、实际打包程序的独立存储及回环 SSH/SFTP 验收；Windows 另通过原生辅助程序及 ConPTY 验收。
- [公开 v0.0.1](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.1) 已正式发布：七个安装包与 SHA256SUMS；draft=false。
- 已从公开下载地址读取 SHA256SUMS，逐一核对七个安装包与 GitHub asset SHA-256 digest 一致。公开 Git 仓库树只有 README.md；源码仓库 API 确认 private=true。
- 源码发布标签 v0.0.1 保留在构建提交 79d87a5；本段验收记录作为后续文档提交，不移动已发布版本标签。

## 2026-10-14：0.0.2 安装版启动修复

- 在实际已安装 0.0.1 中复现：空数据库启动正常；已有 LF 校验值数据库导致后台退出。读取安装目录 schema.sql 为 CRLF，其摘要为 584cdfbb32a6226af5ae6aea53c5de66eb2c465b128bc5fd939de4720caf9d18；用户数据库只读取迁移元数据，摘要为 LF 对应的 b10a4a5cbfa2942482edd781889e74940a5de803f43c3ec4f27fbc7d8e122a12。没有删除或修改用户数据库。
- Storage 规范 SQL 换行，仅接受准确对应的 LF/CRLF 摘要；规范历史 CRLF 迁移记录，保持表结构和配置；新增四种文件/历史摘要组合、配置保留和未知摘要拒绝回归。
- build 输出统一 LF，并增加 schema.sql 的 Git LF 属性。后台初始化捕获错误并发送安全启动原因，主进程在退出前接收具体原因。
- npm run check 通过：typecheck、locales、28 个测试文件 / 149 项测试、build；2 项发布校验通过。
- 实际 0.0.2 打包 EXE 在独立 LF / CRLF 历史数据库中启动成功，保留连接并完成 SSH/SFTP、Windows 原生辅助程序和 ConPTY 检查。原打包目录遇到文件占用，因此在隔离 patch-check 目录构建验证；没有终止用户应用。
- 注入未知数据库摘要验证：拒绝启动并向主进程报告“数据库版本不兼容”；不再只显示“后台服务退出”，也不会打印完整压缩后台代码。
- 发布工作流对五个平台增加 LF/CRLF 历史数据库升级验证；补丁版本为 0.0.2，保持 0.0.1 的历史发布不变。

### 0.0.2 发布验收

- 私有 Actions [38541491008](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38541491008) 的完整检查、五个平台构建、各平台 LF/CRLF 历史数据库启动与连接保留测试、publish 均成功。
- [v0.0.2](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.2) 已公开并设置为 latest；八个附件齐全，七个安装包摘要与公开 SHA256SUMS / GitHub asset digest 一致。
- 更新公开 README 与 0.0.1 发布说明，明确使用 0.0.2 覆盖升级且无需删除数据库。源码标签 v0.0.2 保持在修复提交 42916e1；本段验收文档独立提交，不修改已发布标签或安装包。

## 2026-10-14：0.0.3 终端剪贴板与内容菜单

- 根因：Electron 44 readText/writeText 返回 Promise；旧主进程未 await readText，将 Promise 放入 IPC 返回值导致 structured-clone 错误；旧测试同步替身掩盖了问题。现已 await 两个接口并在 preload 串行排队。
- 内容菜单包含复制、粘贴、全选、清屏及搜索；右键按下保存选区快照，正确激活对应分屏；支持键盘菜单、焦点恢复、无选区/关闭会话禁用及多行确认。八种语言名称与主题样式已配套。
- `npm run check` 通过：typecheck、locales、28 文件 / 149 测试及 build；2 项 release 校验通过。`test:clipboard` 与 `test:appearance` 通过。
- Windows 真实打包 EXE 的 `test:clipboard:package` 通过：异步读写、连续请求顺序、鼠标选字、编辑菜单、右键菜单、双分屏目标、键盘菜单/快捷键、多行取消、超长拒绝、写入失败恢复和已关闭终端保护。真实系统剪贴板及用户既有主机不参与测试。
- 隐藏打包窗口曾延后分屏 fit（37 行到 17 行），让测试选区在右键时被清掉。验收关闭隐藏窗口的后台节流，并在测量字符位置前完成布局；保留原有功能断言。查看 terminal-context-menu.png，菜单文字、快捷键与布局正常。
- 发布工作流新增各平台实际打包程序的剪贴板/右键回归；版本 0.0.3。

- 云端首轮 verify、Windows、Linux x64/arm64 全部通过；两个 macOS 的失败点为分屏 fit 替换文本节点，导致跨两次 RPC 的 boundingBox 为 null。验收改为在同一次 renderer 调用读取连接节点的矩形，并等待两次一致后发送真实鼠标双击；原有复制/粘贴与选区断言不变。本机打包回归通过，重新触发云端验收。

### 0.0.3 发布验收

- 私有 Actions [38553972863](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38553972863) 全部成功：完整检查、Windows x64、macOS x64/arm64、Linux x64/arm64 与 publish。每个平台实际打包程序均通过历史数据库升级与剪贴板/终端右键菜单验收。
- [v0.0.3](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.3) 已公开并设为 latest，七个安装包与 SHA256SUMS 齐全；逐一核对校验文件与 GitHub asset SHA-256 digest 一致。
- Windows 安装包 SHA-256：`e7648fac6fd7ac0ff30bcdc34c63b7c24f0eb499e72e537d04ce9992703ac2c9`。
- API 确认源码仓库仍为 private，公开 Git 树仅 README.md。源码发布标签 v0.0.3 保持在构建提交 0f6986b，验收文档独立提交；没有修改用户实际安装目录、数据库、远端连接或系统剪贴板。

## 2026-10-15：0.0.4 后台存活与大文件校验

- 根据截图排查出风险路径：旧 watchdog 以墙钟时间判断 20 秒缺少心跳即 kill；SFTP 子系统没有错误事件处理；后台退出后新调用仍等待 IPC 超时。当前使用活动时间、显式电源事件、长调度间隔宽限、30 秒后探测及再等待 15 秒的失联判断；已退出后台立即拒绝新请求。未取得用户故障当时的进程退出码，不能据此认定所有“服务停止”均来自同一原因。
- SFTP 优先在已认证 SSH 连接执行完整 SHA-256；路径严格引用，stdin 重定向避免输出文件名解析；限制通道打开时间和输出大小，要求成功退出及有效摘要。禁止 exec、缺少命令、无效输出或超时回退原有流式完整校验，按 SSH Client 缓存不支持状态。取消仅销毁本次哈希通道。
- 保留源前后完整哈希、元数据复核、续传前缀、覆盖目标内容校验和原子提交。修正续传时过早创建另一路可读流、可能在等待期间产生未处理错误的路径；局部 SFTP 错误失效对应缓存通道，旧通道迟到关闭不清除新通道。
- 任务事件增加可选 verification 字段，150ms 节流显示流式字节数，远端摘要计算显示方式和起止；不将远端起止冒充逐字节实时进度。状态切换和重载清除暂态进度。FTP/FTPS 继续流式校验并显示字节进度；流式哈希使用 60 秒无数据超时，不限制整个大文件校验只能运行固定时长。
- 新增单元/集成覆盖模拟休眠一小时、响应中断与探测、请求超时、后端退出后立即失败、远端哈希无回读、兼容回退、取消、坏摘要、通道打开超时与迟到回调、停滞流、特殊路径和 SFTP 错误恢复。既有续传、同步覆盖竞态和取消回归继续通过。
- 本机真实 Windows 0.0.4 解包 EXE 已通过启动/历史 LF 数据库保留/回环 SSH-SFTP/原生辅助程序/ConPTY，以及新传输可靠性验收。4MiB 上传完整校验后 SFTP 读取字节数为 0；下载读取字节数恰等于文件大小；校验期间 X11 状态查询可响应。这里验证的是数据流量，不是用户网络上的 GB 级耗时基准。
- 所有测试使用临时存储与本机夹具，没有连接用户既有主机、修改用户安装目录、读写真实剪贴板或访问实体打印机。
- 最终 `npm run check` 通过：类型、八语言资源、31 个测试文件 / 162 项测试及构建；2 项发布校验通过。本机 0.0.4 解包程序的 `test:package`、`test:transfer-reliability:package`、`test:clipboard:package` 全部通过。构建保留已有包体积提示；云端五平台发布验收结果另行记录。

### 0.0.4 发布验收

- 私有 Actions [38693476552](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38693476552) 的完整检查、五个平台构建与实际打包程序验收、publish 全部成功；每个平台均完成新增传输可靠性测试及既有数据库/剪贴板回归。
- [v0.0.4](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.4) 已公开并设为 latest；七个安装包和 SHA256SUMS 齐全，校验文件七行逐一与 GitHub asset digest 一致。
- Windows 安装包 SHA-256：`1ba6b74153b9db9323b7dde1c57a1c29f4b4cdbd99efcdad14a853cabcd4c76d`。
- 源码仓库仍为 private，公开 Git 树仅 README.md。源码标签 v0.0.4 保持在构建提交 3f5b7a9；公开下载说明与本验收记录作为后续文档提交，不移动已发布标签。

## 2026-10-15：0.0.5 无响应时的退出保障

- 用户进一步描述“空闲后 IPC003、整个界面不可用且关不掉”。只读检查本机原安装路径的 EXE 版本为 0.0.3；没有升级、终止或修改用户实际运行程序。0.0.4 的修复尚未进入这份安装；仍不能把所有空闲超时归因于同一路径。
- 检查发现 0.0.4 及以前的关闭流程仍在弹出确认框前 await backend.task.list，默认可能等 120 秒；确认后又串行等待后台和日志，没有覆盖全过程的硬截止时间。此路径足以解释后台无响应时关闭迟迟不出现。
- 新 ExitController 使用任务事件缓存立即确认，合并重复点击；取消保留程序。接受退出后并行尝试后台和日志清理，最多等待 5 秒，再使未完成请求失败、终止后台与主进程及主进程持有的 RDP 辅助程序；窗口销毁不等待 renderer beforeunload。5 秒指清理等待预算，操作系统进程退出及测试观察可稍晚。
- 32 个测试文件 / 166 项测试、类型/翻译检查及构建通过，2 项发布测试通过。新增单元覆盖立即提示、取消、重复点击、清理永不完成、清理失败以及强制停止的幂等性。
- 开发程序与真实 0.0.5 Windows 解包 EXE 的 test:shutdown 均通过：在隔离测试进程中拦截 UtilityProcess 调用，让普通请求和 shutdown 永远无回应；第一次关闭能立即确认并取消；第二次关闭前故意使 renderer 无限循环，仍以 exit code 0 退出，且原协议后台 PID 不再存活。观察退出约 5.9 秒（含轮询间隔）。故障注入只在测试驱动中，不给正式应用增加故障开关。
- 首次测试程序已经正常退出，但测试驱动在退出后重新调用 Playwright app.process() 获取已释放的对象而失败；改为启动时保留子进程对象，再观察退出码，原功能断言不变。后续开发和打包测试均通过。
- Windows 真实 0.0.5 EXE 的既有 test:package 同样通过：历史 LF 数据保留、后台、SSH/SFTP、原生探测及 ConPTY。新故障验收加入所有平台发布门禁；云端发布结果另行记录。

### 0.0.5 发布验收

- 私有 Actions [38715049900](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38715049900) 最终完整检查、Windows x64、macOS x64/arm64、Linux x64/arm64 及 publish 全部成功；各平台均验证后台不回请求及 renderer 故意卡住后仍可退出，主程序退出码 0 且协议后台 PID 消失。
- 初轮 Linux ARM64 在已有启动验收中等待会话窗口 5 秒超时，之后测试清理主动退出，产生 loadURL ERR_FAILED；尚未进入新的退出测试。保留相同提交与全部断言，仅重跑失败任务，LF/CRLF 启动、剪贴板、传输及退出验收均通过；没有移动版本标签或跳过失败平台。
- [v0.0.5](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.5) 已公开并设为 latest；七个安装包与 SHA256SUMS 齐全，校验文件七行与 GitHub asset digest 逐项一致。
- Windows 安装包 SHA-256：`6cbf92837cffb6e8ce9021cd70d6a77681e1fe1bb81e5c7ed1aa098750832dfd`。
- 源码仍为 private，公开仓库 Git 树仅 README.md。源码 v0.0.5 保持在构建提交 02fd125；发布验收与下载说明单独提交，不修改已发布包或标签。没有升级用户实际安装目录，本机检测到的原目录版本仍为 0.0.3，需由用户覆盖安装新版后使用。

## 2026-10-15：0.0.6 应用 Logo

- 使用用户提供的 Logo.png，原始文件逐字节保存到 assets/branding/source.png，SHA-256 为 5c0a7f549bf70b2c6cd0d5499c074530335330772c3f7b4022d3f9a2083e695a。使用现有锁定 electron-builder 配套图标转换工具生成 ICO、ICNS 和多尺寸 PNG；只裁掉两侧外边距适配方形图标，保留完整图形、背景、配色与比例。
- 配置 Windows 应用、NSIS 安装/卸载程序、快捷方式，macOS 应用，Linux 应用图标；运行时窗口、macOS Dock、Windows 原生 RDP 窗口、关于窗口和 favicon 使用同一 Logo。菜单栏保持原有紧凑布局。生成资源随私有源码保存，构建不依赖用户下载目录。
- npm run check 通过：类型、八语言资源、32 个文件 / 166 项测试及构建；2 项发布测试通过。Windows 0.0.6 解包 EXE 已通过 test:package，原生适配器、安装包源码白名单检查通过。实际提取并查看主程序及 NativeHost.exe 内嵌图标，均为新 Logo。
- 测试只使用临时数据与本地夹具，未修改用户现有安装、连接或配置。完整五平台发布验收结果另行记录。
- 关于窗口图片首次检查在异步解码完成前立即读取 naturalWidth，导致断言失败；失败截图显示图片随后正常加载。改为轮询等待图片 complete 且 naturalWidth 为 256，不改动产品资源路径。
- 最终 test:appearance 通过，关于窗口实际图片加载完成且原始尺寸为 256；已查看 about-logo.png，显示正常。八语言、十八套界面主题与运行中终端配色/会话连续性验收同时通过。

### 0.0.6 发布验收

- 私有 Actions [38719903012](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38719903012) 首轮全部成功：完整检查、Windows x64、macOS x64/arm64、Linux x64/arm64 和 publish。实际打包程序的历史数据库兼容、终端剪贴板/右键菜单、传输校验与后台响应、后台及 renderer 无响应时的退出验收均通过。
- [v0.0.6](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.6) 已公开并设为 latest；七个安装包和 SHA256SUMS 齐全，校验文件七行与 GitHub asset digest 逐项一致。
- Windows 安装包 SHA-256：6a52f979cebac9a4dc7ec0aa4595c8ed862f385d6d82cf2688f506c4bcf91ccc。
- 源码仓库仍为 private；公开仓库 Git 树仅 README.md。源码标签 v0.0.6 保持在构建提交 33edcba，发布验收与下载说明单独提交，不移动发布标签或修改已发布安装包。用户原安装目录及配置未被修改。

## 2026-10-15：0.0.7 透明 Logo 与合并标题栏

- 使用用户新提供的透明 PNG（1358×1159），逐字节保存原始文件；SHA-256 为 0083b15c9340c664dc43a752800b290c3b8b19b5111ad7a993f6e90934bec8d4。使用透明留白将完整图片等比居中置入方形，保留 alpha、完整图形与配色，不绘制背景；重新生成 ICO、ICNS 和多尺寸 PNG。
- 使用 Electron 官方 custom-title-bar 模式：titleBarStyle hidden 配合 Windows/Linux 原生窗口按钮覆盖层；macOS 保留系统交通灯按钮。移除独立白色标题区域与可见应用名称，透明图标与菜单位于同一条 36 DIP 顶栏。窗口元数据名称保留，便于任务栏、辅助技术及系统切换器识别。
- 顶部空白和图标区域可拖动，菜单明确排除拖动；按原生按钮安全区域布局，macOS 额外预留左侧按钮空间。主题切换更新顶栏与原生按钮颜色，配色 IPC 通过现有发送方授权和严格十六进制颜色 schema，不经过协议后台。折叠工具栏保留标题菜单和窗口按钮。
- 新增 test:titlebar 和对应实际打包验收，验证透明像素、图片解码、菜单处于 y=0、无可见产品名、原生覆盖层可见、主题/按钮配色同步、拖动与点击区域、窄窗口、折叠及 Alt 菜单；Windows/macOS 验证最大化、还原与最小化，Linux 无窗口管理器的 Xvfb 仅验证尺寸与菜单。
- 初轮窄窗口检查把 setSize(1024) 后的 renderer 宽度错误假定为不超过 1024，Windows 最小客户区及 DPI 约束实际得到 1026。测试改为确认进入小于 1100 的窄窗口，再严格检查菜单与拖动安全区域，不改变应用窗口约束。后续开发程序标题栏验收通过。
- npm run check 通过：类型、语言资源、32 个文件 / 166 项测试及生产构建；2 项发布测试通过。测试使用临时用户目录，未修改用户实际安装或配置。打包与完整跨平台结果另行记录。
- 最终 test:appearance 通过：八种语言、十八套界面主题、运行中终端配色及会话连续性保持。真实 Windows 0.0.7 解包 EXE 的 test:package、test:titlebar:package、test:clipboard:package、test:shutdown:package 全部通过。后台请求与 renderer 故意卡住后仍在约 5.9 秒退出。
- 另用隔离临时应用的真实窗口句柄截图（包含系统按钮，只截该窗口），已查看 titlebar-native-window.png：透明 Logo、菜单和原生最小化/最大化/关闭按钮同一行，顶栏配色一致，无旧白色标题栏或应用名；用户现有程序与数据未被修改。

### 0.0.7 发布验收

- 私有 Actions [38736295110](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38736295110) 首轮完整检查、Windows x64、macOS x64/arm64、Linux x64/arm64 和 publish 全部成功。五个平台均通过新增的实际打包程序标题栏与透明 Logo 验收，以及既有数据库兼容、剪贴板、传输与退出保障回归。
- Windows 主程序与 NativeHost.exe 实际内嵌图标经提取检查，左上角 alpha 均为 0，未将透明区域填黑。
- [v0.0.7](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.7) 已公开并设为 latest；七个安装包和 SHA256SUMS 齐全，校验文件七行与 GitHub asset digest 逐项一致。
- Windows 安装包 SHA-256：1e796ff203996a41ba1af249a93f07b2d9e34742a96b2a97cebbc3639c9929d9。
- 源码仓库仍为 private；公开仓库 Git 树仅 README.md。源码标签 v0.0.7 保持在构建提交 9917057；验收记录和公开下载说明单独提交，不修改已发布标签或安装包。用户现有安装及配置未被修改。

## 2026-10-15：0.0.8 终端标签随窗格分屏

- 分屏时移除独立全局终端标签栏和重复窗格标题，每个终端标签随对应窗格直接位于顶部；公共工作台/工具入口位于 SFTP 栏上方，无文件栏时移入首个窗格。取消分屏或关闭到一个窗格时恢复统一标签栏，右键分割、重命名与关闭继续操作原视图。
- 终端组件保持稳定键值和挂载，工具按钮作用于所在终端。新增 test:terminal-tabs / test:terminal-tabs:package：检查两个方向的标签/窗格几何位置、标签不重复、重命名、分隔条、文件栏显隐、活动目录跟随、工作台往返、合并及关闭；对比 xterm DOM 实例、终端 ID 和回环服务器 Shell/认证计数，确认没有重建连接或丢失输出。实际打包验收加入五个平台的发布矩阵。
- 初轮桌面回归仍右键点击原 pane-heading 背景；该元素已删除，改为右键现有会话标签后，test:desktop 通过 SSH/SFTP、三终端两向分屏、重命名、调整、目录跟随、关闭隔离、隧道和 VNC。test:clipboard 验证分屏复制粘贴和右键目标通过；test:session-advanced 验证分屏重连、日志回放和批量关闭通过。
- 本地 PowerShell/CMD 回归发现正常退出后已排队的 xterm 输入回调会报 SCRIPT_CLOSED；增加已结束状态保护，仅丢弃正常关闭后的输入失败，活动终端失败和显式向已关闭终端执行命令仍提示错误。
- 最终 npm run check 通过：TypeScript、语言目录、32 个测试文件 / 166 项测试与桌面构建；发布脚本两项测试通过。
- 修正后 test:terminal-tabs 再次通过，已查看上下及左右分屏截图；test:device-terminals 通过真实 PowerShell/CMD 分屏、日志、关闭隔离及正常 exit，末尾无全局错误。
- 本地实际 Windows x64 0.0.8 解包程序通过 test:package（历史 LF 数据库、沙箱 preload、后台、SSH/SFTP、原生辅助程序）、test:terminal-tabs:package 与 test:clipboard:package。打包白名单审计确认不包含项目源码或 source map；使用独立临时用户目录，未修改用户安装及配置。
- 发布首轮 Linux ARM64 在启动会话对话框的默认 5 秒断言处超时，Windows 在最后的退出耗时断言处失败（24164ms，要求小于 10000ms）；各平台的分屏验收已通过项未被绕过。按原标签重跑失败构建，不移动标签或放宽本次退出断言。本地相同 0.0.8 实际程序再次通过 test:shutdown:package：后台请求无响应、renderer 故意冻结，确认退出后 5928ms 退出且后台进程结束。
- master 的共享启动测试 helper 显式使用 30 秒断言等待；页面默认超时不控制 Playwright expect 默认值。修改后本地 test:package 通过。此项仅改进后续测试等待，不改动 v0.0.8 标签对应产品代码或当前发布验收脚本。

### 0.0.8 发布验收

- 私有 Actions [38751687121](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38751687121) 按原构建提交重试后全部成功：完整检查、Windows x64、macOS x64/arm64、Linux x64/arm64 和 publish。首轮失败项未跳过或放宽；五个平台的实际打包程序均通过分屏标签、会话连续性、历史数据库、剪贴板、标题栏、传输与退出验收。
- [v0.0.8](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.8) 已公开并设为 latest；七个安装包与 SHA256SUMS 齐全，校验清单七行与 GitHub asset digest 逐项一致。
- Windows 安装包 SHA-256：b288b8cebc75adb12f99fdcb875493566df7f13316c6aa99effbe1a3f45a1b95。
- 源码仓库仍为 private；公开仓库 Git 树仅 README.md。源码标签 v0.0.8 保持在构建提交 36ef800；后续测试 helper 和验收记录单独提交，不移动标签或修改已发布安装包。用户现有安装及配置未被修改。

## 2026-10-15：Ctrl＋滚轮终端字号缩放（未发布源码变更）

- TerminalView 以每视图临时状态维护字号，Ctrl＋滚轮向上加 1、向下减 1，范围 8–32 像素；非 passive 捕获监听器阻止该手势触发 Chromium 缩放、xterm 滚动及鼠标报告，普通滚轮沿用原处理。更改字号后调用原 FitAddon / terminal.resize 通路，不重建 xterm 或远端 Shell。关闭视图移除监听器；切换标签、分屏/合并保留临时字号，同视图重连初始化使用当前临时字号。应用终端设置重置临时字号，不通过滚轮修改持久偏好。
- 扩展现有终端分屏 Electron 回归：真实键盘 Ctrl＋鼠标滚轮验证增减、普通滚轮不改字号、鼠标所在窗格独立、8/32 上下限、菜单区域高度与 WebContents zoomFactor 不变、全局偏好未改、设置应用重置、分屏合并及恢复后保持字号。回环 SSH 夹具记录 PTY 尺寸，验证字体放大时列数减少、缩小后恢复；稳定 DOM 实例、Shell 数量和认证数量检查继续通过。
- TypeScript 与桌面构建通过；test:terminal-tabs 最终通过。完整测试首轮 166 项断言通过但 sync-transfers 测试关闭时出现一次 No response from server 未捕获异步错误；独立重跑该文件 5 项通过，随后完整重跑 32 个文件 / 166 项全部通过且无未处理错误，未为此改动 SFTP 产品逻辑。
- 本次仅修改并验证源码，已发布 v0.0.8 安装包未改动；从项目 start.cmd 重新构建启动可使用该功能。

## 2026-10-15：0.0.9 发布准备

- 按用户要求发布 Ctrl＋滚轮终端字号缩放功能；将 package.json、lockfile 与工作流手动版本入口同步为 0.0.9，并更新发布说明。产品功能沿用已验证的 1c48883，不改动用户配置或已发布安装包。
- 发布版本检查与发布脚本两项测试通过。完整检查及五个平台实际打包程序的分屏/字号缩放、数据库、剪贴板、标题栏、传输与退出验收由本次标签工作流执行，通过后才发布七个安装包及 SHA256SUMS。
- 本地 Windows x64 0.0.9 实际解包程序通过 test:package 与 test:terminal-tabs:package：历史配置、后台、SSH/SFTP、原生辅助程序、真实 Ctrl＋滚轮、分屏独立字号、8/32 边界、远端 PTY 行列同步、界面缩放不变和会话连续性均通过；打包审计确认不包含项目源码或 source map。测试使用独立临时数据，用户现有安装和配置未被修改。
- 首轮 Windows 在 test:package 的回环 SSH 认证完成后等待 terminal-host 可见的默认 5 秒断言超时，其余四个构建全部通过；按原 v0.0.9 标签重试 Windows，未移动标签或跳过验收。本地相同 0.0.9 解包程序已通过相应检查。master 的 package-smoke 使用 expect.configure({timeout:30000}) 与现有页面操作等待一致，修改后 test:package 再次通过；该变更仅用于后续验收，不改变本次标签对应产品或本次发布检查。

### 2026-10-16：0.0.9 发布验收

- 私有 Actions [38762248450](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38762248450) 按原标签重试 Windows 后全部成功：完整检查、Windows x64、macOS x64/arm64、Linux x64/arm64 与 publish。五个平台实际打包程序均通过 Ctrl＋滚轮字号缩放、分屏独立状态、PTY 尺寸同步、历史数据库兼容、剪贴板、标题栏、传输与退出验收，未跳过首轮失败检查或修改发布标签。
- [v0.0.9](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.9) 已公开并设为 latest；七个安装包和 SHA256SUMS 齐全，校验清单七行与 GitHub asset digest 逐项一致。
- Windows 安装包 SHA-256：aba276118cca16c6991aa740be7cf554e94ec110c3a124c7e43e454482c00deb。
- 源码仓库保持 private，公开仓库 Git 树仅 README.md；源码标签 v0.0.9 保持在构建提交 22d1b61，验收记录与后续测试等待改进单独提交，不移动标签或修改已发布安装包。覆盖安装保留连接和配置；本次未操作用户现有安装或实际主机。

## 2026-10-16：0.0.10 任务栏图标主体占比修正

- 用户原始透明 PNG 1358×1159 中，alpha≥1 的外围像素扩展到 x=0，清晰主体（alpha≥128）仅占 942×1060。原生成逻辑按整个画布补成正方形，使 32×32 图标中的清晰主体仅为 22×24。
- 图标生成改为读取 alpha≥16 的可见范围，等比居中、每边预留最长边 2% 的透明边距，仅调整嵌入原图的 SVG 视口。原始 PNG 逐字节不变，SHA-256 仍为 0083b15c9340c664dc43a752800b290c3b8b19b5111ad7a993f6e90934bec8d4；未重绘、拉伸或添加底色。pngjs 7.0.0 仅作为构建期 PNG 解码依赖，不加入运行依赖。
- 重新生成 ICO、ICNS、多尺寸 PNG 和界面 Logo。32×32 PNG 清晰主体为 28×30，48×48 为 40×46，四角透明；已查看 32/256 像素图形。Windows Icon API 读取 ICO 的 32/48 像素帧，确认图形占比和透明度。
- 真实标题栏回归增加已解码图片的主体覆盖范围检查：最长方向至少占 256 像素画布的 230 像素，继续检查角点透明、主题、菜单与原生窗口操作。版本入口和发布说明同步为 0.0.10。
- 本地 npm run check 通过：TypeScript、语言目录、32 个文件 / 166 项测试与桌面构建；发布脚本两项测试通过。Windows 原生 LoadImageW 读取 ICO 的 32/48 帧确认可见主体分别为 28×30 / 40×46，角点 alpha=0；直接使用本机 .NET Icon(file).ToBitmap 解释 PNG 压缩 ICO 会产生错误像素，因此原生验证使用 LoadImageW 或从已打包 EXE 提取的 HICON。
- 本地实际 Windows 0.0.10 解包程序通过 test:titlebar:package（透明角点、主体覆盖范围、主题、菜单、窄窗口、折叠与系统窗口按钮）。主程序与 NativeHost.exe 的真实内嵌图标经 ExtractAssociatedIcon 检查均为 32×32、清晰主体 28×30、角点 alpha=0；打包源码白名单审计通过，未包含 pngjs 构建依赖目录。

### 0.0.10 发布验收

- 私有 Actions [38769301939](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38769301939) 首轮全部成功：完整检查、Windows x64、macOS x64/arm64、Linux x64/arm64 与 publish。五个平台实际打包程序通过图标覆盖范围与透明度、标题栏、历史数据库、剪贴板、分屏/字体缩放、传输与退出验收。
- [v0.0.10](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.10) 已公开并设为 latest；七个安装包与 SHA256SUMS 齐全，清单七行与 GitHub asset digest 逐项一致。
- Windows 安装包 SHA-256：a10e8cdbb9d046b9950c3845a5e25c9c3a11f47ad442ba9d1ff6c09ee08e895e。
- 源码仓库保持 private，公开仓库 Git 树仅 README.md。源码标签 v0.0.10 保持在构建提交 ad05cd2，发布验收记录单独提交，不修改已发布标签或安装包。原始 Logo PNG、用户现有安装与配置未被修改。

## 2026-10-16：SSH 断线状态与终端右键会话操作

- 连接层新增关闭通知，终端服务在 SSH EOF、错误、关闭及保活超时后清理关联的全部 Shell，包括未 attach 或受流控暂停的通道；关闭事件只发一次。连接建立期间已经关闭的通道不会成为可用会话。
- 标签和内容区域显示“已断开”，保留原输出、搜索和复制，禁用输入、粘贴、脚本及广播，停止目录跟随查询。连接事件补齐终端通道关闭事件缺失的情况，并处理关闭事件早于终端挂载的竞态。正常连接不因用户没有操作而关闭。
- 内容右键新增断开、重连、重命名、关闭标签；标题与内容菜单复用会话操作。右键目标定位到被点击的分屏，不改动保存的主机配置；重连保留标题和布局，创建新的终端。菜单按实际高度限制弹出位置。
- npm run check 通过：TypeScript、全部语言目录、33 个测试文件 / 170 项测试、桌面构建。npm run test:release 两项发布脚本测试通过。
- npm run test:clipboard 通过：真实鼠标选字与复制/粘贴、异步剪贴板、分屏定位、重命名、右键断开、只读菜单、断开后的输出复制、重连及关闭标签。使用假的系统剪贴板和独立临时数据；已查看 test-results/terminal-disconnected.png。
- npm run test:terminal-tabs 通过：横向/纵向分屏、标题位置、重命名、合并/关闭、终端实例连续性、Ctrl+滚轮字号范围、PTY 尺寸、目录跟随。
- npm run test:terminal-disconnect 在最终构建通过：本机 TCP 代理丢弃所有双向数据包但不发送 FIN/RST，使用生产配置的 15 秒保活、3 次未响应阈值，约 55.8 秒后两个共享 SSH 终端同时标记断开。后台标签、折叠工具栏、保留输出、只读状态、手动重连、另一终端独立断开状态均通过，后台仍可正常返回配置列表，无页面异常和全局错误提示。测试首次接续重连时遗漏了未保存密码情况下的重新认证，已修正测试交互后通过，未更改产品认证逻辑。
- 新增 test:terminal-disconnect[:package]，在后续五个平台的安装包 CI 中执行。上述为本地源码构建验收，本轮没有发布新版本安装包，也未覆盖用户现有安装、实际服务器配置或已打开的 Xshell 会话。

## 2026-10-16：Xshell 标签菜单与新建连接保存密码

- 标题右键和顶部“选项卡”复用同一菜单：新选项卡、组、排列、分割、复制会话/SSH 渠道、关闭/锁、批量关闭、重命名、显示编号/终端标题/状态图标和颜色。复制会话走独立 SSH 连接；复制渠道显式 retain 原连接并持有新租约。新增空白快速连接页，成功连接时保留其组归属。锁为防误关闭保护，关闭按钮、快捷键及批量关闭一致遵守；独立窗口迁移仍未实现，灰色显示。
- 新建/编辑连接加入密码与保存选项。ProfileCredential 与 Profile 独立，保存接口经主进程处理，不将密码发入协议后台的 profile.save、配置数据库或导出。系统加密不可用时不创建配置。凭据修改串行化并在后台保存失败时恢复；化名/分组等安全编辑可保留密码，端点或账号变化会取消旧密码。新增密文记录绑定协议/主机/端口/用户名/认证方式，兼容旧版纯密文值。
- npm run check 通过：35 个文件 / 177 项测试、TypeScript、语言目录和构建；后续收尾针对凭据、组、终端状态的 9 项测试及语言检查通过。新增凭据测试覆盖加密单独保存、重启读取、旧格式兼容、失败回滚、并发版本冲突、已锁定凭据迁移、目标身份绑定和清除。
- test:session-tabs 在 Windows 原生 safeStorage 下通过：保存密码后首次连接仅核验指纹，独立复制使 SSH 认证次数增加，共享渠道复制只增加 Shell；支持真实分组/组内切换/移回、标签锁/批量关闭、颜色、OSC 终端标题、编号/状态选项、空白页快捷键和重启免重复输入密码。另验收只剩一终端时新建本地 PowerShell 组及“关闭所有本地标签”。未使用用户已有凭据、连接或系统剪贴板。
- 本轮界面测试发现混合 SSH/本地终端时，右键激活面板会改变文件栏显隐，导致鼠标抬起前标题移动并丢失上下文菜单。已改在右键 pointerdown 保留选区并打开目标菜单，随后 test:session-tabs 通过。最终 test:clipboard 和 test:terminal-tabs 通过，包含鼠标选字、右键与快捷键、重命名、两种分割、字体缩放及目录跟随。会话窗口 CRUD/中英文切换测试通过。test:session-tabs 首次启动曾出现页面关闭的偶发失败，隔离重跑通过；重启测试也显式等待旧进程关闭并尊重已保存的启动窗口选项。
- 新增 test:session-tabs[:package] 并加入五个平台实际安装包 CI。截图 test-results/xshell-tab-context-menu.png 已查看；文档与 README 说明密码行为和原生窗口迁移限制。本轮仅本地源码与开发构建验收，尚未发布新版安装包。

## 2026-10-16：0.0.11 发布前检查

- 发布版本统一为 0.0.11：package.json、package-lock.json、工作流手工默认值及发布说明。发布包含本轮 SSH 断线/重连、标签菜单/组及系统加密保存密码，继续保留单窗口迁移未实现的说明。
- 在该版本重新执行 npm run check：TypeScript、语言目录、35 个文件 / 177 项测试与桌面构建通过；npm run test:release 两项通过。Git diff 空白检查通过，远端 master 与当前基线一致，v0.0.11 尚未存在。
- 已确认现有 latest 为 0.0.10，源码仓库 private，公开 Git 树仅 README.md。推送私有发布标签后，由五个平台原生 CI 验收实际打包程序并统一发布七个安装包与 SHA256SUMS；本节为发布前结果，不代替后续实际发布验收。

### 0.0.11 发布候选的窗口边缘菜单修正

- 首次 Actions 38830579505 中 macOS 两种架构通过，Windows 与 Linux x64/arm64 的标签菜单回归发现同一个问题：子菜单在右侧空间不足时简单钳位到窗口内，覆盖父菜单的点击位置；hover 已打开子菜单后，父菜单 click 还会将其关闭。publish 已跳过，没有公开 0.0.11 安装包。
- 修正为右侧空间不足时优先向左展开，并让已展开的父菜单重复点击保持展开。抽出菜单定位逻辑，增加方向与视口约束测试。实际界面回归显式 hover、检查父菜单中心未被遮挡、再 click；以 1024×768 窗口验证颜色及组选项，未使用强制点击或绕过交互检查。
- 修正后 npm run check 通过：36 个文件 / 179 项测试、TypeScript、语言目录及构建；发布脚本两项通过。Windows 原生 safeStorage 下 test:session-tabs 通过，含窄窗口、重启登录和本地 PowerShell 组。由于该版本尚未公开，更新尚未发布的 v0.0.11 源码标签后重新执行全部平台构建，保留首次失败记录。

## 2026-10-16：0.0.11 公开发布验收

- 私有源码发布标签 v0.0.11 固定在构建提交 `5e1acf725ac2642f5c86e7f5bb48a30298df632e`。修正版 Actions [38832696077](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/38832696077) 全部成功：verify、Windows x64、macOS x64/arm64、Linux x64/arm64 与 publish；首次候选的菜单问题及失败记录保留在上方。
- 五个平台实际打包程序均通过历史数据库升级、终端复制/粘贴与右键菜单、分屏标签与 Ctrl+滚轮、合并标题栏与透明 Logo、真实 SSH 静默丢包断线恢复、会话标签命令与保存凭据、传输校验及后台无响应退出测试。Windows 另覆盖本地 PowerShell 标签组及原生 safeStorage；macOS/Linux 的无界面凭据测试使用隔离测试密钥存储，不作为这些平台系统钥匙串的人工验收结论。
- [v0.0.11](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.11) 已公开并设为 latest，含七个安装包与 SHA256SUMS。逐项核对七个安装包的 GitHub asset SHA-256 digest 与校验清单一致；Windows 安装包 SHA-256：`c4fbd60e2a4c14eaf88222e3e118a17844ab5a1aab9a55c6d135a6e86b73bacd`。
- GitHub API 确认源码仓库仍为 private；公开仓库 Git 树仅 README.md，安装包通过 Releases 分发。公开下载说明已在提交 `e38d873` 更新为 0.0.11；本验收记录另行提交，不移动已发布标签。
- 本次没有覆盖用户实际安装目录、数据库或连接配置，没有连接用户既有主机、修改实际系统剪贴板或既有 Xshell 会话。覆盖安装兼容性通过临时历史数据库验收。

## 2026-10-16：连接用户名与密码布局及明文切换

- 将用户名和密码集中到主机信息下方的身份验证区域；密码输入框右侧新增眼睛按钮，默认隐藏，支持鼠标及键盘切换，取消保存密码或切换认证方式/协议时恢复隐藏。按钮提供多语言提示、可访问名称及切换状态。
- TypeScript、语言目录检查及生产构建通过。临时界面验收脚本基于现有 session-tabs 流程，验证字段相邻、按钮位于密码框内、明文/隐藏切换、键盘操作、禁用及恢复隐藏；随后完整的 Windows 原生加密保存、重启自动认证及标签组流程通过。已查看截图 `test-results/profile-password-visibility.png`；全部使用临时数据和回环 SSH 夹具。
## 2026-10-16：Xshell 风格快速命令、工具栏和分类会话属性

- 新增快速命令栏、管理器和可调整高度的窗格，共享命令集和命令库；提供旧命令迁移、命令集/命令维护、说明、排序、发送后回车开关、Ctrl+F1～F12、JSON 合并导入/导出和严格大小/引用检查。只发送到活动终端，不隐式广播。
- 左侧会话树随活动终端高亮，下方显示当前终端属性与编辑入口；顶部右键提供菜单栏、标准按钮、地址栏、链接栏及锁定工具栏。支持持久化显隐/顺序、拖动手柄、链接维护、隐藏菜单后的恢复入口；Windows/Linux 原生标题栏拖动区域的系统右键事件经专用 Preload 回调显示相同菜单。
- 新建/编辑会话改为左侧分类面板；保存终端显示覆盖项、类型和初始尺寸、键盘映射、视觉响铃、SSH 保活/自动重连、初始远端目录及默认命令集。继续保留相邻的用户名/密码和明文切换。外观和说明可在活动连接期间保存，主机/账号/认证/跳板等传输身份修改仍被拦截；原连接保留运行快照。options_json.session 保存与清除不会递归残留旧覆盖项，也不修改建表版本。
- npm run check 最终通过：TypeScript、全部语言目录、37 个文件 / 182 项测试及构建。新增持久化/导入/清空覆盖项、活动连接身份边界和旧快速命令迁移/引用校验测试。npm run test:release 两项通过。
- npm run test:xshell-workspace 最终通过：真实工具栏右键显隐、拖动、锁定和菜单恢复；Windows 原生标题栏坐标事件桥；旧命令迁移、命令集、临时文件导入导出、仅向活动终端发送及快捷键；属性分类、密码眼睛、运行中保存外观、身份修改拒绝、实际 PTY 类型/初始尺寸、键盘字节和初始文件目录；真实网络丢包后的自动重连不重发命令，手动断开停止重试。测试使用本机代理和临时数据，Windows 使用真实系统加密；下载重定向到临时目录。已查看 session-properties-categories.png 和 xshell-workspace.png。
- 既有 test:terminal-ui、test:session-tabs、test:terminal-tabs 和 test:session-advanced 通过，包含命令保存、全局设置、密码加密与重启登录、分屏字号、标签组、广播、录制/回放及实际 SSH 跳板/SFTP。高级会话脚本同步使用现有“重命名终端”文案、限定排列子菜单及稳定标签标识，避免依赖过时文案或分屏前的 DOM 顺序；新属性的表单选项补充显式可访问名称后完整 UI 验收通过。
- 新增 docs/Xshell_Style_Quick_Commands_and_Session_Properties.md，明确生效时机和未覆盖属性。新安装包验收入口已加入各平台发布工作流；本轮仅本地源码构建与 Windows 界面验收，没有发布新的安装包或修改用户既有服务器、实际 Xshell 会话、生产凭据/配置。
## 2026-10-16：菜单栏取消勾选后无法从右键菜单恢复

- 右键菜单通过 Portal 渲染到 body，原 no-drag 规则仅匹配标题栏 DOM 内的弹层，因此原生标题栏右键菜单第一项覆盖窗口拖动区域时会丢失鼠标点击。规则改为对所有 reference-popup 弹层生效，包含右键菜单和子菜单；标题栏其余空白区域继续可拖动。窗口拖动区域忽略重叠鼠标事件的机制见 [Electron 官方说明](https://www.electronjs.org/docs/latest/tutorial/custom-window-interactions)。
- 增强 test:xshell-workspace：从顶部右键取消菜单栏，再通过标题栏右键第一项恢复；检查第一项中心确实位于标题栏覆盖范围且弹层为 no-drag；另覆盖隐藏状态重载后从右键恢复和恢复状态写入本机配置，保留原有 ☰ 恢复入口验收。修复前弹层计算样式为 none，新回归明确失败；修复后完整流程通过。
- 生产构建、完整 test:xshell-workspace 和 git diff --check 通过；没有修改用户实际安装、配置或连接。当前开发构建需关闭旧窗口后重新启动才能载入修复。
## 2026-10-16：底部会话属性与用户输入的连接说明

- 当前终端属性从左侧会话树移到窗口底部状态栏，独立显示名称、主机、用户名、协议、端口、说明和连接状态；随活动终端切换，主机列表和文件栏显隐不影响属性区域，保留底部编辑入口。较窄窗口可自动换行，长值精简显示并提供完整提示。
- 新建/编辑连接的说明改为可选多行文本框，继续沿用现有 description 字段及持久存储；未填写时底部显示破折号，用户填写的说明随配置保存，悬停可查看全文。
- TypeScript、生产构建、完整 test:xshell-workspace 和 git diff --check 通过。新增验收覆盖主机列表隐藏时底部属性仍可见、区域位于窗口底部、新建连接输入多行说明、保存与重载后保留、第二个空说明会话不会显示前一个会话的备注。已查看更新后的 xshell-workspace.png；测试只使用临时配置和本机 SSH 夹具。
## 2026-10-16：快速命令按钮独立颜色与渐变

- 快速命令管理器新增按钮外观设置：跟随主题、纯色、线性渐变、径向渐变、渐变角度、自动/手动文字颜色、预设配色、无执行行为的预览及恢复主题默认。命令栏和窗格共用样式生成逻辑；右键命令按钮可直接打开该命令的编辑界面，不执行命令。
- 每条命令的可选 appearance 随本机命令库及 JSON 导入/导出保存，旧命令继续使用主题默认。严格校验十六进制颜色、有限渐变类型和整数角度，不接受任意 CSS、URL 或未知样式字段。
- npm run check 通过：TypeScript、语言目录、37 个测试文件 / 183 项测试及构建。新增颜色数据持久化/兼容、非法 CSS/角度拒绝和自动文字颜色验证；完整 test:xshell-workspace 通过，覆盖纯色/线性/径向预览、恢复默认、文字颜色、实际命令栏及窗格显示、右键定位编辑且不发送、重载以及导出/导入保留颜色。
- 已查看 quick-command-colors-editor.png 和更新后的 xshell-workspace.png。文档及 README 已补充操作方式；全部界面验收使用临时数据和本机 SSH 夹具，未发布新安装包或修改用户实际连接。

## 2026-10-16：帮助菜单与 0.0.12 发布准备

- 新增离线中文/英文指南（F1）、真实 Chromium PDF 生成与系统查看器、固定公开仓库网站/支持/反馈链接；关于窗口使用实际应用版本与运行时信息。帮助不依赖协议后台。
- 更新查询只访问公开发布仓库 latest，10 秒超时、256 KiB 响应上限，拒绝草稿/预发布/无效版本；数字版本比较，显示错误及重试。仅打开下载页，不自动下载或安装，不发送连接或密码。
- 本地 npm run check：38 个文件、187 项测试通过；类型、翻译检查与构建通过。npm run test:release：2 项通过。npm run test:help 验证真实 PDF 文件、系统打开动作替身、F1、三个固定链接、非法 URL 拒绝、新版本/当前版本/失败重试和关于信息；测试不打开用户浏览器/PDF 查看器。
- 五平台工作流增加 test:xshell-workspace:package 和 test:help:package，必须全部通过后才能公开发布。
- 新版本 0.0.12，同时包含此前尚未发布的快速命令颜色/渐变、分类会话属性、底部说明栏及工具栏恢复修复。具体发布结果在流程完成后记录。
- 发布前完整 test:xshell-workspace 再次通过，覆盖颜色持久化、属性底部布局、真实网络丢包自动重连与手动断开停止重试；已查看帮助更新对话框截图。
- 首次候选 9541253 / Actions 38851750923 的 macOS 综合验收发现测试事件缺陷：Playwright dispatchEvent(contextmenu) 使用的通用事件没有鼠标坐标，菜单落在页面底部。已在本机复现，并改为真实右键隐藏菜单后的恢复按钮；仍断言菜单位于标题栏、可点击恢复及重载后恢复。Windows/Linux 原生 system-context-menu 验收路径保留。该失败候选未公开发布。
- 首次候选的 Linux x64/ARM64 在颜色编辑器截图时等待 compositor 超时，前面的样式/交互断言已通过。新增验收与既有标题栏验收一致，在 Linux Xvfb 中 showInactive 测试窗口以生成可捕获帧，保留实际截图及全部业务断言；帮助验收同步处理。
- 第二候选 1303310 / Actions 38853248696：macOS ARM64 全部通过；两个 Linux 已通过新增颜色/属性/帮助验收。macOS Intel 的 PDF 仍在生成时，测试默认 5 秒断言先超时，已把断言上限调整为 25 秒以覆盖功能已有的 20 秒有界等待。Windows 本机 RDP 探测在约 15 秒后返回不可用：只将 RDP 探测冷启动限时改为 30 秒，其他系统操作保持原限时；同时等待 child close 而非 exit，确保 stdout 排空后解析，失败保留受控原因并记录耗时。新增 3 项测试覆盖退出后排空、20 秒冷启动成功、30 秒强制截止。该候选未发布。
- 修正后本机 npm run check 再次通过（38 文件 / 187 测试）；新增 native-host 单测 3/3、类型检查、test:native 与 test:help 均通过。test:native 只初始化 RDP 控件并枚举打印机，未连接远端、未提交打印任务。第二候选两个 Linux 平台最终全部通过，publish 按预期跳过。
- 第三候选 5dfc254 / Actions 38854711706：39 文件 / 190 测试通过，macOS x64/ARM64 与 Linux x64/ARM64 全部通过。Windows 原生探测及历史 LF/CRLF 升级已通过；新增综合验收在第一个编辑器截图处遇到与 Linux 相同的隐藏窗口 compositor 超时，功能断言均已通过。将隔离验收窗口 showInactive 扩展至全部平台（与既有标题栏验收一致），仍检查全部截图与业务功能；未改动应用代码。该候选 publish 已跳过，未公开安装包。
- 第四候选 188805b / Actions 38856702703 的 Windows 原生探测通过（1364 ms / 398 ms）；旧 terminal-tabs 验收在鼠标展开“排列”子菜单后全局匹配到两个“水平分割”按钮，触发 strict mode。将标题菜单操作明确限定在根菜单直接子按钮（仍按精确可访问名称定位），剪贴板测试的同类定位同步修正；原分屏截图测试也显示隔离窗口以避免隐藏捕获偶发失败。未绕过点击/布局/会话连续性断言，未改动应用实现。
- 修正根菜单定位后，本机 test:terminal-tabs 与 test:clipboard 全部通过；第四候选其余四个平台全部成功，publish 按预期跳过。

## 2026-10-16：0.0.12 发布备用路径

- 当前标签/Windows 构建提交：8df4c6d0fadce4a95e218e4b80b4f80956191887。Actions 38872849475 在 verify 启动前即被 GitHub 拒绝，检查注释明确表示近期付款失败或支出限额需提高（未执行任何步骤）。未更改账号账单/付费设置，未公开源代码。
- 跨平台产物取自 38856702703 中完整成功的 macOS x64/ARM64、Linux x64/ARM64 四个原生构建；artifact 构建提交 188805bf80008441f7056d6303780dd460479fc3。188805b..8df4c6d 仅有验证记录和两个测试脚本差异，应用代码、依赖、构建/打包配置及版本完全一致。下载后逐个核对 GitHub artifact SHA-256，再仅提取本版本预期的安装包文件。
- Windows 在本机使用锁定 Node/Electron 版本构建正式 NSIS，输出到隔离的 .tools/release-0.0.12/windows；原生适配器与包内容审计通过，未修改用户安装目录。
- Windows LF/CRLF 历史数据库升级、真实打包程序/后台/SSH/SFTP/ConPTY/RDP 探测、剪贴板、分屏、标题栏、真实丢包/手动重连、标签/系统加密凭据、快速命令/会话属性/工具栏、离线帮助/PDF/更新、传输与退出保障全部通过。日志保存在忽略目录 windows-validation.log，含 LOCAL_WINDOWS_RELEASE_CHECKS_PASSED。首次本地剪贴板结束检查出现一条未记录内容的 banner，完整错误断言保留；加入诊断后同一安装包连续两次通过，未修改应用代码或清除提示绕过验收，首次失败记录保留。
- 最新运行时的 CI 类型/翻译/构建、39 文件 / 190 项测试和 2 项发布规则测试已通过；备用发布不以账单失败的 run 冒充全绿工作流。

## 2026-10-16：0.0.12 已公开发布

- 正式版本：https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.12 ，已核对 latest=v0.0.12、非草稿、非预发布。七个安装包与 SHA256SUMS 共八个附件，全部逐个与本地完整 SHA-256 对照成功。
- Windows SHA-256：cfc85779c67272135075b167c759fb8e683bbb44c212da29d13bb6589e6e85ac；安装程序 104604838 字节。
- 公开 README 已更新并推送至 1eece42474ed153f89016db371f910f092fa5708。再次核对源码仓库 private=true；公开仓库 Git 树仅 README.md，不含项目源代码。
- 因 GitHub 账单/额度阻止 Actions 启动，本次使用前述已完成原生验收的四个平台产物，加本机完整验收的 Windows 包，经同一七包完整性检查后手动上传。先保留草稿，仅在八个附件大小/状态/摘要全部匹配后公开并设为 latest；没有更改账号付费设置。
- 上传网络中断时保留已验证附件，后续只补齐缺失附件；最终通过直连完成。草稿修改显式保留 tag_name、target_commitish、draft/prerelease，避免编辑描述后标签变为 untagged；常规发布脚本也已加固这些字段并检查发布后的版本状态。node --check 与 test:release（2 项）通过。已发布的 v0.0.12 标签不再移动。
- 已从公开 browser_download_url 以四段 HTTP Range 实际下载 Windows 安装包，合并为 104604838 字节；重新读取整个下载文件计算 SHA-256，结果 cfc85779c67272135075b167c759fb8e683bbb44c212da29d13bb6589e6e85ac，与本机发布文件、公开 SHA256SUMS 及 GitHub asset digest 三方一致。未执行安装程序，实际运行验收使用隔离的同构建 win-unpacked 程序；未覆盖用户已安装程序或数据。

## 2026-10-16：终端正文显示断开详情（源码更新，未发布）

SSH、Telnet 和设备终端关闭事件携带原因及时间；SSH 传输异常向所有共享终端传递实际错误。前端保留后台标签页的断开信息，正文只追加一次原因、会话名称和时间，标签同步显示已断开。正文文案覆盖八种语言，远端错误及用户标题按纯文本处理。关闭输入、粘贴和脚本发送，保留搜索/复制及重新连接入口。

显示处理等待之前的终端输出解析完成，退出备用屏幕后显式恢复普通缓冲区光标；避免重置显示模式时光标回退而覆盖原有输出。

验证：
- `npm run check`：类型、语言目录、40 个测试文件 / 196 个单元与集成用例及构建通过。
- `npm run test:terminal-disconnect`：真实本机 SSH 代理静默丢弃数据，默认心跳约 59.9 秒检测断开；验证两个共享连接的后台标签、十二行历史全部保留、实际 Keepalive timeout、时间、重复事件去重、禁用输入/粘贴、重新认证重连、主动断开及全屏程序退出后的历史恢复。截图 `test-results/terminal-disconnect.png` 已检查。
- `npm run test:clipboard`：异步复制/粘贴、内容右键菜单、分屏目标、多行取消、关闭会话输入保护通过。

验证使用隔离临时用户目录和本机协议夹具，没有操作真实远程主机；本轮未编译发布新的安装包。

## 2026-10-16：0.0.13 发布准备

- 版本更新为 0.0.13，私有源码提交及标签 v0.0.13 指向 `1d880faee4a4ddd27ab808dfeb7574e01c26a6dc`；已推送。发布版本检查与 test:release（2 项）通过。
- 本机原生 Windows x64 安装包已生成，目标 Electron 原生模块验证和公开包文件范围审计通过。安装包为 `Hornet-Remote-Suite-0.0.13-windows-x64.exe`，104603437 字节，SHA-256 为 `9dfa53a27781b05e9df12685c303e0d1d18c8abc525817f6bd9dc9d21605a911`。
- 实际打包程序完整验收通过：历史 LF/CRLF 数据库升级、沙箱 preload、后台服务、SSH/SFTP、ConPTY、原生辅助程序、真实丢包断线与历史保留/全屏恢复、剪贴板、分屏与字号、合并标题栏、会话菜单与系统加密凭据、快速命令/会话属性/自动重连、帮助/PDF/更新、传输校验和后台无响应退出。使用隔离临时用户目录及本机夹具。日志 `.tools/release-0.0.13/windows-validation.log` 以 `LOCAL_WINDOWS_RELEASE_CHECKS_PASSED` 结束。
- Actions 运行 `38893419760` 的 verify 在执行任何步骤前失败，GitHub 明确提示账号付款失败或支出限额需要增加；build/publish 均未执行。未修改账号付款或额度设置，也未将 0.0.12 的其他平台安装包改名充当 0.0.13。
- Windows 安装包及单行 SHA256SUMS 已上传到公开下载仓库的 **v0.0.13 草稿**，两附件的大小、上传状态和 GitHub SHA-256 digest 与本地一致。草稿尚未公开，最新公开版本保持 v0.0.12。用户已明确选择：恢复 GitHub Actions 后，按原有七包规则全平台统一发布，不单独发布 Windows 版。草稿说明已同步为全平台待发布计划；已验收的 Windows 包保留。

## 2026-10-16：连接失败快速反馈（源码更新，未发布）

SSH 的 DNS/TCP 建连、跳板转发和握手/服务端认证响应设置独立的 10 秒网络等待上限；网络错误发生后立即返回目标主机、端口及可处理的失败原因。先建立 TCP 再请求凭据，端口拒绝时不弹密码窗口。密码输入、私钥选择、指纹确认和交互认证不占用该网络等待，整个操作保留 110 秒总时限。所有超时/取消路径释放传输和待连接记录。

远程终端打开时即创建标签，显示连接目标及连接中状态；失败在正文保留原因、关闭输入/粘贴和文件操作，支持原标签重试。失败标签关闭后，迟到的新会话会释放。连接成功后接入真实终端及文件侧栏；新提示补充八种界面语言。

验证：
- npm run check：类型检查、语言目录、43 个测试文件 / 213 个用例及生产构建通过。包含系统一直不返回 DNS/TCP 结果时的 10 秒定时器、取消/成功后的定时器清理、拒绝端口、真实静默端点、慢于网络期限的密码/指纹输入、迟到会话释放及原标签重试。
- npm run test:connection-failure：本机真实 SSH 和可恢复 TCP 端点验证立即拒绝、无多余密码提示、目标及原因、无 SSH 响应约 10.2 秒提示、后台请求仍可用、失败时禁用粘贴/文件操作，以及服务恢复后原标签连接成功。截图 test-results/connection-failure.png 已检查。
- npm run test:terminal-disconnect：生产心跳真实静默丢包约 59.9 秒断开、后台共享终端、历史保留/备用屏幕恢复、重复事件去重及主动断开/重连通过。
- npm run test:clipboard：复制粘贴、分屏目标、右键菜单、键盘操作、多行取消及断线输入保护通过。

测试使用隔离临时用户目录和本机夹具。本轮没有构建或发布新安装包，也没有移动已有 v0.0.13 标签；之前 v0.0.13 草稿中的 Windows 包不包含本轮新增功能。

## 2026-10-16：本地依赖恢复与安装包构建

`npm ci` 清理依赖时遇到 `default_app.asar` 文件锁，导致后续找不到 TypeScript、esbuild 和 Playwright。Windows Restart Manager 识别占用者为 VS Code 的辅助进程。没有结束编辑器；在 `.tools/dependency-repair-20261016` 按相同 lockfile 完整安装依赖并校验下载的 Electron 44.4.5 运行时，确认被占用 ASAR 的 SHA-256 与新运行时一致后保留该文件并恢复其他依赖。没有修改用户应用数据。

新增 `prepare:runtime`，本地 `package` / `package:dir` 和 CI 平台构建显式准备 Electron 运行时。打包配置支持 `HORNET_PACKAGE_OUTPUT` 指定独立输出目录；文档补充 PowerShell 外部命令失败停止、文件锁和下载排查。旧 `src/release/win-unpacked/resources/app.asar` 也被占用，本次使用新目录，验收通过 `HORNET_PACKAGED_EXECUTABLE` 指向实际新产物。

验证：`npm run check`（43 文件 / 213 用例、类型、语言和构建）、`npm run test:release`（2 项）、`npm run package` 的目标 Electron 原生模块验证及包内容审计通过；`npm run test:package` 使用隔离数据，验证历史 LF 数据库及既有配置、沙箱 preload、后台进程、真实回环 SSH/SFTP 和 Windows 原生辅助程序通过。没有运行安装器修改本机安装状态。

本地安装包：`.tools/local-package-20261016/Hornet-Remote-Suite-0.0.13-windows-x64.exe`，104548361 字节；SHA-256：`2b7ebd832f0d7ff090aedd27cbd48c86d9c2175ac057b0fa744d511605eeecef`。它包含最新连接失败提示改动，与之前已验证的 v0.0.13 草稿包是不同产物；本轮未更改标签、草稿附件或公开版本，也未触发 GitHub Actions。

## 2026-10-16：底部会话状态区分连接过程

底部当前终端属性在首次连接及重新连接期间显示“正在连接…”，连接尝试失败显示“连接失败”，成功建立终端后显示“已连接”，已建立的终端断开后显示“已断开”。复用现有八种语言文案。重新连接期间优先显示连接中，避免沿用旧终端的断开状态。

`npm run typecheck`、`npm run test:locales`、`npm run build` 及 `npm run test:connection-failure` 通过。实际 Electron 界面配合本机真实 SSH/TCP 夹具，验证拒绝连接、约 10.2 秒无响应超时、同标签恢复，以及底部连接中、失败、已连接、断开和断开后重连的状态切换。本轮没有重新打包或发布安装包。

## 2026-10-16：包含底部状态修复的本地 Windows 安装包

`npm run test:release`（2 项）、`npm run package`、`npm run test:package` 通过。安装包启动验收使用隔离用户目录，验证历史 LF 数据库和既有配置、沙箱 preload、后台进程、真实 SSH/SFTP 及 Windows 原生辅助程序。连接失败界面验收新增 `HORNET_PACKAGED_EXECUTABLE` 支持，并指向本次打包程序执行 `npm run test:connection-failure`：拒绝连接、约 10.3 秒无响应超时、同标签恢复，以及底部连接中、失败、已连接、断开和重连的状态切换均通过。

安装包：`.tools/local-package-20261016-2330/Hornet-Remote-Suite-0.0.13-windows-x64.exe`，104548872 字节；SHA-256：`57df84cb04be300e3e7cee4c8385039f58c570cf44a80e03ea5564677e87431d`。这是包含底部状态修复的本地构建；未运行安装器更改用户安装状态，未发布公开附件或移动已有版本标签。

## 2026-10-17：首次启动用户使用指引

新增 12 章离线详细操作指引，覆盖安装、连接及保存认证信息、连接状态、终端、标签分屏、文件与同步、快速命令颜色、日志脚本、图形桌面及转发、界面设置、备份升级与排障。正文提供简体中文、繁体中文及英文；其他语言沿用英文正文，导航及控件提供八种界面语言。支持目录、标题与步骤搜索、空结果、翻章、独立正文滚动、焦点约束和 Escape 关闭。帮助 PDF 复用完整指引内容，提供章节目录和步骤列表。

首次使用先显示指引，用户关闭后记录本机已查看状态，再按既有偏好显示会话窗口；后续重启不重复弹出。没有修改会话窗口原有启动偏好。帮助菜单在各工作区提供“用户使用指引”入口，可随时重看。更新既有用户时首次使用本功能也会显示一次。查看指引不连接服务器、不执行示例命令。

验收通过：`npm run typecheck`、`npm run test:locales`、`npm run build`、`npm test`（43 文件 / 213 用例）、`npm run test:help`、`npm run test:sessions-ui`、`npm run test:connection-failure`。实际 Electron 验证首次顺序、搜索/翻章/键盘焦点、关闭及应用重启后不重复、菜单重开、英文与繁体正文、真实 Chromium PDF 生成；既有会话启动偏好、增删改、目录、真实 SSH 及连接状态回归通过。已检查截图 `test-results/user-guide-first-run.png`。测试使用隔离临时用户目录，未修改用户已安装程序及配置。本轮未生成或发布新安装包。

## 2026-10-17：点击下一步的界面分步引导

新增 10 步界面导览：欢迎、新建会话、会话管理、快速连接、终端、任务中心、快速命令、语言主题、帮助和完成。首次使用指引新增“开始分步引导”，帮助菜单新增“分步使用引导”。支持上一步、下一步、跳过、完成、左右方向键、Escape 和按钮焦点循环；导览中可切换到详细指引。完成或跳过后按既有偏好进入会话窗口，不自动重复首次指引。

高亮实际界面区域并随窗口尺寸调整位置，区域隐藏时选择备用入口或显示说明卡片；不改变保存的工具栏设置，不新建配置、连接服务器或发送命令。标题、说明及按钮覆盖全部八种语言并跟随主题。验收脚本在首次截图前显示独立测试窗口，避免隐藏窗口无法呈现截图。

`npm run typecheck`、`npm run test:locales`、`npm run build`、`npm run test:help`、`npm run test:sessions-ui` 通过。实际 Electron 使用隔离用户数据验证完整十步、返回/完成/跳过/Escape、实际控件高亮、窗口缩放后的卡片边界、焦点约束、隐藏目标及偏好不变、详细指引切换、菜单重开和本地化入口；PDF 与原有帮助、会话管理及真实本机 SSH 回归通过。另逐项检查导览所有文案均有五列 native UI 翻译；已检查截图 `test-results/user-tour-new-session.png`。本轮未生成安装包或提交代码。

## 2026-10-19：v0.0.14 发布前验证

版本更新为 0.0.14，包含首次用户使用指引、十步界面导览、连接失败快速提示及底部连接状态修复。保留既有 v0.0.13 标签，不替换历史构建。

`npm run check` 通过：类型检查、八种语言目录、43 个测试文件 / 213 个用例及生产构建。`npm run test:release` 两项通过，校验版本规则和完整七个安装包及校验文件。`npm run test:help` 通过：十步导览、前进返回、完成跳过、Escape、窗口缩放、焦点、隐藏目标备用提示、详细手册、首次确认持久化、本地化、F1、PDF、更新和关于。

以上为本地发布前验证；各平台安装包构建与验收及公开发布结果以对应 GitHub Actions 为准。

## 2026-10-20：Windows 安装时确认关闭与安装后自动重开

新增 `build/installer.nsh`，复用安装器本地化提示，在开始覆盖前按完整可执行文件路径检测目标目录中的 Hornet 和原生辅助程序。修正 Windows PowerShell 单个 CIM 对象的 `.Count` 为 null 导致漏判的情况；通过数组强制转换处理零个、一个或多个进程。路径通过进程环境变量传入，避免包含单引号的安装目录被拼接为 PowerShell 代码。检测异常或无法关闭时提示重试/取消，不直接覆盖。

交互安装发现运行中的应用时提示确定/取消，取消保留原应用及文件；确定后关闭目标进程，成功安装后自动重新打开一次并跳过完成页。应用未运行时保留普通安装向导和默认勾选的运行选项，可取消勾选。静默安装遇到运行中的应用返回 2，不未经确认结束应用。其他目录中同名进程不会被关闭。

`npm run test:installer` 通过：实际使用生产 NSIS 配置和 include 编译独立模拟安装包，采用独立 appId 及临时目录，验证正常完成页与默认运行选项、取消保护、静默保护、确认关闭及成功后自动重开一次。测试目录含空格和单引号，并保留路径前缀相同的另一个同名应用；最后清理测试进程并卸载临时应用。`npm run test:release` 两项通过。重新编译生产安装器成功；所用实际应用载荷执行 `npm run test:package`，验证启动、既有数据库配置、沙箱 preload、后台、回环 SSH/SFTP 和原生辅助程序通过。

本地安装包：`.tools/local-package-20261020-001/Hornet-Remote-Suite-0.0.14-windows-x64.exe`；SHA-256：`a37b7a35f0e9cb3549c96feba4b545c3b09bc54e90eefbc6c0370aab384e802a`。应用载荷复用本轮编译并审计通过的 `.tools/local-package-20261019-002/win-unpacked`，由最新 NSIS 配置重新打包。本轮没有更改用户安装的 Hornet，没有提交、移动已有标签或公开发布。

## 2026-10-20：安装器打开即确认，覆盖旧目录及解压目录运行

修正前一轮检查只在实际安装阶段触发、仅识别目标目录的问题。现在打开安装器就在 `.onInit` 检查并询问是否关闭，不必先点击下一步或安装；开始覆盖前再次检查。新辅助脚本 `build/installer-processes.ps1` 检查当前安装目标、HKCU/HKLM 旧安装记录，以及其他目录中产品名称与发布者均匹配的同名程序，支持旧安装目录、改变安装位置及解压目录中的真实 Hornet。产品信息不同的同名程序不会被结束。取消、静默保护、错误时重试和成功后自动启动继续保留。

`npm run test:installer` 通过：独立 appId、临时目录中的实际 NSIS 安装器，在不导航任何页面时断言打开即提示；验证取消与静默保护、关闭安装和只重开一次。额外验证只有解压目录中的程序运行、选择全新目录时仍直接提示，取消保留程序，确认后安装到新目录并重开；相似目录中的其他产品继续运行。

`npm run test:installer:startup` 通过：运行真实打包的 Electron，使用隔离用户数据，直接打开这次生成的生产安装包并指向另一个临时目录；没有点击下一步或安装就识别到中文关闭确认框。只点击取消，验证原程序仍运行且界面响应正常，目标目录没有新安装的可执行文件。测试中的中文匹配使用 ASCII 正则 Unicode 转义，兼容 Windows PowerShell 5.1 对无 BOM 脚本的读取方式。没有关闭或覆盖用户已安装的 Hornet。

修正版本地安装包：`.tools/local-package-20261020-002/Hornet-Remote-Suite-0.0.14-windows-x64.exe`，104570290 字节；SHA-256：`0f44b0f34e9a05f1ce71a97ff3bf13af51866d68bd0832cb74486686f9977928`。未提交或公开发布；历史本地安装包不会随源码修改更新，需要使用此新产物。

## 2026-10-20：编辑已保存密码时显示圆点并支持查看原密码

编辑已有密码的连接默认显示固定圆点，不预先解密；点击眼睛后经受信任的本地主进程 IPC 按配置标识和当前修订读取密码，再次点击清除已显示的副本并恢复掩码。读取请求与保存请求串行，拒绝过期修订、已锁定凭据库或系统加密不可用，避免暴露保存过程中的临时凭据。返回值不进入凭据管理器队列的持久结果。配置列表、导出、存储和 localStorage 不保存明文。

显示已有密码与用户输入的修改分离：只查看或保存其他属性继续保留原凭据，圆点不会被当作新密码保存；实际输入才替换。主机、端口、用户名、协议或认证方式变化时清除已显示的旧密码，并忽略失效的异步读取。保留留空不改、取消不改和取消勾选保存密码时移除的既有行为。提示文案覆盖八种界面语言。

`npm run check` 通过：类型、语言目录、43 文件 / 215 用例与生产构建。新增单元验证当前修订读取、过期/缺失拒绝、锁定/系统加密失败，以及后台保存失败回滚后才读取原密码。`npm run test:profile-password` 和 `npm run test:profile-password:package` 通过：真实 Electron 的重新编辑掩码、仅点击眼睛才解密、查看/隐藏、仅查看后保留、修改后重新编辑、端点变化清除、锁定时错误提示、密文存储及回环 SSH 自动认证。已检查截图 `test-results/profile-password-masked.png`。发布工作流为五个平台加入实际包的密码显示验收。

新本地安装包：`.tools/local-package-20261020-003/Hornet-Remote-Suite-0.0.14-windows-x64.exe`，104571257 字节；SHA-256：`3312bc29047c5d3ab8330013cf21fcf87f373df5435b91ccf19931f10c1c2f71`。重新完整编译，原生模块检查及包内容审计通过，继续包含安装器打开时确认关闭的改动。本轮未提交或公开发布。
## 2026-10-20：安装器“正在使用的文件”窗口

安装器打开时检测运行中的 Hornet，使用原生 Windows 对话框列出应用、进程编号及位置。默认选择自动关闭并在安装成功后重开；也可保留应用，把当前安装包缓存并登记当前用户 RunOnce，下次登录打开交互安装向导，成功后自动重开并清除登记。取消保留原程序；静默安装不擅自关闭运行中的应用。对话框及延后安装提示包含八种语言，每种 14 个文案，键和值完整性检查通过。

`npm run test:installer` 通过：实际编译独立 appId 的 NSIS 安装器，验证正常安装完成页、打开即显示占用提示、取消保护、静默保护、默认自动关闭选项、延后选项、原程序保留及文件不变、缓存 SHA-256 一致、RunOnce 命令及 3010 退出码；模拟下次登录运行缓存安装器，验证安装成功后重开一次并移除登记。继续验证直接升级、解压目录运行、更换安装目录及同名其他产品不被关闭。未实际重启操作系统，未安装到用户 Hornet 的目录。

新本地安装包：`.tools/local-package-20261020-004/Hornet-Remote-Suite-0.0.14-windows-x64.exe`，104705272 字节；SHA-256：`97d90c5c62c2f9591dfcd89d49567dcffe650992b32df2dd758c4805cd8371ec`。沿用已验证的 `003/win-unpacked` 应用载荷，以最新 NSIS 和原生对话框重新生成安装包。最终安装包的 `npm run test:installer:startup` 通过，真实 Electron 保持运行且取消后界面响应正常；已查看 `test-results/installer-files-in-use.png`，确认中文列表、两项单选、确定/取消及透明 Logo 正常。原生窗口使用延时显式显示，避免 nsExec 的隐藏启动标志导致用户看不到弹窗；大图使用 PNG，避免 ICO 转位图显示异常。本轮未提交或公开发布。
## 2026-10-20：v0.0.15 默认跟随终端及发布准备

远程文件栏的“跟随终端”改为默认开启。保留当前进程中手动关闭后的独立浏览及重新开启后立即同步；切换活动分屏同步到对应终端目录。本版本同时纳入此前完成的安装占用窗口、自动关闭/延后安装与重开，以及编辑连接时的密码圆点和显式查看功能；保留既有 v0.0.14 标签，使用新版本 v0.0.15。

`npm run check` 通过：类型、八种语言目录、43 个测试文件 / 215 个用例及生产构建。`npm run test:terminal-tabs` 通过：无需点击开关即跟随真实 SSH 终端目录，关闭后路径保持不变，重新开启后立即同步，切换分屏目录正确；原有分屏、字号及 Shell 实例保持检查通过。`npm run test:desktop` 完整通过：SSH/SFTP、目录跟随与暂停、三种隧道、内嵌 VNC、任务布局、连接隔离及 renderer 沙箱；`npm run test:release` 两项通过。发布工作流增加 Windows 安装器生命周期和真实打包程序触发占用提示的验收。

## 2026-10-21：v0.0.16 应用内更新下载和安装

更新对话框在发现新版本后提供应用内下载、进度和手动启动安装。下载器仅接受官方发布仓库中当前平台的安装包，核对 SHA-256 清单后才能打开安装程序。

`npm run check` 通过：43 个测试文件、215 个用例和生产构建。`npm run test:help` 通过：真实 Electron 中模拟更新检查、安装包下载、完整性验证与用户确认安装。

## 2026-10-21?v0.0.17 ????????????

???????????????????????????????????????????????????????????????

?????`npm run typecheck`?`npm run build`?`npm run test:terminal-tabs` ?????????????????????????????????????????

## 2026-10-21：v0.0.18 主动更新提示和下载速度

应用在正常启动并关闭引导/连接对话框后每 12 小时后台检查一次更新。网络失败时不弹错，同一新版本仅主动提示一次。更新下载界面在进度旁显示平滑后的实时速度，支持 B/s、KB/s、MB/s 和 GB/s；下载完成仍校验 SHA-256，用户点击安装后才启动安装程序。

`npm run check` 通过：43 个测试文件、215 个用例、语言目录、类型检查及生产构建。`npm run test:help` 通过：验证后台发现新版本并主动打开提示、手动检查、模拟分块下载时显示速度、完整性验证及用户确认安装。`npm run test:release` 的 2 项通过。`npm run test:installer` 通过：标准安装、运行中提示与取消、静默保护、延后安装/恢复、旧版本升级、自动重开及便携目录场景。


### 0.0.25 高级菜单验收（2026-10-23）

类型检查、语言资源检查、52 个 Vitest 文件及 242 个用例通过；生产构建通过。新增真实被动 FTP 套接字测试验证 TYPE A/I 上传下载、规范化哈希和命令响应；托管 Ed25519 密钥通过 SSH 服务端签名验证。ZMODEM 使用真实协议帧收发二进制，覆盖危险文件名、同名保护；本地复制覆盖递归、链接拒绝和失败清理；传输计划覆盖持久化、错过时间、失败不重复提交。

新增 advanced-menus-smoke 实际点击原生全屏与 Esc、按键对应、突出显示、触发器、主机指纹、密钥生成/公钥导出、移动活终端/关闭旧窗口、同步浏览、文件显示与复制粘贴、计划立即执行，以及 LPD 作业导出、默认队列、日志和删除；未向物理打印机提交作业。发布矩阵加入打包程序的同套回归。使用边界见 docs/Advanced_Menus.md；不把需要连接/选择或不受该协议支持的动态禁用项作为占位。

Linux 安装包回归发现远端目录晚于本地选择完成时，同步浏览菜单未更新。已改为响应目录加载状态，新增 2 秒 SFTP 目录延迟复现；修复后同一界面用例通过。另用真实 SSH 通道与 GBK 终端编码补充验证 ZMODEM 二进制收发；原始字节保持一致。

### 2026-10-23：0.0.26 更新窗口、暂缓安装与全屏状态修复（本地验收）

下载按钮、进度、安装提示改用中文源文案，补齐八种界面语言的翻译，并修正日语、韩语、法语和西班牙语更新文案中的转义或损坏字符。更新窗口加宽至最多 820 CSS 像素，并受视口尺寸约束；小视口允许进度信息换行，桌面窗口的下载量、速度和剩余时间保持一行。

新增已校验更新的持久记录，软件重启及再次检查更新可恢复“安装更新”按钮；网络不可用时仍可使用有效缓存。每次恢复与安装都核对版本、平台、大小和 SHA-256，拒绝损坏、缺失、未完成、已安装或旧版本安装包。取消或暂缓安装不消耗下载记录。启动时已下载更新可再次提示，每次启动只完成一次自动检查，避免切换其他对话框反复弹出。手动检查会重新获取状态，不复用上次主动提示的旧结果。

NSIS“暂不关闭”分支保留运行中的应用及安装包，不登记 Windows Run/RunOnce，也不返回要求重启的 3010 状态。提示改为稍后安装、无需重启电脑，八种安装语言同步更新。成功安装仍正常清理待安装登记；默认确认关闭后安装并重开应用的流程保持有效。

本机复现 Windows 的 enter-full-screen/leave-full-screen 事件触发时 isFullScreen() 仍返回旧值的问题；改按事件含义发送状态，再异步处理排队中的请求。界面初始读取不再覆盖已经收到的全屏事件。

验证：`npm run check` 通过，53 个 Vitest 文件 / 245 个用例、类型检查、语言目录及构建全部通过；最终界面调整后重新构建通过。`npm run test:help` 通过，覆盖中英繁体下载进度和按钮、最小桌面宽度下长进度行、再次检查直接安装，以及完整软件进程重启后断网恢复安装且无安装包下载请求。`npm run test:advanced-menus` 通过，新增验证全屏勾选与真实原生状态一致、再次点击退出、F11 进入和 Esc 退出。

`npm run test:installer` 首次与测试套件并行运行时等待占用提示窗口超时；单独重跑完整原生流程通过，覆盖正常安装、取消及静默保护、暂缓后应用与文件保持不变、缓存校验一致、无登录启动项且退出码为 0、手动恢复并仅重开一次，以及升级和便携目录保护。测试使用独立 appId 和临时应用，没有覆盖用户安装的程序。本地在 Windows 验证；全平台安装包由发布工作流构建并验收。0.0.26 的版本一致性检查及 2 项发布脚本测试通过。

### 2026-10-23：0.0.27 更新窗口宽度调整

检查中、已是最新版本和错误状态使用最多 470 CSS 像素的紧凑窗口；有更新详情、下载进度或已下载安装包时展开至最多 720 CSS 像素。两种布局均受视口宽度约束，减少无更新时的大片空白，也缩小原先 820 CSS 像素的展开宽度。

本地类型检查、生产构建及既有 `test:help` 界面回归通过，覆盖中英繁体下载进度、最小桌面宽度下的长进度行、离线恢复安装包及帮助功能。0.0.27 版本一致性与 2 项发布脚本测试通过。全平台安装包由发布工作流构建并验收。

### 2026-10-23：0.0.28 进度行决定窗口宽度与多语言更新说明（本地验收）

更新详情不再固定 720 CSS 像素：按当前语言及实际字体测量下载量、速度和剩余时间的预留最大文本，仅加窗口内边距与边框。测量包含较长数字和“计算中”状态，字体就绪或语言变化时重新测量，下载数值变化不反复伸缩；窄视口仍受可用宽度约束，操作按钮允许换行。

新增八种语言的发布说明目录及公开正文语言分段格式，界面只选取设置语言的段落，离线缓存也按当前语言选择。对已发布、尚无语言分段的 0.0.27 提供八语兼容内容；其他旧版或不完整说明用所选语言提示访问发布页面。发布前检查版本与八语完整性，缺失或格式错误拒绝发布；公开 GitHub 页面以可折叠语言段落展示全部翻译。

`npm run check` 通过：54 个文件 / 247 个用例、类型、语言资源与生产构建全部通过。3 项发布脚本测试通过，新增版本匹配、缺失翻译和分段标记拒绝测试。`test:help` 通过，验证中英繁体正文选择、长进度单行显示，以及应用重启/断网后的更新恢复。Windows 实际窗口截图确认详情宽度明显收窄。准备 0.0.28 时同步更新八语发布内容，将 0.0.27 兼容说明独立保存以避免随版本升级丢失；再次通过版本、类型、语言目录、发布脚本及说明选择测试。全平台安装包由发布工作流构建并验收。

### 2026-10-23：修正旧客户端直接显示多语言标记的问题

0.0.27 会原样显示 GitHub Release 正文，因此将八语和 HTML 直接放入 0.0.28 正文会向用户暴露全部语言与标记。已在线将 0.0.28 正文修正为纯英文并添加 release-notes.json 附件，核对原有七个安装包及 SHA256SUMS 的附件 ID、摘要和大小均未改变。用 v0.0.27 标签中的原版更新检查代码请求线上 API，通过验证：纯英文、无 HTML/语言分段标记、安装包仍可用。

发布源码改为纯英文正文与独立八语附件，后续安装包读取固定官方版本 URL 的说明附件，限时 5 秒、限长 64 KiB，检查版本与八语结构；不可信 URL、版本不匹配、超长、缺失及网络失败时保留更新检查和下载能力。离线缓存保留解析后的说明。旧分段解析仅作为历史兼容，不再作为公开正文格式。

类型检查、3 项发布脚本测试、8 项帮助/说明单元测试及生产构建通过；test:help 通过，覆盖独立说明文件的中英繁体显示、下载、再次检查及断网重启恢复。已修正线上发布元数据；现有 0.0.27/0.0.28 程序无法通过远端元数据新增语言解析能力。0.0.29 发布准备包含客户端及发布脚本修复，同步更新八种语言说明，再次通过版本、类型、3 项发布测试及 8 项帮助/说明测试；全平台安装包由发布工作流构建并验收。

### 2026-10-23：0.0.30 安装器减少确认与产品网站入口

Windows 安装器选择“不关闭应用程序、稍后安装”后直接退出，不再弹出额外信息框；保留应用、安装包及稍后恢复安装能力。实际 NSIS 安装器回归通过，覆盖无第二次确认、退出码为 0、原程序和文件保持不变、缓存完整、无登录启动项、手动恢复安装及单次自动重开，同时验证取消、静默保护和便携目录场景。

帮助菜单的“访问网站”改为 https://codehub.org.cn/products/hornet-remote-suite/，更新与支持入口继续使用发布仓。相关 6 项帮助单元测试、类型检查、版本一致性检查及 3 项发布脚本测试通过，八种语言的发布说明同步更新；全平台安装包由发布工作流构建并验收。

### 2026-10-25：会话系统图标与文件拖拽（本地验收）

SSH 成功连接后，使用独立、限时、限长的 exec 通道读取系统信息，识别 Linux 发行版、Windows、macOS 和常见 Unix 系统；拒绝探测或无法识别时保留通用图标。识别结果保存到现有配置的 options_json，显示于会话树、会话窗口和工作台最近会话；不修改认证修订号，重启后保留，端点改变后清除旧系统信息。探测不会向用户终端写入命令或阻塞正常连接。

SFTP 侧栏及文件页支持资源管理器拖入普通文件上传；文件页支持本地与远端面板之间拖拽，多选条目共同传输。目录复用现有预览及确认，上传下载复用任务中心和已有目标冲突保护。桌面拖出使用“准备拖出 → 下载并校验 → 拖到桌面”，只允许本窗口获得的缓存文件令牌进入原生 startDrag，不接受渲染进程提供本地拖出路径。新增提示覆盖八种界面语言，并更新用户使用指引。

`npm run check` 通过：56 个 Vitest 文件 / 253 个用例、类型检查、语言资源及生产构建通过；补充 Windows 探测回退和超时用例后，相关 5 项单元测试、类型与语言检查再次通过。`npm run test:file-drag` 使用真实回环 SSH/SFTP，验证操作系统文件对象跨隔离预加载上传、侧栏刷新、真实鼠标拖拽批量上传与下载、同名文件保护及重启后图标保留；原生拖出边界截获 startDrag，核对已校验文件内容和非空图标，未自动操作系统资源管理器完成最终落盘。`npm run test:file-sync` 通过，原有预览、取消、策略比较、双向同步及保留双方副本均正常。Windows 发布前验证工作流加入该拖拽回归。本次未构建安装包或发布新版本。

### 2026-10-25：0.0.31 发布准备

版本号与锁文件同步提升至 0.0.31，发布说明覆盖八种语言，包含系统图标持久化、文件拖拽和下载校验后拖到桌面的使用步骤。发布前本机再次通过 `npm run check`（56 个测试文件 / 254 个用例、类型、语言资源及生产构建）、3 项发布脚本测试、版本一致性检查和 `npm run test:file-drag` 实际 SSH/SFTP 桌面回归。各平台安装包由发布工作流构建并验收，通过后发布到公开安装包仓库。

### 2026-10-25：参照 Xftp 调整文件工作区、底部队列及冲突确认（本地验收）

文件工作区使用可调宽度的左右双栏，各列表独立滚动，表头固定。列表项操作收进右键菜单及“⋯”，双击普通文件进行传输。后台刷新保留当前目录内仍存在的选中项；提交批次期间锁定选择，避免刚勾选的文件被旧批次清除。

上传、下载、拖拽及目录任务开始时自动展开底部队列，保留手动停靠、折叠与高度调整。传输表格显示名称、状态、百分比、已传输量/大小、本地与远端路径、方向、速度、预计剩余时间和经过时间；使用实际字节变化估算速度，校验与暂停期间不显示虚假速率。传输与日志分栏，并保留暂停、继续及取消操作；已有任务更新时保持行顺序，忽略迟到的旧修订状态。

单文件操作统一经过主进程预检，同名目标弹出源/目标路径、大小与修改时间，可选择覆盖/替换、仅替换较旧文件、保留双方、跳过或取消剩余传输，并应用到本批后续冲突。覆盖任务校验目标快照及内容，目标变化时拒绝写入。目录拖拽使用可选择同名策略的传输预览。FTP 支持不允许直接 RNTO 覆盖的服务器：校验后将原文件暂存、提交新文件，提交失败则恢复原文件；文本模式下以原始字节校验旧目标。链接/目录及不支持替换的 S3 目标不提供覆盖按钮，仍可保留双方或跳过。

`npm run check` 通过（58 个测试文件 / 259 个用例、类型检查、语言检查及生产构建）。真实 SSH/SFTP 集成覆盖确认前不写入、跨窗口令牌拒绝、重复确认不重复提交、覆盖、保留双方、跳过、新目标变化及文件/目录冲突；FTP 被测服务器不允许直接重命名覆盖，测试通过二进制/文本上传替换、本地下载替换和失败恢复。最终界面修正后再次通过类型及构建、`test:file-transfers`（自动展开、实际吞吐率、按钮/拖拽冲突、上传/下载批次策略、取消、目录覆盖、面板调宽及日志）、既有 `test:file-drag` 和 `test:file-sync`。新增提示覆盖八种语言并更新使用指引；发布工作流加入传输界面回归。

`npm run test:desktop` 最终通过，验证任务中心手动停靠、浮动、折叠及高度调整，以及原有 SSH/SFTP、三种隧道、VNC 像素与键盘、连接关闭隔离和渲染进程隔离。界面快照保存在 `test-results/file-transfer-progress.png`、`file-transfer-conflict.png` 及 `file-transfer-workspace.png`。

### 2026-10-25：同名文件弹窗改为下拉操作与明确确认

按参考图改为纵向对话框：提示、名称、目标、源、操作及底部确定/取消。目标和源显示文件图标、路径、大小、精确字节数及修改时间；下拉框仅包含覆盖、跳过、重命名，并提供全部应用。覆盖可用时为默认选项，但必须点击确定才执行；不能覆盖的目标默认跳过。Esc 或取消停止本批剩余传输。

重命名可填写新名称，留空自动生成不重名名称。自定义名称先由主进程校验并在弹窗内提示非法名称或已占用名称；提交前再次检查，保留既有目标和原始源文件。全部应用针对后续冲突复用操作，后续重命名使用自动唯一名称，避免反复使用同一个自定义名称。界面与错误提示覆盖八种语言，使用指引同步更新。

类型检查、语言检查及生产构建通过；6 项真实 SFTP/FTP 集成测试通过，新增上传和下载自定义名称、跨窗口/目录越界拒绝、名称占用及检查后出现同名文件时拒绝覆盖的验证。`test:file-transfers` 通过，验证三项下拉选项、目标/源顺序、非法及已占用名称的弹窗内错误、自定义与自动命名、全部应用、确定/取消及 Esc，并回归传输进度与目录预览。既有 `test:file-drag` 回归通过。

### 2026-10-25：0.0.32 发布准备

版本与锁文件同步提升至 0.0.32，更新八种语言的发布说明；公开发布正文保持纯英文，独立语言资源随安装包上传。发布前 `npm run check` 通过（58 个测试文件 / 261 个用例、类型、语言资源及生产构建），3 项发布脚本测试与版本一致性检查通过；`test:file-transfers` 再次验证底部实时进度、同名文件下拉确认、自定义重命名、批量应用与取消、目录预览及面板调整。各平台安装包由工作流构建并验收，通过后发布到公开安装包仓库。

首次云端验收发现小窗口内底部队列展开后，列表高度不足使固定表头遮挡文件复选框；本机以 1024×650 视口复现。已为短工作区保留列表最小高度并允许两侧面板独立滚动，增加表头滚动留白；拖拽回归固定覆盖此窗口尺寸，真实多文件上传、下载和同名保护通过。该次失败的工作流未生成或发布安装包。

跨平台安装包验收还发现原高级菜单测试依赖已移入菜单的行内“打开”按钮；调整为通过“文件操作 tmp → 打开”访问目录，继续断言同步浏览跟进本地路径。`test:advanced-menus` 通过，包含原生全屏、工具配置、标签移窗、目录同步、文件显示设置、传输预订及本地剪贴板操作。

终端剪贴板验收在较短分屏内把“历史内容仍在缓冲区”误写成“历史内容仍在可视行”：断开提示会合法地把旧行滚入历史。已等待重连欢迎输出到达后再断开，并分别通过两个已断开终端的全选/复制动作检查完整历史；新增 1024×650 视口覆盖。默认窗口及小窗口的 `test:clipboard` 均通过，未取消任何历史保留断言。

macOS 短分屏测试的固定右键坐标还可能超出终端高度并点击分隔条；改为使用元素中心定位，保持 Playwright 的可见性与命中检查，完整剪贴板回归再次通过。

随后云端历史保留检查通过，但捕获到 SSH 关闭与最后一条 ACK 交错造成的 IPC005 误提示。SSH 终端保留最近 512 个关闭会话的用户/代际回执，仅允许该用户的迟到 ACK 和匹配代际的尺寸更新安全结束；未知终端、其他用户、错误代际及关闭后发送输入继续拒绝。新增真实传输断线集成测试，检查上述边界及活动会话的错误 ACK 序号校验。最终 `npm run check` 通过（58 个测试文件 / 262 个用例、类型、语言和构建），`test:clipboard` 完整回归通过。

### 2026-10-25：参照 Xftp 压缩文件工作区工具区

两侧工具区统一为标题工具条与路径栏：数量放入标题行，上级/转到/刷新保留在路径栏，选择本地目录、新建目录、上传、下载及已选文件的桌面拖出使用带本地化名称和提示的图标按钮。根目录在本地路径栏内显示，长路径可悬停查看；筛选由放大镜或“编辑 → 查找…”展开并聚焦，Esc 清除及收起。目录比较、同步、拖拽、文件右键菜单和底部任务中心均保留；未选中本地文件时，远端上传按钮可直接选择文件。同步更新离线用户指引。

类型、语言资源检查及构建通过。`test:file-transfers` 验证两侧工具区均不超过 76 CSS 像素且列表顶端对齐（默认约 64 像素）、筛选展开/聚焦/清除、文件选择器上传和原有上传下载/同名冲突/批量策略；`test:file-drag` 通过小窗口真实拖拽和桌面拖出边界验证；`test:advanced-menus` 通过菜单操作及同步浏览；`test:file-sync` 验证两侧隐藏筛选可从菜单打开，并回归同步预览、取消、策略重比、替换、相同内容与保留双方。界面预览：`test-results/file-toolbar-compact.png`。

### 2026-10-25：0.0.33 发布准备

版本、锁文件及发布工作流同步提升至 0.0.33，发布说明覆盖八种语言，公开正文继续保持纯英文以兼容旧客户端。提交前再次通过 `npm run check`（58 个测试文件 / 262 个用例、类型、语言资源及构建）、3 项发布脚本测试和版本一致性检查。各平台安装包由发布工作流生成并验收，通过后上传公开发布仓。

### 2026-10-25：手动断开和关闭活动终端前确认

手动断开、标签关闭按钮、关闭快捷键、终端标题/内容菜单及批量关闭统一先确认，显示目标主机及实际端口（IPv6 使用方括号）；提示覆盖八种界面语言。取消时不关闭终端、不释放连接、不保存布局，也不改变自动重连暂停标志；批量操作在取消处停止，并保留后续标签及空标签。已断开、连接失败/仍在连接的标签不额外提示，锁定标签仍受保护；传输断线事件及内部重连清理不触发用户确认。

`npm run check` 通过（59 个测试文件 / 269 个用例、类型、语言资源和构建）；新增 7 项单元测试覆盖确认/取消、资源释放时机、批量停止、关闭/连接中/锁定状态及英文 IPv6 提示。`test:session-confirm` 通过真实 SSH 验证关闭按钮、快捷键、工具栏和标题菜单；取消后仍可向原终端输入，确认后才断开，已断开标签关闭不重复提示。原有 `test:clipboard` 回归通过；发布工作流加入专门的会话确认桌面验收。

### 2026-10-25：0.0.34 发布准备

版本、锁文件与发布流程同步至 0.0.34，发布说明覆盖八种语言，包含会话断开/标签关闭确认、取消保留连接和批量关闭停止行为。提交前再次通过 `npm run check`（59 个测试文件 / 269 个用例、类型、语言资源和构建）、3 项发布脚本测试及版本一致性检查。工作流执行真实会话确认桌面回归及各平台安装包验收，通过后发布到公开安装包仓库。

首次跨平台验收中，Windows 的凭据重启测试在第二次启动（不再显示启动会话窗口）后没有安装通用确认处理器，关闭本地终端被默认取消；macOS/Linux 四个平台均通过，安装包尚未发布。Windows 专用分支现明确核对 PowerShell 目标及关闭确认文案后接受提示；`test:session-tabs` 通过原生凭据加密、重启登录、分组与锁定保护、关闭本地标签的完整回归。

### 2026-10-25：终端传输队列默认停靠在远程文件列表下方

按当前页面选择自动停靠位置：进入终端页及新传输展开时使用左侧文件列表下方，进入文件页使用底部详细表格；已保存的底部或浮动布局在进入终端页时自动调整。文件栏隐藏时不再将左侧队列回退到终端底部；无 SFTP 的终端有任务时可在独立左侧栏查看队列。保留各终端文件浏览组件，切换会话不清除目录或筛选状态。手动停靠、浮动、调整大小及折叠仍可使用。

左侧紧凑队列补充实际速度、预计剩余时间和百分比，保留校验状态、大小、路径提示、暂停/恢复/取消及日志；使用既有传输进度估算器，暂停与校验期间不显示虚假速度。用户指引同步说明两类页面的默认位置。

类型、语言检查及构建通过。`test:file-transfers` 通过真实 SSH/SFTP 验证新上传自动展开左侧队列、位于文件列表下方、终端高度保持不变、实时速度/剩余时间，并回归文件页底部表格、冲突策略、批量操作和同步预览。`test:desktop` 通过，新增旧底部布局迁移与隐藏文件栏时队列不回退验证，同时回归分屏、手动停靠/浮动/调整大小、SSH/SFTP、三种隧道、VNC 及关闭隔离。预览：`test-results/file-transfer-progress.png`。

### 2026-10-25：0.0.35 发布准备

版本、锁文件与发布流程同步至 0.0.35，发布说明覆盖八种语言，说明终端左侧队列、文件页底部表格及原有传输操作保留。提交前 `npm run check` 通过（59 个测试文件 / 269 个用例、类型、语言资源和构建），3 项发布脚本测试及版本一致性检查通过。补查 `test:telnet-logs`，无 SFTP 的终端在传输队列开关开启时仍可查看任务栏；`test:transfer-reliability` 验证左侧 SHA-256 校验进度、传输内容、无多余读取及后台响应，均通过。各平台安装包由发布工作流构建并验收，通过后上传公开发布仓。

首次跨平台验收发现新文件容器将分屏公共标签栏嵌套到下一层，破坏原有侧栏直接入口；已将公共标签栏移回侧栏顶层，文件内容及底部任务槽保持新布局。类型检查、构建和 `test:terminal-tabs` 通过，验证两种分屏方向、隐藏/显示文件栏、标签位置、字号缩放、远端 PTY 尺寸、目录跟随、页面切换和原终端实例保留；未跳过原有结构检查。失败轮次未发布安装包。

### 2026-10-27：0.0.36 任务中心传输历史及日志清除

传输列表右键可清除单条记录，或批量清除已完成、已取消和失败记录；保留进行中、已暂停及冲突任务。按所有者校验并在事务中删除持久化记录，工作台窗口通过任务删除事件同步更新；刷新和重新加载任务不会恢复已清除记录，传输文件保持不变。日志页右键可清空当前日志，空日志时禁用菜单，后续状态变化继续记录；保留状态跟踪以避免刷新或切换页签回填旧日志。菜单支持键盘打开、导航与关闭。

版本、锁文件、八语说明及手动发布表单默认值同步至 0.0.36。本地 `npm run check` 通过（60 个测试文件 / 271 个用例、类型、语言资源和构建），3 项发布脚本测试及版本一致性检查通过。真实 SSH/SFTP 桌面回归通过单条/批量历史清除、活动任务保护、日志清空后继续记录、刷新/页签切换不回填、空菜单禁用与原有传输冲突策略；修改后的 Windows 本地安装包通过基础运行验收。完整五平台构建与安装包验收由发布工作流执行。

首次云端验收暴露日志测试的时序假设：传输可能在菜单操作期间完成，“清空日志”会正确清除已经到达的完成条目，后续却仍等待该条目。测试改为先暂停传输，清空日志后显式恢复，再检查新的完成日志；保留原有速度、活动任务保护和传输结果验证，没有修改应用行为或跳过验收。失败轮次未发布安装包。

修正后本地完整传输界面回归再次通过。最终发布基于源码提交 `8609144736679b55c80d9f6045309938bc3a69a9`，[Actions 40525874201](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/40525874201) 的 verify、Windows x64、macOS x64/ARM64、Linux x64/ARM64 及 publish 全部成功；各目标完成工作流要求的实际打包应用、升级、剪贴板、标签、断线恢复、凭据、工具栏、帮助、传输校验、退出和高级菜单验收，Windows 另通过实际安装器启动检查。

[v0.0.36](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.36) 已公开并设为 latest。发布后确认七个安装包、`SHA256SUMS` 及 `release-notes.json` 共九个非空附件；下载校验文件和八语说明，验证七个安装包的清单摘要与 GitHub 附件 SHA-256 一致，说明附件与本次源码一致，公开正文为对应英文内容。发布仓首页同步更新至 0.0.36。首次失败记录：[Actions 40523972461](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/40523972461)。

### 2026-11-06：Linux 本地目录选择器兼容性

Linux 客户端启动时，在 app.ready 前设置 `xdg-portal-required-version=999`，让 AppImage/DEB 使用 GTK/KDE 本地文件选择器，避免 portal 后端异常时点击目录按钮无弹窗。保留启动命令显式提供的同名参数。Electron 从 44.4.5 升级并锁定至 44.5.0，同步工具链清单及 npm 锁文件；该版本修复了此参数在 Chromium portal 重构后失效的问题，参见 https://releases.electronjs.org/release/v44.5.0 。取消选择或返回空路径时不再尝试读取无效目录。

新增平台及显式参数回归，传输界面覆盖取消、空结果后重新选择目录，Linux 打包窗口验收增加启动参数检查。Windows x64 本地 `npm run check` 通过（61 个文件 / 275 个用例、类型检查、语言资源及构建），3 项发布脚本测试通过，Electron 44.5.0 窗口验收及完整传输界面复测通过。首次隔离运行时验收在覆盖下载时超时，任务进入提交结果未知的冲突状态；使用更新后的常规依赖目录完整复测通过，首次失败原因尚未确认。当前机器没有 Linux 桌面，尚未实测 Linux 原生选择器；发布前需在 Linux 桌面验证目录弹窗、取消后再次选择、目录浏览及上传下载，不能将配置检查等同于原生弹窗验收。

本地安装遇到编辑器占用 `default_app.asar`；在隔离目录安装并校验新运行时后，确认新旧被占用文件 SHA-256 相同，保留该文件并更新其余依赖。已确认安装包元数据及实际运行时均为 44.5.0，未结束编辑器进程。

### 2026-11-06：0.0.37 发布准备

版本、npm 锁文件、八语发布说明及手动发布表单同步至 0.0.37。新增 Linux 打包应用的真实原生目录选择器检查，使用 Xvfb 与 xdotool 验证窗口出现、取消后重新打开、选择临时目录及本地文件浏览；不替换系统对话框。Linux x64/ARM64 构建均必须通过该检查后才能上传并发布。它覆盖 X11/GTK，不代表 Wayland/KDE 及所有发行版已验收。

本地完整检查再次通过（61 个测试文件 / 275 个用例、类型、语言资源、构建），3 项发布脚本测试及版本一致性检查通过。用户已要求发布到公开发布仓，使用现有手动发布流程构建并验收五个平台，发布安装包、校验清单及发布说明至 `codehubcloud/hornet-remote-suite-release`。

首次发布任务 [42260303436](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42260303436) 的 Windows 冷安装检查失败；相同提交的本机完整安装器验收及云端第二次验收通过。随后 Linux 两种架构均出现了真实目录窗口并成功取消重开，但新增脚本用 Enter 确认时取得空结果，因此停止了该候选的后续发布。未放宽目录与内容断言，改为定位原生 GTK 窗口并点击 Open 按钮。

提交 `5214b6a4732d321514125414a794f5cd422f6b6a` 的独立 Linux 验收 [42265612214](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42265612214) 成功：真实系统对话框返回 `canceled:false` 和所选临时目录，目录根路径、文件列表、再次读取及授权释放均通过。保留独立手动验收工作流与原生窗口截图，便于重复验证。

同一提交的完整发布任务为 [42265623096](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42265623096)。截至最后一次成功读取状态，发布前 verify 全部通过，Linux x64/ARM64 打包应用的原生目录选择器检查均通过，五个平台其余安装包回归仍在进行。随后本机 DNS 查询及直接 IP 连接均超时，尚未核实最终任务状态、公开版本及附件；不能将此记录视为已成功公开发布。公开附件摘要验证脚本与下载页更新内容已准备在本地 `.tools/`，网络恢复后继续核对并更新记录。

网络恢复后确认该轮 verify、macOS x64/ARM64 及 Linux x64/ARM64 均成功，Windows 在真实安装器启动检查中超时，公开发布未执行。日志显示 30 秒检查到期前独立 Prompt 进程刚进入初始化；失败后遗留 PowerShell 子进程，直到云端任务总时限才清理。验收脚本把真实提示等待调整到 90 秒，增加 150 秒外层硬上限及仅针对测试进程树的清理，继续要求正确的关闭确认框、取消退出码、真实应用保持运行和新目录无安装文件。

本机从 0.0.37 源码和 Electron 44.5.0 在独立 `.cache/installer-startup-0037/` 重新生成 Windows 安装包，包内容审计及 `test:installer:startup` 均通过。JavaScript/PowerShell 语法检查及 3 项发布脚本测试通过。应用代码与已通过的四个平台产物一致，因此对同一发布提交单独重跑 Windows 构建及依赖的发布任务，保留其他已通过任务，未跳过验收。

最终 [Actions 42265623096](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42265623096) 成功：verify、五个平台构建与安装包验收及 publish 全部通过，Windows 重试通过了原有真实安装器启动检查及其余完整验收，Linux x64/ARM64 均通过真实 GTK 目录窗口出现、取消重开、选择目录及文件浏览。公开安装包对应应用提交 `5214b6a4732d321514125414a794f5cd422f6b6a`；随后提交的安装器验收诊断与清理改进不改变应用载荷。

[v0.0.37](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.37) 已公开并设为 latest。确认七个安装包、`SHA256SUMS` 和 `release-notes.json` 共九个非空附件；下载清单及八语说明，验证七个安装包的清单摘要均与 GitHub 附件 SHA-256 一致，两个说明附件自身的摘要也与 GitHub 一致，八语内容与源码完全匹配，公开正文为本次英文说明。公开发布仓下载页同步更新至 0.0.37，并读取远端内容核对一致。

### 2026-11-10：Linux 下划线显示与本地终端修复（未发布）

终端与离线回放共用 1.2 行高，为 DOM 渲染器逐行裁剪预留下降部空间；字体回退补充 DejaVu Sans Mono、Liberation Mono 和 Menlo。Linux/macOS 本地终端检测已安装且可执行的 Bash、Zsh、Fish、sh，优先当前用户 SHELL，以交互模式运行 Unix PTY；Windows 保留 ConPTY。对话框、LOCAL 会话属性与新终端组使用实际检测结果，复制本地标签保留原 Shell、目录及 WSL 分发配置。

Windows 本机 npm run check 通过：62 个文件，280 项通过、1 项 Unix 原生集成测试按平台跳过；类型、语言资源与构建通过。test:device-terminals 通过真实 PowerShell/CMD、中文、独立会话、分屏、持续日志和进程清理。test:local-terminal 通过不可用历史 Shell 的自动回退、目录校验和真实 PTY 输出。test:terminal-rendering 通过三种字体、四种字号、三种实际显示缩放下普通及粗体下划线的像素检查。首次像素脚本使用页面缩放时截图裁剪坐标偏移，改用 Electron 实际显示缩放后验证通过；未放宽像素断言。新增入口脚本的标签定位和输入序列假设在调试后改为按可访问角色定位并通过既有终端命令入口发送。

test:terminal-tabs 另通过标签组、两种分屏方向、Ctrl+滚轮局部字号、远端 PTY 尺寸同步及终端实例保持检查。

新增真实 Unix PTY 集成用例与独立手动工作流 .github/workflows/linux-terminals.yml，覆盖 Linux Shell 启动、中文及下划线、目录、尺寸、会话独立退出、桌面对话框与字体像素。当前机器没有 Linux/macOS 原生环境，本次没有执行该工作流，也未制作或发布新版本安装包，不能把 Windows 及平台模拟结果视为 Linux/macOS 真机验收。

### 2026-11-10：Linux 单平台产物及 0.0.38 发布准备

用户要求单独生成 0.0.37 Linux x86_64 AppImage，构建与验收任务 https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42770772998 成功，应用提交为 7435519ecf271801ecd76aefa1d3cfd0f6ec225e。Linux 原生 PTY、下划线像素、从 AppImage 解出的真实程序、SSH/SFTP 及本地 Bash 入口全部通过；下载后确认 ELF64 x86-64 / AppImage type 2，SHA-256 为 573bc47449adcc7ebf420a8f3e50c8847014c0c09c4e7c354d1cd39169890087。此前一轮的本地 Shell 输出已通过，但隐藏测试窗口截图超时；显示窗口并关闭后台节流后完整复测成功，未改变应用载荷。该单平台产物没有覆盖公开 0.0.37。

随后按用户要求增加终端与文件标签鼠标拖动排序：同栏显示插入位置、边缘自动滚动，保持当前选中页、终端实例、连接和文件视图状态，分屏内排序不改变分组。修正窗格的指针及聚焦处理，避免拖动标签前切换当前终端。用户明确选择以新版本 0.0.38 发布，保留公开 0.0.37；package.json、锁文件、八语发布说明与手动发布默认版本已同步。

本机 npm run check 通过：62 个文件，282 项通过、1 项 Unix 集成按平台跳过，类型检查、语言资源与构建通过。3 项发布脚本测试通过。test:tab-reorder 通过真实鼠标操作的终端/文件混排、双向移动、取消、边缘滚动、无关拖放、当前页及实例保留、分屏排序、跨栏隔离、锁定及关闭；原有 test:terminal-tabs 和 test:session-tabs 通过全部分屏、缩放、凭据加密、重启登录、标签组及菜单回归。首次分屏拖动检查暴露窗格聚焦导致当前页变化，修复后通过；另一次原生拖放未产生预期排序，保留诊断事件，后续完整用例和边缘滚动验收通过。

发布工作流新增五个平台的实际打包程序标签拖动及本地 Shell 入口检查，Linux 构建显式编译 PTY 适配器并检查下划线像素。准备从 release/0.0.38 分支运行现有完整五平台构建、七个安装包与跨仓库发布流程；此记录不代表 0.0.38 已公开。

首轮 0.0.38 全平台任务 https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42774652041 的 verify 通过，macOS 两种架构在新增 Unix PTY 真机测试中均报 posix_spawnp failed。检查锁定 node-pty 1.1.0 的 npm 原包，两个 darwin spawn-helper 的权限均为 0644，无法作为程序执行。增加构建依赖准备脚本，在 macOS 运行时准备、测试与构建前保留原读写权限并补上执行位，使安装包本身携带可执行辅助程序。保留真实 Shell 测试和完整发布检查，不对用户安装目录作运行时权限修改。

第二轮任务 https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42776242949 的 verify 通过；Mac ARM64 的驱动级 PTY、打包应用、剪贴板、分屏与拖动排序均通过，但打包后的本地 Shell 报 IPC004。检查 node-pty 的实际编译代码，发现后台从 app.asar.unpacked 加载依赖时，供应库把该路径重复替换为 app.asar.unpacked.unpacked。构建准备脚本改用完整路径段匹配，保留已解包路径；新增测试执行真实供应库的路径初始化片段，验证 ASAR、已解包、普通目录及相似用户名路径，4 项发布脚本测试通过。

本次额外修改仅涉及 macOS 供应库准备脚本、相关回归测试和发布诊断；应用源码、版本和依赖锁未改变。增加 .github/workflows/complete-0038.yml，显式核对与 91f03ecd6539cf17b292800542720dce38cb9979 的差异仅限这几项，要求原任务的 verify 与 Windows/Linux 三个完整打包检查成功，重建并完整验收两个 Mac 目标后再汇总七个安装包。沿用原发布脚本的完整附件、摘要、八语说明和公开版本保护，不跳过失败的 Mac 原生启动检查。

### 2026-11-10：0.0.38 已发布并完成公开附件核对

第二轮标准任务 https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42776242949 的 verify、Windows x64、Linux x64/ARM64 全部成功，保留了各自完整的打包程序、升级、剪贴板、分屏、标签拖动、本地终端、原生目录窗口、断线恢复、凭据、帮助、传输、退出及菜单检查。对应应用提交为 91f03ecd6539cf17b292800542720dce38cb9979。Mac 的原生驱动测试通过后，打包入口暴露的重复 ASAR 路径问题由供应库准备脚本修复，没有修改其余应用代码。

完成任务 https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42778458971 成功：显式核对与上述基线之间没有应用源码、版本或依赖锁变化，复用成功的 Windows/Linux 安装包，Mac x64/ARM64 从 1c0b51bfc386baac9ea9abe989d7838313e0a474 重建并通过所有原有验收及新增真实本地 Shell、拖动排序与辅助程序路径测试。汇总七个安装包，沿用原发布脚本生成并核对清单和八语说明，公开 v0.0.38 并设为 latest。两次 Mac 失败均保留日志，修正后没有跳过原生或打包入口检查。

公开版本 https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.38 已核对：七个安装包、SHA256SUMS 与 release-notes.json 共九个非空附件；清单中七个摘要均与 GitHub 管理的附件摘要一致，下载的清单、说明附件摘要也匹配，八语内容与源码一致，公开正文为对应英文。再次读取 v0.0.37，九个附件的名称、大小和摘要完全保持不变。发布仓 README 以提交 07740c8 更新到 0.0.38，并读取远端内容确认一致。

从公开 Release 下载 Linux x86_64 AppImage 到 src/release/0.0.38，确认 ELF64 x86-64 / AppImage type 2，大小 132868321 字节，SHA-256 为 c6ff5c8c6b640f1af9b6decb0905e18bb4225745804a900ed788cad86469cc7b，与公开清单和附件摘要一致。构建日志、发布前后元数据与自动核对结果保存在忽略目录 src/.cache/release-0038/。

### 2026-11-11：普通 Linux 用户无密钥环时保存密码

用户使用公开的 0.0.38 Linux x86_64 AppImage，非 root 账号，保存密码报 VAULT_UNAVAILABLE。现有实现拒绝 Electron basic_text 后端且没有其他保存方式；此前 Linux 凭据桌面回归替换了系统密钥环，不能证明无密钥环的普通用户场景可用。用户明确选择“使用应用主密码加密，启动后解锁一次”。

增加共享凭据加密适配器：原有系统加密保持默认；Linux 无可用密钥环时允许设置主密码，通过 scrypt 派生密钥保护随机数据密钥，以 AES-256-GCM 保存连接密码、身份验证密码和私钥。重启后首次使用凭据提示解锁，手动锁定擦除内存数据密钥；错误密码、认证失败、取消和并发锁定不覆盖已有数据。已有系统密文继续兼容。密钥文件采用独占发布和 0600 权限，不保存主密码，不使用 basic_text 或固定密码持久化。

Windows 上的原有 session-tabs 与 profile-password 桌面回归通过；加密单测验证密文、独立随机 nonce、重启、错误密码、认证标签篡改、锁定竞态、身份和连接共用存储、旧系统密文、重复初始化及文件损坏保护。新增 Linux 非 root 真机脚本，明确使用实际 basic_text 后端，整个加密和 SSH 保存/重启流程不替换 safeStorage。准备生成 0.0.39 Linux x86_64 测试包，尚未发布新的公开版本。

最终 Linux 构建 https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42982232325 成功，产物源提交为 e8cbd4a52cd76aff0aaef9656c1f887e53d5ab6d。实际打包应用通过 SSH/SFTP、本地 Bash、下划线像素和原有凭据/标签回归；42 项 Linux 单测通过、1 项按平台跳过。新增测试核对进程为非 root 用户、实际 basic_text 后端，验证首次保存取消回滚、确认密码不一致、加密持久化及文件 0600 权限、重启后错误/正确主密码、同进程解锁一次、手动锁定与取消解锁；未保存密码的连接在凭据库锁定时仍可手动登录。此前增加手动登录检查时，测试通过 IPC 创建配置却未更新界面列表；改为通过完整界面创建后通过，未跳过应用行为检查。本机完整 npm run check 通过：63 个测试文件、287 项通过、2 项按平台跳过，以及类型、语言和构建检查；4 项发布脚本测试通过。

已下载测试包到 src/release/0.0.39/Hornet-Remote-Suite-0.0.39-linux-x86_64.AppImage，核对为 ELF64 x86-64 / AppImage type 2，大小 132872374 字节，SHA-256 为 2ce301d1e4e2798d3782f8a4bbe90b5255821d1e6838af8e2fa4db3eafb86c7c，与构建摘要一致。日志及截图保留在 src/.cache/linux-master-password-0039/ 和 src/test-results/linux-master-password-0039/。本次仅交付测试包，未公开发布 0.0.39，未覆盖 0.0.38。

### 2026-11-11：0.0.39 正式发布准备

用户验收测试包后明确授权正式发布。建立 release/0.0.39，修复八语发布说明编码，同步手动发布默认版本，并在正式流程两个 Linux 架构的实际打包程序中执行普通用户无密钥环主密码回归，Unix 单测加入共享凭据加密检查。版本一致性与 4 项发布脚本检查通过；沿用完整五目标、七安装包验收后发布流程。此条为发布准备，最终结果随后记录。

### 2026-11-11：0.0.39 已正式发布并核对公开附件

源码仓库 codehubcloud/hornet-remote-suite，分支 release/0.0.39，构建提交 3e24d0377a6d4cb9f90fb92ad252279c100d29a6。通过 workflow_dispatch 请求版本 0.0.39，并按本次用户发布授权设置 allow_public_source_release=true。[发布任务](https://github.com/codehubcloud/hornet-remote-suite/actions/runs/42987112828) 在 attempt 2 成功：verify、Windows x64、macOS x64/ARM64、Linux x64/ARM64 及 publish 全部通过。verify 包含 63 个测试文件、287 项通过、2 项按平台跳过，以及类型、翻译、编译、真实文件拖放、会话确认、传输和安装器回归。

attempt 1 的 Windows 程序启动、SSH/SFTP 和原生组件通过，但安装器启动确认测试等待窗口 90 秒超时；日志保留。四个其他目标完整通过。未修改源码，重跑失败目标后，真实 Windows 安装器在不同目录发现运行应用、取消保护、旧数据库升级和其余全部打包验收通过，再由原发布任务汇总七个安装包。没有跳过失败检查。Linux 两种架构均在普通非 root 用户及实际 basic_text 后端下通过主密码保存、取消回滚、密文与 0600 权限、重启解锁、错误密码、同进程一次解锁、手动锁定和 SSH 自动登录；同时通过原有系统凭据格式回归、下划线像素、本地 Shell 和标签拖动等完整检查。

[公开 v0.0.39](https://github.com/codehubcloud/hornet-remote-suite-release/releases/tag/v0.0.39) 已确认是 stable / latest，七个安装包如下；另含 SHA256SUMS 与八语 release-notes.json，共九个非空附件。

| 安装包 | 大小（字节） |
| --- | ---: |
| Hornet-Remote-Suite-0.0.39-windows-x64.exe | 105585035 |
| Hornet-Remote-Suite-0.0.39-macos-x64.dmg | 141096923 |
| Hornet-Remote-Suite-0.0.39-macos-arm64.dmg | 137225874 |
| Hornet-Remote-Suite-0.0.39-linux-x86_64.AppImage | 132872392 |
| Hornet-Remote-Suite-0.0.39-linux-arm64.AppImage | 134174898 |
| Hornet-Remote-Suite-0.0.39-linux-amd64.deb | 103387264 |
| Hornet-Remote-Suite-0.0.39-linux-arm64.deb | 98993756 |

七个清单摘要与 GitHub 附件摘要全部一致，下载的 SHA256SUMS 和 release-notes.json 自身摘要也与公开元数据一致；八语说明与构建源码逐项一致，无编码损坏，公开正文仅英文。旧 v0.0.38 九个附件的名称、大小和摘要与发布前快照完全一致。下载仓 README 以 d0f8ddf 更新至 0.0.39，并读取远端确认一致。

从公开 Release 下载 Linux x86_64 AppImage 到 src/release/0.0.39，确认 ELF64 x86-64 / AppImage type 2，SHA-256 为 1ccad3df31b5b0eec9f2ada2380a4b79c940e62a89ff200e6911a27da37fa541，已同步本机 .sha256 文件。此处正式包替代先前测试产物，摘要以本条为准。元数据、两次运行记录、失败与成功日志和核对结果保存在 src/.cache/release-0039/。本机为 Windows，未在本机安装 Linux 包；运行验收在各目标云端执行。更新检查、下载校验和延后安装覆盖工作流夹具测试，未操作真实用户目录中的旧客户端。商业签名、Apple 公证和真实远端硬件不在本次验收范围。
