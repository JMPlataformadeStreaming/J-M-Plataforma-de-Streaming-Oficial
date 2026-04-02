const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

exports.register = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;

    if (!nombre || !email || !password) {
      return res.status(400).json({ message: "Todos los campos son obligatorios" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Correo no válido" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "La contraseña debe tener al menos 6 caracteres" });
    }

    const [rows] = await db.query("SELECT id FROM users WHERE email = ?", [email]);

    if (rows.length > 0) {
      return res.status(400).json({ message: "El correo ya está registrado" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      "INSERT INTO users (nombre, email, password, role, estado) VALUES (?, ?, ?, 'cliente', 'activo')",
      [nombre, email, hashedPassword]
    );

    return res.status(201).json({ message: "Usuario registrado correctamente" });
  } catch (error) {
    console.error("Error register:", error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Correo y contraseña obligatorios" });
    }

    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);

    if (rows.length === 0) {
      return res.status(400).json({ message: "Credenciales inválidas" });
    }

    const user = rows[0];

    if (user.estado === "inactivo") {
      return res.status(403).json({ message: "Usuario inactivo" });
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(400).json({ message: "Credenciales inválidas" });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        nombre: user.nombre
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      message: "Login correcto",
      token,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Error login:", error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Ingresa tu correo" });
    }

    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);

    if (rows.length === 0) {
      return res.status(404).json({ message: "No existe una cuenta con ese correo" });
    }

    await db.query("DELETE FROM password_resets WHERE email = ?", [email]);

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30);

    await db.query(
      "INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)",
      [email, token, expiresAt]
    );

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const resetLink = `${process.env.FRONTEND_URL}/reset.html?token=${token}`;

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Recuperación de contraseña - J&M Plataforma",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Recuperar contraseña</h2>
          <p>Haz clic en el siguiente botón para cambiar tu contraseña:</p>
          <a href="${resetLink}" target="_blank" style="display:inline-block;padding:12px 20px;background:#d4af37;color:#000;text-decoration:none;border-radius:8px;font-weight:bold;">
            Cambiar contraseña
          </a>
          <p style="margin-top:16px;">Si el botón no funciona, copia este enlace:</p>
          <p>${resetLink}</p>
          <p>Este enlace vence en 30 minutos.</p>
        </div>
      `
    });

    return res.json({ message: "Correo enviado correctamente" });
  } catch (error) {
    console.error("Error forgotPassword:", error);
    return res.status(500).json({ message: "Error al enviar correo" });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ message: "Datos incompletos" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Mínimo 6 caracteres" });
    }

    const [rows] = await db.query(
      "SELECT * FROM password_resets WHERE token = ? AND expires_at > NOW() LIMIT 1",
      [token]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: "Token inválido o vencido" });
    }

    const email = rows[0].email;
    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query("UPDATE users SET password = ? WHERE email = ?", [hashedPassword, email]);
    await db.query("DELETE FROM password_resets WHERE email = ?", [email]);

    return res.json({ message: "Contraseña actualizada correctamente" });
  } catch (error) {
    console.error("Error resetPassword:", error);
    return res.status(500).json({ message: "Error al actualizar contraseña" });
  }
};

exports.profile = (req, res) => {
  return res.json({
    message: "Perfil autorizado",
    user: req.user
  });
};