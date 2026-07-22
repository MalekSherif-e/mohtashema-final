/* =========================================================
   MOHTASHEMA DESIGNS — site script
   Edit the PRODUCTS array below to add / change / remove items.
   ========================================================= */

const INSTAGRAM_USER = "mohtashema_designs";
const INSTAGRAM_DM_URL = `https://ig.me/m/${INSTAGRAM_USER}`;
const CURRENCY = "EGP";

/* Fallback swatch colours — used until a photo is uploaded for that
   colour in the admin page. Must match the fixed colour list in admin.js. */
const COLOR_HEX = {
  "White":  "#F5F3EE",
  "Black":  "#1C2118",
  "Red":    "#7A2A24",
  "Beige":  "#D8C8AC",
  "Green":  "#6E7A5C",
  "Gold":   "#96793F",
  "Ivory":  "#EDE7DA",
  "Sand":   "#C9B896",
  "Blue":   "#3C4E5C",
  "Gray":   "#8B8880",
  "Brown":  "#5C4433",
};

const SIZES = ["XS", "S", "M", "L", "XL"];

/* Products now live in products.json and are managed from admin.html —
   this starts empty and is filled by loadProductsFromServer() below. */
let PRODUCTS = [];

/* Simple line-icon shown on the placeholder product photo */
const GARMENT_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M9 3l3 2 3-2 3 3-2 2v13H5V8L3 6l3-3z"/></svg>`;

/* ---------- state ---------- */
let cart = loadCart();
let activeFilter = "All";
let searchTerm = "";

let modalProductId = null;
let modalColor = null;
let modalSize = null;
let modalQty = 1;

/* ---------- helpers ---------- */
function fmt(n){ return `${CURRENCY} ${n.toLocaleString()}`; }
function loadCart(){
  try { return JSON.parse(localStorage.getItem("mohtashema_cart")) || []; }
  catch(e){ return []; }
}
function saveCart(){ localStorage.setItem("mohtashema_cart", JSON.stringify(cart)); }
function findProduct(id){ return PRODUCTS.find(p => p.id === id); }
function lineKey(id, size, color){ return `${id}__${size}__${color}`; }

/* Colours are stored as [{name, photo}], but tolerate old plain-string
   colour lists too, so nothing breaks on existing data. */
function colorName(c){ return typeof c === "string" ? c : c.name; }
function colorPhoto(c){ return typeof c === "string" ? "" : (c.photo || ""); }
function findColor(product, name){
  if (!product || !product.colors) return null;
  return product.colors.find(c => colorName(c) === name) || null;
}
function firstPhoto(product){
  if (!product || !product.colors) return "";
  const withPhoto = product.colors.find(c => colorPhoto(c));
  return withPhoto ? colorPhoto(withPhoto) : "";
}

let toastTimer = null;
function showToast(message){
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
}

async function loadProductsFromServer(){
  try {
    const res = await fetch("/api/products");
    PRODUCTS = await res.json();
  } catch (e){
    console.error("Could not load products from the server:", e);
    PRODUCTS = [];
  }
}

/* ---------- product grid ---------- */
function renderGrid(){
  const grid = document.getElementById("productGrid");
  const noResults = document.getElementById("noResults");
  const term = searchTerm.trim().toLowerCase();

  const items = PRODUCTS.filter(p => {
    const matchesFilter = activeFilter === "All" || p.category === activeFilter;
    const matchesSearch = !term || p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term);
    return matchesFilter && matchesSearch;
  });

  grid.innerHTML = items.map(p => {
    const photo = firstPhoto(p);
    return `
    <article class="product-card ${p.inStock === false ? "is-out" : ""}">
      <div class="product-photo ${photo ? "has-photo" : ""}" data-id="${p.id}" ${photo ? `style="background-image:url('${photo}')"` : ""}>
        ${GARMENT_ICON}
        ${p.inStock === false
          ? `<span class="out-badge">Out of Stock</span>`
          : `<button class="add-bag" data-id="${p.id}">Add to Bag</button>`}
      </div>
      <div class="product-open" data-id="${p.id}">
        <p class="product-cat">${p.category}</p>
        <h3 class="product-name">${p.name}</h3>
        <p class="product-price">${fmt(p.price)}</p>
      </div>
    </article>
  `;
  }).join("");

  noResults.hidden = items.length !== 0;

  grid.querySelectorAll(".add-bag").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const p = findProduct(btn.dataset.id);
      const defaultSize = p.sizes[Math.floor(p.sizes.length / 2)];
      addToCart(p.id, defaultSize, colorName(p.colors[0]), 1); // quick-add: default size, first colour
    });
  });
  grid.querySelectorAll(".product-photo, .product-open").forEach(el => {
    el.addEventListener("click", () => openProductModal(el.dataset.id));
  });
}

