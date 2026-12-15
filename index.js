/** Host half: serves the DeepSeek official balance, current-session token pressure, and usage link. */
export function apply(ctx) {
  ctx.inject(['connection', 'deepseekAccount', 'tokenMeter', 'sessions'], (inner) => {
    inner.effect(() => inner.connection.fetch.register({
      path: '/api/dsh-balance-sidebar-card/status',
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        const result = { balance: null, token: null, usageUrl: null, error: null };
        const url = new URL(request.url);
        const locale = url.searchParams.get('locale') || 'en';
        const sessionId = url.searchParams.get('sessionId');
        try {
          const client = {
            version: process.env.DSH_CLIENT_VERSION || '1.0.0',
            locale,
            timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
          };
          result.balance = await inner.deepseekAccount.getBalance(client);
          const state = await inner.deepseekAccount.getState();
          result.usageUrl = state?.links?.usageUrl ?? null;
        } catch (error) {
          result.error = String(error?.message ?? error);
        }
        try {
          if (sessionId) {
            const session = inner.sessions.get(sessionId);
            if (session) result.token = inner.tokenMeter.contextPressure(session);
          }
        } catch {
          // Token is best-effort; balance already reported.
        }
        return Response.json(result, { headers: { 'cache-control': 'no-store' } });
      },
    }), 'dsh-balance-sidebar-card: route');
  });
}
