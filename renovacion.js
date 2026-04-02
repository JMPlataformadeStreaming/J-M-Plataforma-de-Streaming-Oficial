const renovacionesContainer = document.getElementById("renovacionesContainer");
const renewCountText = document.getElementById("renewCountText");
const tokenRenew = localStorage.getItem("token");
const userRenew = JSON.parse(localStorage.getItem("user") || "null");
const RENEW_WHATSAPP_NUMBER = "51932125232";
const API_BASE_RENEW = "http://localhost:5000/api";

const adminRenewalsSection = document.getElementById("adminRenewalsSection");
const adminRenewalsContainer = document.getElementById("adminRenewalsContainer");

function getRenewClass(days) {
  if (days < 0) return "renew-expired";
  if (days <= 5) return "renew-danger";
  if (days <= 10) return "renew-warning";
  return "renew-ok";
}

function getRenewText(days) {
  if (days < 0) return "Vencido";
  if (days <= 5) return "Vence pronto";
  if (days <= 10) return "Renovar pronto";
  return `${days} días restantes`;
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date)) return "-";
  return String(dateString).split("T")[0];
}

function getDaysRemaining(fechaFin) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const fin = fechaFin ? new Date(fechaFin) : new Date();
  fin.setHours(0, 0, 0, 0);

  return Math.ceil((fin - hoy) / (1000 * 60 * 60 * 24));
}

function showRenewToast(message, type = "success") {
  const toast = document.getElementById("customToast");
  if (!toast) {
    alert(message);
    return;
  }

  toast.textContent = message;
  toast.className = `custom-toast show ${type}`;

  clearTimeout(window.__renewToastTimer);
  window.__renewToastTimer = setTimeout(() => {
    toast.className = "custom-toast";
  }, 2500);
}

function showAdminRenewToast(message, type = "success") {
  const toast = document.getElementById("adminToast");
  if (!toast) return;

  toast.textContent = message;
  toast.className = `admin-toast show ${type}`;

  clearTimeout(window.__adminRenewToastTimer);
  window.__adminRenewToastTimer = setTimeout(() => {
    toast.className = "admin-toast";
  }, 2600);
}

