const db = require("../config/db");

exports.getUsers = (req, res) => {
  db.query("SELECT id, nombre, email, role, estado, created_at FROM users ORDER BY id DESC", (err, rows) => {
    if (err) return res.status(500).json({ message: "Error al obtener usuarios" });
    res.json(rows);
  });
};

exports.updateUserStatus = (req, res) => {
  const { id } = req.params;
  const { estado, role } = req.body;

  db.query(
    "UPDATE users SET estado = ?, role = ? WHERE id = ?",
    [estado, role, id],
    (err) => {
      if (err) return res.status(500).json({ message: "No se pudo actualizar usuario" });
      res.json({ message: "Usuario actualizado correctamente" });
    }
  );
};