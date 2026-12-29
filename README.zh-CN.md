# LXZipReed · ZIP 文件名乱码修复

**0.2.1**  在离线网页按 **Alt + /**，输入按钮或输入框名称，按回车即可定位。不会自动执行操作。按 Esc 返回。 支持系统的减少动画设置。


新版首次启动显示英文。选择「简体中文」即可切换，重新打开时会尝试沿用上次的选择。

[English](README.md) · [下载 0.2.1](https://github.com/xytlx/LXZipReed/releases/tag/v0.2.1) · [验证记录](docs/verification.md)

> [权利与来源](RIGHTS.md) · [下载最新版](https://github.com/xytlx/LXZipReed/releases/latest)　原项目名为 NameFerry，0.1.1 版名为 XytlxZipReed，自 0.1.2 起改用 LXZipReed。保留原有版权署名和历史版本以便追溯。远程 Action 若仍指向 xytlx/NameFerry 或 xytlx/XytlxZipReed，请改为 xytlx/LXZipReed 并核对版本。


**一个给收文件的人用，一个给发代码的人用。** 两个工具使用同一套文件名规则。支持中文和英文，MIT 许可，无需注册或上传个人文件。

[English guide](docs/English.md) · [调研依据与验证结果](docs/调研与验证.md) · [参与开发](CONTRIBUTING.md) · [许可证](LICENSE)

## 我收到了一个乱码 ZIP

从发布包中取出 **LXZipReed.html**，双击，用新版 Chrome 或 Edge 打开。单独复制这一个文件就能使用。若正在浏览 GitHub 仓库，先下载 [HTML 文件](LXZipReed.html) 的原文件，再从电脑打开。无需安装 Node.js 或 Python。

1. **先试示例。** 点击“试用示例”。包里有中文和日文文件，两者已分别选好读法。点击“修正冲突与禁用名称”，再点“保存新 ZIP”。
2. **再用自己的文件。** 返回首页，选择或拖入一个 ZIP。待确认项有多个候选读法，选出文字正确的那一个。来自同一种语言时可以批量选择。若有个别例外，先单独选好，再批量设置其余项目。
3. **核对目录和文件名。** 所有新路径可手动输入。自动修正会替换禁用字符、在保留名前加下划线，并给冲突名称附上序号。点“撤销上一步”可退回最近一次变更。
4. **保存副本。** 所有名称通过检查后，点击“保存新 ZIP”。浏览器下载以 `-utf8.zip` 结尾的新文件。原包不会被程序写入。按需另存 JSON 改名清单，含原名称字节和新路径。清单可能含私人信息。

想从头练习，可以把 [混合编码练习包](examples/mixed-names.zip) 直接拖进工具。第一项选“简中 GBK / GB18030”，第二项选“日文 Shift_JIS”。练习包故意含不兼容路径，直接解压可能失败。

![LXZipReed 离线工具首页](docs/preview.png)

### 使用范围

- 可尝试 UTF-8、GB18030、Shift_JIS、Big5、EUC-KR、Windows-1252、CP437。优先识别有效的 UTF-8 标记和校验相符的 Unicode 路径字段。未标明的非 ASCII 名称等你确认。界面提供的旧式读法只用于对照。
- 支持普通 ZIP32 的存储和 Deflate 压缩。输入和输出各不超过 128 MiB，最多 10,000 项，每条路径最多 2,048 字节和 100 个斜杠，总名称字节预算 2 MiB，累计目录分隔符预算 100,000。复杂结构可能更早触限。
- 暂不支持 ZIP64、加密、分卷、链接、自解压包、部分扩展结构或损坏包。不要用它处理需要保留签名、权限或特殊元数据的软件包。
- 程序保留压缩数据及 DOS 日期时间，重建普通文件和目录的名称记录。备注、权限、扩展字段和高精度时间不会保留。**保留原件。** 文件名改变可能影响程序、网页、项目内部引用。手改目录行时请同步核对子项。
- 文件内容不会解压或重新编码。已经丢失的文字无法推断。名称检查不保证文件内容可读、可信或兼容所有系统。只打开可信来源的文件，留意标称展开大小。

## 我维护一个开源项目

Git 能保存某些 Windows 无法直接使用的名称。某个目录里一个带问号的文档就可能让整个项目无法取出。LXZipReed 直接读取 Git 对象或暂存区的名称，不改文件，不扫描文件正文。

### 本地检查

需要 Git 和 Node.js 20 或更新版本，无需安装依赖。在要检查的仓库中运行。若工具位于另一目录，将下面的脚本路径换成绝对路径。

```sh
node bin/lxzipreed.mjs --lang zh
node bin/lxzipreed.mjs --staged --base HEAD --lang zh
node bin/lxzipreed.mjs --ref HEAD --base HEAD~1 --json
```

| 选项 | 含义 |
| --- | --- |
| `--ref REV` | 扫描某次提交或目录树，默认 HEAD，无需先取出该版本的文件 |
| `--staged` | 读取整个暂存区，未跟踪文件不包含在内 |
| `--stdin0` | 从标准输入读取以 NUL 分隔且以 NUL 结束的路径，以上三种输入方式互斥 |
| `--base REV` | 比较完整版本，对路径和规则均相同的旧问题不重复报警 |
| `--json` | 输出路径、规则、详情及略过数量。非 UTF-8 名称以十六进制报告 |
| `--lang zh` | 中文文本报告，默认英文 |

退出码 0 表示没有需要报告的问题，1 表示发现问题，2 表示检查未完成。Git 输出上限为 64 MiB。每个路径的同一类问题合并报告一次。基准比较依据为原路径和规则编号，不区分同一条路径同一规则的细节变化。需要复核全部问题时省略 `--base`。

### GitHub Actions 插件

将单独的插件压缩包解压至仓库根目录，确认以下位置。也可以从源码复制相同文件，把 [示例工作流](examples/paths-workflow.yml) 放在 `.github/workflows/paths.yml`。若已有同名文件，请先合并配置。

```text
.github/
  actions/lxzipreed/
    action.yml
    LICENSE
    bin/lxzipreed.mjs
    src/paths.mjs
  workflows/paths.yml
```

示例在 Linux 运行，以合并请求目标版本为基准。它需要能读到基准提交。若只想检查全部路径，在操作步骤中去掉 `with` 下的 `base`。集成到自己的工作流时，先取出仓库并准备 Node.js，然后使用本地操作。

```yaml
- uses: ./.github/actions/lxzipreed
  with:
    base: ${{ github.event.pull_request.base.sha }}
```

### 检查边界

检测 Windows 保留名、禁用字符、尾部点和空格、部分控制符、重复名称、文件与目录冲突，以及各级目录在 NFC 规范化、大写转换和尾部修整后的重合。单段长度按 255 个 UTF-8 字节或 UTF-16 码元保守检查。这些规则可能多报，无法精确模拟每一种磁盘、系统区域设置、绝对路径长度、短文件名或文件名保护策略。子模块只检查路径。未检查的文件内容、依赖及引用关系仍需由项目测试验证。

## 构建与验证

```sh
node scripts/build.mjs
node scripts/build.mjs --check
node --test
python scripts/interop.py
```

前三项只需要 Node.js 和 Git。最后一项用 Python 3.9+ 标准库独立生成并核对 ZIP。可选执行 `node scripts/browser.cjs` 做离线界面回归，需要本地 Playwright 和 Chrome，设置 `BROWSER_CHANNEL=msedge` 可改测 Edge。可选执行 `node scripts/replay.mjs` 联网读取两条公开 GitHub 改名记录。浏览器和回放测试均不属于应用的运行依赖。
