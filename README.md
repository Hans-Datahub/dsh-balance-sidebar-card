# dsh-balance-sidebar-card

在 DSH 左侧边栏底部常驻显示 **DeepSeek 账户余额** 与 **当前会话 Token 用量**，并自动刷新。

## 功能

- 显示 DeepSeek 官方账户余额（充值 + 赠送钱包，¥/$），金额保留两位小数，赠送余额以金色 `+XX.XX` 跟在总金额后。
- 显示当前会话的 Token 占用（已用 / 上下文窗口 + 进度条）。
- 相对更新时间（刚刚 / 几秒前 / 半分钟前 / … / 几个月前），按秒跳动。
- 点击右侧「>」直接打开 DeepSeek 官方的「用量信息」页面。
- 边栏折叠成窄栏时收成小图标。

## 安装

```sh
dsh plugin add dsh-balance-sidebar-card
```

## 说明

- 余额查询需要登录 DeepSeek 官方账户（OAuth 授权）；未登录时卡片显示「未登录」。
- 数据每 60 秒自动刷新，窗口聚焦时也会刷新。
- 兼容 DSH `^0.3.0-rc.2`。

## License

MIT

---

# dsh-balance-sidebar-card

Shows your **DeepSeek account balance** and the **current session's token usage** in a persistent card at the bottom of DSH's left sidebar, refreshing automatically.

## Features

- Shows your DeepSeek official account balance (recharge + bonus wallets, ¥/$) with two-decimal amounts; the bonus shows as a gold `+XX.XX` after the total.
- Shows the current session's token usage (used / context window + progress bar).
- Relative "updated" time (just now / a few seconds ago / 30s ago / … / months ago), ticking every second.
- Click the ">" on the right to open DeepSeek's official usage page.
- Collapses to a small icon when the sidebar is in the rail.

## Install

```sh
dsh plugin add dsh-balance-sidebar-card
```

## Notes

- Balance requires signing in to your DeepSeek official account (OAuth); the card shows "not signed in" otherwise.
- Data refreshes every 60 seconds and on window focus.
- Requires DSH `^0.3.0-rc.2`.

## License

MIT
