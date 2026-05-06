const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function getComments(parentType, parentId) {
  return db.prepare(`
    SELECT c.*, u.username, u.avatar_url as author_avatar
    FROM comments c JOIN users u ON c.user_id = u.id
    WHERE c.parent_type = ? AND c.parent_id = ?
    ORDER BY c.created_at ASC
  `).all(parentType, parentId);
}

router.get('/routes/:routeId/comments', (req, res) => {
  const route = db.prepare('SELECT id FROM routes WHERE id = ?').get(req.params.routeId);
  if (!route) return res.status(404).json({ error: '路线不存在' });
  res.json({ comments: getComments('route', route.id) });
});

router.get('/experiences/:experienceId/comments', (req, res) => {
  const exp = db.prepare('SELECT id FROM experiences WHERE id = ?').get(req.params.experienceId);
  if (!exp) return res.status(404).json({ error: '游记不存在' });
  res.json({ comments: getComments('experience', exp.id) });
});

router.post('/routes/:routeId/comments', authenticate, (req, res) => {
  const route = db.prepare('SELECT id FROM routes WHERE id = ?').get(req.params.routeId);
  if (!route) return res.status(404).json({ error: '路线不存在' });

  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: '请输入评论内容' });

  db.prepare("INSERT INTO comments (user_id, parent_type, parent_id, content) VALUES (?, 'route', ?, ?)").run(req.userId, route.id, content.trim());
  res.status(201).json({ comments: getComments('route', route.id) });
});

router.post('/experiences/:experienceId/comments', authenticate, (req, res) => {
  const exp = db.prepare('SELECT id FROM experiences WHERE id = ?').get(req.params.experienceId);
  if (!exp) return res.status(404).json({ error: '游记不存在' });

  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: '请输入评论内容' });

  db.prepare("INSERT INTO comments (user_id, parent_type, parent_id, content) VALUES (?, 'experience', ?, ?)").run(req.userId, exp.id, content.trim());
  res.status(201).json({ comments: getComments('experience', exp.id) });
});

router.delete('/comments/:id', authenticate, (req, res) => {
  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.id);
  if (!comment) return res.status(404).json({ error: '评论不存在' });
  if (comment.user_id !== req.userId) return res.status(403).json({ error: '只能删除自己的评论' });

  db.prepare('DELETE FROM comments WHERE id = ?').run(comment.id);
  res.json({ success: true });
});

module.exports = router;
