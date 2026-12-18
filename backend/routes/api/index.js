const router = require('express').Router();
const { csrf, restore, auth, signIn, signOut } = require('../../utils/auth');
const { check, text } = require('../../utils/validation');
const { User } = require('../../db/models');
const { demo } = require('../../config');

router.use(csrf, restore);
router.get(['/session', '/csrf/restore'], (req, res) => {
  res.json({ user: req.user || null, csrfToken: res.locals.csrfToken, demo });
});
router.post('/session', async ({ body }, res) => {
  const credential = text(body.credential, 'Username or email', 1, 256);
  check(typeof body.password === 'string' && body.password.length, 'Enter your password.');
  const user = await User.login({ credential, password: body.password });
  check(user, 'Check your username or email and password.', 401);
  signIn(res, user);
});
router.delete('/session', signOut);
router.post('/users', async ({ body }, res) => {
  const password = body.password;
  check(typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72,
    'Use at least 8 characters and at most 72 bytes for your password.');
  const user = await User.signup({
    firstName: text(body.firstName, 'First name', 1, 30),
    lastName: text(body.lastName, 'Last name', 1, 30),
    username: text(body.username, 'Username', 4, 30),
    email: text(body.email, 'Email', 3, 256).toLowerCase(), password,
  });
  signIn(res.status(201), user);
});
router.use((req, res, next) => ['GET', 'HEAD'].includes(req.method) ? next() : auth(req, res, next));
router.use(require('./groups'), require('./events'), require('./participation'), require('./images'));
module.exports = router;
