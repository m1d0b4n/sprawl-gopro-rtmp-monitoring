const bcrypt = require('bcryptjs');
const fs = require('fs');
const config = require('../config');

function initAuth() {
  if (!fs.existsSync(config.auth.dataDir)) {
    fs.mkdirSync(config.auth.dataDir, { recursive: true });
  }

  if (!fs.existsSync(config.auth.usersFile)) {
    const hash = bcrypt.hashSync(config.auth.defaultPassword, 10);
    const users = [{ username: config.auth.defaultUser, password: hash }];
    fs.writeFileSync(config.auth.usersFile, JSON.stringify(users, null, 2));
    console.log(`[Auth] Utilisateur par defaut cree: ${config.auth.defaultUser}`);
  }
}

function login(username, password) {
  const data = fs.readFileSync(config.auth.usersFile, 'utf8');
  const users = JSON.parse(data);
  const user = users.find(u => u.username === username);
  if (!user) return false;
  return bcrypt.compareSync(password, user.password);
}

function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  if (req.path.startsWith('/api/') || req.path.startsWith('/media/')) {
    return res.status(401).json({ error: 'Non autorise' });
  }
  return res.redirect('/login.html');
}

module.exports = { initAuth, login, requireAuth };
