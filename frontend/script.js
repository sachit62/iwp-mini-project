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
const productDescriptionInput = document.getElementById("product-description");
const productList = document.getElementById("product-list");
const productMessage = document.getElementById("product-message");
const formTitle = document.getElementById("form-title");
const cancelButton = document.getElementById("cancel-btn");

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

  item.innerHTML = `
    <div>
      <h3>${product.name}</h3>
      <p><strong>Category:</strong> ${product.category}</p>
      <p><strong>Price:</strong> $${Number(product.price).toFixed(2)}</p>
      <p><strong>Description:</strong> ${product.description || "-"}</p>
    </div>
    <div class="product-actions">
      <button data-action="edit" data-id="${product.id}">Edit</button>
      <button data-action="delete" data-id="${product.id}" class="secondary-btn">Delete</button>
    </div>
  `;

  return item;
}

async function loadProducts() {
  try {
    const products = await apiRequest("/products");
    productList.innerHTML = "";

    if (products.length === 0) {
      productList.innerHTML = "<p>No products found. Add your first clothing product.</p>";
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
  const payload = {
    name: productNameInput.value.trim(),
    price: Number(productPriceInput.value),
    description: productDescriptionInput.value.trim(),
  };

  try {
    if (!payload.name || Number.isNaN(payload.price)) {
      throw new Error("Please provide valid product details");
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
    if (!card) {
      return;
    }

    const title = card.querySelector("h3")?.textContent || "";
    const priceText = card.querySelector("p:nth-of-type(2)")?.textContent || "";
    const descriptionText = card.querySelector("p:nth-of-type(3)")?.textContent || "";

    productIdInput.value = id;
    productNameInput.value = title;
    productPriceInput.value = (priceText.split("$")[1] || "0").trim();
    productDescriptionInput.value = descriptionText.replace("Description:", "").trim();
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
