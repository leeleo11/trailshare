const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const upload = createUploader('routes');

router.get('/', (req, res) => {
  const { page = 1, limit = 12, difficulty, search, userId } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const conditions = [];
  const params = [];

  if (difficulty) {
    conditions.push('r.difficulty = ?');
    params.push(difficulty);
  }
  if (search) {
    conditions.push('(r.title LIKE ? OR r.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (userId) {
    conditions.push('r.user_id = ?');
    params.push(parseInt(userId));
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

  const total = db.prepare(`SELECT COUNT(*) as count FROM routes r ${where}`).get(...params).count;

  const routes = db.prepare(`
    SELECT r.*, u.username, u.avatar_url as author_avatar
    FROM routes r JOIN users u ON r.user_id = u.id
    ${where}
    ORDER BY r.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, parseInt(limit), offset);

  res.json({ routes, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
});

router.get('/:id', (req, res) => {
  const route = db.prepare(`
    SELECT r.*, u.username, u.avatar_url as author_avatar
    FROM routes r JOIN users u ON r.user_id = u.id
    WHERE r.id = ?
  `).get(req.params.id);

  if (!route) return res.status(404).json({ error: '路线不存在' });

  const photos = db.prepare('SELECT * FROM route_photos WHERE route_id = ? ORDER BY sort_order').all(route.id);
  const commentCount = db.prepare("SELECT COUNT(*) as count FROM comments WHERE parent_type = 'route' AND parent_id = ?").get(route.id).count;

  res.json({ route, photos, commentCount });
});

router.post('/', authenticate, upload.array('photos', 10), (req, res) => {
  const { title, description, distance_km, elevation_gain_m, difficulty, route_geojson } = req.body;

  if (!title) return res.status(400).json({ error: '请输入路线标题' });

  const result = db.prepare(`
    INSERT INTO routes (user_id, title, description, distance_km, elevation_gain_m, difficulty, route_geojson)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.userId, title, description || '', parseFloat(distance_km) || 0, parseInt(elevation_gain_m) || 0, difficulty || 'moderate', route_geojson || null);

  const routeId = result.lastInsertRowid;

  if (req.files && req.files.length > 0) {
    const insertPhoto = db.prepare('INSERT INTO route_photos (route_id, url, caption, sort_order) VALUES (?, ?, ?, ?)');
    req.files.forEach((file, i) => {
      insertPhoto.run(routeId, `/uploads/routes/${file.filename}`, '', i);
    });
    db.prepare('UPDATE routes SET thumbnail_url = ? WHERE id = ?').run(`/uploads/routes/${req.files[0].filename}`, routeId);
  }

  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(routeId);
  res.status(201).json({ route });
});

router.put('/:id', authenticate, (req, res) => {
  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(req.params.id);
  if (!route) return res.status(404).json({ error: '路线不存在' });
  if (route.user_id !== req.userId) return res.status(403).json({ error: '只能修改自己的路线' });

  const { title, description, distance_km, elevation_gain_m, difficulty, route_geojson } = req.body;

  db.prepare(`
    UPDATE routes SET title = ?, description = ?, distance_km = ?, elevation_gain_m = ?, difficulty = ?, route_geojson = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title || route.title,
    description !== undefined ? description : route.description,
    distance_km !== undefined ? parseFloat(distance_km) : route.distance_km,
    elevation_gain_m !== undefined ? parseInt(elevation_gain_m) : route.elevation_gain_m,
    difficulty || route.difficulty,
    route_geojson !== undefined ? route_geojson : route.route_geojson,
    route.id
  );

  const updated = db.prepare('SELECT * FROM routes WHERE id = ?').get(route.id);
  res.json({ route: updated });
});

router.delete('/:id', authenticate, (req, res) => {
  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(req.params.id);
  if (!route) return res.status(404).json({ error: '路线不存在' });
  if (route.user_id !== req.userId) return res.status(403).json({ error: '只能删除自己的路线' });

  db.prepare('DELETE FROM routes WHERE id = ?').run(route.id);
  res.json({ success: true });
});

router.post('/:id/photos', authenticate, upload.array('photos', 10), (req, res) => {
  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(req.params.id);
  if (!route) return res.status(404).json({ error: '路线不存在' });
  if (route.user_id !== req.userId) return res.status(403).json({ error: '只能修改自己的路线' });

  if (!req.files || req.files.length === 0) return res.status(400).json({ error: '请选择图片' });

  const maxOrder = db.prepare('SELECT MAX(sort_order) as max_order FROM route_photos WHERE route_id = ?').get(route.id);
  let startOrder = (maxOrder.max_order ?? -1) + 1;

  const insertPhoto = db.prepare('INSERT INTO route_photos (route_id, url, caption, sort_order) VALUES (?, ?, ?, ?)');
  req.files.forEach((file, i) => {
    insertPhoto.run(route.id, `/uploads/routes/${file.filename}`, '', startOrder + i);
  });

  if (!route.thumbnail_url) {
    db.prepare('UPDATE routes SET thumbnail_url = ? WHERE id = ?').run(`/uploads/routes/${req.files[0].filename}`, route.id);
  }

  const photos = db.prepare('SELECT * FROM route_photos WHERE route_id = ? ORDER BY sort_order').all(route.id);
  res.json({ photos });
});

router.delete('/:id/photos/:photoId', authenticate, (req, res) => {
  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(req.params.id);
  if (!route || route.user_id !== req.userId) return res.status(403).json({ error: '无权操作' });

  db.prepare('DELETE FROM route_photos WHERE id = ? AND route_id = ?').run(req.params.photoId, route.id);
  res.json({ success: true });
});

module.exports = router;
