const API_BASE_URL = "http://localhost:5000/api";
const AUTH_TOKEN_KEY = "mini_ecom_auth_token";

const loginSection = document.getElementById("login-section");
const productSection = document.getElementById("product-section");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const logoutButton = document.getElementById("logout-btn");

const productForm = document.getElementById("product-form");
const productIdInput = document.getElementById("product-id");
const productNameInput = document.getElementById("product-name");
const productPriceInput = document.getElementById("product-price");
const productStockInput = document.getElementById("product-stock");
const productDescriptionInput = document.getElementById("product-description");
const productList = document.getElementById("product-list");
const productMessage = document.getElementById("product-message");
const formTitle = document.getElementById("form-title");
const cancelButton = document.getElementById("cancel-btn");
const filterSearch = document.getElementById("filter-search");
const filterSort = document.getElementById("filter-sort");
const filterOrder = document.getElementById("filter-order");
const statCount = document.getElementById("stat-count");
const statUnits = document.getElementById("stat-units");
const statValue = document.getElementById("stat-value");

const LOW_STOCK_THRESHOLD = 5;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text == null ? "" : String(text);
  return div.innerHTML;
}

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function buildProductsPath() {
  const params = new URLSearchParams();
  const q = filterSearch.value.trim();
  if (q) {
    params.set("q", q);
  }
  params.set("sort", filterSort.value);
  params.set("order", filterOrder.value);
  return `/products?${params.toString()}`;
}

function updateStats(products) {
  const count = products.length;
  let units = 0;
  let value = 0;
  products.forEach((p) => {
    const stock = Number(p.stock) || 0;
    const price = Number(p.price) || 0;
    units += stock;
    value += stock * price;
  });
  statCount.textContent = String(count);
  statUnits.textContent = String(units);
  statValue.textContent = `$${value.toFixed(2)}`;
}

function getToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

function showLogin() {
  loginSection.classList.remove("hidden");
  productSection.classList.add("hidden");
}

function showProducts() {
  loginSection.classList.add("hidden");
  productSection.classList.remove("hidden");
}

function resetProductForm() {
  productForm.reset();
  productIdInput.value = "";
  productStockInput.value = "0";
  formTitle.textContent = "Add Product";
  cancelButton.classList.add("hidden");
}

async function apiRequest(path, options = {}) {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || "Something went wrong");
    error.status = response.status;
    throw error;
  }

  return data;
}

function createProductElement(product) {
  const item = document.createElement("div");
  item.className = "product-item";

  const stock = Number(product.stock) || 0;
  const price = Number(product.price) || 0;
  let stockBadge = "";
  if (stock === 0) {
    stockBadge = '<span class="badge badge-out" title="Reorder soon">Out of stock</span>';
  } else if (stock < LOW_STOCK_THRESHOLD) {
    stockBadge = '<span class="badge badge-low" title="Running low">Low stock</span>';
  }

  item.dataset.id = String(product.id);
  item.dataset.name = product.name || "";
  item.dataset.price = String(price);
  item.dataset.description = product.description || "";
  item.dataset.stock = String(stock);

  item.innerHTML = `
    <div>
      <h3>${escapeHtml(product.name)}${stockBadge}</h3>
      <p><strong>Category:</strong> ${escapeHtml(product.category)}</p>
      <p><strong>Price:</strong> $${price.toFixed(2)}</p>
      <p><strong>Stock:</strong> ${stock} units</p>
      <p><strong>Description:</strong> ${escapeHtml(product.description) || "-"}</p>
    </div>
    <div class="product-actions">
      <button type="button" data-action="edit" data-id="${product.id}">Edit</button>
      <button type="button" data-action="delete" data-id="${product.id}" class="secondary-btn">Delete</button>
    </div>
  `;

  return item;
}

async function loadProducts() {
  try {
    const products = await apiRequest(buildProductsPath());
    productList.innerHTML = "";
    updateStats(products);

    if (products.length === 0) {
      const hasFilter = filterSearch.value.trim().length > 0;
      productList.innerHTML = hasFilter
        ? "<p>No products match your search.</p>"
        : "<p>No products found. Add your first clothing product.</p>";
      return;
    }

    products.forEach((product) => {
      productList.appendChild(createProductElement(product));
    });
  } catch (error) {
    if (error.status === 401) {
      clearToken();
      showLogin();
    }
    productMessage.textContent = error.message;
  }
}

const debouncedLoadProducts = debounce(() => loadProducts(), 300);

filterSearch.addEventListener("input", () => {
  debouncedLoadProducts();
});

filterSort.addEventListener("change", () => {
  loadProducts();
});

filterOrder.addEventListener("change", () => {
  loadProducts();
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginMessage.textContent = "";

  const formData = new FormData(loginForm);
  const username = formData.get("username");
  const password = formData.get("password");

  try {
    const result = await apiRequest("/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
      headers: {},
    });
    setToken(result.token);
    loginForm.reset();
    showProducts();
    loadProducts();
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

logoutButton.addEventListener("click", () => {
  clearToken();
  resetProductForm();
  showLogin();
});

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  productMessage.textContent = "";

  const productId = productIdInput.value.trim();
  const stockRaw = productStockInput.value.trim();
  const stockNum = stockRaw === "" ? 0 : Number.parseInt(stockRaw, 10);
  const payload = {
    name: productNameInput.value.trim(),
    price: Number(productPriceInput.value),
    description: productDescriptionInput.value.trim(),
    stock: stockNum,
  };

  try {
    if (!payload.name || Number.isNaN(payload.price)) {
      throw new Error("Please provide valid product details");
    }
    if (!Number.isInteger(payload.stock) || payload.stock < 0) {
      throw new Error("Stock must be a whole number zero or greater");
    }

    if (productId) {
      await apiRequest(`/products/${productId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      productMessage.textContent = "Product updated successfully";
    } else {
      await apiRequest("/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      productMessage.textContent = "Product added successfully";
    }

    resetProductForm();
    loadProducts();
  } catch (error) {
    productMessage.textContent = error.message;
  }
});

cancelButton.addEventListener("click", () => {
  resetProductForm();
  productMessage.textContent = "";
});

productList.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const action = target.getAttribute("data-action");
  const id = target.getAttribute("data-id");
  if (!action || !id) {
    return;
  }

  if (action === "delete") {
    try {
      await apiRequest(`/products/${id}`, { method: "DELETE" });
      productMessage.textContent = "Product deleted successfully";
      if (productIdInput.value === id) {
        resetProductForm();
      }
      loadProducts();
    } catch (error) {
      productMessage.textContent = error.message;
    }
    return;
  }

  if (action === "edit") {
    const card = target.closest(".product-item");
    if (!card || !card.dataset) {
      return;
    }

    productIdInput.value = id;
    productNameInput.value = card.dataset.name || "";
    productPriceInput.value = card.dataset.price || "0";
    productStockInput.value = card.dataset.stock || "0";
    productDescriptionInput.value = card.dataset.description || "";
    formTitle.textContent = "Edit Product";
    cancelButton.classList.remove("hidden");
    productMessage.textContent = "";
  }
});

if (getToken()) {
  showProducts();
  loadProducts();
} else {
  showLogin();
}
