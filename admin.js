const API_BASE_ADMIN = "http://localhost:5000/api";
const tokenAdmin = localStorage.getItem("token");
const userAdmin = JSON.parse(localStorage.getItem("user") || "null");
const ADMIN_WHATSAPP_NUMBER = "51932125232";

if (!tokenAdmin) {
  window.location.href = "login.html";
}

if (userAdmin?.role !== "admin") {
  window.location.href = "dashboard.html";
}

const logoutBtnAdmin = document.getElementById("logoutBtn");
if (logoutBtnAdmin) {
  logoutBtnAdmin.addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("cart");
    window.location.href = "login.html";
  });
}

const statUsers = document.getElementById("statUsers");
const statProducts = document.getElementById("statProducts");
const statOrders = document.getElementById("statOrders");
const statSales = document.getElementById("statSales");

const productForm = document.getElementById("productForm");
const productId = document.getElementById("productId");
const productName = document.getElementById("productName");
const productPrice = document.getElementById("productPrice");
const productCategory = document.getElementById("productCategory");
const productStatus = document.getElementById("productStatus");
const productDescription = document.getElementById("productDescription");
const productConditions = document.getElementById("productConditions");
const productInfo = document.getElementById("productInfo");
const productDetail = document.getElementById("productDetail");
const productWhatsappText = document.getElementById("productWhatsappText");
const productImage = document.getElementById("productImage");
const resetProductBtn = document.getElementById("resetProductBtn");
const productFormMessage = document.getElementById("productFormMessage");

const adminProductsContainer = document.getElementById("adminProductsContainer");
const adminProductsCountText = document.getElementById("adminProductsCountText");
const adminProductSearch = document.getElementById("adminProductSearch");

const categoryFilters = document.getElementById("categoryFilters");
const statusFilters = document.getElementById("statusFilters");

let allProducts = [];
let currentCategoryFilter = "all";
let currentStatusFilter = "all";
let currentSearchText = "";

function showToast(message, type = "success") {
  const toast = document.getElementById("adminToast");
  if (!toast) return;

  toast.textContent = message;
  toast.className = `admin-toast show ${type}`;

  clearTimeout(window.__adminToastTimer);
  window.__adminToastTimer = setTimeout(() => {
    toast.className = "admin-toast";
  }, 2600);
}

function showAdminMessage(message, type = "success") {
  if (!productFormMessage) return;
  productFormMessage.textContent = message;
  productFormMessage.className = `admin-form-message ${type}`;
}

function clearProductForm() {
  if (!productId) return;

  productId.value = "";
  productName.value = "";
  productPrice.value = "";
  productCategory.value = "";
  productStatus.value = "activo";
  productDescription.value = "";
  productConditions.value = "";
  productInfo.value = "";
  productDetail.value = "";
  productWhatsappText.value = "";
  productImage.value = "";
  showAdminMessage("");
}

