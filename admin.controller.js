const db = require("../config/db");

exports.getStats = async (req, res) => {
  try {
    const [[users]] = await db.query("SELECT COUNT(*) AS total FROM users");
    const [[products]] = await db.query("SELECT COUNT(*) AS total FROM products");

    // SOLO CONTAR PEDIDOS NO CANCELADOS
    const [[orders]] = await db.query(`
      SELECT COUNT(*) AS total
      FROM orders
      WHERE estado <> 'cancelado'
    `);

    // SOLO SUMAR PEDIDOS VÁLIDOS
    const [[sales]] = await db.query(`
      SELECT IFNULL(SUM(precio), 0) AS totalSales
      FROM orders
      WHERE estado IN ('pagado', 'entregado')
      AND payment_status = 'pagado'
    `);

    const [[pending]] = await db.query(
      "SELECT COUNT(*) AS total FROM orders WHERE estado = 'pendiente'"
    );

    const [[paid]] = await db.query(
      "SELECT COUNT(*) AS total FROM orders WHERE estado = 'pagado'"
    );

    const [[delivered]] = await db.query(
      "SELECT COUNT(*) AS total FROM orders WHERE estado = 'entregado'"
    );

    return res.json({
      totalUsers: users.total,
      totalProducts: products.total,
      totalOrders: orders.total,
      totalSales: Number(sales.totalSales || 0),
      pendingOrders: pending.total,
      paidOrders: paid.total,
      deliveredOrders: delivered.total
    });
  } catch (error) {
    console.error("Error getStats:", error);
    return res.status(500).json({ message: "Error obteniendo estadísticas" });
  }
};

exports.createRenewalForClient = async (req, res) => {
  try {
    const { user_id, product_id } = req.body;

    if (!user_id || !product_id) {
      return res.status(400).json({ message: "user_id y product_id son obligatorios" });
    }

    const fechaInicio = new Date();
    const fechaFin = new Date();
    fechaFin.setDate(fechaFin.getDate() + 30);

    const [users] = await db.query("SELECT * FROM users WHERE id = ?", [user_id]);
    if (!users.length) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    const [products] = await db.query("SELECT * FROM products WHERE id = ?", [product_id]);
    if (!products.length) {
      return res.status(404).json({ message: "Producto no encontrado" });
    }

    const cliente = users[0];
    const producto = products[0];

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
        observacion_admin,
        fecha_inicio,
        fecha_fin
      )
      VALUES (?, ?, ?, ?, ?, ?, 'pendiente', 'WhatsApp', 'pendiente', 'Renovación creada desde admin', ?, ?)`,
      [
        cliente.id,
        producto.id,
        cliente.nombre,
        cliente.email,
        producto.nombre,
        producto.precio,
        fechaInicio,
        fechaFin
      ]
    );

    return res.status(201).json({
      message: "Renovación creada correctamente",
      order_id: result.insertId
    });
  } catch (error) {
    console.error("Error createRenewalForClient:", error);
    return res.status(500).json({ message: "No se pudo crear la renovación" });
  }
};

exports.addDaysToOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { days, motivo } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    if (!days || isNaN(days)) {
      return res.status(400).json({ message: "Debes indicar los días a agregar" });
    }

    const extraDays = Number(days);

    if (extraDays <= 0) {
      return res.status(400).json({ message: "Los días deben ser mayores a 0" });
    }

    const [orders] = await db.query("SELECT * FROM orders WHERE id = ?", [id]);

    if (!orders.length) {
      return res.status(404).json({ message: "Pedido no encontrado" });
    }

    const order = orders[0];

    const baseDate = order.fecha_fin ? new Date(order.fecha_fin) : new Date();
    const nuevaFechaFin = new Date(baseDate);
    nuevaFechaFin.setDate(nuevaFechaFin.getDate() + extraDays);

    const observacionActual = order.observacion_admin || "";
    const nuevaObservacion = `${
      observacionActual ? observacionActual + " | " : ""
    }Se agregaron ${extraDays} día(s) extra${motivo ? ` - Motivo: ${motivo}` : ""}`;

    await db.query(
      "UPDATE orders SET fecha_fin = ?, observacion_admin = ? WHERE id = ?",
      [nuevaFechaFin, nuevaObservacion, id]
    );

    return res.json({
      message: `${extraDays} día(s) agregados correctamente`,
      nueva_fecha_fin: nuevaFechaFin
    });
  } catch (error) {
    console.error("Error addDaysToOrder:", error);
    return res.status(500).json({ message: "No se pudieron agregar días" });
  }
};