const API_AUTH = "http://localhost:5000/api/auth";

// LOGIN
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "";

    try {
      const res = await fetch(`${API_AUTH}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        message.textContent = data.message || "No se pudo iniciar sesión";
        return;
      }

      localStorage.setItem("token", data.token);

      const fixedUser = {
        ...data.user,
        nombre:
          data.user?.nombre ||
          data.user?.name ||
          data.user?.usuario ||
          email.split("@")[0] ||
          "Usuario"
      };

      localStorage.setItem("user", JSON.stringify(fixedUser));

      message.textContent = "Acceso correcto";

      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 700);
    } catch (error) {
      console.error("Error login:", error);
      message.textContent = "No se pudo conectar con el servidor";
    }
  });
}

// REGISTRO
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nombre = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;
    const message = document.getElementById("registerMessage");

    message.textContent = "";

    try {
      const res = await fetch(`${API_AUTH}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, email, password })
      });

      const data = await res.json();
      message.textContent = data.message;

      if (res.ok) {
        setTimeout(() => {
          window.location.href = "login.html";
        }, 1000);
      }
    } catch (error) {
      console.error("Error register:", error);
      message.textContent = "No se pudo conectar con el servidor";
    }
  });
}

// RECUPERAR CONTRASEÑA
const forgotForm = document.getElementById("forgotForm");
if (forgotForm) {
  forgotForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("forgotEmail").value.trim();
    const message = document.getElementById("forgotMessage");

    message.textContent = "";

    try {
      const res = await fetch(`${API_AUTH}/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });

      const data = await res.json();
      message.textContent = data.message;
    } catch (error) {
      console.error("Error forgot password:", error);
      message.textContent = "No se pudo conectar con el servidor";
    }
  });
}