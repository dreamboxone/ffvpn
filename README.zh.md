# ffvpn

<p align="center"><img src="https://github.com/dreamboxone/ffvpn/releases/latest/download/logo.png" alt="ffvpn" width="200"></p>

用于 OpenWrt 的 Firefox 内置 VPN 非官方客户端，集成 LuCI 界面。

[![版本](https://img.shields.io/github/v/release/dreamboxone/ffvpn?style=for-the-badge)](https://github.com/dreamboxone/ffvpn/releases/latest)
[![下载](https://img.shields.io/github/downloads/dreamboxone/ffvpn/total?style=for-the-badge)](https://github.com/dreamboxone/ffvpn/releases)

[![Telegram](https://img.shields.io/badge/Telegram-RouteKernel-26A5E4?style=for-the-badge&logo=telegram)](https://t.me/routekernel1)

[فارسی](README.md) · [English](README.en.md) · [简体中文](README.zh.md) · [Русский](README.ru.md)

[网站与源代码](https://github.com/dreamboxone/ffvpn) · [Telegram 支持](https://t.me/routekernel1)

## 使用条件

- 路由器运行 OpenWrt 23.05、24.10 或 25.12，并采用[受支持的架构](build/architectures.json)。
- 首次安装需要 SSH、路由器能访问 GitHub，以及一个 Mozilla 账号。安装程序会补装缺少的 LuCI 和依赖。
- 建议至少留出 32 MB 闪存、64 MB 临时空间，并配备 256 MB 总内存。程序与核心约占 15–20 MB，依赖和路由引擎需要额外资源。
- LAN 路由可使用独立 TUN、[Zirgozar](https://github.com/dreamboxone/zirgozar) 或 PassWall2。独立 TUN 需要与路由器内核匹配的 `kmod-tun` 以及名为 `lan` 的防火墙区域。

## 安装

通过 SSH 登录路由器并运行以下命令。

```sh
wget -qO /tmp/ffvpn-install.sh https://raw.githubusercontent.com/dreamboxone/ffvpn/main/install.sh && sh /tmp/ffvpn-install.sh
```

选择 **1 (Install / Repair)**。安装程序会识别架构，下载对应版本并校验签名和文件哈希。安装后打开 **LuCI → Services → ffvpn**。首次安装时主开关默认关闭。

## 添加 Mozilla 账号

进入 **账号 → 添加用户**，输入 Mozilla 邮箱和密码，并按提示完成验证。可以添加多个账号，调整优先级、刷新配额或暂时禁用账号。配额不足时，FFVPN 可以自动切换账号。

直接登录会在表单中显示验证码图片。输入图片中的字符后选择 **继续**。再次要求验证时会显示新的图片。

### 在浏览器中登录

1. 在 Chrome 或 Edge 中通过 HTTPS 打开路由器的本地 LuCI 地址，进入 **账户**。
2. 选择「下载 FFVPN 浏览器扩展」并解压 ZIP。在 `chrome://extensions` 或 `edge://extensions` 开启开发者模式，选择「加载解压缩的扩展程序」，打开扩展所在文件夹。每个浏览器配置只需安装一次。
3. 在 LuCI 选择「添加用户」和「在浏览器中登录 Mozilla」，再在同一标签页点击 FFVPN 扩展图标。在 Mozilla 官方标签页输入密码并完成验证码或 CAPTCHA 验证。验证期间保留该标签页，完成后回到 LuCI 查看结果。

浏览器需要能访问 Mozilla 登录页面。

### 备份与迁移账号

在 **账号 → 账号备份** 选择「导出备份」，下载包含账号和核心设置的 ZIP。备份含有登录凭据，请妥善保管。迁移时选择 FFVPN 或 Arman VPN 的备份文件，查看账号列表并确认导入。相同邮箱的账号会更新登录凭据，路由器保留当前设置。

## 连接与路由

- **单个设备或应用。** 打开主开关，在客户端设置 SOCKS5，填写路由器 LAN 地址和端口 `10810`。默认允许 LAN 客户端免用户名和密码连接，WAN 无法访问，管理 API 仅监听回环地址。
- **全网路由。** 在 **主页 → 基本设置** 选择 [Zirgozar](https://github.com/dreamboxone/zirgozar) 或 PassWall2 并应用设置。通过恢复设置撤销 FFVPN 的路由更改。
- **独立 TUN。** 在基本设置中选择独立 TUN，可将接口 MTU 设置为 1280–9000 字节，默认 1500。应用设置后 LuCI 显示生效的 MTU。修改它会短暂重启 TUN。该模式处理从 LAN 进入的互联网流量，保留本地路由、DNS 和路由器自身的流量。
- **连接选项。** 在服务器页选择国家或测量延迟。在基本设置中选择 HTTP/2、HTTP/3 或 HTTP/1.1，以及连接 Mozilla 代理的 IP 版本。默认使用 HTTP/2 和自动优先 IPv4。
- **TLS 分片和时间。** 基本设置中的 TLS 分片选项旁有帮助说明。「设置路由器时间」会将时区设置为德黑兰并添加伊朗的时间服务器。
- **中继。** 个人中继和共享中继可独立开关。没有启用个人中继时，共享中继可在 HTTP 451 后处理 Guardian 控制请求。VPN 流量通过 Mozilla 隧道传输。
- **高级设置。** 在设置页可配置上游 SOCKS5 代理、核心 DNS、分流规则和连接限制，并测试 DNS 和路由。

在连接设置中，**测试中继** 会检查当前中继地址并报告 DNS 和 TLS 各阶段的结果。在高级设置中，可以选择 SOCKS5、HTTP CONNECT 或自动检测，并在保存前测试上游代理。

### WARP 和路由优先级

- 将兼容的 `aether` 可执行文件放在 `ffvpn-core` 旁边，刷新 LuCI 后打开 **设置 → WARP**。FFVPN 单独提供用于 Google WiFi（`arm_cortex-a7_neon-vfpv4`）的 Aether 归档。
- 可关闭 WARP、设为自动备用、始终经 WARP 连接 Mozilla，或仅使用 WARP。高级设置包括 SNI、固定网关、IP 版本、握手分片、扫描模式、TLS 指纹、HTTP/2 或 HTTP/3、QUIC 噪声和隧道 MTU（576–1500 字节，自动为 1280）。**测试 WARP** 显示出口 IP 和延迟。
- 在分流设置中，可以让 Telegram、Instagram、WhatsApp、YouTube 和自定义目标通过 WARP。WARP 接管连接时，也可以转发 Mozilla 不支持的 TCP 和 UDP 端口。**始终通过代理** 优先于屏蔽、直连和 WARP 列表，结果可用**测试路由**确认。
- **临时使用 WARP** 持续到切换位置、关闭代理或重启核心。仅 WARP 模式下无法测量 Mozilla 服务器延迟。通过 WARP 测量的结果会在服务器页标明。

## 更新与卸载

应用版本为 `5.10.6-r1`，核心版本为 `1.0.24`。如果旧更新器不支持修订后缀，请重新运行安装程序并选择 **安装 / 修复**。

- **从 1.0.2 升级到 1.0.3。** 在 SSH 中重新运行安装命令，选择 **2 (Update)**，同时升级界面和核心。也可以在 1.0.2 的 LuCI 中分别点击 **ffvpn** 和**核心**卡片的「更新」。完成后刷新 LuCI。
- 要获得新的 LuCI 选项，请在更新页同时更新应用和核心。也可分别检查、更新或重新安装各个组件。更新可能会短暂中断连接。
- LuCI 从 FFVPN 的签名发行版获取兼容 OpenWrt 的核心。FFVPN 发布对应软件包后才能在界面中更新。更新程序下载完整归档并验证签名和 SHA-256。
- 使用脚本安装时，重新运行命令并选择 **3 (Remove)** 即可卸载。FFVPN 会撤销自己的路由更改，账号数据保留在 `/etc/ffvpn/core`。

## 故障排查

- **登录或续期出现 HTTP 406。** 在更新页核对核心版本。FFVPN 1.0.3 附带的 1.0.17 核心包含登录和续期的备用流程。如果问题再次出现，检查路由器时间和日志。
- **Guardian 返回 HTTP 451。** 检查基本设置中的个人中继和共享中继开关。启用的个人中继优先。
- **更新失败。** 查看更新页的错误详情，确认路由器能访问 GitHub，并检查可用空间。安装不完整时可通过 SSH 安装程序的 **1 (Install / Repair)** 修复。

## OpenWrt 软件包

[发行版](https://github.com/dreamboxone/ffvpn/releases/latest)按架构提供集成 LuCI 的软件包。23.05 和 24.10 使用 `ipk`，25.12 使用 `apk`。架构须与 `/etc/openwrt_release` 中的 `DISTRIB_ARCH` 一致。手动安装前，使用 usign 和 [FFVPN 发布公钥](files/usr/share/ffvpn/release.pub)验证独立的 `.sig` 签名。然后使用 `opkg install` 安装 IPK，或使用 `apk add --allow-untrusted` 安装已验证的第三方 APK。通过包管理器安装后，可使用 `opkg remove ffvpn` 或 `apk del ffvpn` 卸载。

## 限制与许可证

FFVPN 是非官方客户端。服务可用性和账号配额由 Mozilla 决定。隧道支持 TCP 端口 80、443、8080 和 8443，UDP 端口也受限制。这可能影响通话、游戏和 SSH。

界面和工具采用 AGPL-3.0-or-later。核心基于 [Arman VPN](https://github.com/armanlife/arman-vpn-client)，带有 OpenWrt 入口并保留 GPL-3.0。主题和时间设置源于 [Zirgozar](https://github.com/dreamboxone/zirgozar)。Vazirmatn 字体附带许可证。上游版本见 [UPSTREAM.json](UPSTREAM.json)。

ffvpn · Copyright © 2026 dreamboxone · GNU AGPLv3 · 不提供担保
