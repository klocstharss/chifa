// registro.js - crear usuarios rol cliente
function registroInit() {
  const btnIrLogin = document.getElementById("btnIrLoginReg");
  if (btnIrLogin)
    btnIrLogin.addEventListener("click", () => (location.hash = "#/login"));
  
  const form = document.getElementById("formRegistro");
  if (!form) return;
  
  const msg = document.getElementById("regMsg");

  function mostrarMensaje(texto, tipo = "success") {
    msg.textContent = texto;
    msg.className = `msg ${tipo}`;
    setTimeout(() => {
      if (msg.textContent === texto) {
        msg.textContent = "";
        msg.className = "msg";
      }
    }, 4000);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const dni = document.getElementById("regDNI").value.trim();
    const nombre = document.getElementById("regNombre").value.trim();
    const telefono = document.getElementById("regTelefono").value.trim();
    const password = document.getElementById("regPassword").value;

    // Validaciones
    if (!dni) {
      mostrarMensaje("El DNI es requerido", "error");
      return;
    }

    if (!nombre) {
      mostrarMensaje("El nombre es requerido", "error");
      return;
    }

    // Validar que el DNI sea válido (solo números)
    if (!/^\d+$/.test(dni)) {
      mostrarMensaje("El DNI debe contener solo números", "error");
      return;
    }

    // Intentar registrar
    const res = Store.addUser({
      nro_identidad: dni,
      razon_social: nombre,
      telefono,
      password: password || dni, // Si no proporciona contraseña, usa el DNI
      rol: 3,
    });

    if (!res.status) {
      mostrarMensaje(res.msg || "Error al registrar. Intenta nuevamente.", "error");
      return;
    }

    // Registro exitoso
    mostrarMensaje("¡Cuenta creada exitosamente! Redirigiendo...", "success");
    
    // Login automático
    localStorage.setItem(
      "chifa_current_user",
      JSON.stringify({ id: res.id, name: nombre, rol: 3 })
    );
    
    setTimeout(() => {
      location.hash = "#/catalogo";
    }, 1500);
  });
}
