const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');
const { secret, production } = require('../config');
const { User } = require('../db/models');
const { check } = require('./validation');

const opts = { httpOnly: true, secure: production, sameSite: 'lax', path: '/' };
const session = 'groupup_session';

function csrf(req, res, next) {
  res.set('Cache-Control', 'no-store');
  let token = req.cookies.groupup_csrf;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    check(token && token === req.get('X-CSRF-Token') && req.get('Sec-Fetch-Site') !== 'cross-site',
      'Refresh this page and try again.', 403);
    req.body ||= {};
  }
  if (!token) {
    token = randomBytes(32).toString('hex');
    res.cookie('groupup_csrf', token, opts);
  }
  res.locals.csrfToken = token;
  next();
}
async function restore(req, res, next) {
  const token = req.cookies[session];
  if (token) {
    let payload;
    try {
      payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch {
      res.clearCookie(session, opts);
    }
    if (payload) req.user = await User.findByPk(payload.sub);
  }
  next();
}
function auth(req, _res, next) {
  check(req.user, 'Sign in to continue.', 401);
  next();
}
function signIn(res, user) {
  const token = jwt.sign({ sub: String(user.id) }, secret, { expiresIn: '7d' });
  res.cookie(session, token, { ...opts, maxAge: 7 * 86400000 }).json({ user });
}
function signOut(_req, res) {
  res.clearCookie(session, opts).json({ user: null });
}
module.exports = { csrf, restore, auth, signIn, signOut };
