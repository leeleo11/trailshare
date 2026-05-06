const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const upload = createUploader('experiences');

router.get('/', (req, res) => {
  const { page = 1, limit = 12, routeId, userId } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const conditions = [];
  const params = [];

  if (routeId) {
    conditions.push('e.route_id = ?');
    params.push(parseInt(routeId));
  }
  if (userId) {
    conditions.push('e.user_id = ?');
    params.push(parseInt(userId));
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

  const total = db.prepare(`SELECT COUNT(*) as count FROM experiences e ${where}`).get(...params).count;

  const experiences = db.prepare(`
    SELECT e.*, u.username, u.avatar_url as author_avatar,
           r.title as route_title
    FROM experiences e
    JOIN users u ON e.user_id = u.id
    LEFT JOIN routes r ON e.route_id = r.id
    ${where}
    ORDER BY e.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, parseInt(limit), offset);

  res.json({ experiences, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
});

router.get('/:id', (req, res) => {
  const experience = db.prepare(`
    SELECT e.*, u.username, u.avatar_url as author_avatar,
           r.title as route_title, r.id as route_id_ref
    FROM experiences e
    JOIN users u ON e.user_id = u.id
    LEFT JOIN routes r ON e.route_id = r.id
    WHERE e.id = ?
  `).get(req.params.id);

  if (!experience) return res.status(404).json({ error: '游记不存在' });

  const photos = db.prepare('SELECT * FROM experience_photos WHERE experience_id = ? ORDER BY sort_order').all(experience.id);
  const commentCount = db.prepare("SELECT COUNT(*) as count FROM comments WHERE parent_type = 'experience' AND parent_id = ?").get(experience.id).count;

  res.json({ experience, photos, commentCount });
});

router.post('/', authenticate, upload.array('photos', 10), (req, res) => {
  const { title, content, route_id } = req.body;

  if (!title) return res.status(400).json({ error: '请输入游记标题' });

  const result = db.prepare(`
    INSERT INTO experiences (user_id, title, content, route_id)
    VALUES (?, ?, ?, ?)
  `).run(req.userId, title, content || '', route_id ? parseInt(route_id) : null);

  const expId = result.lastInsertRowid;

  if (req.files && req.files.length > 0) {
    const insertPhoto = db.prepare('INSERT INTO experience_photos (experience_id, url, caption, sort_order) VALUES (?, ?, ?, ?)');
    req.files.forEach((file, i) => {
      insertPhoto.run(expId, `/uploads/experiences/${file.filename}`, '', i);
    });
    db.prepare('UPDATE experiences SET thumbnail_url = ? WHERE id = ?').run(`/uploads/experiences/${req.files[0].filename}`, expId);
  }

  const experience = db.prepare('SELECT * FROM experiences WHERE id = ?').get(expId);
  res.status(201).json({ experience });
});

router.put('/:id', authenticate, (req, res) => {
  const exp = db.prepare('SELECT * FROM experiences WHERE id = ?').get(req.params.id);
  if (!exp) return res.status(404).json({ error: '游记不存在' });
  if (exp.user_id !== req.userId) return res.status(403).json({ error: '只能修改自己的游记' });

  const { title, content, route_id } = req.body;

  db.prepare(`
    UPDATE experiences SET title = ?, content = ?, route_id = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title || exp.title,
    content !== undefined ? content : exp.content,
    route_id !== undefined ? (parseInt(route_id) || null) : exp.route_id,
    exp.id
  );

  const updated = db.prepare('SELECT * FROM experiences WHERE id = ?').get(exp.id);
  res.json({ experience: updated });
});

router.delete('/:id', authenticate, (req, res) => {
  const exp = db.prepare('SELECT * FROM experiences WHERE id = ?').get(req.params.id);
  if (!exp) return res.status(404).json({ error: '游记不存在' });
  if (exp.user_id !== req.userId) return res.status(403).json({ error: '只能删除自己的游记' });

  db.prepare('DELETE FROM experiences WHERE id = ?').run(exp.id);
  res.json({ success: true });
});

router.post('/:id/photos', authenticate, upload.array('photos', 10), (req, res) => {
  const exp = db.prepare('SELECT * FROM experiences WHERE id = ?').get(req.params.id);
  if (!exp) return res.status(404).json({ error: '游记不存在' });
  if (exp.user_id !== req.userId) return res.status(403).json({ error: '只能修改自己的游记' });

  if (!req.files || req.files.length === 0) return res.status(400).json({ error: '请选择图片' });

  const maxOrder = db.prepare('SELECT MAX(sort_order) as max_order FROM experience_photos WHERE experience_id = ?').get(exp.id);
  let startOrder = (maxOrder.max_order ?? -1) + 1;

  const insertPhoto = db.prepare('INSERT INTO experience_photos (experience_id, url, caption, sort_order) VALUES (?, ?, ?, ?)');
  req.files.forEach((file, i) => {
    insertPhoto.run(exp.id, `/uploads/experiences/${file.filename}`, '', startOrder + i);
  });

  if (!exp.thumbnail_url) {
    db.prepare('UPDATE experiences SET thumbnail_url = ? WHERE id = ?').run(`/uploads/experiences/${req.files[0].filename}`, exp.id);
  }

  const photos = db.prepare('SELECT * FROM experience_photos WHERE experience_id = ? ORDER BY sort_order').all(exp.id);
  res.json({ photos });
});

router.delete('/:id/photos/:photoId', authenticate, (req, res) => {
  const exp = db.prepare('SELECT * FROM experiences WHERE id = ?').get(req.params.id);
  if (!exp || exp.user_id !== req.userId) return res.status(403).json({ error: '无权操作' });

  db.prepare('DELETE FROM experience_photos WHERE id = ? AND experience_id = ?').run(req.params.photoId, exp.id);
  res.json({ success: true });
});

module.exports = router;
