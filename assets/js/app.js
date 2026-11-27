const DEFAULT_SETTINGS = {
  storeName: "فروشگاه من",
  description: "به فروشگاه ما خوش آمدید",
  heroEyebrow: "فروشگاه آنلاین",
  heroTitle: "به فروشگاه ما خوش آمدید",
  heroDescription: "محصولات فروشگاه را مشاهده کنید.",
  telegramUsername: "",
  currency: "تومان",
  priceIncreasePercent: 10,
  logo: "",
  banner: "",
  backgroundColor: "#f6f7f8",
  surfaceColor: "#ffffff",
  textColor: "#20262c",
  primaryColor: "#263746",
  accentColor: "#d6a85f"
};

const $ = (id) => document.getElementById(id);
let settings = { ...DEFAULT_SETTINGS };
let products = [];
let cart = JSON.parse(localStorage.getItem("store-cart") || "[]");
let selectedCategory = "همه";

const formatNumber = (value) => Number(value || 0).toLocaleString("fa-IR");
const formatPrice = (value) => `${formatNumber(value)} ${settings.currency || "تومان"}`;

// قیمت نهایی فروش؛ قیمت اصلی ذخیره‌شده در products.json تغییر نمی‌کند.
const sellingPrice = (product) => {
  const basePrice = Number(product.price || 0);
  const percent = Math.max(0, Number(settings.priceIncreasePercent) || 0);
  return Math.round(basePrice * (1 + percent / 100));
};

const safe = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));

async function loadJson(path, fallback) {
  try {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn(`Could not load ${path}`, error);
    return fallback;
  }
}

function applySettings() {
  const root = document.documentElement;
  root.style.setProperty("--color-background", settings.backgroundColor || DEFAULT_SETTINGS.backgroundColor);
  root.style.setProperty("--color-surface", settings.surfaceColor || DEFAULT_SETTINGS.surfaceColor);
  root.style.setProperty("--color-text", settings.textColor || DEFAULT_SETTINGS.textColor);
  root.style.setProperty("--color-primary", settings.primaryColor || DEFAULT_SETTINGS.primaryColor);
  root.style.setProperty("--color-accent", settings.accentColor || DEFAULT_SETTINGS.accentColor);

  $("store-name").textContent = settings.storeName || DEFAULT_SETTINGS.storeName;
  $("footer-name").textContent = settings.storeName || DEFAULT_SETTINGS.storeName;
  $("store-description").textContent = settings.description || "";
  $("hero-eyebrow").textContent = settings.heroEyebrow || "";
  $("hero-title").textContent = settings.heroTitle || "";
  $("hero-description").textContent = settings.heroDescription || "";
  document.title = settings.storeName || DEFAULT_SETTINGS.storeName;
  document.querySelector('meta[name="description"]').content = settings.description || "فروشگاه آنلاین";

  if (settings.logo) {
    $("store-logo").src = settings.logo;
    $("store-logo").hidden = false;
  } else {
    $("store-logo").hidden = true;
  }
  if (settings.banner) {
    $("hero-image").src = settings.banner;
    $("hero").hidden = false;
  } else {
    $("hero").hidden = true;
  }
}

function renderCategories() {
  const categories = ["همه", ...new Set(products.map(p => p.category).filter(Boolean))];
  $("categories").innerHTML = "";
  categories.forEach(category => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `category-button ${selectedCategory === category ? "active" : ""}`;
    button.textContent = category;
    button.addEventListener("click", () => {
      selectedCategory = category;
      renderCategories();
      renderProducts();
    });
    $("categories").appendChild(button);
  });
}

