/**
 * Banco de dados via sql.js (puro JavaScript, sem compilação nativa).
 * Expõe a mesma API síncrona do better-sqlite3.
 */
const path   = require('path');
const fs     = require('fs');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'cortinas.db');
let dbInstance = null;

// ─── Wrapper compatível com better-sqlite3 ────────────────────────────────

class Stmt {
  constructor(sqlDb, sql, saveFn) {
    this._sqlDb = sqlDb;
    this._sql   = sql;
    this._save  = saveFn;
  }

  run(...args) {
    const params = _norm(args);
    this._sqlDb.run(this._sql, params);
    this._save();
    const r1 = this._sqlDb.exec('SELECT last_insert_rowid()');
    const r2 = this._sqlDb.exec('SELECT changes()');
    return {
      lastInsertRowid: r1[0]?.values[0]?.[0] ?? 0,
      changes:         r2[0]?.values[0]?.[0] ?? 0,
    };
  }

  get(...args) {
    const params = _norm(args);
    const stmt   = this._sqlDb.prepare(this._sql);
    stmt.bind(params);
    const row = stmt.step() ? stmt.getAsObject() : undefined;
    stmt.free();
    return row;
  }

  all(...args) {
    const params = _norm(args);
    const stmt   = this._sqlDb.prepare(this._sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  }
}

function _norm(args) {
  if (!args.length) return [];
  if (args.length === 1 && Array.isArray(args[0])) return args[0];
  if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null) {
    const out = {};
    for (const [k, v] of Object.entries(args[0])) out[`$${k}`] = v;
    return out;
  }
  return args;
}

class SqlJsDb {
  constructor(sqlDb, saveFn) {
    this._db   = sqlDb;
    this._save = saveFn;
  }
  pragma(s)  { try { this._db.run(`PRAGMA ${s}`); } catch (_) {} return this; }
  exec(sql)  { this._db.exec(sql); this._save(); return this; }   // ← exec para múltiplos statements
  run(sql)   { this._db.run(sql);  this._save(); return this; }   // ← run para um statement
  prepare(sql) { return new Stmt(this._db, sql, this._save); }
}

// ─── Inicialização (async porque sql.js carrega WASM) ─────────────────────

async function initDb() {
  const initSqlJs = require('sql.js');
  const SQL = await initSqlJs();

  let sqlDb;
  if (fs.existsSync(DB_PATH)) {
    sqlDb = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    sqlDb = new SQL.Database();
  }

  const save = () => {
    try { fs.writeFileSync(DB_PATH, Buffer.from(sqlDb.export())); }
    catch (e) { console.error('Erro ao salvar DB:', e.message); }
  };

  dbInstance = new SqlJsDb(sqlDb, save);

  // ── Criar tabelas (ATENÇÃO: usar exec() para múltiplos statements) ──────
  sqlDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      phone TEXT DEFAULT '',
      role TEXT NOT NULL,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      role_type TEXT NOT NULL,
      rate_per_meter REAL NOT NULL DEFAULT 0,
      active INTEGER DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS curtain_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price_per_sqm REAL NOT NULL DEFAULT 0,
      fabric_multiplier REAL NOT NULL DEFAULT 2.5,
      description TEXT DEFAULT '',
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pendente',
      deadline TEXT,
      total_price REAL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'nao_pago',
      payment_amount REAL DEFAULT 0,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (client_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      curtain_type_id INTEGER NOT NULL,
      curtain_type_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      height REAL NOT NULL,
      width REAL NOT NULL,
      fabric_multiplier REAL NOT NULL DEFAULT 1,
      fabric_meters REAL NOT NULL DEFAULT 0,
      price_per_fabric_meter REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );

    CREATE TABLE IF NOT EXISTS order_extras (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      description TEXT DEFAULT '',
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );

    CREATE TABLE IF NOT EXISTS order_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      employee_id INTEGER NOT NULL,
      meters_worked REAL DEFAULT 0,
      amount_earned REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
  `);

  // Migração: adiciona colunas novas em tabelas já existentes (ignora se já existe)
  const migrations = [
    'ALTER TABLE curtain_types ADD COLUMN fabric_multiplier REAL NOT NULL DEFAULT 2.5',
    'ALTER TABLE order_items ADD COLUMN fabric_multiplier REAL NOT NULL DEFAULT 1',
    'ALTER TABLE order_items ADD COLUMN fabric_meters REAL NOT NULL DEFAULT 0',
    'ALTER TABLE order_items ADD COLUMN price_per_fabric_meter REAL NOT NULL DEFAULT 0',
  ];
  for (const sql of migrations) {
    try { sqlDb.run(sql); } catch (_) { /* coluna já existe – ok */ }
  }

  save();

  // ── Seed admin ───────────────────────────────────────────────────────────
  const admin = dbInstance.prepare("SELECT id FROM users WHERE role = 'admin'").get();
  if (!admin) {
    const hash = bcrypt.hashSync('admin123', 10);
    dbInstance.prepare(
      "INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, '', 'admin')"
    ).run('Admin', 'admin@cortinas.com', hash);

    const ins = dbInstance.prepare(
      'INSERT INTO curtain_types (name, price_per_sqm, fabric_multiplier, description) VALUES (?, ?, ?, ?)'
    );
    ins.run('Prega simples',  35.00, 2.5, 'Prega simples – 2,5m de tecido por metro');
    ins.run('Prega dupla',    38.00, 3.0, 'Prega dupla – 3,0m de tecido por metro');
    ins.run('Blecaute',       40.00, 2.0, 'Blackout – 2,0m de tecido por metro');
    ins.run('Voil',           28.00, 3.0, 'Voil – 3,0m de tecido por metro (muito franzido)');
    ins.run('Rolo',           30.00, 1.1, 'Cortina rolo – 1,1m de tecido por metro');
    ins.run('Romana',         36.00, 1.8, 'Cortina romana – 1,8m de tecido por metro');

    console.log('✅ Banco de dados inicializado com dados padrão');
    console.log('📧 Admin: admin@cortinas.com | Senha: admin123');
  }

  return dbInstance;
}

function getDb() {
  if (!dbInstance) throw new Error('Banco não inicializado');
  return dbInstance;
}

module.exports = { getDb, initDb };
