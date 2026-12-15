window.__ModuleLoader__.load({
  id: 'dsh-balance-sidebar-card',
  factory(require) {
    const React = require('react');
    const { useState, useEffect, useCallback } = React;

    // Folder-icon blue (active workspace) and a gold with matching saturation/lightness.
    const BALANCE_COLOR = 'var(--dsw-alias-state-business-primary, #4176e6)';
    const GOLD = 'light-dark(#e6bd41, #ffde7a)';

    /** UI strings, Chinese first then English. */
    const DICT = {
      zh: {
        title: 'DeepSeek 余额',
        token: 'Token',
        viewUsage: '查看用量',
        signedOut: '未登录 DeepSeek 账户',
        loading: '加载中…',
        slotLabel: 'DeepSeek 余额与 Token',
        'time.justNow': '刚刚',
        'time.secondsAgo': '{n}秒前',
        'time.halfMinute': '半分钟前',
        'time.minutesAgo': '{n}分钟前',
        'time.tenMinutes': '10分钟前',
        'time.twentyMinutes': '20分钟前',
        'time.halfHour': '半小时前',
        'time.hoursAgo': '{n}小时前',
        'time.oneDay': '一天前',
        'time.daysAgo': '{n}天前',
        'time.halfMonth': '半个月前',
        'time.oneMonth': '一个月前',
        'time.monthsAgo': '{n}个月前',
      },
      en: {
        title: 'DeepSeek Balance',
        token: 'Token',
        viewUsage: 'View usage',
        signedOut: 'Not signed in to DeepSeek',
        loading: 'Loading…',
        slotLabel: 'DeepSeek Balance & Token',
        'time.justNow': 'just now',
        'time.secondsAgo': '{n}s ago',
        'time.halfMinute': '30s ago',
        'time.minutesAgo': '{n}m ago',
        'time.tenMinutes': '10m ago',
        'time.twentyMinutes': '20m ago',
        'time.halfHour': '30m ago',
        'time.hoursAgo': '{n}h ago',
        'time.oneDay': '1 day ago',
        'time.daysAgo': '{n}d ago',
        'time.halfMonth': 'half a month ago',
        'time.oneMonth': '1 month ago',
        'time.monthsAgo': '{n} months ago',
      },
    };

    /** Format a token count compactly: 200K, 1.2M. */
    function fmtTokens(n) {
      if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
      if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
      if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
      return String(Math.round(n));
    }

    /** Format one wallet amount to two decimals with its currency symbol. */
    function fmtAmount(wallet) {
      if (!wallet || typeof wallet.balance !== 'string') return null;
      const num = Number(wallet.balance);
      if (!Number.isFinite(num)) return null;
      const symbol = wallet.currency === 'CNY' ? '¥' : '$';
      return symbol + num.toFixed(2);
    }

    /** Join wallet amounts; for a single currency this is the recharge total. */
    function walletLine(wallets) {
      if (!Array.isArray(wallets) || wallets.length === 0) return null;
      return wallets.map(fmtAmount).filter(Boolean).join('  ');
    }

    /** Numeric sum of bonus wallets. */
    function bonusSum(wallets) {
      if (!Array.isArray(wallets)) return 0;
      return wallets.reduce((sum, w) => sum + (Number(w && w.balance) || 0), 0);
    }

    /** Relative time ladder: 几秒前 → 半分钟前 → …分钟前 → …小时前 → …天前 → …个月前. */
    function formatRelativeTime(date, t) {
      if (!date) return '';
      const sec = Math.floor((Date.now() - date.getTime()) / 1000);
      if (sec < 30) return sec <= 1 ? t('time.justNow') : t('time.secondsAgo', { n: sec });
      if (sec < 60) return t('time.halfMinute');
      const min = Math.floor(sec / 60);
      if (min < 10) return t('time.minutesAgo', { n: min });
      if (min < 20) return t('time.tenMinutes');
      if (min < 30) return t('time.twentyMinutes');
      if (min < 60) return t('time.halfHour');
      const hour = Math.floor(min / 60);
      if (hour < 24) return t('time.hoursAgo', { n: hour });
      const day = Math.floor(hour / 24);
      if (day === 1) return t('time.oneDay');
      if (day < 15) return t('time.daysAgo', { n: day });
      if (day < 30) return t('time.halfMonth');
      const month = Math.floor(day / 30);
      return month === 1 ? t('time.oneMonth') : t('time.monthsAgo', { n: month });
    }

    /** Selector: the currently-open session id (retained by the main view). */
    function selectCurrentSessionId(state) {
      const byId = state && state.byId;
      if (!byId) return null;
      for (const id in byId) {
        const row = byId[id];
        if (row && (row.retainedBy && row.retainedBy.mainView) > 0) return id;
      }
      return null;
    }

    /** Minimal gold coin: a circle with a $ sign, both in gold. */
    function CoinIcon() {
      return React.createElement('svg', {
        width: 13, height: 13, viewBox: '0 0 16 16',
        style: { flex: 'none', display: 'block' },
        'aria-hidden': true,
      },
        React.createElement('circle', { cx: 8, cy: 8, r: 7.2, fill: GOLD }),
        React.createElement('path', {
          d: 'M8 4v7.2',
          stroke: 'var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-base))',
          strokeWidth: 1.5, strokeLinecap: 'round',
        }),
        React.createElement('path', {
          d: 'M10.2 5.2H7.2a1.4 1.4 0 0 0 0 2.8h2a1.4 1.4 0 0 1 0 2.8H5.8',
          stroke: 'var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-base))',
          strokeWidth: 1.5, fill: 'none', strokeLinecap: 'round',
        }),
      );
    }

    function BalanceCard(props) {
      const { wide, useSessions, openAccount, openUsage, t, localeId } = props;
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(true);
      const [clock, setClock] = useState(null);
      const [, setTick] = useState(0);
      const [hovered, setHovered] = useState(false);

      const sessionId = useSessions(selectCurrentSessionId);

      const refresh = useCallback(() => {
        const params = new URLSearchParams();
        const loc = localeId ? localeId() : null;
        if (loc) params.set('locale', loc);
        if (sessionId) params.set('sessionId', sessionId);
        fetch('/api/dsh-balance-sidebar-card/status?' + params.toString(), { cache: 'no-store' })
          .then((r) => r.json())
          .then((d) => { setData(d); setLoading(false); setClock(new Date()); })
          .catch(() => { setData(null); setLoading(false); setClock(new Date()); });
      }, [sessionId, localeId]);

      useEffect(() => {
        refresh();
        const poll = setInterval(refresh, 60000);
        const tick = setInterval(() => setTick((x) => x + 1), 1000);
        const onFocus = () => refresh();
        if (typeof window !== 'undefined') window.addEventListener('focus', onFocus);
        return () => {
          clearInterval(poll);
          clearInterval(tick);
          if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus);
        };
      }, [refresh]);

      const balance = data && data.balance;
      const token = data && data.token;
      const recharge = balance && balance.status === 'ready' ? balance.value : null;
      const bonus = balance && balance.status === 'ready' ? balance.bonusWallets : null;
      const signedIn = !!(recharge && Array.isArray(recharge) && recharge.length);

      const rechargeLine = walletLine(recharge);
      const bonusNum = bonusSum(bonus);
      const bonusLine = bonusNum > 0 ? '+' + bonusNum.toFixed(2) : null;

      const pressure = token && token.pressureTokens;
      const windowTokens = token && token.contextWindow;
      const pct = (typeof pressure === 'number' && typeof windowTokens === 'number' && windowTokens > 0)
        ? Math.min(100, Math.round((pressure / windowTokens) * 100)) : null;

      const barColor = pct === null ? null
        : pct > 85 ? 'var(--dsw-alias-state-error-primary, #e5484d)'
        : pct > 60 ? 'var(--dsw-alias-state-warn-primary, #eda100)'
        : BALANCE_COLOR;

      const specificTime = clock ? clock.toLocaleTimeString('zh-CN', { hour12: false }) : '';
      const relativeTime = formatRelativeTime(clock, t);

      if (!wide) {
        return React.createElement('div', {
          title: t('slotLabel'),
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 32, height: 32, borderRadius: 8,
            background: 'var(--dsw-alias-bg-layer-2)',
            color: signedIn ? BALANCE_COLOR : 'var(--dsw-alias-label-tertiary)',
            fontSize: 14, fontWeight: 600,
          },
        }, signedIn ? '¥' : '···');
      }

      return React.createElement('div', {
        style: {
          position: 'relative',
          boxSizing: 'border-box', width: '100%',
          padding: '10px 24px 10px 12px', borderRadius: 'var(--dsw-radius-lg, 10px)',
          border: '0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l2))',
          background: 'var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))',
          color: 'var(--dsw-alias-label-primary)',
          fontSize: 12, lineHeight: '18px',
        },
      },
        React.createElement('div', {
          style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 },
        },
          React.createElement('span', {
            style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600, fontSize: 12 },
          },
            React.createElement(CoinIcon),
            t('title'),
          ),
          React.createElement('span', {
            style: { color: 'var(--dsw-alias-label-tertiary)', fontSize: 11, fontVariantNumeric: 'tabular-nums' },
          }, loading ? t('loading') : (clock ? specificTime + ' · ' + relativeTime : '')),
        ),
        loading
          ? React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)' } }, '…')
          : !signedIn
            ? React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)' } }, t('signedOut'))
            : React.createElement('div', { style: { fontWeight: 600, fontSize: 15, lineHeight: '22px' } },
              React.createElement('span', { style: { color: BALANCE_COLOR } }, rechargeLine),
              bonusLine && React.createElement('span', { style: { color: GOLD, fontWeight: 500, marginLeft: 4 } }, bonusLine),
            ),
        React.createElement('div', {
          style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8 },
        },
          React.createElement('span', { style: { color: 'var(--dsw-alias-label-secondary)' } }, t('token')),
          React.createElement('span', {
            style: { color: 'var(--dsw-alias-label-secondary)', fontVariantNumeric: 'tabular-nums' },
          }, fmtTokens(pressure) + ' / ' + fmtTokens(windowTokens)),
        ),
        pct !== null && React.createElement('div', {
          style: {
            marginTop: 4, height: 4, borderRadius: 999,
            background: 'var(--dsw-alias-border-l2)', overflow: 'hidden',
          },
        },
          React.createElement('div', { style: { width: pct + '%', height: '100%', background: barColor } }),
        ),
        React.createElement('button', {
          type: 'button',
          'aria-label': t('viewUsage'),
          title: t('viewUsage'),
          onMouseEnter: () => setHovered(true),
          onMouseLeave: () => setHovered(false),
          onClick: () => {
            if (openUsage && openUsage()) return;
            const usageUrl = data && data.usageUrl;
            if (usageUrl) {
              window.open(usageUrl, '_blank', 'noopener,noreferrer');
            } else if (openAccount) {
              openAccount();
            }
          },
          style: {
            position: 'absolute', top: 0, right: 0, bottom: 0, width: 20,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 0, border: 'none',
            background: hovered ? 'rgba(255, 255, 255, 0.5)' : 'transparent',
            borderTopLeftRadius: 0, borderBottomLeftRadius: 0,
            borderTopRightRadius: 'var(--dsw-radius-lg, 10px)',
            borderBottomRightRadius: 'var(--dsw-radius-lg, 10px)',
            color: 'var(--dsw-alias-label-tertiary)',
            cursor: 'pointer',
            fontSize: 14, fontWeight: 700, lineHeight: 1,
          },
        }, '>'),
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('dsh-balance-sidebar-card', DICT), 'dsh-balance-sidebar-card: labels');
        const t = ctx.locale.bind('dsh-balance-sidebar-card');
        const localeId = () => ctx.locale.getSnapshot().active;

        const openAccount = () => {
          for (const entry of ctx.slots.entries('sidebar.settings')) {
            const store = entry.store;
            if (typeof store?.create !== 'function') continue;
            const shell = store.create();
            const actions = shell?.actions;
            if (typeof actions?.openSection !== 'function' || store.create() !== shell) continue;
            actions.openSection('account');
            return;
          }
        };

        // Open the account plugin's embedded "用量信息" platform page (Desktop).
        const openUsage = () => {
          for (const entry of ctx.slots.entries('shell.overlay')) {
            if (entry.options?.id !== 'account.platform-page') continue;
            if (typeof entry.inject !== 'function') continue;
            try {
              const injected = entry.inject();
              const page = injected?.hooks?.page;
              if (page && typeof page.open === 'function') {
                page.open('usage', () => {});
                return true;
              }
            } catch {
              // fall through to the next entry
            }
          }
          return false;
        };

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'dsh-balance-sidebar-card',
          order: 10,
          label: () => t('slotLabel'),
          inject: () => ({ openAccount, openUsage, t, localeId }),
        }, BalanceCard));
      },
    };
  },
});
