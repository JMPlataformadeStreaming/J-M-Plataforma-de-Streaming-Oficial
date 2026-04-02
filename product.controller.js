const db = require("../config/db");

exports.createProduct = async (req, res) => {
  try {
    const {
      nombre,
      descripcion,
      precio,
      categoria,
      estado,
      whatsapp_text,
      condiciones,
      info,
      detalle
    } = req.body;

    if (!nombre || !precio || !categoria) {
      return res.status(400).json({
        message: "nombre, precio y categoria son obligatorios"
      });
    }

    if (isNaN(precio)) {
      return res.status(400).json({
        message: "El precio debe ser numérico"
      });
    }

    let imagen = "";

    if (req.file) {
      imagen = `${process.env.BASE_URL || "http://localhost:5000"}/uploads/products/${req.file.filename}`;
    }

    const [result] = await db.query(
      `INSERT INTO products
      (
        nombre,
        descripcion,
        precio,
        categoria,
        imagen,
        whatsapp_text,
        condiciones,
        info,
        detalle,
        estado
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nombre.trim(),
        descripcion || "",
        Number(precio),
        String(categoria || "").trim().toLowerCase(),
        imagen,
        whatsapp_text || "",
        condiciones || "",
        info || "",
        detalle || "",
        String(estado || "activo").trim().toLowerCase()
      ]
    );

    return res.status(201).json({
      message: "Producto creado correctamente",
      product_id: result.insertId
    });
  } catch (error) {
    console.error("Error createProduct:", error);
    return res.status(500).json({
      message: "Error al crear producto"
    });
  }
};

exports.getProducts = async (req, res) => {
  try {
    const { categoria, estado, search } = req.query;

    let sql = "SELECT * FROM products WHERE 1=1";
    const params = [];

    if (categoria) {
      sql += " AND TRIM(LOWER(categoria)) = ?";
      params.push(String(categoria).trim().toLowerCase());
    }

    if (estado) {
      sql += " AND TRIM(LOWER(estado)) = ?";
      params.push(String(estado).trim().toLowerCase());
    }

    if (search) {
      sql += " AND nombre LIKE ?";
      params.push(`%${search}%`);
    }

    sql += " ORDER BY categoria ASC, nombre ASC";

    const [rows] = await db.query(sql, params);

    return res.json({
      total: rows.length,
      products: rows
    });
  } catch (error) {
    console.error("Error getProducts:", error);
    return res.status(500).json({
      message: "Error al obtener productos"
    });
  }
};

exports.getActiveProducts = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT *
      FROM products
      WHERE TRIM(LOWER(estado)) = 'activo'
      ORDER BY categoria ASC, nombre ASC
    `);

    return res.json({
      total: rows.length,
      products: rows
    });
  } catch (error) {
    console.error("Error getActiveProducts:", error);
    return res.status(500).json({
      message: "Error al obtener catálogo"
    });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({
        message: "ID inválido"
      });
    }

    const [rows] = await db.query("SELECT * FROM products WHERE id = ?", [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Producto no encontrado"
      });
    }

    return res.json(rows[0]);
  } catch (error) {
    console.error("Error getProductById:", error);
    return res.status(500).json({
      message: "Error al obtener producto"
    });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nombre,
      descripcion,
      precio,
      categoria,
      estado,
      whatsapp_text,
      condiciones,
      info,
      detalle
    } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({
        message: "ID inválido"
      });
    }

    const [exists] = await db.query("SELECT * FROM products WHERE id = ?", [id]);

    if (exists.length === 0) {
      return res.status(404).json({
        message: "Producto no encontrado"
      });
    }

    const currentProduct = exists[0];
    let imagen = currentProduct.imagen || "";

    if (req.file) {
      imagen = `${process.env.BASE_URL || "http://localhost:5000"}/uploads/products/${req.file.filename}`;
    }

    await db.query(
      `UPDATE products
       SET nombre = ?, descripcion = ?, precio = ?, categoria = ?, imagen = ?, whatsapp_text = ?, condiciones = ?, info = ?, detalle = ?, estado = ?
       WHERE id = ?`,
      [
        nombre?.trim() || currentProduct.nombre,
        descripcion ?? currentProduct.descripcion,
        isNaN(precio) ? currentProduct.precio : Number(precio),
        categoria ? String(categoria).trim().toLowerCase() : currentProduct.categoria,
        imagen,
        whatsapp_text ?? currentProduct.whatsapp_text,
        condiciones ?? currentProduct.condiciones,
        info ?? currentProduct.info,
        detalle ?? currentProduct.detalle,
        estado ? String(estado).trim().toLowerCase() : currentProduct.estado,
        id
      ]
    );

    return res.json({
      message: "Producto actualizado correctamente"
    });
  } catch (error) {
    console.error("Error updateProduct:", error);
    return res.status(500).json({
      message: "Error al actualizar producto"
    });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({
        message: "ID inválido"
      });
    }

    const [exists] = await db.query("SELECT id FROM products WHERE id = ?", [id]);

    if (exists.length === 0) {
      return res.status(404).json({
        message: "Producto no encontrado"
      });
    }

    await db.query("DELETE FROM products WHERE id = ?", [id]);

    return res.json({
      message: "Producto eliminado correctamente"
    });
  } catch (error) {
    console.error("Error deleteProduct:", error);
    return res.status(500).json({
      message: "Error al eliminar producto"
    });
  }
};

exports.toggleProductStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({
        message: "ID inválido"
      });
    }

    const [rows] = await db.query("SELECT * FROM products WHERE id = ?", [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Producto no encontrado"
      });
    }

    const product = rows[0];
    const estadoActual = String(product.estado || "").trim().toLowerCase();
    const nuevoEstado = estadoActual === "activo" ? "inactivo" : "activo";

    await db.query("UPDATE products SET estado = ? WHERE id = ?", [nuevoEstado, id]);

    return res.json({
      message: `Producto ${nuevoEstado} correctamente`,
      estado: nuevoEstado
    });
  } catch (error) {
    console.error("Error toggleProductStatus:", error);
    return res.status(500).json({
      message: "Error al cambiar estado del producto"
    });
  }
};