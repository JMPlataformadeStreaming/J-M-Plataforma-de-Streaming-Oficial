const db = require("../config/db");

exports.createOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { product_id } = req.body;

    if (!product_id) {
      return res.status(400).json({ message: "Producto requerido" });
    }

    if (isNaN(product_id)) {
      return res.status(400).json({ message: "El product_id debe ser numérico" });
    }

    const fechaInicio = new Date();
    const fechaFin = new Date();
    fechaFin.setDate(fechaFin.getDate() + 30);

    const [users] = await db.query("SELECT * FROM users WHERE id = ?", [userId]);
    if (users.length === 0) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    const [products] = await db.query("SELECT * FROM products WHERE id = ?", [product_id]);
    if (products.length === 0) {
      return res.status(404).json({ message: "Producto no encontrado" });
    }

    const user = users[0];
    const product = products[0];

    const [result] = await db.query(
      `INSERT INTO orders
      (
        user_id,
        product_id,
        cliente_nombre,
        cliente_email,
        producto_nombre,
        precio,
        estado,
        metodo_pago,
        payment_status,
        fecha_inicio,
        fecha_fin
      )
      VALUES (?, ?, ?, ?, ?, ?, 'pendiente', 'WhatsApp', 'pendiente', ?, ?)`,
      [
        user.id,
        product.id,
        user.nombre,
        user.email,
        product.nombre,
        product.precio,
        fechaInicio,
        fechaFin
      ]
    );

    return res.status(201).json({
      message: "Pedido creado correctamente",
      order_id: result.insertId
    });
  } catch (error) {
    console.error("Error createOrder:", error);
    return res.status(500).json({ message: "Error al crear pedido" });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC",
      [req.user.id]
    );

    return res.json(rows);
  } catch (error) {
    console.error("Error getMyOrders:", error);
    return res.status(500).json({ message: "Error al obtener pedidos" });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM orders ORDER BY id DESC");
    return res.json(rows);
  } catch (error) {
    console.error("Error getAllOrders:", error);
    return res.status(500).json({ message: "Error al obtener pedidos" });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado, payment_status, observacion_admin } = req.body;

    const estadosValidos = ["pendiente", "pagado", "entregado", "cancelado"];
    const pagosValidos = ["pendiente", "en_revision", "pagado", "rechazado"];

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID de pedido inválido" });
    }

    const [exists] = await db.query("SELECT * FROM orders WHERE id = ?", [id]);

    if (exists.length === 0) {
      return res.status(404).json({ message: "Pedido no encontrado" });
    }

    const currentOrder = exists[0];

    const nuevoEstado = estado || currentOrder.estado;
    const nuevoPaymentStatus = payment_status || currentOrder.payment_status;
    const nuevaObservacion = observacion_admin ?? currentOrder.observacion_admin ?? null;

    if (!estadosValidos.includes(nuevoEstado)) {
      return res.status(400).json({ message: "Estado inválido" });
    }

    if (!pagosValidos.includes(nuevoPaymentStatus)) {
      return res.status(400).json({ message: "payment_status inválido" });
    }

    await db.query(
      `UPDATE orders
       SET estado = ?, payment_status = ?, observacion_admin = ?
       WHERE id = ?`,
      [nuevoEstado, nuevoPaymentStatus, nuevaObservacion, id]
    );

    return res.json({ message: "Pedido actualizado correctamente" });
  } catch (error) {
    console.error("Error updateOrderStatus:", error);
    return res.status(500).json({ message: "No se pudo actualizar pedido" });
  }
};

exports.uploadPaymentProof = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { codigo_operacion, metodo_pago } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID de pedido inválido" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Sube un comprobante" });
    }

    const [orders] = await db.query(
      "SELECT * FROM orders WHERE id = ? AND user_id = ?",
      [id, userId]
    );

    if (!orders.length) {
      return res.status(404).json({ message: "Pedido no encontrado" });
    }

    const order = orders[0];

    if (String(order.estado || "").toLowerCase() === "cancelado") {
      return res.status(400).json({
        message: "Este pedido fue cancelado por el administrador"
      });
    }

    if (String(order.payment_status || "").toLowerCase() === "rechazado") {
      return res.status(400).json({
        message: "Este pedido fue rechazado por el administrador"
      });
    }

    if (String(order.payment_status || "").toLowerCase() === "pagado") {
      return res.status(400).json({
        message: "Este pedido ya fue marcado como pagado"
      });
    }

    if (order.comprobante) {
      return res.status(400).json({
        message: "Ya enviaste un comprobante para este pedido"
      });
    }

    const comprobante = `${process.env.BASE_URL || "http://localhost:5000"}/uploads/payments/${req.file.filename}`;

    await db.query(
      `UPDATE orders
       SET comprobante = ?, codigo_operacion = ?, metodo_pago = ?, payment_status = 'en_revision'
       WHERE id = ? AND user_id = ?`,
      [comprobante, codigo_operacion || "", metodo_pago || "Yape", id, userId]
    );

    return res.json({ message: "Comprobante enviado correctamente" });
  } catch (error) {
    console.error("Error uploadPaymentProof:", error);
    return res.status(500).json({ message: "No se pudo subir comprobante" });
  }
};