/************************************
 CONFIGURACIÓN GENERAL
*************************************/
const API_BASE = "http://localhost:5000/api";
const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user") || "null");
const WHATSAPP_NUMBER = "51932125232";

/************************************
 TUS MEDIOS DE PAGO - EDITA AQUÍ
*************************************/
const PAYMENT_CONFIG = {
  titular: "Jefferson Gutierrez Gonzales",
  yapeNumero: "977 160 277",
  plinNumero: "977 160277",
  bancoNombre: "Banco de Crédito del Perú (BCP)",
  bcpCuenta: "19309270351090",
  bcpCci: "00219310927035109015",
  lemoCash: "$jgutierrezgonzales18",
  qr: "./img/qr-yape.png"
};

/************************************
 PROTECCIÓN DE PÁGINAS
*************************************/
const currentPage = window.location.pathname.split("/").pop();

const protectedPages = [
  "dashboard.html",
  "catalogo.html",
  "pedidos.html",
  "admin.html",
  "carrito.html",
  "renovacion.html",
  "renovacion-admin.html",
  "crear-editar-productos.html"
];

if (protectedPages.includes(currentPage) && !token) {
  window.location.href = "login.html";
}

if (currentPage === "crear-editar-productos.html" && user?.role !== "admin") {
  window.location.href = "dashboard.html";
}

/************************************
 VISIBILIDAD ADMIN
*************************************/
const adminLink = document.getElementById("adminLink");
if (adminLink && user?.role === "admin") {
  adminLink.style.display = "inline-block";
}

const productAdminLink = document.getElementById("productAdminLink");
if (productAdminLink && user?.role === "admin") {
  productAdminLink.style.display = "inline-block";
}

/************************************
 LOGOUT
*************************************/
document.getElementById("logoutBtn")?.addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("cart");
  window.location.href = "login.html";
});

/************************************
 UTILIDADES
*************************************/
function getStatusClass(status) {
  if (status === "pendiente") return "status-pendiente";
  if (status === "pagado") return "status-pagado";
  if (status === "entregado") return "status-entregado";
  if (status === "cancelado") return "status-cancelado";
  return "status-pendiente";
}

function getCart() {
  return JSON.parse(localStorage.getItem("cart") || "[]");
}

function saveCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartBadge();
}

function updateCartBadge() {
  const count = getCart().reduce((acc, item) => acc + (item.quantity || 1), 0);
  document.querySelectorAll("#cartCount").forEach((el) => {
    el.textContent = count;
  });
}

function showToast(message, type = "success") {
  const toast = document.getElementById("customToast");
  if (!toast) return;

  toast.textContent = message;
  toast.className = `custom-toast show ${type}`;

  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.className = "custom-toast";
  }, 2500);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isImageFile(url) {
  if (!url) return false;
  return /\.(jpg|jpeg|png|webp|gif)$/i.test(url);
}

function isPdfFile(url) {
  if (!url) return false;
  return /\.pdf$/i.test(url);
}

updateCartBadge();

/************************************
 CATÁLOGO
*************************************/
const productsContainer = document.getElementById("productsContainer");

