const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'trailshare.db');
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let sqlInstance = null;

function getDb() {
  if (!sqlInstance) throw new Error('Database not initialized. Call initDb() first.');
  return sqlInstance;
}

function saveDb() {
  if (!sqlInstance) return;
  const data = sqlInstance.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// Statement wrapper that mimics better-sqlite3 prepared statement API
class Statement {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
  }

  run(...params) {
    this.db.run(this.sql, params);
    saveDb();
    return {
      lastInsertRowid: this._getLastInsertId(),
      changes: this.db.getRowsModified()
    };
  }

  get(...params) {
    const stmt = this.db.prepare(this.sql);
    stmt.bind(params);
    if (stmt.step()) {
      const columns = stmt.getColumnNames();
      const values = stmt.get();
      stmt.free();
      const row = {};
      columns.forEach((col, i) => { row[col] = values[i]; });
      return row;
    }
    stmt.free();
    return undefined;
  }

  all(...params) {
    const results = [];
    const stmt = this.db.prepare(this.sql);
    stmt.bind(params);
    while (stmt.step()) {
      const columns = stmt.getColumnNames();
      const values = stmt.get();
      const row = {};
      columns.forEach((col, i) => { row[col] = values[i]; });
      results.push(row);
    }
    stmt.free();
    return results;
  }

  _getLastInsertId() {
    const result = this.db.exec('SELECT last_insert_rowid() as id');
    return result.length > 0 ? result[0].values[0][0] : 0;
  }
}

// DB wrapper that mimics better-sqlite3 Database API
class DbWrapper {
  constructor(rawDb) {
    this.raw = rawDb;
    rawDb.run('PRAGMA journal_mode=WAL');
    rawDb.run('PRAGMA foreign_keys=ON');
  }

  prepare(sql) {
    return new Statement(this.raw, sql);
  }

  exec(sql) {
    this.raw.run(sql);
    saveDb();
  }

  pragma(key, value) {
    if (value !== undefined) {
      this.raw.run(`PRAGMA ${key}=${value}`);
    }
  }

  export() {
    return this.raw.export();
  }
}

async function initDb() {
  const SQL = await initSqlJs();

  let db;
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  const wrapper = new DbWrapper(db);

  wrapper.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  wrapper.exec(`
    CREATE TABLE IF NOT EXISTS routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      distance_km REAL DEFAULT 0,
      elevation_gain_m INTEGER DEFAULT 0,
      difficulty TEXT NOT NULL CHECK (difficulty IN ('easy','moderate','hard','extreme')) DEFAULT 'moderate',
      route_geojson TEXT DEFAULT NULL,
      thumbnail_url TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  wrapper.exec('CREATE INDEX IF NOT EXISTS idx_routes_user ON routes(user_id)');
  wrapper.exec('CREATE INDEX IF NOT EXISTS idx_routes_difficulty ON routes(difficulty)');

  wrapper.exec(`
    CREATE TABLE IF NOT EXISTS route_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      route_id INTEGER NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      caption TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0
    )
  `);

  wrapper.exec(`
    CREATE TABLE IF NOT EXISTS experiences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      route_id INTEGER DEFAULT NULL REFERENCES routes(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      content TEXT DEFAULT '',
      thumbnail_url TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  wrapper.exec('CREATE INDEX IF NOT EXISTS idx_experiences_user ON experiences(user_id)');
  wrapper.exec('CREATE INDEX IF NOT EXISTS idx_experiences_route ON experiences(route_id)');

  wrapper.exec(`
    CREATE TABLE IF NOT EXISTS experience_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      experience_id INTEGER NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      caption TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0
    )
  `);

  wrapper.exec(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      parent_type TEXT NOT NULL CHECK (parent_type IN ('route','experience')),
      parent_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  wrapper.exec('CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_type, parent_id)');
  wrapper.exec('CREATE INDEX IF NOT EXISTS idx_comments_user ON comments(user_id)');

  saveDb();
  sqlInstance = wrapper;
  return wrapper;
}

module.exports = new Proxy({}, {
  get(target, prop) {
    if (prop === 'initDb') return initDb;
    if (prop === 'getDb') return getDb;
    const db = getDb();
    const val = db[prop];
    if (typeof val === 'function') {
      return val.bind(db);
    }
    return val;
  }
});