function renderRenewals(orders) {
  if (!renovacionesContainer) return;

  const list = Array.isArray(orders) ? orders : [];

  if (renewCountText) {
    renewCountText.textContent = `${list.length} servicio(s) listos para revisión`;
  }

  if (!list.length) {
    renovacionesContainer.innerHTML = `
      <div class="renew-empty-state">
        <div class="renew-empty-icon">📅</div>
        <h3>No tienes servicios para renovar</h3>
        <p>Cuando tengas servicios activos, aparecerán aquí con sus fechas y estado.</p>
        <button class="btn-glow" onclick="window.location.href='catalogo.html'">
          Ver catálogo
        </button>
      </div>
    `;
    return;
  }

  renovacionesContainer.innerHTML = list
    .map((order) => {
      const dias = getDaysRemaining(order.fecha_fin);
      const renewClass = getRenewClass(dias);
      const renewText = getRenewText(dias);
      const productoSeguro = String(order.producto_nombre || "").replace(/'/g, "\\'");

      return `
        <article class="renew-card-luxury ${renewClass}">
          <div class="renew-card-top">
            <div>
              <div class="renew-card-badge">${order.categoria || "SERVICIO PREMIUM"}</div>
              <h3>${order.producto_nombre}</h3>
              <p class="renew-card-subtitle">Tu renovación premium está disponible</p>
            </div>

            <div class="renew-status-pill ${renewClass}">
              ${renewText}
            </div>
          </div>

          <div class="renew-card-body">
            <div class="renew-info-grid">
              <div class="renew-info-item">
                <span class="renew-info-label">Inicio</span>
                <strong>${formatDate(order.fecha_inicio)}</strong>
              </div>

              <div class="renew-info-item">
                <span class="renew-info-label">Fin</span>
                <strong>${formatDate(order.fecha_fin)}</strong>
              </div>

              <div class="renew-info-item">
                <span class="renew-info-label">Monto</span>
                <strong>S/ ${Number(order.precio).toFixed(2)}</strong>
              </div>

              <div class="renew-info-item">
                <span class="renew-info-label">Días restantes</span>
                <strong>${dias < 0 ? "Vencido" : dias}</strong>
              </div>
            </div>

            <div class="renew-actions-luxury">
              <button class="btn-renew-luxury" onclick="renovarAhora(${order.product_id})">
                Renovar ahora
              </button>

              <button class="btn-whatsapp" onclick="renovarWhatsApp('${productoSeguro}', ${Number(order.precio)})">
                WhatsApp
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

async function loadClientRenewals() {
  if (!renovacionesContainer) return;

  try {
    const response = await fetch(`${API_BASE_RENEW}/orders/my-orders`, {
      headers: { Authorization: `Bearer ${tokenRenew}` }
    });

    const orders = await response.json();

    if (!Array.isArray(orders)) {
      renovacionesContainer.innerHTML = "<p>No se pudieron cargar las renovaciones.</p>";
      if (renewCountText) renewCountText.textContent = "0 servicio(s) listos para revisión";
      return;
    }

    const validOrders = orders.filter((order) => {
      const estado = String(order.estado || "").toLowerCase();
      const pago = String(order.payment_status || "").toLowerCase();

      return (
        estado !== "cancelado" &&
        pago !== "rechazado" &&
        (estado === "pagado" || estado === "entregado" || pago === "pagado")
      );
    });

    const grouped = new Map();

    validOrders.forEach((order) => {
      const key = `${order.product_id}`;

      if (!grouped.has(key)) {
        grouped.set(key, order);
      } else {
        const prev = grouped.get(key);
        if (
          new Date(order.fecha_fin || order.created_at) >
          new Date(prev.fecha_fin || prev.created_at)
        ) {
          grouped.set(key, order);
        }
      }
    });

    const finalOrders = [...grouped.values()];
    renderRenewals(finalOrders);
  } catch (error) {
    console.error("Error cargando renovaciones:", error);
    renovacionesContainer.innerHTML = "<p>Error cargando renovaciones.</p>";
    if (renewCountText) renewCountText.textContent = "0 servicio(s) listos para revisión";
  }
}

window.renovarAhora = function (productId) {
  fetch(`${API_BASE_RENEW}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenRenew}`
    },
    body: JSON.stringify({ product_id: productId })
  })
    .then((r) => r.json())
    .then((data) => {
      if (data.message && String(data.message).toLowerCase().includes("no se pudo")) {
        showRenewToast(data.message, "error");
        return;
      }

      showRenewToast(data.message || "Renovación creada");
      setTimeout(() => {
        window.location.reload();
      }, 900);
    })
    .catch((error) => {
      console.error("Error renovando:", error);
      showRenewToast("No se pudo crear la renovación", "error");
    });
};

window.renovarWhatsApp = function (nombre, precio) {
  const msg =
    `Hola, quiero renovar mi servicio.\n\n` +
    `Producto: ${nombre}\n` +
    `Monto: S/ ${Number(precio).toFixed(2)}\n\n` +
    `¿Me ayudas?`;

  window.open(
    `https://wa.me/${RENEW_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
    "_blank"
  );
};

/* =========================
   SOLO ADMIN - RENOVACIONES DE CLIENTES
========================= */
function openRenewalWhatsAppAdmin(clienteNombre, productoNombre, precio) {
  const msg =
    `Hola ${clienteNombre}, te escribimos de J&M Plataforma de Streaming.\n\n` +
    `Tu servicio ${productoNombre} está listo para renovación.\n` +
    `Monto: S/ ${Number(precio).toFixed(2)}.\n\n` +
    `Si deseas renovarlo, te ayudamos ahora mismo.`;

  window.open(
    `https://wa.me/${RENEW_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
    "_blank"
  );
}

window.openRenewalWhatsAppAdmin = openRenewalWhatsAppAdmin;

async function fetchAllOrdersForAdminRenewals() {
  const res = await fetch(`${API_BASE_RENEW}/orders`, {
    headers: {
      Authorization: `Bearer ${tokenRenew}`
    }
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || "No se pudieron cargar las renovaciones admin");
  }

  return Array.isArray(data) ? data : [];
}

async function createRenewalForClient(userId, productIdValue, clienteNombre, productoNombre) {
  try {
    const res = await fetch(`${API_BASE_RENEW}/admin/create-renewal`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenRenew}`
      },
      body: JSON.stringify({
        user_id: userId,
        product_id: productIdValue
      })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "No se pudo crear la renovación");
    }

    showAdminRenewToast(`Renovación creada para ${clienteNombre} - ${productoNombre}`);
    await loadAdminClientRenewals();
  } catch (error) {
    console.error(error);
    showAdminRenewToast(error.message || "Error al crear renovación", "error");
  }
}