/* ---------- cart ---------- */
function addToCart(id, size, color, qty){
  const key = lineKey(id, size, color);
  const line = cart.find(l => lineKey(l.id, l.size, l.color) === key);
  if (line) line.qty += qty;
  else cart.push({ id, size, color, qty });
  saveCart();
  renderCart();
}

function changeQty(key, delta){
  const line = cart.find(l => lineKey(l.id, l.size, l.color) === key);
  if (!line) return;
  line.qty += delta;
  if (line.qty <= 0) cart = cart.filter(l => lineKey(l.id, l.size, l.color) !== key);
  saveCart();
  renderCart();
}

function removeFromCart(key){
  cart = cart.filter(l => lineKey(l.id, l.size, l.color) !== key);
  saveCart();
  renderCart();
}

function cartTotal(){
  return cart.reduce((sum, l) => {
    const p = findProduct(l.id);
    return p ? sum + p.price * l.qty : sum;
  }, 0);
}

function cartCount(){
  return cart.reduce((sum, l) => sum + l.qty, 0);
}

function renderCart(){
  const itemsEl = document.getElementById("cartItems");
  const emptyEl = document.getElementById("cartEmpty");
  const totalEl = document.getElementById("cartTotal");
  const countEl = document.getElementById("cartCount");

  emptyEl.hidden = cart.length !== 0;
  itemsEl.hidden = cart.length === 0;

  itemsEl.innerHTML = cart.map(l => {
    const p = findProduct(l.id);
    if (!p) return "";
    const key = lineKey(l.id, l.size, l.color);
    const photo = colorPhoto(findColor(p, l.color) || {});
    return `
      <div class="cart-item">
        <div class="cart-item-photo" ${photo ? `style="background-image:url('${photo}')"` : ""}></div>
        <div>
          <p class="cart-item-name">${p.name}</p>
          <p class="cart-item-cat">${l.color} · Size ${l.size}</p>
          <div class="qty-row">
            <button data-key="${key}" data-delta="-1">−</button>
            <span>${l.qty}</span>
            <button data-key="${key}" data-delta="1">+</button>
          </div>
        </div>
        <div>
          <p class="cart-item-price">${fmt(p.price * l.qty)}</p>
          <p class="remove-btn" data-key="${key}">Remove</p>
        </div>
      </div>
    `;
  }).join("");

  itemsEl.querySelectorAll(".qty-row button").forEach(btn => {
    btn.addEventListener("click", () => changeQty(btn.dataset.key, Number(btn.dataset.delta)));
  });
  itemsEl.querySelectorAll(".remove-btn").forEach(el => {
    el.addEventListener("click", () => removeFromCart(el.dataset.key));
  });

  totalEl.textContent = fmt(cartTotal());
  countEl.textContent = cartCount();
  countEl.setAttribute("data-empty", cartCount() === 0 ? "true" : "false");
}

function buildOrderMessage(){
  const lines = cart.map(l => {
    const p = findProduct(l.id);
    return p ? `• ${p.name} — ${l.color}, Size ${l.size} x${l.qty} — ${fmt(p.price * l.qty)}` : "";
  }).filter(Boolean);
  return (
    `Hello Mohtashema Designs, I'd like to order:\n\n` +
    lines.join("\n") +
    `\n\nTotal: ${fmt(cartTotal())}`
  );
}

/* Instagram DMs can't be pre-filled via URL like WhatsApp could, so we
   copy the order to the clipboard and open the DM — the customer just
   pastes it in. */
async function checkout(){
  if (cart.length === 0) return;
  const message = buildOrderMessage();
  try {
    await navigator.clipboard.writeText(message);
    showToast("Order copied — paste it into the Instagram chat.");
  } catch (e){
    showToast("Opening Instagram — please list your order in the chat.");
  }
  window.open(INSTAGRAM_DM_URL, "_blank", "noopener");
}

