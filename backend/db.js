const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const dbFile = process.env.DB_FILE || "./database.sqlite";
const resolvedDbPath = path.resolve(__dirname, dbFile);

const db = new sqlite3.Database(resolvedDbPath);

function run(query, params = []) {
  return new Promise((resolve, reject) => {
    db.run(query, params, function onRun(error) {
      if (error) {
        reject(error);
        return;
      }
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function all(query, params = []) {
  return new Promise((resolve, reject) => {
    db.all(query, params, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(rows);
    });
  });
}

function get(query, params = []) {
  return new Promise((resolve, reject) => {
    db.get(query, params, (error, row) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(row);
    });
  });
}

async function initializeDatabase() {
  await run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      category TEXT NOT NULL DEFAULT 'Clothes',
      description TEXT,
      stock INTEGER NOT NULL DEFAULT 0
    )
  `);

  const columns = await all("PRAGMA table_info(products)");
  const hasStock = columns.some((col) => col.name === "stock");
  if (!hasStock) {
    await run("ALTER TABLE products ADD COLUMN stock INTEGER NOT NULL DEFAULT 0");
  }
}

module.exports = {
  run,
  all,
  get,
  initializeDatabase,
};
