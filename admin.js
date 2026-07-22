/* =========================================================
   MOHTASHEMA ADMIN — logic
   Talks to server.js via /api/products and /api/login
   ========================================================= */

let token = sessionStorage.getItem("mohtashema_admin_token") || null;
let products = [];
let editingId = null;

/* ---------- colours ---------- */
const FIXED_COLORS = ["White","Black","Red","Beige","Green","Gold","Ivory","Sand","Blue","Gray","Brown"];
const COLOR_HEX = {
  White:"#F5F3EE", Black:"#1C2118", Red:"#7A2A24", Beige:"#D8C8AC", Green:"#6E7A5C",
  Gold:"#96793F", Ivory:"#EDE7DA", Sand:"#C9B896", Blue:"#3C4E5C", Gray:"#8B8880", Brown:"#5C4433",
};
let colorPhotos = {}; // { "Black": "data:image/...;base64,..." }

function buildColorGrid(){
  const grid = document.getElementById("colorGrid");
  grid.innerHTML = FIXED_COLORS.map(name => `
    <div class="color-check" data-color="${name}">
      <label class="color-check-row">
        <input type="checkbox" class="color-checkbox" value="${name}">
        <span class="color-swatch-dot" style="background:${COLOR_HEX[name]}"></span>
        ${name}
      </label>
      <div class="color-photo-area">
        <div class="color-photo-row">
          <div class="color-photo-preview" data-preview="${name}"></div>
          <button type="button" class="color-photo-btn" data-add="${name}">Add Photo</button>
          <button type="button" class="color-photo-remove" data-remove="${name}" hidden>Remove</button>
          <input type="file" accept="image/*" class="color-photo-input" data-input="${name}">
        </div>
      </div>
    </div>
  `).join("");

  grid.querySelectorAll(".color-checkbox").forEach(cb => {
    cb.addEventListener("change", () => {
      cb.closest(".color-check").classList.toggle("checked", cb.checked);
      if (!cb.checked) clearColorPhoto(cb.value);
    });
  });
  grid.querySelectorAll("[data-add]").forEach(btn => {
    btn.addEventListener("click", () => {
      grid.querySelector(`[data-input="${btn.dataset.add}"]`).click();
    });
  });
  grid.querySelectorAll(".color-photo-input").forEach(input => {
    input.addEventListener("change", () => {
      const file = input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        colorPhotos[input.dataset.input] = reader.result;
        updateColorPreview(input.dataset.input);
      };
      reader.readAsDataURL(file);
    });
  });
  grid.querySelectorAll("[data-remove]").forEach(btn => {
    btn.addEventListener("click", () => clearColorPhoto(btn.dataset.remove));
  });
}

function updateColorPreview(name){
  const grid = document.getElementById("colorGrid");
  const preview = grid.querySelector(`[data-preview="${name}"]`);
  const removeBtn = grid.querySelector(`[data-remove="${name}"]`);
  const photo = colorPhotos[name];
  preview.style.backgroundImage = photo ? `url('${photo}')` : "none";
  removeBtn.hidden = !photo;
}

function clearColorPhoto(name){
  delete colorPhotos[name];
  updateColorPreview(name);
}

function resetColorGrid(){
  colorPhotos = {};
  document.querySelectorAll(".color-checkbox").forEach(cb => {
    cb.checked = false;
    cb.closest(".color-check").classList.remove("checked");
  });
  FIXED_COLORS.forEach(updateColorPreview);
}

function setColorGrid(colors){
  resetColorGrid();
  colors.forEach(c => {
    const name = typeof c === "string" ? c : c.name;
    const photo = typeof c === "string" ? "" : (c.photo || "");
    const cb = document.querySelector(`.color-checkbox[value="${name}"]`);
    if (!cb) return; // ignore colours outside the fixed list
    cb.checked = true;
    cb.closest(".color-check").classList.add("checked");
    if (photo){ colorPhotos[name] = photo; updateColorPreview(name); }
  });
}

function getSelectedColors(){
  return Array.from(document.querySelectorAll(".color-checkbox:checked")).map(cb => ({
    name: cb.value,
    photo: colorPhotos[cb.value] || "",
  }));
}

/* ---------- login ---------- */
document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = document.getElementById("passwordInput").value;
  const errorEl = document.getElementById("loginError");
  errorEl.hidden = true;

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) throw new Error("bad login");
    const data = await res.json();
    token = data.token;
    sessionStorage.setItem("mohtashema_admin_token", token);
    showAdmin();
  } catch {
    errorEl.hidden = false;
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("mohtashema_admin_token");
  token = null;
  location.reload();
});

function showAdmin(){
  document.getElementById("loginScreen").hidden = true;
  document.getElementById("adminPanel").hidden = false;
  loadProducts();
}

