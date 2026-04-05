import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import cors from "cors";

const db = new Database("scrollpath.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    avatar_id TEXT DEFAULT 'MA01',
    last_avatar_change_level INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    coefficient REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    category_id INTEGER,
    format TEXT NOT NULL,
    pages INTEGER NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS progress (
    profile_id INTEGER,
    book_id INTEGER,
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (profile_id, book_id),
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
  );
`);

// Migration for existing databases
const columns = db.prepare("PRAGMA table_info(profiles)").all() as any[];
if (!columns.find(c => c.name === 'avatar_id')) {
  try { db.exec("ALTER TABLE profiles ADD COLUMN avatar_id TEXT DEFAULT 'MA01'"); } catch(e) {}
}
if (!columns.find(c => c.name === 'last_avatar_change_level')) {
  try { db.exec("ALTER TABLE profiles ADD COLUMN last_avatar_change_level INTEGER DEFAULT 1"); } catch(e) {}
}

// Seed default categories if empty
const categoryCount = db.prepare("SELECT COUNT(*) as count FROM categories").get() as { count: number };
if (categoryCount.count === 0) {
  const insertCategory = db.prepare("INSERT INTO categories (name, coefficient) VALUES (?, ?)");
  const defaults = [
    ["Islamska teologija", 1.3],
    ["Islamska biografija", 1.15],
    ["Istorija", 1.2],
    ["Fantastika", 1.0],
    ["Književnost", 1.05],
    ["Svetska književnost", 1.1],
    ["Triler", 0.95],
    ["Biznis", 1.15],
    ["Psihologija", 1.15],
    ["Lični razvoj", 1.0],
    ["Nauka", 1.1],
    ["Poezija", 0.9],
    ["Kreativnost", 1.0]
  ];
  for (const [name, coeff] of defaults) {
    insertCategory.run(name, coeff);
  }
}

const app = express();
app.use(express.json());
app.use(cors());

// API Routes

// Profiles
app.get("/api/profiles", (req, res) => {
  const profiles = db.prepare(`
    SELECT p.*, 
    (
      SELECT SUM(b.pages * c.coefficient * 
        CASE b.format 
          WHEN 'S' THEN 0.9 
          WHEN 'M' THEN 1.0 
          WHEN 'L' THEN 1.1 
          WHEN 'XL' THEN 1.2 
          ELSE 1.0 
        END)
      FROM progress pr
      JOIN books b ON pr.book_id = b.id
      JOIN categories c ON b.category_id = c.id
      WHERE pr.profile_id = p.id
    ) as total_xp
    FROM profiles p
  `).all() as any[];
  res.json(profiles.map(p => ({ ...p, total_xp: p.total_xp || 0, avatar_id: p.avatar_id || 'MA01', last_avatar_change_level: p.last_avatar_change_level || 1 })));
});

app.post("/api/profiles", (req, res) => {
  const { name, avatar_id = 'MA01' } = req.body;
  try {
    const info = db.prepare("INSERT INTO profiles (name, avatar_id) VALUES (?, ?)").run(name, avatar_id);
    res.json({ id: info.lastInsertRowid, name, avatar_id, last_avatar_change_level: 1 });
  } catch (e) {
    res.status(400).json({ error: "Profile name already exists" });
  }
});

app.put("/api/profiles/:id/avatar", (req, res) => {
  const { avatar_id, level } = req.body;
  db.prepare("UPDATE profiles SET avatar_id = ?, last_avatar_change_level = ? WHERE id = ?").run(avatar_id, level, req.params.id);
  res.json({ success: true });
});

app.delete("/api/profiles/:id", (req, res) => {
  db.prepare("DELETE FROM profiles WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

app.post("/api/profiles/:id/reset", (req, res) => {
  db.prepare("DELETE FROM progress WHERE profile_id = ?").run(req.params.id);
  res.json({ success: true });
});

// Categories
app.get("/api/categories", (req, res) => {
  const categories = db.prepare("SELECT * FROM categories").all();
  res.json(categories);
});

app.post("/api/categories", (req, res) => {
  const { name, coefficient } = req.body;
  const info = db.prepare("INSERT INTO categories (name, coefficient) VALUES (?, ?)").run(name, coefficient);
  res.json({ id: info.lastInsertRowid, name, coefficient });
});

app.put("/api/categories/:id", (req, res) => {
  const { name, coefficient } = req.body;
  db.prepare("UPDATE categories SET name = ?, coefficient = ? WHERE id = ?").run(name, coefficient, req.params.id);
  res.json({ success: true });
});

app.delete("/api/categories/:id", (req, res) => {
  db.prepare("DELETE FROM categories WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

app.post("/api/categories/reset", (req, res) => {
  db.prepare("DELETE FROM categories").run();
  const insertCategory = db.prepare("INSERT INTO categories (name, coefficient) VALUES (?, ?)");
  const defaults = [
    ["Islamska teologija", 1.3],
    ["Islamska biografija", 1.15],
    ["Istorija", 1.2],
    ["Fantastika", 1.0],
    ["Književnost", 1.05],
    ["Svetska književnost", 1.1],
    ["Triler", 0.95],
    ["Biznis", 1.15],
    ["Psihologija", 1.15],
    ["Lični razvoj", 1.0],
    ["Nauka", 1.1],
    ["Poezija", 0.9],
    ["Kreativnost", 1.0]
  ];
  for (const [name, coeff] of defaults) {
    insertCategory.run(name, coeff);
  }
  res.json({ success: true });
});

// Books
app.get("/api/books", (req, res) => {
  const books = db.prepare(`
    SELECT b.*, c.name as category_name, c.coefficient as category_coefficient
    FROM books b
    LEFT JOIN categories c ON b.category_id = c.id
  `).all();
  res.json(books);
});

app.post("/api/books", (req, res) => {
  const { title, author, category_id, format, pages } = req.body;
  const info = db.prepare("INSERT INTO books (title, author, category_id, format, pages) VALUES (?, ?, ?, ?, ?)").run(title, author, category_id, format, pages);
  res.json({ id: info.lastInsertRowid, title, author, category_id, format, pages });
});

app.put("/api/books/:id", (req, res) => {
  const { title, author, category_id, format, pages } = req.body;
  db.prepare("UPDATE books SET title = ?, author = ?, category_id = ?, format = ?, pages = ? WHERE id = ?")
    .run(title, author, category_id, format, pages, req.params.id);
  res.json({ success: true });
});

app.delete("/api/books/:id", (req, res) => {
  db.prepare("DELETE FROM books WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

app.delete("/api/books", (req, res) => {
  db.prepare("DELETE FROM books").run();
  res.json({ success: true });
});

// Progress
app.get("/api/profiles/:id/progress", (req, res) => {
  const progress = db.prepare(`
    SELECT b.*, c.name as category_name, c.coefficient as category_coefficient,
    (b.pages * c.coefficient * 
      CASE b.format 
        WHEN 'S' THEN 0.9 
        WHEN 'M' THEN 1.0 
        WHEN 'L' THEN 1.1 
        WHEN 'XL' THEN 1.2 
        ELSE 1.0 
      END) as xp
    FROM progress pr
    JOIN books b ON pr.book_id = b.id
    JOIN categories c ON b.category_id = c.id
    WHERE pr.profile_id = ?
  `).all(req.params.id);
  res.json(progress);
});

app.post("/api/progress", (req, res) => {
  const { profile_id, book_id } = req.body;
  db.prepare("INSERT OR IGNORE INTO progress (profile_id, book_id) VALUES (?, ?)").run(profile_id, book_id);
  res.json({ success: true });
});

app.delete("/api/progress", (req, res) => {
  const { profile_id, book_id } = req.body;
  db.prepare("DELETE FROM progress WHERE profile_id = ? AND book_id = ?").run(profile_id, book_id);
  res.json({ success: true });
});

// Vite Integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