if (productsContainer) {
  const searchInput = document.getElementById("catalogSearch");
  const countText = document.getElementById("catalogCountText");
  const categoryFilters = document.getElementById("catalogCategoryFilters");

  let allCatalogProducts = [];
  let currentCategory = "all";
  let currentSearch = "";

  const normalizeText = (value) =>
    String(value || "")
      .trim()
      .toLowerCase();

  const prettifyCategory = (value) => {
    const map = {
      streaming: "Streaming",
      anime: "Anime",
      musica: "Música",
      utilidades: "Utilidades",
      otros: "Otros",
      apps: "Apps"
    };
    return map[normalizeText(value)] || (value ? String(value) : "Premium");
  };

  const renderCategoryFilters = (products) => {
    if (!categoryFilters) return;

    const uniqueCategories = [...new Set(products.map((p) => normalizeText(p.categoria)).filter(Boolean))];

    categoryFilters.innerHTML = `
      <button type="button" class="catalog-category-btn ${currentCategory === "all" ? "active" : ""}" data-category="all">
        Todos
      </button>
      ${uniqueCategories
        .map(
          (cat) => `
            <button
              type="button"
              class="catalog-category-btn ${currentCategory === cat ? "active" : ""}"
              data-category="${cat}"
            >
              ${prettifyCategory(cat)}
            </button>
          `
        )
        .join("")}
    `;
  };

  const renderProducts = (list) => {
    if (countText) {
      countText.textContent = `${list.length} servicio(s) disponibles`;
    }

    if (!list.length) {
      productsContainer.innerHTML = "<p>No hay productos disponibles.</p>";
      return;
    }

    productsContainer.innerHTML = list
      .map(
        (product) => `
          <div class="catalog-card-pro">
            <div class="catalog-card-top">
              ${
                product.imagen
                  ? `<img src="${product.imagen}" alt="${escapeHtml(product.nombre)}" style="width:100%;height:100%;object-fit:cover;">`
                  : `<div class="catalog-card-logo">${escapeHtml(product.nombre)}</div>`
              }
            </div>

            <div class="catalog-card-category">${prettifyCategory(product.categoria)}</div>
            <h3 class="catalog-card-title">${escapeHtml(product.nombre)}</h3>
            <p class="catalog-card-desc">${escapeHtml(product.descripcion || "Servicio digital disponible.")}</p>

            <div class="catalog-card-footer">
              <div>
                <div class="catalog-price-label">Precio premium</div>
                <div class="catalog-price-pro">S/ ${Number(product.precio).toFixed(2)}</div>
              </div>
            </div>

            <div class="catalog-card-actions">
              <button
                class="btn-add-pro"
                onclick='addToCart(${JSON.stringify({
                  id: product.id,
                  nombre: product.nombre,
                  descripcion: product.descripcion || "",
                  precio: Number(product.precio),
                  categoria: product.categoria || "",
                  imagen: product.imagen || "",
                  whatsapp_text: product.whatsapp_text || ""
                })})'
              >
                Agregar
              </button>

              <button class="btn-buy-pro" onclick="buyNow(${product.id})">
                Comprar
              </button>

              <button
                class="btn-whatsapp"
                onclick='contactWhatsAppProduct(${JSON.stringify({
                  id: product.id,
                  nombre: product.nombre,
                  whatsapp_text: product.whatsapp_text || ""
                })})'
              >
                WhatsApp
              </button>

              <button
                class="btn-outline-light"
                onclick='openProductModal(${JSON.stringify({
                  nombre: product.nombre || "",
                  condiciones: product.condiciones || "",
                  info: product.info || "",
                  detalle: product.detalle || ""
                })})'
              >
                Ver detalles
              </button>
            </div>
          </div>
        `
      )
      .join("");
  };

  const applyCatalogFilters = () => {
    const filtered = allCatalogProducts.filter((product) => {
      const productCategory = normalizeText(product.categoria);
      const matchesCategory = currentCategory === "all" || productCategory === currentCategory;

      const matchesSearch =
        normalizeText(product.nombre).includes(currentSearch) ||
        normalizeText(product.categoria).includes(currentSearch) ||
        normalizeText(product.descripcion).includes(currentSearch);

      return matchesCategory && matchesSearch;
    });

    renderProducts(filtered);
  };

  fetch(`${API_BASE}/products/catalog`)
    .then((r) => r.json())
    .then((data) => {
      allCatalogProducts = Array.isArray(data.products) ? data.products : [];
      renderCategoryFilters(allCatalogProducts);
      applyCatalogFilters();

      searchInput?.addEventListener("input", (e) => {
        currentSearch = normalizeText(e.target.value);
        applyCatalogFilters();
      });

      categoryFilters?.addEventListener("click", (e) => {
        const btn = e.target.closest(".catalog-category-btn");
        if (!btn) return;

        currentCategory = btn.dataset.category || "all";
        renderCategoryFilters(allCatalogProducts);
        applyCatalogFilters();
      });
    })
    .catch((error) => {
      console.error("Error cargando catálogo:", error);
      if (countText) countText.textContent = "0 servicio(s) disponibles";
      productsContainer.innerHTML = "<p>Error cargando productos.</p>";
    });
}

/************************************
 CARRITO
*************************************/
function addToCart(product) {
  const cart = getCart();
  const found = cart.find((i) => i.id === product.id);

  if (found) {
    found.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      nombre: product.nombre,
      descripcion: product.descripcion || "",
      precio: Number(product.precio),
      categoria: product.categoria || "",
      imagen: product.imagen || "",
      whatsapp_text: product.whatsapp_text || "",
      quantity: 1
    });
  }

  saveCart(cart);
  showToast(`${product.nombre} agregado al carrito`);
}

window.addToCart = addToCart;

window.contactWhatsAppProduct = function (product) {
  const text =
    product.whatsapp_text ||
    `Hola, quiero información sobre ${product.nombre}. ¿Me ayudas por favor?`;

  window.open(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
    "_blank"
  );
};

