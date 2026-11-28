// telegram-auth.js: POST /auth/telegram
// Checks Telegram's signature on initData using your bot token, then returns a Firebase custom login token.
// Needs the environment variable TELEGRAM_BOT_TOKEN (set it on Render; never put it in front-end files).
const crypto = require('crypto');

module.exports = ({ app, admin }) => {
  const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  app.post('/auth/telegram', async (req, res) => {
    try {
      if (!TOKEN) return res.status(500).json({ error: 'Telegram login is not configured.' });
      const params = new URLSearchParams(String(req.body && req.body.initData || ''));
      const hash = params.get('hash'); params.delete('hash');
      const check = [...params.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => `${k}=${v}`).join('\n');
      const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
      const want = crypto.createHmac('sha256', secret).update(check).digest('hex');
      const a = Buffer.from(String(hash || '')), b = Buffer.from(want);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(403).json({ error: 'Invalid Telegram login.' });
      if (Date.now() / 1000 - Number(params.get('auth_date')) > 86400) return res.status(403).json({ error: 'Login expired. Reopen the app.' });
      const u = JSON.parse(params.get('user') || '{}');
      if (!u.id) return res.status(400).json({ error: 'No Telegram user found.' });
      const token = await admin.auth().createCustomToken('tg_' + u.id);
      res.json({ token, name: [u.first_name, u.last_name].filter(Boolean).join(' ') });
    } catch (e) { console.error('telegram auth', e); res.status(500).json({ error: 'Server error' }); }
  });
};