/* ---------- cart drawer open/close ---------- */
function openCart(){
  document.getElementById("cartDrawer").classList.add("open");
}
function closeCart(){
  document.getElementById("cartDrawer").classList.remove("open");
}

/* ---------- product modal ---------- */
function openProductModal(id){
  const p = findProduct(id);
  if (!p) return;
  modalProductId = id;
  modalColor = colorName(p.colors[0]);
  modalSize = p.sizes[Math.floor(p.sizes.length / 2)];
  modalQty = 1;
  renderModal();
  closeAllPanels();
  document.getElementById("productModal").classList.add("open");
  document.getElementById("overlay").classList.add("open");
}

function closeProductModal(){
  document.getElementById("productModal").classList.remove("open");
}

function renderModal(){
  const p = findProduct(modalProductId);
  if (!p) return;

  document.getElementById("modalCat").textContent = p.category;
  document.getElementById("modalName").textContent = p.name;
  document.getElementById("modalPrice").textContent = fmt(p.price);
  document.getElementById("modalColorName").textContent = modalColor;
  document.getElementById("modalQtyValue").textContent = modalQty;

  const selectedColorObj = findColor(p, modalColor);
  const selectedPhoto = colorPhoto(selectedColorObj || {});
  const modalPhotoEl = document.getElementById("modalPhoto");
  modalPhotoEl.classList.toggle("has-photo", !!selectedPhoto);
  modalPhotoEl.style.setProperty("--photo", selectedPhoto ? `url('${selectedPhoto}')` : "none");
  modalPhotoEl.style.setProperty("--tint", COLOR_HEX[modalColor] || "#c9b896");
  document.getElementById("modalPhotoIcon").innerHTML = GARMENT_ICON;

  const colorsEl = document.getElementById("modalColors");
  colorsEl.innerHTML = p.colors.map(c => {
    const name = colorName(c);
    const photo = colorPhoto(c);
    const bg = photo ? `url('${photo}')` : (COLOR_HEX[name] || "#ccc");
    return `<button class="swatch ${photo ? "has-photo" : ""} ${name === modalColor ? "active" : ""}" data-color="${name}" style="--swatch:${COLOR_HEX[name] || "#ccc"}; ${photo ? `background-image:${bg};` : ""}" aria-label="${name}"></button>`;
  }).join("");
  colorsEl.querySelectorAll(".swatch").forEach(btn => {
    btn.addEventListener("click", () => { modalColor = btn.dataset.color; renderModal(); });
  });

  const sizesEl = document.getElementById("modalSizes");
  sizesEl.innerHTML = p.sizes.map(s => `
    <button class="size-btn ${s === modalSize ? "active" : ""}" data-size="${s}">${s}</button>
  `).join("");
  sizesEl.querySelectorAll(".size-btn").forEach(btn => {
    btn.addEventListener("click", () => { modalSize = btn.dataset.size; renderModal(); });
  });

  const addBagBtn = document.getElementById("modalAddBag");
  const buyNowBtn = document.getElementById("modalBuyNow");
  const stockNote = document.getElementById("modalStockNote");
  const outOfStock = p.inStock === false;
  addBagBtn.disabled = outOfStock;
  buyNowBtn.disabled = outOfStock;
  buyNowBtn.textContent = outOfStock ? "Out of Stock" : "Buy Now";
  stockNote.hidden = !outOfStock;

  renderRelated(p);
}

function renderRelated(current){
  const sameCategory = PRODUCTS.filter(p => p.category === current.category && p.id !== current.id);
  const others = PRODUCTS.filter(p => p.category !== current.category && p.id !== current.id);
  const related = [...sameCategory, ...others].slice(0, 4);

  const grid = document.getElementById("relatedGrid");
  grid.innerHTML = related.map(p => {
    const photo = firstPhoto(p);
    return `
    <button class="related-card" data-id="${p.id}">
      <span class="related-photo ${photo ? "has-photo" : ""}" ${photo ? `style="background-image:url('${photo}')"` : ""}>${GARMENT_ICON}</span>
      <span class="related-name">${p.name}</span>
      <span class="related-price">${fmt(p.price)}</span>
    </button>
  `;
  }).join("");
  grid.querySelectorAll(".related-card").forEach(btn => {
    btn.addEventListener("click", () => openProductModal(btn.dataset.id));
  });
}

