import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'foodbridge.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
  }
});

// Helper: run a query that returns rows (SELECT)
export const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// Helper: run a mutating query (INSERT, UPDATE, DELETE)
export const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

// Helper: safely add a column to a table if it doesn't already exist.
// NOTE: SQLite only allows constant literals as defaults in ALTER TABLE ADD COLUMN,
// so created_at is added with NULL default for existing rows. New rows inserted
// after migration will use the DEFAULT (datetime('now')) from the CREATE TABLE schema.
const addColumnIfMissing = async (table, column, definition) => {
  try {
    const cols = await query(`PRAGMA table_info(${table})`);
    const exists = cols.some((c) => c.name === column);
    if (!exists) {
      // Strip non-constant DEFAULT expressions; use NULL for existing rows
      const safeDefinition = definition.replace(/DEFAULT\s+\(datetime\('now'\)\)/i, 'DEFAULT NULL');
      await run(`ALTER TABLE ${table} ADD COLUMN ${column} ${safeDefinition}`);
      console.log(`  ✔ Migration applied: ${table}.${column} added.`);
    }
  } catch (err) {
    console.error(`  ✘ Migration failed for ${table}.${column}:`, err.message);
  }
};

// Initialize and migrate the database schema
export const initDB = async () => {
  try {
    // Enable foreign key enforcement
    await run('PRAGMA foreign_keys = ON');

    // -------------------------------------------------------
    // CREATE TABLES (initial schema with all columns)
    // -------------------------------------------------------

    await run(`
      CREATE TABLE IF NOT EXISTS users (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT    NOT NULL,
        email      TEXT    UNIQUE NOT NULL,
        phone      TEXT    NOT NULL,
        password   TEXT    NOT NULL,
        role       TEXT    NOT NULL CHECK(role IN ('donor', 'ngo', 'admin')),
        created_at TEXT    NOT NULL DEFAULT (datetime('now'))
      )
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS ngos (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        ngo_name     TEXT    NOT NULL,
        address      TEXT    NOT NULL,
        latitude     REAL    NOT NULL,
        longitude    REAL    NOT NULL,
        contact      TEXT    NOT NULL,
        availability TEXT    NOT NULL,
        user_id      INTEGER UNIQUE,
        created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS donations (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        donor_name     TEXT    NOT NULL,
        donor_phone    TEXT    NOT NULL,
        food_type      TEXT    NOT NULL,
        quantity       INTEGER NOT NULL CHECK(quantity > 0),
        pickup_address TEXT    NOT NULL,
        latitude       REAL,
        longitude      REAL,
        date           TEXT    NOT NULL,
        time           TEXT    NOT NULL,
        expiry_date    TEXT,
        status         TEXT    NOT NULL DEFAULT 'Pending'
                                CHECK(status IN ('Pending','Accepted','Completed','Cancelled')),
        donor_id       INTEGER,
        ngo_id         INTEGER,
        created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(donor_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY(ngo_id)   REFERENCES ngos(id)  ON DELETE SET NULL
      )
    `);

    // -------------------------------------------------------
    // NON-DESTRUCTIVE MIGRATIONS (for existing databases)
    // These safely add new columns without dropping existing data.
    // -------------------------------------------------------
    console.log('Running schema migrations...');

    // created_at — nullable for existing rows (new rows use schema DEFAULT)
    await addColumnIfMissing('users',     'created_at',  'TEXT DEFAULT NULL');
    await addColumnIfMissing('ngos',      'created_at',  'TEXT DEFAULT NULL');
    await addColumnIfMissing('donations', 'created_at',  'TEXT DEFAULT NULL');
    await addColumnIfMissing('donations', 'expiry_date', 'TEXT DEFAULT NULL');

    // Note: SQLite does not support modifying CHECK constraints via ALTER TABLE.
    // The 'Cancelled' status is enforced at the application layer in server.js
    // for existing databases; new databases have it in the CREATE TABLE above.

    console.log('Schema migrations complete.');

    // -------------------------------------------------------
    // SEED: Insert sample NGOs if none exist
    // -------------------------------------------------------
    const existingNgos = await query('SELECT count(*) as count FROM ngos');
    if (existingNgos[0].count === 0) {
      console.log('Inserting sample NGO records...');

      await run(`
        INSERT INTO users (id, name, email, phone, password, role) VALUES
        (101, 'Helping Hands NGO',  'helpinghands@ngo.org', '9876543210', '$2a$10$9S1T.o3L6yvIomKq/sB6feZ6pA2o2y4h6Vd6QO9m.7lP.u11n4f.m', 'ngo'),
        (102, 'Food For Life NGO',  'foodforlife@ngo.org',  '9876543211', '$2a$10$9S1T.o3L6yvIomKq/sB6feZ6pA2o2y4h6Vd6QO9m.7lP.u11n4f.m', 'ngo'),
        (103, 'Hope Foundation NGO','hope@ngo.org',         '9876543212', '$2a$10$9S1T.o3L6yvIomKq/sB6feZ6pA2o2y4h6Vd6QO9m.7lP.u11n4f.m', 'ngo')
      `).catch(() => {}); // Ignore duplicates on re-run

      await run(`
        INSERT INTO ngos (ngo_name, address, latitude, longitude, contact, availability, user_id) VALUES
        ('Helping Hands NGO', 'Kakadeo, Kanpur, UP',   26.4712, 80.3093, '9876543210', '9 AM - 8 PM',  101),
        ('Food For Life',     'Mall Road, Kanpur, UP', 26.4635, 80.3472, '9876543211', '8 AM - 10 PM', 102),
        ('Hope Foundation',   'Kalyanpur, Kanpur, UP', 26.4952, 80.2635, '9876543212', '24 Hours',     103)
      `);
      console.log('Sample NGOs inserted.');
    }
  } catch (error) {
    console.error('Error during database initialization:', error);
  }
};