function renderProducts() {
  const query = $("search").value.trim().toLocaleLowerCase();
  const visible = products.filter(product => {
    const categoryMatch = selectedCategory === "همه" || product.category === selectedCategory;
    const text = [product.name, product.brand, product.category, product.description].join(" ").toLocaleLowerCase();
    return categoryMatch && text.includes(query) && product.available !== false;
  });

  $("products").innerHTML = "";
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = products.length
      ? "محصولی با این جستجو پیدا نشد."
      : "هنوز محصولی اضافه نشده است. محصولات را از پنل Pages CMS وارد کنید.";
    $("products").appendChild(empty);
    return;
  }

  visible.forEach(product => {
    const card = document.createElement("article");
    card.className = "product-card";
    const image = product.image
      ? `<img class="product-image" src="${safe(product.image)}" alt="${safe(product.name)}" loading="lazy">`
      : `<div class="image-placeholder">بدون تصویر</div>`;
    card.innerHTML = `${image}
      <div class="product-info">
        <h2>${safe(product.name)}</h2>
        <p class="product-meta">${safe([product.brand, product.category].filter(Boolean).join(" · "))}</p>
        ${product.description ? `<p class="product-description">${safe(product.description)}</p>` : ""}
        <div class="product-bottom">
          <span class="price">${formatPrice(sellingPrice(product))}</span>
          <button class="add-button" type="button">افزودن</button>
        </div>
      </div>`;
    card.querySelector(".add-button").addEventListener("click", () => addToCart(product.id));
    $("products").appendChild(card);
  });
}

function persistCart() {
  localStorage.setItem("store-cart", JSON.stringify(cart));
  renderCart();
}
function addToCart(id) {
  const existing = cart.find(item => String(item.id) === String(id));
  if (existing) existing.quantity += 1;
  else cart.push({ id, quantity: 1 });
  persistCart();
}
function changeQuantity(id, amount) {
  const item = cart.find(entry => String(entry.id) === String(id));
  if (!item) return;
  item.quantity += amount;
  cart = cart.filter(entry => entry.quantity > 0);
  persistCart();
}
function renderCart() {
  $("cart-count").textContent = formatNumber(cart.reduce((sum, item) => sum + item.quantity, 0));
  $("cart-items").innerHTML = "";
  let total = 0;
  cart.forEach(item => {
    const product = products.find(entry => String(entry.id) === String(item.id));
    if (!product) return;
    const price = sellingPrice(product);
    total += price * item.quantity;
    const line = document.createElement("div");
    line.className = "cart-line";
    line.innerHTML = `<span>${safe(product.name)}<br><small>${formatPrice(price)}</small></span>
      <span class="qty"><button type="button" aria-label="کم کردن">−</button>${formatNumber(item.quantity)}<button type="button" aria-label="زیاد کردن">+</button></span>`;
    const buttons = line.querySelectorAll("button");
    buttons[0].addEventListener("click", () => changeQuantity(item.id, -1));
    buttons[1].addEventListener("click", () => changeQuantity(item.id, 1));
    $("cart-items").appendChild(line);
  });
  $("cart-total").textContent = formatPrice(total);
}

$("search").addEventListener("input", renderProducts);
$("cart-open").addEventListener("click", () => { $("cart-panel").hidden = false; });
$("cart-close").addEventListener("click", () => { $("cart-panel").hidden = true; });
$("checkout").addEventListener("click", () => {
  if (!cart.length) { alert("سبد خرید خالی است."); return; }
  const username = String(settings.telegramUsername || "").replace(/^@/, "").trim();
  if (!username) { alert("ابتدا آیدی تلگرام فروشگاه را در Pages CMS وارد کنید."); return; }

  const lines = cart.map(item => {
    const product = products.find(entry => String(entry.id) === String(item.id));
    return product ? `• ${product.name} × ${item.quantity} — ${formatPrice(sellingPrice(product) * item.quantity)}` : "";
  }).filter(Boolean);
  const total = cart.reduce((sum, item) => {
    const product = products.find(entry => String(entry.id) === String(item.id));
    return sum + (product ? sellingPrice(product) * item.quantity : 0);
  }, 0);
  const message = `سلام، برای ثبت سفارش پیام می‌دهم:\n${lines.join("\n")}\nجمع کل: ${formatPrice(total)}`;
  window.open(`https://t.me/${encodeURIComponent(username)}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
});

async function init() {
  settings = { ...DEFAULT_SETTINGS, ...(await loadJson("data/site.json", {})) };
  products = await loadJson("data/products.json", []);
  if (!Array.isArray(products)) products = [];
  applySettings();
  renderCategories();
  renderProducts();
  renderCart();
}
init();
