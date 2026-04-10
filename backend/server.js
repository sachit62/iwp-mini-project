require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { all, get, run, initializeDatabase } = require("./db");

const app = express();
const port = Number(process.env.PORT || 5000);
const frontendOrigin = process.env.FRONTEND_ORIGIN || "*";
const appUsername = process.env.APP_USERNAME || "admin";
const appPassword = process.env.APP_PASSWORD || "admin123";
const authToken = process.env.AUTH_TOKEN || "mini-ecom-token";

app.use(cors({ origin: frontendOrigin === "*" ? true : frontendOrigin }));
app.use(express.json());

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace("Bearer ", "").trim();

  if (token !== authToken) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  return next();
}

app.get("/api/health", (req, res) => {
  res.json({ message: "Server is running" });
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;

  if (username !== appUsername || password !== appPassword) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  return res.json({
    message: "Login successful",
    token: authToken,
  });
});

const SORT_COLUMNS = {
  id: "id",
  name: "name",
  price: "price",
  stock: "stock",
};

app.get("/api/products", requireAuth, async (req, res) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const sortKey = SORT_COLUMNS[req.query.sort] || "id";
    const order = req.query.order === "asc" ? "ASC" : "DESC";

    let sql = "SELECT * FROM products";
    const params = [];

    if (q) {
      sql += " WHERE name LIKE ? ESCAPE '\\'";
      const escaped = q.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
      params.push(`%${escaped}%`);
    }

    sql += ` ORDER BY ${sortKey} ${order}`;

    const products = await all(sql, params);
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products" });
  }
});

function parseStock(value) {
  if (value === undefined || value === null || value === "") {
    return 0;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) {
    return null;
  }
  return n;
}

app.post("/api/products", requireAuth, async (req, res) => {
  const { name, price, description, stock } = req.body;

  if (!name || price === undefined || Number.isNaN(Number(price))) {
    return res.status(400).json({ message: "Name and valid price are required" });
  }

  const stockValue = parseStock(stock);
  if (stockValue === null) {
    return res.status(400).json({ message: "Stock must be a non-negative whole number" });
  }

  try {
    const result = await run(
      "INSERT INTO products (name, price, category, description, stock) VALUES (?, ?, 'Clothes', ?, ?)",
      [name.trim(), Number(price), description || "", stockValue]
    );

    const createdProduct = await get("SELECT * FROM products WHERE id = ?", [result.id]);
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(500).json({ message: "Failed to add product" });
  }
});

app.put("/api/products/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  const { name, price, description, stock } = req.body;

  if (!name || price === undefined || Number.isNaN(Number(price))) {
    return res.status(400).json({ message: "Name and valid price are required" });
  }

  const stockValue = parseStock(stock);
  if (stockValue === null) {
    return res.status(400).json({ message: "Stock must be a non-negative whole number" });
  }

  try {
    const existingProduct = await get("SELECT * FROM products WHERE id = ?", [id]);
    if (!existingProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    await run(
      "UPDATE products SET name = ?, price = ?, description = ?, category = 'Clothes', stock = ? WHERE id = ?",
      [name.trim(), Number(price), description || "", stockValue, id]
    );

    const updatedProduct = await get("SELECT * FROM products WHERE id = ?", [id]);
    return res.json(updatedProduct);
  } catch (error) {
    return res.status(500).json({ message: "Failed to update product" });
  }
});

app.delete("/api/products/:id", requireAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const existingProduct = await get("SELECT * FROM products WHERE id = ?", [id]);
    if (!existingProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    await run("DELETE FROM products WHERE id = ?", [id]);
    return res.json({ message: "Product deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete product" });
  }
});

initializeDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("Database initialization failed:", error.message);
    process.exit(1);
  });
