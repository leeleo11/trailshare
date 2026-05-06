const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const { initDb } = require('./db');

async function main() {
  await initDb();
  console.log('Database initialized');

  const authRoutes = require('./routes/auth');
  const userRoutes = require('./routes/users');
  const routeRoutes = require('./routes/routes');
  const experienceRoutes = require('./routes/experiences');
  const commentRoutes = require('./routes/comments');

  const app = express();
  const PORT = process.env.PORT || 3001;

  const uploadsDir = path.join(__dirname, '..', 'uploads');
  ['routes', 'experiences'].forEach(sub => {
    const dir = path.join(uploadsDir, sub);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });

  app.use(cors());
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(morgan('dev'));
  app.use(express.json());
  app.use('/uploads', express.static(uploadsDir));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/routes', routeRoutes);
  app.use('/api/experiences', experienceRoutes);
  app.use('/api', commentRoutes);

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  if (process.env.NODE_ENV === 'production') {
    const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
    app.use(express.static(clientDist));
    app.get('*', (req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: '服务器内部错误' });
  });

  app.listen(PORT, () => {
    console.log(`TrailShare server running on http://localhost:${PORT}`);
  });
}

main().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
