const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/:id', (req, res) => {
  const user = db.prepare('SELECT id, username, email, bio, avatar_url, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: '用户不存在' });

  const routeCount = db.prepare('SELECT COUNT(*) as count FROM routes WHERE user_id = ?').get(user.id).count;
  const expCount = db.prepare('SELECT COUNT(*) as count FROM experiences WHERE user_id = ?').get(user.id).count;

  const routes = db.prepare(`
    SELECT r.*, u.username, u.avatar_url as author_avatar
    FROM routes r JOIN users u ON r.user_id = u.id
    WHERE r.user_id = ? ORDER BY r.created_at DESC LIMIT 10
  `).all(user.id);

  const experiences = db.prepare(`
    SELECT e.*, u.username, u.avatar_url as author_avatar
    FROM experiences e JOIN users u ON e.user_id = u.id
    WHERE e.user_id = ? ORDER BY e.created_at DESC LIMIT 10
  `).all(user.id);

  res.json({ user, routeCount, expCount, routes, experiences });
});

router.put('/:id', authenticate, (req, res) => {
  if (parseInt(req.params.id) !== req.userId) {
    return res.status(403).json({ error: '只能修改自己的资料' });
  }

  const { username, email, bio, currentPassword, newPassword } = req.body;

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);

  if (username && username !== user.username) {
    const dup = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, req.userId);
    if (dup) return res.status(409).json({ error: '用户名已被使用' });
  }
  if (email && email !== user.email) {
    const dup = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, req.userId);
    if (dup) return res.status(409).json({ error: '邮箱已被使用' });
  }

  let password_hash = user.password_hash;
  if (newPassword) {
    if (!currentPassword || !bcrypt.compareSync(currentPassword, user.password_hash)) {
      return res.status(400).json({ error: '当前密码不正确' });
    }
    password_hash = bcrypt.hashSync(newPassword, 10);
  }

  db.prepare(
    'UPDATE users SET username = ?, email = ?, bio = ?, password_hash = ? WHERE id = ?'
  ).run(
    username || user.username,
    email || user.email,
    bio !== undefined ? bio : user.bio,
    password_hash,
    req.userId
  );

  const updated = db.prepare('SELECT id, username, email, bio, avatar_url, created_at FROM users WHERE id = ?').get(req.userId);
  res.json({ user: updated });
});

module.exports = router;