window.createRenewalForClient = createRenewalForClient;

async function addExtraDaysToOrder(orderId) {
  const input = document.getElementById(`extraDays-${orderId}`);
  const motivo = document.getElementById(`extraReason-${orderId}`);

  if (!input) return;

  const days = Number(input.value);

  if (!days || days <= 0) {
    showAdminRenewToast("Ingresa una cantidad válida de días", "error");
    return;
  }

  try {
    const res = await fetch(`${API_BASE_RENEW}/admin/orders/${orderId}/add-days`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenRenew}`
      },
      body: JSON.stringify({
        days,
        motivo: motivo?.value || ""
      })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "No se pudieron agregar días");
    }

    showAdminRenewToast(data.message || "Días agregados correctamente");
    await loadAdminClientRenewals();
  } catch (error) {
    console.error(error);
    showAdminRenewToast(error.message || "Error agregando días", "error");
  }
}

window.addExtraDaysToOrder = addExtraDaysToOrder;

function renderAdminClientRenewals(orders) {
  if (!adminRenewalsContainer) return;

  const renewableOrders = orders.filter((order) => {
    const estado = String(order.estado || "").toLowerCase();
    const pago = String(order.payment_status || "").toLowerCase();

    return (
      estado !== "cancelado" &&
      pago !== "rechazado" &&
      (estado === "pagado" || estado === "entregado" || pago === "pagado")
    );
  });

  const grouped = new Map();

  renewableOrders.forEach((order) => {
    const key = `${order.user_id}-${order.product_id}`;

    if (!grouped.has(key)) {
      grouped.set(key, order);
    } else {
      const current = grouped.get(key);
      if (
        new Date(order.fecha_fin || order.created_at) >
        new Date(current.fecha_fin || current.created_at)
      ) {
        grouped.set(key, order);
      }
    }
  });

  const list = [...grouped.values()].sort((a, b) => {
    return new Date(a.fecha_fin || a.created_at) - new Date(b.fecha_fin || b.created_at);
  });

  if (!list.length) {
    adminRenewalsContainer.innerHTML = "<p>No hay renovaciones disponibles.</p>";
    return;
  }

  adminRenewalsContainer.innerHTML = list
    .map((order) => {
      return `
        <article class="admin-order-card">
          <div class="admin-order-info">
            <h3>${order.producto_nombre}</h3>
            <p><strong>Cliente:</strong> ${order.cliente_nombre}</p>
            <p><strong>Correo:</strong> ${order.cliente_email}</p>
            <p><strong>Precio:</strong> S/ ${Number(order.precio).toFixed(2)}</p>
            <p><strong>Fin actual:</strong> ${formatDate(order.fecha_fin)}</p>
          </div>

          <div class="admin-order-actions">
            <button onclick="createRenewalForClient(${order.user_id}, ${order.product_id}, '${String(
              order.cliente_nombre || ""
            ).replace(/'/g, "\\'")}', '${String(order.producto_nombre || "").replace(/'/g, "\\'")}')">
              Crear renovación
            </button>

            <button class="btn-whatsapp" onclick="openRenewalWhatsAppAdmin('${String(
              order.cliente_nombre || ""
            ).replace(/'/g, "\\'")}', '${String(order.producto_nombre || "").replace(/'/g, "\\'")}', ${Number(
        order.precio || 0
      )})">
              WhatsApp
            </button>

            <input
              type="number"
              id="extraDays-${order.id}"
              class="estado-select"
              placeholder="Días extra"
              min="1"
            >

            <textarea
              id="extraReason-${order.id}"
              rows="2"
              placeholder="Motivo de compensación"
            ></textarea>

            <button class="btn-outline-light" onclick="addExtraDaysToOrder(${order.id})">
              Agregar días
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

async function loadAdminClientRenewals() {
  if (!adminRenewalsSection || !adminRenewalsContainer) return;
  if (userRenew?.role !== "admin") return;

  try {
    adminRenewalsSection.style.display = "block";
    const orders = await fetchAllOrdersForAdminRenewals();
    renderAdminClientRenewals(orders);
  } catch (error) {
    console.error(error);
    adminRenewalsContainer.innerHTML = "<p>Error cargando renovaciones admin.</p>";
  }
}

/* =========================
   INIT
========================= */
loadClientRenewals();

if (adminRenewalsSection && userRenew?.role === "admin") {
  loadAdminClientRenewals();
}