/* ---------- load + render product list ---------- */
async function loadProducts(){
  const res = await fetch("/api/products");
  products = await res.json();
  renderTable();
}

function renderTable(){
  const table = document.getElementById("productTable");
  if (products.length === 0){
    table.innerHTML = `<p class="empty-note">No products yet — add your first one above.</p>`;
    return;
  }
  table.innerHTML = products.map(p => {
    const colorNames = p.colors.map(c => typeof c === "string" ? c : c.name).join(", ");
    return `
    <div class="product-row">
      <div class="row-main">
        <p class="row-name">${p.name}</p>
        <p class="row-meta">${p.category} · EGP ${p.price} · ${colorNames} · ${p.sizes.join(", ")}</p>
      </div>
      <button class="stock-badge ${p.inStock ? "in" : "out"}" data-id="${p.id}">
        ${p.inStock ? "In Stock" : "Out of Stock"}
      </button>
      <div class="row-actions">
        <button class="edit-btn" data-id="${p.id}">Edit</button>
        <button class="delete-btn" data-id="${p.id}">Delete</button>
      </div>
    </div>
  `;
  }).join("");

  table.querySelectorAll(".stock-badge").forEach(btn => {
    btn.addEventListener("click", () => toggleStock(btn.dataset.id));
  });
  table.querySelectorAll(".edit-btn").forEach(btn => {
    btn.addEventListener("click", () => startEdit(btn.dataset.id));
  });
  table.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", () => deleteProduct(btn.dataset.id));
  });
}

/* ---------- authorised fetch helper ---------- */
async function authFetch(url, options = {}){
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-admin-token": token,
      ...(options.headers || {}),
    },
  });
  if (res.status === 401){
    sessionStorage.removeItem("mohtashema_admin_token");
    location.reload();
    throw new Error("Session expired");
  }
  return res;
}

/* ---------- add / edit form ---------- */
const form = document.getElementById("productForm");
const formError = document.getElementById("formError");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  formError.hidden = true;

  const selectedColors = getSelectedColors();
  if (selectedColors.length === 0){
    formError.textContent = "Pick at least one colour.";
    formError.hidden = false;
    return;
  }

  const payload = {
    name: document.getElementById("fName").value.trim(),
    category: document.getElementById("fCategory").value.trim(),
    price: Number(document.getElementById("fPrice").value),
    colors: selectedColors,
    sizes: document.getElementById("fSizes").value.split(",").map(s => s.trim()).filter(Boolean),
    inStock: document.getElementById("fInStock").checked,
  };

  try {
    if (editingId){
      const res = await authFetch(`/api/products/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    } else {
      payload.id = slugify(payload.name);
      const res = await authFetch("/api/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    }
    resetForm();
    loadProducts();
  } catch (err) {
    formError.textContent = err.message || "Something went wrong.";
    formError.hidden = false;
  }
});

document.getElementById("cancelEditBtn").addEventListener("click", resetForm);

function startEdit(id){
  const p = products.find(x => x.id === id);
  if (!p) return;
  editingId = id;
  document.getElementById("formTitle").textContent = `Editing: ${p.name}`;
  document.getElementById("fName").value = p.name;
  document.getElementById("fCategory").value = p.category;
  document.getElementById("fPrice").value = p.price;
  setColorGrid(p.colors);
  document.getElementById("fSizes").value = p.sizes.join(", ");
  document.getElementById("fInStock").checked = p.inStock;
  document.getElementById("submitBtn").textContent = "Save Changes";
  document.getElementById("cancelEditBtn").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm(){
  editingId = null;
  form.reset();
  resetColorGrid();
  document.getElementById("fInStock").checked = true;
  document.getElementById("formTitle").textContent = "Add a Product";
  document.getElementById("submitBtn").textContent = "Add Product";
  document.getElementById("cancelEditBtn").hidden = true;
}

async function toggleStock(id){
  const p = products.find(x => x.id === id);
  if (!p) return;
  await authFetch(`/api/products/${id}`, {
    method: "PUT",
    body: JSON.stringify({ inStock: !p.inStock }),
  });
  loadProducts();
}

async function deleteProduct(id){
  const p = products.find(x => x.id === id);
  if (!confirm(`Delete "${p.name}"? This can't be undone.`)) return;
  await authFetch(`/api/products/${id}`, { method: "DELETE" });
  loadProducts();
}

function slugify(name){
  const base = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  let id = base || "product";
  let n = 1;
  while (products.some(p => p.id === id)){
    id = `${base}-${n}`;
    n++;
  }
  return id;
}

/* ---------- init ---------- */
buildColorGrid();
if (token){
  showAdmin();
}
