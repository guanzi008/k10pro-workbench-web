# K10 Pro 工作台网页版

[打开工作台](https://guanzi008.github.io/k10pro-workbench-web/) · [Android 工作台](https://github.com/guanzi008/k10pro-nor-companion/releases/latest) · [原版网页仿真](https://guanzi008.github.io/k10pro-nor-companion/)

用电脑或手机浏览器直接连接 UV-K10 Pro。页面通过浏览器本地设备接口收发数据，无需运行电脑转发服务。镜像和实时控制适配 8.01.53 工作台标准版、工作台数字直输版及对应 NOR 资源。

![电脑端的工作台，画面来自固件仿真](previews/desktop.png)

## 使用

1. 已有工作台固件和配套资源时，正常开机并回到主屏。关闭其他正在占用同一手台的网页或应用。
2. 点 **USB 连接** 或 **蓝牙连接**，选择自己的手台。电脑优先使用 Web Serial，安卓优先使用 WebUSB。可以在「设置」切换 USB 接口。蓝牙使用 FF12 服务、FFF2 写入与 FFF3 通知。浏览器不提供直接设置 ATT MTU 的接口。
3. 在镜像页操作按键。按住 PTT，等手台确认发射后再讲话。松开、窗口失焦或离开镜像时结束远程按住操作。请在获准的频率和条件下使用。发射使用手台麦克风。
4. **首次安装**请先在「固件」选择相应的工作台版，按页面提示进入升级模式。完成后正常开机，再进「槽位」连接 USB，检查图标和运行库。应用和固件写入使用 USB。已连接工作台 USB 时，槽位和实时电台共用连接，写入期间暂停电台轮询。主固件升级需要先断开连接。普通版和历史版仅用于按需切换。

| 页面 | 功能 |
| --- | --- |
| 槽位 | 16 槽，自动匹配 8.01.49 与 8.01.53 目录，预览、导入、安装、覆盖和删除 |
| 信道 | 分段读取、搜索、新建、编辑、写后回读、CSV 导出，名称按 16 字节处理 |
| 镜像 | 128 × 64 点阵，反色、暂停、抓帧、保存 PNG、刷新率、侧键及 PTT。本机收听时手台静音 |
| 镜像 → 实时电台 | A/B、临时调频、步进、静噪、带宽、恢复机身设置、Si4732 短波、收音与手动录音 |
| 镜像 → 录音与 SSTV | 本地收图、录音回放、WAV 导入、离线解码与 PNG 导出。可用[灰阶样本](tests/K10-Robot36.wav)测试 |
| 地图 | APRS 台站、手台 GPS、原厂 APRS、KISS、NMEA、历史报文、短信、信标、数字中继和 APRS-IS 订阅与转发、卫星地面轨迹 |
| 过境 | 位置、未来 24 小时过境、方位仰角、手机指向、轨道文件导入、下行频率跟踪。中国空间站用于轨道观测 |
| 固件 | 自动同步五种镜像，核对版本和完整性，逐块显示写入进度 |
| 设置与更新 | 接口能力、蓝牙上报、时钟、开机文字、双守听、设置回读、APRS 历史、校准备份、下载客户端 |

## 浏览器和数据

- 推荐使用支持对应 API 的桌面 Chrome 或 Edge、Android Chrome。手机 USB 需要 OTG 和数据线。系统驱动、设备权限和浏览器实现会影响实际可用性。iPhone 和 iPad 浏览器缺少相应设备接口时，只能使用无需直连的功能。参见 [Web Bluetooth](https://developer.chrome.com/docs/capabilities/bluetooth)、[Web Serial](https://developer.chrome.com/docs/capabilities/serial)、[WebUSB](https://developer.chrome.com/docs/capabilities/usb)。
- 浏览器会限制后台音频、定时器和方向传感器。收音、卫星跟踪时请保持页面在前台。手机指向需要绝对方向传感器与权限。不能用时可查看数值和过境图。
- 音频及图片在本机解码，使用 IndexedDB 保留最近各 12 项。清除网站数据会移除本地记录，请及时下载。地图可选高德或 [OpenStreetMap](https://www.openstreetmap.org/copyright) 瓦片。轨道优先使用本站随版本提供的 [SatNOGS DB](https://db.satnogs.org/about/) 数据子集（按目标筛选并整理成 JSON，遵循 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)）。过期或缺少时再按编号向 CelesTrak 和 [TLE API](https://tle.ivanstanojevic.me/) 请求，或自行导入轨道文件。主动订阅 [APRS-IS](https://www.aprs-is.net/connecting.aspx) 时才向所选 WSS 服务器提交呼号、可选登录口令、筛选中心及半径。外部数据源的可用性由其运营方决定。

## 开发和验证

静态站点在 `docs/`。可用 `python3 -m http.server --bind 127.0.0.1 --directory docs 8080` 测试，远程访问需要 HTTPS。开发测试使用 Node.js 22 和 Playwright Chromium，设置 `K10_PLAYWRIGHT` 可指定 Playwright 的 index.mjs 路径。

```sh
node tests/ui.mjs
node tests/radio.mjs "$K10_ARM_PY" "$K10_ARM_ARCHIVE" main --serial
node tests/radio.mjs "$K10_ARM_PY" "$K10_ARM_ARCHIVE" mainDirect --webusb
node tests/radio.mjs "$K10_ARM_PY" "$K10_ARM_ARCHIVE" main
node tests/doppler.mjs "$K10_ARM_PY" "$K10_ARM_ARCHIVE"
node tests/installer.mjs "$K10_ARM_PY" "$K10_ARM_ARCHIVE"
node tests/sstv.mjs ../companion/android/app/build
```

ARM 联测依赖同级 firmware 项目、Unicorn 与本地固件仿真归档。SSTV 二进制样本由 [Android AudioPassTest](https://github.com/guanzi008/k10pro-nor-companion/blob/main/docs/audio/README.md) 生成。测试替代浏览器硬件接口，执行实际工作台协议、ARM 固件代码和模拟引导程序。未使用真实无线电、USB 外设或手机传感器，未验证物理链路稳定性。

## 来源

基于 [K10 Pro 工作台 0.7.1](https://github.com/guanzi008/k10pro-nor-companion/tree/25df59dddade1217d4b2e64cc0bdd1fabe9ddf5e) 的协议层、移动界面、Kotlin/JS 解码器及同版本安装器资源。网页适配、镜像布局、传输管理、地图和卫星接口在本仓库维护。安装器快照来自 [NOR 插件中心](https://github.com/guanzi008/k10pro-nor-web/tree/1219ec52e3bd783ba0e11f929ebaef0606a883aa)。原有代码、固件、插件和第三方资源按各自许可分发，详见 [NOTICE](docs/NOTICE)、[Apache 许可](docs/LICENSE-APACHE)、[插件许可](docs/installer/licenses/)、[satellite.js](docs/vendor/satellite.LICENSE.md) 和 [Leaflet 1.9.4](docs/vendor/leaflet/LICENSE)。

## 1.0.15

安装器同步资源包 15。更新工作台主固件后请正常开机并连接 USB 安装配套运行库。原有应用槽和 SSTV 缓存不需要清空。要分段取回手台缓存，请用 [Android 0.7.15](https://github.com/guanzi008/k10pro-nor-companion/releases/tag/v0.7.15)。

## 1.0.14

安装器同步资源包 14。FM 跟踪开始前关闭已有音频流，结束后可重新开启收音。网页检测到手台正独立执行过境或录音任务时暂停调频和配置写入。[Android 0.7.14](https://github.com/guanzi008/k10pro-nor-companion/releases/tag/v0.7.14) 提供计划下发、录音取回与解码。

## 1.0.13

内置资源包 13。工作台固件可用带序号的调频读回续期，收音帧截断后仍能识别短回执。ACARS RX 11 沿用现有主固件，修复带空格的位置报告，区分缺失字段和无单位原值。安装器的本地译读可直接粘贴 RAW 核对。

## 1.0.12

实时调频依据手台回读确认。连续点击步进键会累加到最新频率。跟踪时从「过境」点「镜像」进入实时电台，切到录音与 SSTV 也能继续跟踪。在过境页可停止跟踪。浏览器转入后台时结束自动跟踪。使用资源包 12 的工作台主固件与配套运行库，双守听会在临时接收时暂停，结束后恢复。

## 1.0.11

适配标准版协议 20 和工作台协议 21。资源包 11 增加 ACARS RX 10 航司位置报和蓝牙上报资源。原协议自动选择旧版插件。网页在槽位详情页粘贴 RAW 本地译读，蓝牙收报与可选 AI 功能位于 Android 工作台。

## 1.0.10 ACARS 公制显示

安装器同步 ACARS RX 9。高度用米，燃油质量用吨，地速和风速用千米每小时，升降率用米每秒。仅换算单位明确的字段，原始报文保留。已装第 8 版的 8.01.53 手台可直接覆盖原槽，无需重刷主固件和运行库。

## 1.0.9 机场通播

支持工作台协议 19，兼容协议 15、17。资源包 9 增加航空扩展，在应用详情中可查看通播、顺丰位置、气象、航路点等手台画面。使用 USB 连接安装新资源后再覆盖 ACARS RX。

## 1.0.8 航班位置报告

适配 8.01.53 工作台固件协议 17，保留协议 15 的 USB 镜像和槽位管理。新版固件正常开机后，打开槽位页连接手台，安装资源，再更新 ACARS RX。航班报告按页显示航班、机场、位置、高度、马赫数和北京时间。未标单位的余油保留原值。

## 1.0.7 航空报文

在「槽位」搜索 ACARS，打开「预览与用法」可查看中文译报示例，离线查询航班、机场和单位。报文需手动输入。安装器已内置两版插件和第 3 版资源目录。

## 1.0.6 地图与 TNC

- 电脑端并排显示地图和报文，手机端上下排列。高德和 OpenStreetMap 可随时切换。仅底图显示转换坐标。
- 在「地图 → 消息与信标」读取手台呼号和路径。中文短信限 67 字节，整帧含 FCS 不超过 128 字节。信标使用手台定位。手动操作须确认发射，回执超时不重复发送。
- 在「TNC 与 APRS-IS」确认开启全功能后，自动回复本台收到的编号短信。手台已开启自动回复时不重复发送。首个未用路径为本台呼号或 WIDE1-1 的实时射频包可同频中继。蓝牙按设备和呼号记忆，USB 按呼号记忆。机身设置不变。镜像控制、调频、收音、短波和读写期间暂停自动射频发送。
- 订阅使用 WSS。勾选记住口令后会按呼号和服务器保存在当前浏览器本地存储中，请勿在公用设备上勾选。取消勾选可清除。验证通过且打开转发开关后才会上传实时射频报文。浏览器挂起时会暂停，锁屏转发可用安卓版。
- 蓝牙镜像来话时暂停自动读屏，继续静默续期。来话结束后恢复显示。意外断开重连时尝试 177 字节收听。PTT 需要重新按下。
- 在「镜像 → 实时电台 → Si4732 短波」选择预设或自填频率，点调谐，退出前点退出短波。需已安装芯片，声音由手台扬声器播放。

## 在线同步

网页和 Android 0.7.3 从 [k10.mm.md](https://k10.mm.md/) 获取同一份发布清单。首次打开固件或槽位页时下载资源包，校验通过后保存到浏览器，后续只需检查修订号。断网时优先使用缓存。首次离线前请在线打开一次安装器，等待显示「在线」。清除站点数据会同时删除本地缓存。

「同步资源」只更新固件、运行库、插件和预览。手台写入仍需要用户确认。连接 USB 或打开安装确认框期间不会切换版本。

更新内置副本时先在 companion 仓库运行 `node scripts/sync-android-installer.mjs`，再运行本仓库的 `node scripts/sync-installer.mjs`。使用 `node tests/offline.mjs` 验证在线和断网后重新打开安装器、校验固件、预览和下载应用。

## 1.0.4 蓝牙图标和连接状态

安装器更新了两版 8.01.53 工作台主固件，修复了串口报错时蓝牙模块就绪、连接和断开通知可能丢失的问题。已经安装工作台资源的手台只需要刷写主固件。可查看[蓝牙图标仿真对照](https://github.com/guanzi008/k10pro-workbench-web/releases/download/v1.0.4/k10-ble-icon.png)。

## 1.0.3 蓝牙收音与本机收听

请从 [固件安装页](https://k10.mm.md/?edition=workbench#firmware) 更新对应键盘的 8.01.53 工作台主固件。新版处理手台串口接收异常、发送等待和电池采样超时。上一版工作台的图标和运行库可继续使用。

网页等待实时状态超时后，会用短查询检查频率或收音状态。连续两轮都没有有效回复时，先在原连接上恢复 FFF3 通知。恢复后仍没有数据时，按「意外断开时重连上次手台」设置处理。单次读屏超时、没有来话或丢失一条停止回执都不会触发断开。可展开日志查看查询期间的字节数、异常帧和手台采集情况。

联测时给 `tests/radio.mjs` 分别追加 `--silent-notify`、`--silent-start`、`--stale-gatt`、`--stale-gatt --hang-cccd`、`--short-only --short-status`，检查通知丢失、半截状态包、开启和关闭收音、订阅卡住及短帧回退。

实时电台、SSTV 与镜像共用停止收音的处理流程。点击关闭时立即停止本机播放、结束录音，并向手台确认采集状态。停止指令丢失时只补发关闭命令。镜像连续无法确认停止时，保持蓝牙连接并暂停读屏与续期，让手台恢复放音。仍无回执时，实时电台显示「重试关闭」。切回镜像前请确认手台状态。

支持长帧的工作台固件优先用 241 字节传输蓝牙音频。手台确认正在采集且有连续音频发送记录，网页却没有收到完整数据时，切至 177 字节。USB 保持原来的音频格式。蓝牙镜像来话时暂停自动读屏，掉帧计数与采样缺失分别显示。丢失的声音无法从后续数据还原。

- `node --test tests/mirror-stream.test.mjs` 检查两种音频帧截断后跟屏幕、停止或状态回复，以及掉帧时的播放队列。
- 在 `tests/radio.mjs` 蓝牙测试中追加 `--ble-loss --stop-loss --live-loss`，验证丢帧、丢失停止命令、读回及蓝牙写入失败后的恢复。另可分别测试 `--no-stop-ack`、`--reconnect-listen` 和 `--live-short`。
- 设置 `K10_CAPTURE` 为 Android AudioPassTest 生成的 robot36-main-ble.bin，追加 `--listen-stress --audio-wire --lost-start --lost-probe --lost-stop`，以 70 ms 间隔回放 532 帧。使用 robot36-main-classic.bin 时再追加 `--short-only`，先截断长帧，检查自动切换后再以 40 ms 间隔回放 930 帧。
- 发布网页前可运行 `node scripts/orbits.mjs` 更新本站轨道文件。数据来自 SatNOGS 公共 API，只保留通过编号、校验位和历元检查的记录。