/* ---------- size chart ---------- */
function openSizeChart(){
  document.getElementById("sizeChartPop").classList.add("open");
}
function closeSizeChart(){
  document.getElementById("sizeChartPop").classList.remove("open");
}

/* ---------- nav dropdowns ---------- */
function closeAllPanels(){
  document.getElementById("contactPop").classList.remove("open");
  document.getElementById("megaMenu").classList.remove("open");
  document.getElementById("searchBar").classList.remove("open");
  closeSizeChart();
}

function closeEverything(){
  closeAllPanels();
  closeCart();
  closeProductModal();
  document.getElementById("overlay").classList.remove("open");
}

/* ---------- init ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("year").textContent = new Date().getFullYear();

  await loadProductsFromServer();
  renderGrid();
  renderCart();

  // sticky navbar shadow
  const navbar = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 8);
  });

  // category filter buttons (both strip + filter row)
  function setFilter(value){
    activeFilter = value;
    document.querySelectorAll(".filter-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.filter === value);
    });
    renderGrid();
    document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
  }
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => setFilter(btn.dataset.filter));
  });
  document.querySelectorAll(".cat-card").forEach(btn => {
    btn.addEventListener("click", () => setFilter(btn.dataset.filter));
  });

  // search
  const searchBar = document.getElementById("searchBar");
  const searchInput = document.getElementById("searchInput");
  document.getElementById("searchToggle").addEventListener("click", () => {
    const willOpen = !searchBar.classList.contains("open");
    closeEverything();
    if (willOpen){
      searchBar.classList.add("open");
      setTimeout(() => searchInput.focus(), 200);
    }
  });
  document.getElementById("searchClose").addEventListener("click", () => {
    searchBar.classList.remove("open");
    searchInput.value = "";
    searchTerm = "";
    renderGrid();
  });
  searchInput.addEventListener("input", (e) => {
    searchTerm = e.target.value;
    renderGrid();
  });

  // contact popover
  const contactPop = document.getElementById("contactPop");
  document.getElementById("contactToggle").addEventListener("click", () => {
    const willOpen = !contactPop.classList.contains("open");
    closeEverything();
    if (willOpen) contactPop.classList.add("open");
  });

  // mega menu
  const megaMenu = document.getElementById("megaMenu");
  document.getElementById("menuToggle").addEventListener("click", () => {
    const willOpen = !megaMenu.classList.contains("open");
    closeEverything();
    if (willOpen) megaMenu.classList.add("open");
  });
  megaMenu.querySelectorAll(".mega-link").forEach(a => a.addEventListener("click", closeEverything));

  // cart drawer
  document.getElementById("cartToggle").addEventListener("click", () => {
    closeEverything();
    openCart();
    document.getElementById("overlay").classList.add("open");
  });
  document.getElementById("cartClose").addEventListener("click", closeEverything);
  document.getElementById("checkoutBtn").addEventListener("click", checkout);

  // product modal
  document.getElementById("modalClose").addEventListener("click", closeEverything);
  document.getElementById("modalQtyMinus").addEventListener("click", () => {
    modalQty = Math.max(1, modalQty - 1);
    document.getElementById("modalQtyValue").textContent = modalQty;
  });
  document.getElementById("modalQtyPlus").addEventListener("click", () => {
    modalQty += 1;
    document.getElementById("modalQtyValue").textContent = modalQty;
  });
  document.getElementById("modalAddBag").addEventListener("click", () => {
    addToCart(modalProductId, modalSize, modalColor, modalQty);
    closeEverything();
    openCart();
    document.getElementById("overlay").classList.add("open");
  });
  document.getElementById("modalBuyNow").addEventListener("click", () => {
    addToCart(modalProductId, modalSize, modalColor, modalQty);
    checkout();
    closeEverything();
  });

  // size chart
  document.getElementById("sizeChartOpen").addEventListener("click", openSizeChart);
  document.getElementById("sizeChartClose").addEventListener("click", closeSizeChart);

  // overlay closes everything
  document.getElementById("overlay").addEventListener("click", closeEverything);

  // escape key closes everything
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeEverything();
  });
});