async function fetchStats() {
  const res = await fetch(`${API_BASE_ADMIN}/admin/stats`, {
    headers: { Authorization: `Bearer ${tokenAdmin}` }
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Error al obtener estadísticas");
  return data;
}

async function fetchProducts() {
  const res = await fetch(`${API_BASE_ADMIN}/products`, {
    headers: { Authorization: `Bearer ${tokenAdmin}` }
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Error al obtener productos");
  return Array.isArray(data.products) ? data.products : [];
}

function renderStatsCards(stats) {
  if (statUsers) statUsers.textContent = stats.totalUsers || 0;
  if (statProducts) statProducts.textContent = stats.totalProducts || 0;
  if (statOrders) statOrders.textContent = stats.totalOrders || 0;
  if (statSales) statSales.textContent = `S/ ${Number(stats.totalSales || 0).toFixed(2)}`;
}

function renderProducts(products) {
  if (!adminProductsContainer) return;

  const list = Array.isArray(products) ? products : [];

  if (adminProductsCountText) {
    adminProductsCountText.textContent = `${list.length} producto(s) encontrados`;
  }

  if (!list.length) {
    adminProductsContainer.innerHTML = "<p>No hay productos registrados.</p>";
    return;
  }

  adminProductsContainer.innerHTML = list
    .map((product) => {
      return `
        <article class="admin-product-card">
          <div class="admin-product-top">
            ${
              product.imagen
                ? `<img src="${product.imagen}" alt="${product.nombre}" class="admin-product-image">`
                : `<div class="admin-product-image admin-product-placeholder">${String(product.nombre || "P").charAt(0)}</div>`
            }

            <div class="admin-product-meta">
              <span class="admin-product-category">${product.categoria || "General"}</span>
              <span class="admin-product-state ${
                product.estado === "activo" ? "is-active" : "is-inactive"
              }">
                ${product.estado}
              </span>
            </div>
          </div>

          <h3>${product.nombre}</h3>
          <p>${product.descripcion || "Sin descripción"}</p>
          <strong>S/ ${Number(product.precio).toFixed(2)}</strong>

          <div class="admin-product-actions">
            <button onclick='fillProductForm(${JSON.stringify(product)})'>Editar</button>
            <button class="btn-outline-light" onclick="toggleProductStatus(${product.id})">
              ${product.estado === "activo" ? "Desactivar" : "Activar"}
            </button>
            <button class="danger-btn" onclick="deleteProduct(${product.id})">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function applyProductFilters() {
  let filtered = [...allProducts];

  if (currentCategoryFilter !== "all") {
    filtered = filtered.filter((product) => product.categoria === currentCategoryFilter);
  }

  if (currentStatusFilter !== "all") {
    filtered = filtered.filter((product) => product.estado === currentStatusFilter);
  }

  if (currentSearchText) {
    filtered = filtered.filter((product) => {
      return (
        String(product.nombre || "").toLowerCase().includes(currentSearchText) ||
        String(product.descripcion || "").toLowerCase().includes(currentSearchText) ||
        String(product.categoria || "").toLowerCase().includes(currentSearchText)
      );
    });
  }

  renderProducts(filtered);
}

window.fillProductForm = function (product) {
  if (!productId) return;

  productId.value = product.id || "";
  productName.value = product.nombre || "";
  productPrice.value = product.precio || "";
  productCategory.value = product.categoria || "";
  productStatus.value = product.estado || "activo";
  productDescription.value = product.descripcion || "";
  productConditions.value = product.condiciones || "";
  productInfo.value = product.info || "";
  productDetail.value = product.detalle || "";
  productWhatsappText.value = product.whatsapp_text || "";
  showAdminMessage("Editando producto seleccionado");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.toggleProductStatus = async function (id) {
  try {
    const res = await fetch(`${API_BASE_ADMIN}/products/${id}/toggle-status`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${tokenAdmin}`
      }
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "No se pudo cambiar estado del producto");

    showToast(data.message || "Estado actualizado");
    await loadProductsOnly();
  } catch (error) {
    console.error(error);
    showToast(error.message || "Error actualizando estado", "error");
  }
};

window.deleteProduct = async function (id) {
  const confirmar = window.confirm("¿Seguro que deseas eliminar este producto?");
  if (!confirmar) return;

  try {
    const res = await fetch(`${API_BASE_ADMIN}/products/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${tokenAdmin}`
      }
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "No se pudo eliminar producto");

    showToast(data.message || "Producto eliminado");
    await loadProductsOnly();
  } catch (error) {
    console.error(error);
    showToast(error.message || "Error eliminando producto", "error");
  }
};

if (productForm) {
  productForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("nombre", productName.value.trim());
    formData.append("precio", productPrice.value);
    formData.append("categoria", productCategory.value);
    formData.append("estado", productStatus.value);
    formData.append("descripcion", productDescription.value.trim());
    formData.append("condiciones", productConditions.value.trim());
    formData.append("info", productInfo.value.trim());
    formData.append("detalle", productDetail.value.trim());
    formData.append("whatsapp_text", productWhatsappText.value.trim());

    if (productImage?.files?.length) {
      formData.append("imagen", productImage.files[0]);
    }

    const isEdit = Boolean(productId.value);
    const url = isEdit
      ? `${API_BASE_ADMIN}/products/${productId.value}`
      : `${API_BASE_ADMIN}/products`;

    const method = isEdit ? "PUT" : "POST";

    try {
      showAdminMessage(isEdit ? "Actualizando producto..." : "Creando producto...");

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${tokenAdmin}`
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "No se pudo guardar producto");

      await loadProductsOnly();
      clearProductForm();
      showAdminMessage(data.message || "Producto guardado correctamente");
      showToast(data.message || "Producto guardado correctamente");
    } catch (error) {
      console.error(error);
      showAdminMessage(error.message || "Error guardando producto", "error");
      showToast(error.message || "Error guardando producto", "error");
    }
  });
}

if (resetProductBtn) {
  resetProductBtn.addEventListener("click", clearProductForm);
}

if (adminProductSearch) {
  adminProductSearch.addEventListener("input", () => {
    currentSearchText = adminProductSearch.value.trim().toLowerCase();
    applyProductFilters();
  });
}

if (categoryFilters) {
  categoryFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".admin-filter-btn");
    if (!btn) return;

    currentCategoryFilter = btn.dataset.filter || "all";
    categoryFilters.querySelectorAll(".admin-filter-btn").forEach((button) => {
      button.classList.remove("active");
    });

    btn.classList.add("active");
    applyProductFilters();
  });
}

if (statusFilters) {
  statusFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".admin-filter-btn");
    if (!btn) return;

    currentStatusFilter = btn.dataset.status || "all";
    statusFilters.querySelectorAll(".admin-filter-btn").forEach((button) => {
      button.classList.remove("active");
    });

    btn.classList.add("active");
    applyProductFilters();
  });
}

async function loadProductsOnly() {
  allProducts = await fetchProducts();
  applyProductFilters();
}

async function loadAdminPageStatsOnly() {
  if (!statUsers && !statProducts && !statOrders && !statSales) return;

  try {
    const stats = await fetchStats();
    renderStatsCards(stats);
  } catch (error) {
    console.error("Error cargando estadísticas:", error);
    showToast("Error cargando estadísticas", "error");
  }
}

async function initAdminModule() {
  try {
    await loadAdminPageStatsOnly();

    if (productForm || adminProductsContainer) {
      await loadProductsOnly();
    }
  } catch (error) {
    console.error("Error iniciando módulo admin:", error);
    showToast("Error cargando módulo admin", "error");
  }
}

initAdminModule();