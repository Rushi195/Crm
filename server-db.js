import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import initSqlJs from 'sql.js';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_TYPE = (process.env.DB_TYPE || 'sqlite').toLowerCase();

let sqliteDb = null;
let sqlitePath = '';
let mysqlPool = null;

function persistSqlite() {
  if (!sqliteDb || !sqlitePath) return;
  const data = sqliteDb.export();
  fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
  fs.writeFileSync(sqlitePath, Buffer.from(data));
}

export async function initDb() {
  if (DB_TYPE === 'mysql') {
    mysqlPool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'antoc_crm',
      waitForConnections: true,
      connectionLimit: 10,
      multipleStatements: true,
    });
    const schema = fs.readFileSync(path.join(__dirname, 'schema.mysql.sql'), 'utf-8');
    await mysqlPool.query(schema);
    console.log('[DB] Connected to MySQL database');
    return;
  }

  sqlitePath = path.resolve(process.cwd(), process.env.SQLITE_PATH || './data/antoc.sqlite');
  const SQL = await initSqlJs();
  if (fs.existsSync(sqlitePath)) {
    const fileBuf = fs.readFileSync(sqlitePath);
    sqliteDb = new SQL.Database(fileBuf);
  } else {
    sqliteDb = new SQL.Database();
  }
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sqlite.sql'), 'utf-8');
  sqliteDb.run(schema);
  // Safe additive migrations for existing databases
  const safeAlters = [
    "ALTER TABLE business_settings ADD COLUMN brochure_branding_json TEXT NOT NULL DEFAULT '{}'",
    "ALTER TABLE leads ADD COLUMN starred INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE building_units ADD COLUMN remarks_json TEXT NOT NULL DEFAULT '[]'",
    "ALTER TABLE whatsapp_templates ADD COLUMN header_type TEXT DEFAULT 'None'",
    "ALTER TABLE whatsapp_templates ADD COLUMN vertical TEXT DEFAULT 'Other'",
    "ALTER TABLE whatsapp_templates ADD COLUMN header_media_url TEXT DEFAULT ''",
    "ALTER TABLE whatsapp_templates ADD COLUMN header_media_name TEXT DEFAULT ''",
    "ALTER TABLE whatsapp_templates ADD COLUMN header_media_size TEXT DEFAULT ''",
    "ALTER TABLE whatsapp_templates ADD COLUMN sample_vars_json TEXT DEFAULT '{}'",
    "ALTER TABLE whatsapp_templates ADD COLUMN quality TEXT DEFAULT 'UNKNOWN'",
    "ALTER TABLE whatsapp_templates ADD COLUMN updated_at TEXT DEFAULT ''",
    "ALTER TABLE brochures ADD COLUMN call_phone TEXT DEFAULT ''",
    "ALTER TABLE brochures ADD COLUMN whatsapp_phone TEXT DEFAULT ''",
    "ALTER TABLE brochures ADD COLUMN file_size_mb TEXT DEFAULT ''"
  ];
  for (const stmt of safeAlters) {
    try { sqliteDb.run(stmt); } catch { /* column already exists */ }
  }
  persistSqlite();
  console.log(`[DB] Connected to persistent SQLite (${sqlitePath})`);
}

function sanitizeParams(params) {
  return (params || []).map((p) => (p === undefined ? null : p));
}

export async function query(sql, params = []) {
  const clean = sanitizeParams(params);
  if (DB_TYPE === 'mysql') {
    const [rows] = await mysqlPool.execute(sql, clean);
    return rows;
  }
  const stmt = sqliteDb.prepare(sql);
  stmt.bind(clean);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

export async function get(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

export async function run(sql, params = []) {
  const clean = sanitizeParams(params);
  if (DB_TYPE === 'mysql') {
    const [result] = await mysqlPool.execute(sql, clean);
    return {
      lastInsertRowid: result.insertId,
      changes: result.affectedRows,
    };
  }
  const stmt = sqliteDb.prepare(sql);
  stmt.run(clean);
  stmt.free();
  const idRow = await get('SELECT last_insert_rowid() AS id');
  const changesRow = await get('SELECT changes() AS ch');
  persistSqlite();
  return {
    lastInsertRowid: idRow?.id || 0,
    changes: changesRow?.ch || 0,
  };
}

export function getDbType() {
  return DB_TYPE;
}
