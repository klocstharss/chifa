// auth.js - manejo de sesión simple via localStorage
function loginInit() {
  const cur = localStorage.getItem("chifa_current_user");
  if (cur) {
    try {
      const cu = JSON.parse(cur);
      location.hash = cu.rol == 3 ? "#/catalogo" : "#/productos";
    } catch (e) {
      location.hash = "#/productos";
    }
    return;
  }
  const form = document.getElementById("loginForm");
  const msg = document.getElementById("loginMsg");
  const toggleBtn = document.getElementById("togglePassword");
  const pwdInput = document.getElementById("password");

  // toggle show/hide password
  if (toggleBtn && pwdInput) {
    toggleBtn.addEventListener("click", () => {
      const isPwd = pwdInput.type === "password";
      pwdInput.type = isPwd ? "text" : "password";
      toggleBtn.textContent = isPwd ? "Ocultar" : "Mostrar";
      toggleBtn.setAttribute("aria-pressed", isPwd ? "true" : "false");
    });
  }

  if (!form) return;

  // Clear messages on user input
  ["username", "password"].forEach((id) => {
    const el = document.getElementById(id);
    if (el)
      el.addEventListener("input", () => {
        if (msg) msg.textContent = "";
      });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const username =
      (document.getElementById("username") || {}).value?.trim() || "";
    const password = (document.getElementById("password") || {}).value || "";

    // Validar que se proporcionó usuario y contraseña
    if (!username) {
      if (msg) msg.textContent = "Por favor ingresa tu DNI o nombre de usuario";
      return;
    }

    if (!password) {
      if (msg) msg.textContent = "Por favor ingresa tu contraseña";
      return;
    }

    // Buscar usuario registrado
    const user = Store.findUserByNro(username);
    if (!user) {
      if (msg) msg.textContent = "Usuario no encontrado. Verifica tu DNI e intenta nuevamente.";
      return;
    }

    // Validar contraseña
    if (user.password !== password) {
      if (msg) msg.textContent = "Contraseña incorrecta";
      return;
    }

    // Login exitoso
    localStorage.setItem(
      "chifa_current_user",
      JSON.stringify({ id: user.id, name: user.razon_social, rol: user.rol })
    );
    // Redirigir según el rol del usuario
    if (user.rol == 3) {
      location.hash = "#/catalogo";
    } else if (user.rol == 2) {
      location.hash = "#/ventas";
    } else {
      location.hash = "#/productos";
    }
  });
}

function logout() {
  localStorage.removeItem("chifa_current_user");
  location.hash = "#/login";
}

function requireAuth(redirect = "#/login") {
  const cur = localStorage.getItem("chifa_current_user");
  if (!cur) {
    location.hash = redirect;
    return false;
  }
  return JSON.parse(cur);
}
