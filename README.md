# Math or Die 社区服务 1.8.2

全局配置请看《全局游戏设置.md》。从服务端 /admin.html 登录后点击「游戏设置」。旧站点须更新数据库及在线客户端。

**1.8.2** 管理员入口为服务端的 /admin.html。旧站点需先备份并更新数据库。详见《管理后台.md》。

本版支持标签与答案检索。在线公共题库为 /bank.html，完整说明见合集中的《更新说明.md》。

配套 1.8.2 游戏。GitHub 用于代码和离线题库，Cloudflare Workers 运行接口并托管静态网页，D1 持久保存成绩和题目。电脑关机后，已发布的云服务仍能运行。先试免费方案，不需要购买域名。

本包不含原游戏资源、原地图、可执行文件、已打包游戏网页和审核密钥。默认发布的是题目社区与 API。若有权发布对应的游戏版本，可单独导入在线客户端。**把文件排除在 Git 之外并不能使公开网页里的素材保密。** 任何能玩的人都能下载网页中的资源。

## 从 1.4.2 升级

已部署时，先备份已有项目，在原部署目录用 1.8.2 部署包更新代码。保留原 .dev.vars、wrangler.jsonc、community.json、现有 Git 历史和已配置的 API 地址。发布前务必运行 npm.cmd run db:remote 添加版本表、全局配置表和触发器，不需要删库、重建表或重新生成审核令牌。请同时更新 worker.mjs、rules.cjs、src 和在线客户端。只换 HTML 时旧服务器不会保存无尽榜记录。已获游戏资源发布授权后，在更新后的目录执行以下命令。若你使用 GitHub Pages 作为前端，请按第七节同步该前端。

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run game -- "D:\Games\Online182\public\index.html"
npm.cmd run db:remote
npm.cmd run publish-game
```

注意 best 表的 ms 列在两个无尽模式下复用为整本数量，接口按 books 返回。旧闯关模式仍按毫秒排序。

## 1．Windows 准备

用普通 PowerShell 即可。安装 [Node.js 24 LTS](https://nodejs.org/)、[Git](https://git-scm.com/download/win)、[GitHub CLI](https://cli.github.com/)。注册 [Cloudflare](https://dash.cloudflare.com/sign-up) 和 [GitHub](https://github.com/signup)。打开新终端执行下列命令。示例假定本包直接解压到 D:\Games\math-school，里面能看到 package.json。请把配套 Online 压缩包解压到另一个文件夹。

```powershell
Set-Location D:\Games\math-school
node --version
git --version
gh --version
npm.cmd ci
npm.cmd run setup
npm.cmd test
```

setup 创建 wrangler.jsonc 和 .dev.vars。初次运行生成随机审核密钥，重跑不覆盖。打开 .dev.vars 可查看 REVIEW_TOKEN 等号右侧的 64 位字符串。保存到密码管理器，勿粘贴到聊天、项目 README、Actions 日志或前端。不要把其他密钥写入该文件。示例使用 npm.cmd 和 npx.cmd，可避开 PowerShell 对 npm.ps1 的执行限制。Wrangler 由本仓库锁定安装，无需全局安装。

## 2．选择游戏客户端

可先跳过此步，直接测试投稿和后端。若准备公开的网页已获得相应授权，把 v1.8.2 Online 包解压到 D:\Games\Online182。在本包目录执行

```powershell
npm.cmd run game -- "D:\Games\Online182\public\index.html"
```

此命令只复制在线入口，不复制旧服务器或凭据。不要传入独立离线 HTML。新包的 public/config.js 默认使用同源 API。导入后执行发布命令才会使游戏公开。仅在自己电脑通过 dev 测试时不需要发布。若不打算公开游戏，确保发布前 public/index.html 不在部署目录。不要把整个 Online 包拖到 GitHub。

## 3．先在电脑模拟云端

在配置远程数据库之前执行以下命令。第一条初始化本地 D1，然后检查打包，最后启动本地网页。

```powershell
npm.cmd run db:local
npm.cmd run preview
npm.cmd run dev
```

打开 http://127.0.0.1:8787/ 。若端口已占用，请先停止其它同端口进程。另开一个 PowerShell 窗口进入本目录，执行 npm.cmd run check。这个检查只往 127.0.0.1 的测试库写测试数据，不能用于线上验收。用 Ctrl+C 停止。改用真实 D1 编号后，本地模拟数据库也可能变化，可重新执行 db:local。不要将本地测试库上传到云端。

仅想运行旧版 Node 服务也可以用 node server.cjs。它使用不同的本地 SQLite，需另设 REVIEW_TOKEN，且须先导入游戏才有首页。Node 服务和 Wrangler 不要同时占用 8787。以下云端流程不使用 server.cjs。

## 4．让 Cloudflare 持续运行

在 [Cloudflare 控制台](https://dash.cloudflare.com/) 打开 Workers & Pages，首次使用时按提示选一个可用的 workers.dev 子域名。确认在 Free 计划下。Cloudflare 账号已有名为 math-school 的 Worker 时，请先给 wrangler.jsonc 的 name 改一个未使用的名字，避免覆盖。执行

```powershell
npx.cmd wrangler login
npx.cmd wrangler whoami
npm.cmd run db:create
```

浏览器登录并授权。多账号时先确认目标账号，可在本终端设置 $env:CLOUDFLARE_ACCOUNT_ID 为自己的账号 ID。记录创建结果中的 database_id，格式如 8-4-4-4-12 位十六进制 UUID。若已创建 math-school-db，用 npx.cmd wrangler d1 list 查回编号，不必重复创建。不要填写账号 ID 或令牌。

```powershell
$db = Read-Host "Paste D1 database_id"
npm.cmd run setup -- $db
npm.cmd run db:remote
npm.cmd run publish-game
```

db:remote 在远程运行 schema.sql，补齐表、索引和触发器，不清空数据。检查确认提示的目标。publish-game 会公开 public 文件夹并把 .dev.vars 中的 REVIEW_TOKEN 作为 Worker Secret 传给 Cloudflare。切勿把数据库放入 public。以后更新代码，在同一目录重新发布即可，无需重建数据库。多人交接时要妥善传递密钥。新电脑重新生成密钥并发布会更换线上审核密钥。

记下最后显示的正式地址，例如 https://math-school.YOURNAME.workers.dev 。打开下列相对路径。

| 地址                        | 预期结果                          |
| ------------------------- | ----------------------------- |
| /api/health               | ok 和 reviewConfigured 均为 true |
| /                         | 已导入则为游戏，否则是题目社区               |
| /submit.html              | 公开投稿页，访客无需登录                  |
| /review.html              | 粘贴密钥值载入待审题目，可编辑、批准、拒绝         |
| /api/bank                 | 仅审核通过的社区题，初始 questions 是空数组   |
| /api/scores?mode=endless  | 经典无尽，每个昵称的最高 books，降序         |
| /api/scores?mode=marathon | 数学无尽，每个昵称的最高 books，降序         |
| /api/scores?mode=school   | 标准校园最快用时，初始为空数组，ms 是毫秒        |

审核页地址可被访问，实际权限由密钥控制。建议只在自己的 HTTPS Worker 站点使用审核页。表单会检查格式，题意、解法、正确性和授权需人工核实。批准前填写中英文题干和朗读稿。批准后下一次联网开局就有机会抽到，毋须等待 GitHub。当前没有撤回已批准题的按钮，测试题请在本地审，线上只批准真实可用题目。

闯关排行榜按模式和配置分组，昵称相同会合并为一条最快纪录。标准数学闯关由服务端下发并核对答卷，计时从发卷到抵达出口，含网络耗时。经典故事没有等强度的答卷验证。数学无尽与经典无尽按昵称各记最高本数。客户端上报本数，服务端检查一次性会话、整数范围及最低耗时，不复演整局。无账号身份验证、完整路线验证或竞技级防作弊。本地 EXE 和 file:// 打开的单文件仍使用本地记录。数据不会自动迁移到 D1。

## 5．将代码放到 GitHub

只在本包单独的目录中操作。初次提交前检查文件清单。以下默认建立私有仓库。若以前没有配置 Git 身份，按 Git 提示设置你的提交名和邮箱。

```powershell
gh auth login --web --git-protocol https
gh auth setup-git
git init -b main
git add .
git status --short
git ls-files -- .dev.vars wrangler.jsonc public/index.html src/resources.json src/school.json
```

最后一条应无输出。检查 git status 不含 .wrangler、备份、原作素材及其它私有信息。然后执行

```powershell
git commit -m "Add math game community service and question bank"
gh repo create math-school --private --source=. --remote=origin --push
gh repo view --web
```

若仓库名被占用，改 gh repo create 后的名称即可。不要提交旧工程压缩包或密钥。仓库公开前检查所有历史提交、第三方许可和投稿条款。对你有权授权的原创部分可考虑 MIT，明示适用的文件范围，保留 public/KATEX-LICENSE，不将未授权的原作资源或投稿一并宣告为 MIT。确定授权范围后在仓库 Add file → Create new file 创建 LICENSE，选择合适的许可并提交。进入 Settings → General → Danger Zone → Change repository visibility → Public。仅设为 Public 不等于授予开源许可。

## 6．每周把社区题库写回 GitHub

在本包目录执行，把网址改为真实 Worker 根地址，不含结尾斜线。

```powershell
$site = 'https://math-school.YOURNAME.workers.dev'
gh variable set BANK_URL --body "$site/api/bank"
gh workflow run community.yml
gh run list --workflow community.yml
```

或者在 GitHub 的 Settings → Secrets and variables → Actions → Variables → New repository variable，创建 BANK_URL，值为完整的 https://实际域名/api/bank 。无需提供审核密钥。Actions → Import active catalog → Run workflow 先手动验证。工作流需要允许 GitHub Actions 和 contents: write；若分支保护禁止机器人直推，调整为经合并请求更新或手动拉取后提交，不要取消团队的审批保护。

每周日 UTC 19:17（北京时间每周一 03:17）安排一次同步。工作流可能延迟，公开仓库长期无活动可能停用定时任务。没有题库变化时不会产生新提交。community.json 仅含社区题，offline/bank.js 和 offline/bank.json 包含所有启用的题目。运行成功后在本地执行 git pull --ff-only。将 offline/bank.js 复制到解压好的 Windows 版旁，覆盖前备份自己的题库，并把 settings.js 的 bankVersion 递增。已下载的离线单文件不会自动联网更新。停用和删除会同步到最新快照。工作流不向 Cloudflare 部署代码。

## 7．可选的 github.io 游戏入口

前六步就能提供全部服务。若还希望玩家从 github.io 进入，需另建静态站点仓库。只在已确认游戏网页可公开分发时执行。准备好 public/index.html 后，配置 Worker 允许你的 Pages 来源。

```powershell
$owner = gh api user --jq .login
$site = 'https://math-school.YOURNAME.workers.dev'
npm.cmd run setup -- "https://$owner.github.io"
npm.cmd run publish-game
npm.cmd run pages -- $site
Set-Location pages
git init -b main
git add .
git status --short
git commit -m "Publish web client"
gh repo create math-school-play --public --source=. --remote=origin --push
```

在 math-school-play 仓库 Settings → Pages → Build and deployment 选择 Deploy from a branch、main、/ (root)，再 Save。访问 https://你的用户名.github.io/math-school-play/ 。生成的 pages 目录只有游戏入口、配置和投稿页面依赖，审核仍从 Worker 域名进入。FRONT_ORIGIN 不带仓库路径。在自己的浏览器确认 /api/start 和 /api/finish 请求确实发往正确的 Worker。第二次更新站点进入已有 pages 库提交并推送，不重复建库。

## 8．运维

- 常见错误 403 表示审核密钥不对或跨域来源不匹配，409 通常是已提交过的局或已处理的稿件，429 表示触发限流，503 先检查 D1 绑定、建表和额度。用 npx.cmd wrangler tail 查看线上日志。不要贴出密钥或玩家数据。
- 免费方案有动态请求、CPU 及数据库额度。这里的限流按 Worker 实例统计，不等于完整 DDoS 防护。大量投稿或成绩会增加数据库读写量。规模扩大前应分页、限制滥用、备份并核对费用。
- 备份示例为 npx.cmd wrangler d1 export DB --remote --output=school.backup.sql 。备份中含未审核投稿等信息，另存到安全位置。不要上传。
- 若题库或逻辑有变化，先通过 npm.cmd test、npm.cmd run preview 验证，再部署。修改生成器后重新生成 rules.cjs。build.py 是完整客户端构建脚本，另需已购得或获准使用的资源包等依赖。开源候选目录自身可独立运行全部 API、投稿、审核、题库同步和后端测试。
- 没有登录 GitHub 或 Cloudflare，未替你创建仓库、发布网址或启用任何付费服务。可通过控制台删除不再使用的 Worker，另行备份数据库并确认是否保留。

## 官方资料

- https://developers.cloudflare.com/d1/get-started/
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository

## 1.8.2 题库与 Windows 宿主

默认第九题取统一题库的第 10 级。第 11、12 级仅收录有已核对文献的结论或推论，随题保存 source.paper、source.url 与 source.basis。投稿开放到第 10 级。替换或重建游戏时同步题库、客户端和服务器规则，更新后的客户端向服务端传递默认上限 12。在线页面无法禁止操作系统截图，采用水印、失焦遮挡、打印隐藏等方式降低风险。Windows 独立 EXE 另尝试调用系统窗口捕获排除接口。浏览器旧纪录不会自动转入 WebView2 的本地用户数据目录。

## 单独启用或禁用难度

数学模式默认启用 1 至 12 级。主菜单按 Ctrl + Shift + F8，勾选需要的等级，也可全选、反选或导入 difficulty.json。至少选一项，保存并返回标题页后开新局。导出设置只包含难度。经典故事和经典无尽使用各自的算术规则。

例如只出第 1、2、3、6、10 级，导入 `{"enabledLevels":[1,2,3,6,10]}`。禁用等级优先于默认进度，包括第三本末题。目标等级不可用时改取最接近的可用等级，距离相同取较低级。每本按非降序出题。只选一级时三题同级，题型不足时请增加启用等级或减少本数。第 11、12 级的低概率说明仅适用于正常全选，若只选这两级则全部为高阶题。

- Win64 修改 settings.js 中的 enabledLevels。源码修改 src/settings.js 后重建。单文件 HTML 可从后台导入，或编辑内嵌的 question-defaults。
- 在线版修改 public/levels.js 的 window.mathLevels 并重新部署。浏览器已保存的选择优先于文件默认值。此配置供玩家选择，不是服务器强制禁用策略。
- Unity 修改 Assets/StreamingAssets/Math/settings.json 的 enabledLevels 数组。maxLevel 只在缺少数组时作为兼容设置使用。

## 防截屏开关

默认开启。简洁版、标准版、在线版均可在标题页按 Ctrl + Shift + F8，找到每题时限下方的「防截屏」。勾选或取消后立即生效，点击「保存并返回标题页」。该选项不改变答题输入框的剪贴板、键盘限制，也不暂停追逐或计时。

- Windows 版在游戏目录的 settings.js 中将 `captureProtection:true` 改成 `captureProtection:false`，保存后重新启动 EXE。要使用 Windows 捕获限制，请启动 MathOrDie.exe。双击 HTML 只能使用网页保护。
- 单文件 HTML 在文件开头的 question-defaults JSON 中改 `"captureProtection":true` 为 `"captureProtection":false`。源码中同时提供 src/ui 的内嵌默认值和 src/settings.js 的 Windows 默认值。更改后用 build.py 重建。
- 在线版在 public/levels.js 中修改 `window.captureProtection=true`，可改为 false。重新发布网页。GitHub Pages 需重新生成 pages 并部署。服务端和客户端均请使用本版。沿用旧数据库，无须修改 D1 表。
- Unity 工程在 Assets/StreamingAssets/Math/settings.json 中修改 `"captureProtection": true`，也可在游戏内按 Esc 切换 Capture protection。原生窗口限制仅在 Windows 独立播放器的游戏场景启用。编辑器里仅有遮挡功能。

布尔值不加引号。外部默认值改变后，重新加载时按新值初始化。默认值未变化时沿用最近一次本机选择。浏览器禁止本地存储时可能无法记住选择。这个设置独立于 difficulty.json。在线设置属于客户端偏好，玩家可以关闭。

### 怎样确认生效

1. 在 Windows 运行 EXE，观察后台与窗口标题。显示「排除捕获」表示系统回读 0x11。「仅显示器可见」表示回读 0x01。仅在设置 0x11 失败时尝试 0x01。「设置成功，无法回读」表示系统接受了请求，但没有返回可核验的状态。「窗口捕获设置失败」表示无法确认已按要求设置。
2. 在自己的测试设备上，分别用窗口和全屏模式测试系统截图工具及常用录屏工具。支持该机制的捕获路径中，游戏窗口应消失或内容为空。关闭防护后宿主请求 0x00，确认标题和画面恢复。再开启后切换窗口并复测。仅凭标题无法判断某款录屏软件的效果。
3. 在网页答题时，开启后可见浅色水印，切换焦点、收到部分截图按键或打印时隐藏题面。关闭后这些措施均停止。浏览器无法对 Windows 桌面设置窗口捕获限制。防护不会阻止外部相机、全部第三方录屏工具或直接读取客户端文件。
4. 如果 EXE 一直提示正在等待 Windows 反馈，请确认所有 DLL、EXE、HTML 和 settings.js 来自同一版本，并且整个压缩包已经解压。不要混用旧宿主。Unity 窗口状态异常可查看 Player 日志。

[Microsoft 接口说明](https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity)

## 最简答案与标题音效

sqrt(2)、exp(2)、e^2、ln(2) 等不可再化简的精确值均可直接提交，无须换成近似小数。整数写 4，不能写 2+2、2^2、4/1 或 4.0。分数写最简形式，负号写在前面。允许完全相等且末尾没有多余零的有限小数，如 1/2 与 0.5。1/3 不能写成近似小数。根式要提取平方因子并按参考形式有理化，例如 sqrt(8) 写 2*sqrt(2)，1/sqrt(2) 写 sqrt(2)/2。pi+pi 写 2*pi。sin(pi/2) 写 1。格式合法但未化简会按答错处理，回到原笔记本重试。

内置题库使用规范参考答案。有理数在网页与服务端用整数精确运算核对。复杂符号式比较标准结构，支持部分因子、加数换序及常见等价写法。无法穷举一切恒等变形，可能拒绝其他等价形式。自定义题请人工核对标准答案，尤其是含特殊函数的表达式。Unity 分支对复杂符号式的写法要求更严格。在线升级时同步替换前端与判题服务，并开始新一局。无须更改表结构。

主菜单沿用原工程的 BAL_MainMenu.wav 和 mus_Intro.wav，同时播放一次。受浏览器自动播放限制时，在标题页单击或按键后播放。音量跟随 OPTIONS。Web 和 Win64 快速开局时，进校问候等开场白结束再播放。Unity 原场景沿用原本的音源和切换行为。

## 首次答错时的表情

首次答错并进入恐怖模式时，Baldi 从微笑变为皱眉，伴随原工程的 mus_hang 音效。此后再次答错只按现有规则追逐或提速。数学模式中，首次超时、未约分或未化简被判错时也会触发。格式错误、主动收起答题界面和答对均不会触发。

首次在答题界面判错后，原面板保留至 71 帧皱眉动画播完，约 2.4 秒。期间锁定输入。离开面板后超时不会再弹窗，后续答错直接提速。

从 1.5.3 升级时，请同时更新游戏页面与资源。使用旧版 resources.json 重新构建将缺少 71 帧素材。公开代码包仍排除原游戏素材，完整运行版包含素材。本次没有新增数据库字段。

## License

Original code authored for this project is released under the MIT License.

Third-party libraries remain subject to their own licenses.

Baldi's Basics, its original characters, artwork, audio, maps and other third-party assets remain the property of their respective rights holders and are excluded from this license.