window.buyNow = async function (productId) {
  try {
    const res = await fetch(`${API_BASE}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ product_id: productId })
    });

    const data = await res.json();

    if (!res.ok) {
      showToast(data.message || "No se pudo generar el pedido", "error");
      return;
    }

    showToast("Pedido generado correctamente");
    setTimeout(() => {
      window.location.href = "pedidos.html";
    }, 700);
  } catch (error) {
    console.error("Error buyNow:", error);
    showToast("No se pudo generar el pedido", "error");
  }
};

const cartContainer = document.getElementById("cartContainer");
const cartTotal = document.getElementById("cartTotal");
const cartItemsCount = document.getElementById("cartItemsCount");
const cartItemsText = document.getElementById("cartItemsText");
const clearCartBtn = document.getElementById("clearCartBtn");
const checkoutBtn = document.getElementById("checkoutBtn");

function renderCart() {
  if (!cartContainer) return;

  const cart = getCart();
  const totalItems = cart.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const totalPrice = cart.reduce(
    (acc, item) => acc + Number(item.precio) * (item.quantity || 1),
    0
  );

  if (cartItemsCount) cartItemsCount.textContent = totalItems;
  if (cartItemsText) cartItemsText.textContent = `${totalItems} producto(s) en tu carrito`;
  if (cartTotal) cartTotal.textContent = `S/ ${totalPrice.toFixed(2)}`;

  if (!cart.length) {
    cartContainer.innerHTML = `
      <div class="cart-empty-state">
        <div class="cart-empty-icon">🛒</div>
        <h3>Tu carrito está vacío</h3>
        <p>Explora el catálogo y agrega tus plataformas favoritas.</p>
        <button onclick="window.location.href='catalogo.html'" class="btn-glow">
          Ir al catálogo
        </button>
      </div>
    `;
    return;
  }

  cartContainer.innerHTML = cart
    .map((item) => {
      const subtotal = Number(item.precio) * (item.quantity || 1);

      return `
        <div class="cart-card-pro">
          <div class="cart-card-left">
            ${
              item.imagen
                ? `<img class="cart-card-image" src="${item.imagen}" alt="${escapeHtml(item.nombre)}">`
                : `<div class="cart-card-placeholder">${escapeHtml(String(item.nombre || "P").charAt(0))}</div>`
            }

            <div class="cart-card-info">
              <div class="cart-card-category">${escapeHtml(item.categoria || "Premium")}</div>
              <h3>${escapeHtml(item.nombre)}</h3>
              <p>${escapeHtml(item.descripcion || "Servicio digital premium disponible.")}</p>

              <div class="cart-card-meta">
                <span>Precio unitario: <strong>S/ ${Number(item.precio).toFixed(2)}</strong></span>
                <span>Subtotal: <strong>S/ ${subtotal.toFixed(2)}</strong></span>
              </div>
            </div>
          </div>

          <div class="cart-card-right">
            <div class="cart-qty-box">
              <span class="qty-label">Cantidad</span>
              <div class="qty-controls">
                <button class="qty-btn" onclick="decreaseCartItem(${item.id})">-</button>
                <span class="qty-value">${item.quantity}</span>
                <button class="qty-btn" onclick="increaseCartItem(${item.id})">+</button>
              </div>
            </div>

            <button class="btn-delete-cart" onclick="removeCartItem(${item.id})">
              Eliminar
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

window.increaseCartItem = function (id) {
  const cart = getCart();
  const item = cart.find((i) => i.id === id);
  if (item) item.quantity += 1;
  saveCart(cart);
  renderCart();
};

window.decreaseCartItem = function (id) {
  const cart = getCart();
  const item = cart.find((i) => i.id === id);

  if (item) {
    item.quantity -= 1;
    if (item.quantity <= 0) {
      const index = cart.findIndex((i) => i.id === id);
      cart.splice(index, 1);
    }
  }

  saveCart(cart);
  renderCart();
};

window.removeCartItem = function (id) {
  const cart = getCart().filter((i) => i.id !== id);
  saveCart(cart);
  renderCart();
  showToast("Producto eliminado del carrito");
};

if (clearCartBtn) {
  clearCartBtn.addEventListener("click", () => {
    localStorage.removeItem("cart");
    updateCartBadge();
    renderCart();
    showToast("Carrito vaciado");
  });
}

if (checkoutBtn) {
  checkoutBtn.addEventListener("click", async () => {
    const cart = getCart();

    if (!cart.length) {
      showToast("Tu carrito está vacío", "error");
      return;
    }

    try {
      for (const item of cart) {
        for (let i = 0; i < (item.quantity || 1); i += 1) {
          const res = await fetch(`${API_BASE}/orders`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ product_id: item.id })
          });

          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.message || `No se pudo generar pedido para ${item.nombre}`);
          }
        }
      }

      localStorage.removeItem("cart");
      updateCartBadge();
      renderCart();
      showToast("Pedidos generados correctamente");
      setTimeout(() => {
        window.location.href = "pedidos.html";
      }, 900);
    } catch (error) {
      console.error("Error checkout:", error);
      showToast(error.message || "No se pudo completar la compra", "error");
    }
  });
}

