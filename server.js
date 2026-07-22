/* =========================================================
   MOHTASHEMA DESIGNS — server
   No installs needed — uses only Node.js itself.

   Run with:  node server.js
   Website:   http://localhost:3000
   Admin:     http://localhost:3000/admin.html
   ========================================================= */

const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PRODUCTS_FILE = path.join(ROOT, "products.json");

/* -----------------------------------------------------------
   CHANGE THIS PASSWORD before you give the site to your client.
   This is the password they'll type to open the admin page.
   ----------------------------------------------------------- */
const ADMIN_PASSWORD = "mohtashema2026";

/* Issued after a correct login. Restarting the server changes it,
   which logs everyone out — that's expected and fine. */
const SESSION_TOKEN = Math.random().toString(36).slice(2) + Date.now().toString(36);

const MIME = {
  ".html": "text/html", ".css": "text/css", ".js": "application/javascript",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp",
  ".ico": "image/x-icon", ".txt": "text/plain",
};

/* ---------- product file helpers ---------- */
function readProducts(){
  return JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf-8"));
}
function writeProducts(products){
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
}

/* ---------- small helpers ---------- */
function sendJSON(res, status, data){
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}
function readBody(req){
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}
function isAuthed(req){
  return req.headers["x-admin-token"] === SESSION_TOKEN;
}
function serveStaticFile(req, res, pathname){
  let filePath = path.join(ROOT, pathname === "/" ? "index.html" : pathname);
  // prevent escaping the project folder
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); return res.end("Forbidden");
  }
  fs.readFile(filePath, (err, content) => {
    if (err){
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("404 — file not found: " + pathname);
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(content);
  });
}

/* ---------- server ---------- */
const server = http.createServer(async (req, res) => {
  const { pathname } = url.parse(req.url, true);

  try {
    /* ---- API: login ---- */
    if (pathname === "/api/login" && req.method === "POST"){
      const body = await readBody(req);
      if (body.password === ADMIN_PASSWORD){
        return sendJSON(res, 200, { token: SESSION_TOKEN });
      }
      return sendJSON(res, 401, { error: "Wrong password." });
    }

    /* ---- API: get products (public — used by the live site) ---- */
    if (pathname === "/api/products" && req.method === "GET"){
      return sendJSON(res, 200, readProducts());
    }

    /* ---- API: add product (protected) ---- */
    if (pathname === "/api/products" && req.method === "POST"){
      if (!isAuthed(req)) return sendJSON(res, 401, { error: "Not logged in." });
      const newProduct = await readBody(req);
      const products = readProducts();
      if (!newProduct.id || !newProduct.name){
        return sendJSON(res, 400, { error: "Product needs at least an id and a name." });
      }
      if (products.some(p => p.id === newProduct.id)){
        return sendJSON(res, 400, { error: "A product with that ID already exists." });
      }
      products.push(newProduct);
      writeProducts(products);
      return sendJSON(res, 200, { ok: true, products });
    }

    /* ---- API: edit product (protected) ---- */
    const editMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
    if (editMatch && req.method === "PUT"){
      if (!isAuthed(req)) return sendJSON(res, 401, { error: "Not logged in." });
      const id = decodeURIComponent(editMatch[1]);
      const updates = await readBody(req);
      const products = readProducts();
      const idx = products.findIndex(p => p.id === id);
      if (idx === -1) return sendJSON(res, 404, { error: "Product not found." });
      products[idx] = { ...products[idx], ...updates, id: products[idx].id };
      writeProducts(products);
      return sendJSON(res, 200, { ok: true, products });
    }

    /* ---- API: delete product (protected) ---- */
    if (editMatch && req.method === "DELETE"){
      if (!isAuthed(req)) return sendJSON(res, 401, { error: "Not logged in." });
      const id = decodeURIComponent(editMatch[1]);
      let products = readProducts();
      products = products.filter(p => p.id !== id);
      writeProducts(products);
      return sendJSON(res, 200, { ok: true, products });
    }

    /* ---- everything else: serve site files (html/css/js/photos) ---- */
    if (req.method === "GET"){
      return serveStaticFile(req, res, pathname);
    }

    sendJSON(res, 404, { error: "Not found." });
  } catch (err){
    console.error(err);
    sendJSON(res, 500, { error: "Server error." });
  }
});

server.listen(PORT, () => {
  console.log(`\nMohtashema server running:`);
  console.log(`  Website -> http://localhost:${PORT}`);
  console.log(`  Admin   -> http://localhost:${PORT}/admin.html\n`);
});