renderCart();

/************************************
 PEDIDOS CLIENTE
*************************************/
const myOrdersContainer = document.getElementById("myOrdersContainer");
const ordersCountText = document.getElementById("ordersCountText");

window.uploadPaymentProof = async function (orderId) {
  const fileInput = document.getElementById(`proofFile-${orderId}`);
  const codeInput = document.getElementById(`codeInput-${orderId}`);
  const methodInput = document.getElementById(`methodInput-${orderId}`);

  if (!fileInput || !fileInput.files.length) {
    showToast("Selecciona un comprobante", "error");
    return;
  }

  const formData = new FormData();
  formData.append("comprobante", fileInput.files[0]);
  formData.append("codigo_operacion", codeInput?.value || "");
  formData.append("metodo_pago", methodInput?.value || "Yape");

  try {
    const res = await fetch(`${API_BASE}/orders/${orderId}/upload-payment`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const data = await res.json();

    if (!res.ok) {
      showToast(data.message || "No se pudo subir comprobante", "error");
      return;
    }

    showToast("Comprobante enviado correctamente");
    setTimeout(() => window.location.reload(), 700);
  } catch (error) {
    console.error("Error uploadPaymentProof:", error);
    showToast("No se pudo subir comprobante", "error");
  }
};

function renderOrders(orders) {
  if (!myOrdersContainer) return;

  const list = Array.isArray(orders) ? orders : [];

  if (ordersCountText) {
    ordersCountText.textContent = `${list.length} pedido(s) encontrados`;
  }

  if (!list.length) {
    myOrdersContainer.innerHTML = `
      <div class="orders-empty-state">
        <div class="orders-empty-icon">📦</div>
        <h3>No tienes pedidos todavía</h3>
        <p>Genera tu primera compra desde el catálogo premium.</p>
        <button class="btn-glow" onclick="window.location.href='catalogo.html'">
          Ir al catálogo
        </button>
      </div>
    `;
    return;
  }

  myOrdersContainer.innerHTML = list
    .map((order) => {
      const estado = String(order.estado || "").toLowerCase();
      const pago = String(order.payment_status || "").toLowerCase();
      const producto = escapeHtml(order.producto_nombre || "Producto premium");
      const observacion = escapeHtml(order.observacion_admin || "");
      const statusClass = getStatusClass(estado);

      const puedeSubirComprobante =
        estado !== "cancelado" &&
        pago !== "rechazado" &&
        pago !== "pagado" &&
        !order.comprobante;

      let mensajeBloqueo = "";

      if (estado === "cancelado") {
        mensajeBloqueo = "Este pedido fue cancelado por el administrador. Ya no puedes subir comprobante.";
      } else if (pago === "rechazado") {
        mensajeBloqueo = "Este pedido fue rechazado por el administrador. Ya no puedes volver a enviar comprobante.";
      } else if (pago === "pagado") {
        mensajeBloqueo = "Este pedido ya fue marcado como pagado.";
      } else if (order.comprobante) {
        mensajeBloqueo = "Ya enviaste un comprobante para este pedido.";
      } else {
        mensajeBloqueo = "No disponible.";
      }

      return `
        <article class="order-card-pro">
          <div class="order-card-header">
            <div>
              <div class="order-card-badge">Pedido #${order.id}</div>
              <h3>${producto}</h3>
              <p class="order-card-email">${escapeHtml(order.cliente_email || "")}</p>
            </div>

            <div class="order-card-status">
              <span class="pedido-status ${statusClass}">
                ${escapeHtml(order.estado || "pendiente")}
              </span>
            </div>
          </div>

          <div class="order-card-grid">
            <div class="order-info-box">
              <span>Precio</span>
              <strong>S/ ${Number(order.precio || 0).toFixed(2)}</strong>
            </div>

            <div class="order-info-box">
              <span>Método</span>
              <strong>${escapeHtml(order.metodo_pago || "-")}</strong>
            </div>

            <div class="order-info-box">
              <span>Pago</span>
              <strong>${escapeHtml(order.payment_status || "-")}</strong>
            </div>

            <div class="order-info-box">
              <span>Código operación</span>
              <strong>${escapeHtml(order.codigo_operacion || "-")}</strong>
            </div>

            <div class="order-info-box">
              <span>Inicio</span>
              <strong>${order.fecha_inicio ? new Date(order.fecha_inicio).toLocaleDateString("es-PE") : "-"}</strong>
            </div>

            <div class="order-info-box">
              <span>Fin</span>
              <strong>${order.fecha_fin ? new Date(order.fecha_fin).toLocaleDateString("es-PE") : "-"}</strong>
            </div>
          </div>

          ${
            observacion
              ? `
                <div class="order-admin-note">
                  <strong>Observación admin:</strong>
                  <p>${observacion}</p>
                </div>
              `
              : ""
          }

          <div class="payment-box">
            <h4>Datos de pago</h4>

            <div class="payment-grid">
              <div class="payment-item">
                <span class="payment-label">Titular</span>
                <span class="payment-value">${escapeHtml(PAYMENT_CONFIG.titular)}</span>
              </div>

              <div class="payment-item">
                <span class="payment-label">Métodos disponibles</span>
                <span class="payment-value">Yape / Plin / BCP Cuenta / BCP CCI / Lemo Cash / Dale</span>
              </div>

              <div class="payment-item">
                <span class="payment-label">Yape</span>
                <span class="payment-value">${escapeHtml(PAYMENT_CONFIG.yapeNumero)}</span>
              </div>

              <div class="payment-item">
                <span class="payment-label">Plin</span>
                <span class="payment-value">${escapeHtml(PAYMENT_CONFIG.plinNumero)}</span>
              </div>

              <div class="payment-item">
                <span class="payment-label">BCP Cuenta</span>
                <span class="payment-value">${escapeHtml(PAYMENT_CONFIG.bcpCuenta)}</span>
              </div>

              <div class="payment-item">
                <span class="payment-label">BCP CCI</span>
                <span class="payment-value">${escapeHtml(PAYMENT_CONFIG.bcpCci)}</span>
              </div>

              <div class="payment-item">
                <span class="payment-label">Lemo Cash / Dale</span>
                <span class="payment-value">${escapeHtml(PAYMENT_CONFIG.lemoCash)}</span>
              </div>

              <div class="payment-item">
                <span class="payment-label">Banco</span>
                <span class="payment-value">${escapeHtml(PAYMENT_CONFIG.bancoNombre)}</span>
              </div>
            </div>

            <div class="qr-box">
              <img src="${escapeHtml(PAYMENT_CONFIG.qr)}" alt="QR Yape">
            </div>

            <p class="payment-note">
              Puedes pagar por Yape, Plin, BCP Cuenta, BCP CCI, Lemo Cash o Dale. Luego sube tu comprobante.
            </p>
          </div>

          ${
            puedeSubirComprobante
              ? `
                <div class="payment-upload-pro">
                  <h4>Subir comprobante</h4>

                  <div class="payment-upload-grid">
                    <div class="payment-upload-field full">
                      <label>Archivo</label>
                      <input type="file" id="proofFile-${order.id}" accept=".jpg,.jpeg,.png,.webp,.pdf">
                    </div>

                    <div class="payment-upload-field">
                      <label>Código de operación</label>
                      <input type="text" id="codeInput-${order.id}" placeholder="Ej. 123456789">
                    </div>

                    <div class="payment-upload-field">
                      <label>Método de pago</label>
                      <select id="methodInput-${order.id}">
                        <option value="Yape">Yape</option>
                        <option value="Plin">Plin</option>
                        <option value="BCP Cuenta">BCP Cuenta</option>
                        <option value="BCP CCI">BCP CCI</option>
                        <option value="Lemo Cash">Lemo Cash</option>
                        <option value="Dale">Dale</option>
                        <option value="Transferencia">Transferencia</option>
                        <option value="Depósito">Depósito</option>
                      </select>
                    </div>
                  </div>

                  <button class="btn-upload-proof" onclick="uploadPaymentProof(${order.id})">
                    Enviar comprobante
                  </button>
                </div>
              `
              : `
                <div class="payment-upload-pro disabled-proof-box">
                  <h4>Comprobante</h4>
                  <p>${escapeHtml(mensajeBloqueo)}</p>
                </div>
              `
          }

          <div class="order-card-actions">
            <button
              class="btn-whatsapp"
              onclick="window.open('https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                `Hola, necesito ayuda con mi pedido #${order.id} - ${order.producto_nombre || ""}`
              )}', '_blank')"
            >
              WhatsApp
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

if (myOrdersContainer) {
  fetch(`${API_BASE}/orders/my-orders`, {
    headers: { Authorization: `Bearer ${token}` }
  })
    .then((r) => r.json())
    .then((orders) => {
      if (!Array.isArray(orders)) {
        myOrdersContainer.innerHTML = "<p>No se pudieron cargar los pedidos.</p>";
        if (ordersCountText) ordersCountText.textContent = "0 pedido(s) encontrados";
        return;
      }

      renderOrders(orders);
    })
    .catch((error) => {
      console.error("Error cargando pedidos:", error);
      myOrdersContainer.innerHTML = "<p>Error cargando pedidos.</p>";
      if (ordersCountText) ordersCountText.textContent = "0 pedido(s) encontrados";
    });
}

/************************************
 PEDIDOS Y COMPROBANTES SOLO ADMIN
*************************************/
const adminOrdersSectionInPedidos = document.getElementById("adminOrdersSection");
const adminOrdersContainerInPedidos = document.getElementById("adminOrdersContainer");

function showAdminToastInPedidos(message, type = "success") {
  const toast = document.getElementById("adminToast");
  if (!toast) return;

  toast.textContent = message;
  toast.className = `admin-toast show ${type}`;

  clearTimeout(window.__adminToastPedidosTimer);
  window.__adminToastPedidosTimer = setTimeout(() => {
    toast.className = "admin-toast";
  }, 2600);
}

async function fetchAllOrdersForAdminInPedidos() {
  const res = await fetch(`${API_BASE}/orders`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || "No se pudieron cargar los pedidos admin");
  }

  return Array.isArray(data) ? data : [];
}

async function updateOrderFromPedidosAdmin(orderId, payload) {
  const saveBtn = document.getElementById(`saveOrderBtn-${orderId}`);

  try {
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = "Guardando...";
    }

    const res = await fetch(`${API_BASE}/orders/${orderId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "No se pudo actualizar el pedido");
    }

    showAdminToastInPedidos(data.message || "✅ Pedido actualizado correctamente");
    await loadAdminOrdersInsidePedidos();
  } catch (error) {
    console.error(error);
    showAdminToastInPedidos(error.message || "Error actualizando pedido", "error");

    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = "Guardar cambios";
    }
  }
}

window.enableOrderEdit = function (orderId) {
  document.getElementById(`adminEstado-${orderId}`)?.removeAttribute("disabled");
  document.getElementById(`adminPago-${orderId}`)?.removeAttribute("disabled");
  document.getElementById(`adminNote-${orderId}`)?.removeAttribute("disabled");

  const saveBtn = document.getElementById(`saveOrderBtn-${orderId}`);
  const editBtn = document.getElementById(`editOrderBtn-${orderId}`);

  if (saveBtn) {
    saveBtn.disabled = false;
    saveBtn.textContent = "Guardar cambios";
  }

  if (editBtn) {
    editBtn.style.display = "none";
  }
};

window.markOrderPaid = function (orderId) {
  const observacion =
    document.getElementById(`adminNote-${orderId}`)?.value || "Pago confirmado por admin";

  updateOrderFromPedidosAdmin(orderId, {
    estado: "pagado",
    payment_status: "pagado",
    observacion_admin: observacion
  });
};

window.markOrderDelivered = function (orderId) {
  const observacion =
    document.getElementById(`adminNote-${orderId}`)?.value || "Cuenta entregada correctamente";

  updateOrderFromPedidosAdmin(orderId, {
    estado: "entregado",
    payment_status: "pagado",
    observacion_admin: observacion
  });
};

window.cancelOrderAdmin = function (orderId) {
  const observacion =
    document.getElementById(`adminNote-${orderId}`)?.value ||
    "Comprobante rechazado o pedido cancelado";

  updateOrderFromPedidosAdmin(orderId, {
    estado: "cancelado",
    payment_status: "rechazado",
    observacion_admin: observacion
  });
};

window.saveOrderAdmin = function (orderId) {
  const estado = document.getElementById(`adminEstado-${orderId}`)?.value || "pendiente";
  const paymentStatus = document.getElementById(`adminPago-${orderId}`)?.value || "pendiente";
  const observacion = document.getElementById(`adminNote-${orderId}`)?.value || "";

  updateOrderFromPedidosAdmin(orderId, {
    estado,
    payment_status: paymentStatus,
    observacion_admin: observacion
  });
};

function renderAdminOrdersInsidePedidos(orders) {
  if (!adminOrdersContainerInPedidos) return;

  if (!orders.length) {
    adminOrdersContainerInPedidos.innerHTML = "<p>No hay pedidos registrados.</p>";
    return;
  }

  adminOrdersContainerInPedidos.innerHTML = orders
    .map((order) => {
      let proofPreview = `<p class="admin-proof-empty">No hay comprobante enviado todavía.</p>`;

      if (order.comprobante) {
        if (isImageFile(order.comprobante)) {
          proofPreview = `
            <div class="admin-proof-preview">
              <img src="${order.comprobante}" alt="Comprobante pedido ${order.id}">
            </div>
          `;
        } else if (isPdfFile(order.comprobante)) {
          proofPreview = `
            <div class="admin-proof-preview pdf-preview">
              <iframe src="${order.comprobante}" title="Comprobante PDF pedido ${order.id}"></iframe>
            </div>
          `;
        }
      }

      const isLocked =
        String(order.estado || "").toLowerCase() === "cancelado" ||
        String(order.payment_status || "").toLowerCase() === "pagado" ||
        String(order.payment_status || "").toLowerCase() === "rechazado";

      return `
        <article class="admin-order-review-card">
          <div class="admin-order-review-top">
            <div>
              <div class="admin-product-category">Pedido #${order.id}</div>
              <h3>${escapeHtml(order.producto_nombre || "")}</h3>
              <p>${escapeHtml(order.cliente_nombre || "")} - ${escapeHtml(order.cliente_email || "")}</p>
            </div>

            <div class="admin-order-review-status">
              <span class="admin-product-state ${
                order.estado === "cancelado" ? "is-inactive" : "is-active"
              }">
                ${escapeHtml(order.estado || "")}
              </span>
            </div>
          </div>

          <div class="admin-order-review-grid">
            <div class="admin-review-box">
              <span>Precio</span>
              <strong>S/ ${Number(order.precio || 0).toFixed(2)}</strong>
            </div>

            <div class="admin-review-box">
              <span>Método</span>
              <strong>${escapeHtml(order.metodo_pago || "-")}</strong>
            </div>

            <div class="admin-review-box">
              <span>Pago</span>
              <strong>${escapeHtml(order.payment_status || "-")}</strong>
            </div>

            <div class="admin-review-box">
              <span>Código operación</span>
              <strong>${escapeHtml(order.codigo_operacion || "-")}</strong>
            </div>

            <div class="admin-review-box">
              <span>Inicio</span>
              <strong>${order.fecha_inicio ? new Date(order.fecha_inicio).toLocaleDateString("es-PE") : "-"}</strong>
            </div>

            <div class="admin-review-box">
              <span>Fin</span>
              <strong>${order.fecha_fin ? new Date(order.fecha_fin).toLocaleDateString("es-PE") : "-"}</strong>
            </div>
          </div>

          <div class="admin-proof-box">
            <div class="admin-proof-header">
              <div>
                <h4>Comprobante enviado</h4>
                <p>Revisa la evidencia enviada por el cliente antes de aprobar o rechazar.</p>
              </div>

              ${
                order.comprobante
                  ? `<a href="${order.comprobante}" target="_blank" class="btn-glow admin-proof-link">Abrir comprobante</a>`
                  : ""
              }
            </div>

            ${proofPreview}
            ${order.comprobante ? `<p class="admin-proof-url">${escapeHtml(order.comprobante)}</p>` : ""}
          </div>

          <div class="admin-order-edit-grid">
            <div class="admin-field">
              <label for="adminEstado-${order.id}">Estado del pedido</label>
              <select id="adminEstado-${order.id}" ${isLocked ? "disabled" : ""}>
                <option value="pendiente" ${order.estado === "pendiente" ? "selected" : ""}>Pendiente</option>
                <option value="pagado" ${order.estado === "pagado" ? "selected" : ""}>Pagado</option>
                <option value="entregado" ${order.estado === "entregado" ? "selected" : ""}>Entregado</option>
                <option value="cancelado" ${order.estado === "cancelado" ? "selected" : ""}>Cancelado</option>
              </select>
            </div>

            <div class="admin-field">
              <label for="adminPago-${order.id}">Estado del pago</label>
              <select id="adminPago-${order.id}" ${isLocked ? "disabled" : ""}>
                <option value="pendiente" ${order.payment_status === "pendiente" ? "selected" : ""}>Pendiente</option>
                <option value="en_revision" ${order.payment_status === "en_revision" ? "selected" : ""}>En revisión</option>
                <option value="pagado" ${order.payment_status === "pagado" ? "selected" : ""}>Pagado</option>
                <option value="rechazado" ${order.payment_status === "rechazado" ? "selected" : ""}>Rechazado</option>
              </select>
            </div>

            <div class="admin-field full">
              <label for="adminNote-${order.id}">Observación admin</label>
              <textarea
                id="adminNote-${order.id}"
                rows="3"
                placeholder="Ej. pago confirmado, cuenta entregada, comprobante falso..."
                ${isLocked ? "disabled" : ""}
              >${escapeHtml(order.observacion_admin || "")}</textarea>
            </div>
          </div>

          <div class="admin-order-action-buttons">
            <button onclick="markOrderPaid(${order.id})">Marcar pagado</button>
            <button onclick="markOrderDelivered(${order.id})">Marcar entregado</button>
            <button class="danger-btn" onclick="cancelOrderAdmin(${order.id})">Cancelar</button>

            <button
              class="btn-outline-light"
              id="saveOrderBtn-${order.id}"
              onclick="saveOrderAdmin(${order.id})"
              ${isLocked ? "disabled" : ""}
            >
              ${isLocked ? "Guardado" : "Guardar cambios"}
            </button>

            <button
              class="btn-outline-light"
              id="editOrderBtn-${order.id}"
              onclick="enableOrderEdit(${order.id})"
              style="${isLocked ? "display:inline-flex;" : "display:none;"}"
            >
              Editar
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

async function loadAdminOrdersInsidePedidos() {
  if (!adminOrdersSectionInPedidos || !adminOrdersContainerInPedidos) return;
  if (user?.role !== "admin") return;

  try {
    adminOrdersSectionInPedidos.style.display = "block";
    const orders = await fetchAllOrdersForAdminInPedidos();
    renderAdminOrdersInsidePedidos(orders);
  } catch (error) {
    console.error(error);
    adminOrdersContainerInPedidos.innerHTML = "<p>Error cargando pedidos admin.</p>";
  }
}

if (adminOrdersSectionInPedidos && user?.role === "admin") {
  loadAdminOrdersInsidePedidos();
}

/************************************
 MODAL DETALLE PRODUCTO
*************************************/
window.openProductModal = function (product) {
  const modal = document.getElementById("productModal");
  if (!modal) return;

  const title = document.getElementById("modalProductTitle");
  const conditions = document.getElementById("modalProductConditions");
  const info = document.getElementById("modalProductInfo");
  const detail = document.getElementById("modalProductDetail");

  if (title) title.textContent = product.nombre || "Detalle Producto";
  if (conditions) conditions.textContent = product.condiciones || "Sin condiciones registradas.";
  if (info) info.textContent = product.info || "Sin información adicional.";
  if (detail) detail.textContent = product.detalle || "Sin detalle de solicitud.";

  document.querySelectorAll(".product-accordion-item").forEach((item) => {
    item.classList.remove("active");
  });

  document.querySelectorAll(".product-accordion-content").forEach((content) => {
    content.classList.remove("open");
    content.style.display = "none";
  });

  modal.classList.add("show");
};

window.closeProductModal = function () {
  const modal = document.getElementById("productModal");
  if (!modal) return;
  modal.classList.remove("show");
};

window.toggleProductAccordion = function (button) {
  const item = button.closest(".product-accordion-item");
  if (!item) return;

  const content = item.querySelector(".product-accordion-content");
  if (!content) return;

  const isOpen = content.classList.contains("open");

  document.querySelectorAll(".product-accordion-item").forEach((accordionItem) => {
    accordionItem.classList.remove("active");
  });

  document.querySelectorAll(".product-accordion-content").forEach((accordionContent) => {
    accordionContent.classList.remove("open");
    accordionContent.style.display = "none";
  });

  if (!isOpen) {
    item.classList.add("active");
    content.classList.add("open");
    content.style.display = "block";
  }
};

document.addEventListener("click", (e) => {
  const modal = document.getElementById("productModal");
  if (!modal) return;

  if (e.target === modal) {
    modal.classList.remove("show");
  }
});

if (userName) {
  const storedUser = JSON.parse(localStorage.getItem("user") || "null");
  const finalName =
    storedUser?.nombre ||
    storedUser?.name ||
    storedUser?.usuario ||
    storedUser?.email?.split("@")[0] ||
    "Usuario";

  userName.textContent = finalName;
}
const navUserName = document.getElementById("navUserName");

if (navUserName) {
  const storedUser = JSON.parse(localStorage.getItem("user") || "null");

  const finalName =
    storedUser?.nombre ||
    storedUser?.name ||
    storedUser?.usuario ||
    storedUser?.email?.split("@")[0] ||
    "Usuario";

  navUserName.textContent = finalName;
}