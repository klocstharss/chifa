// usuarios.js - CRUD completo de usuarios (solo admin)
function usuariosInit() {
  const user = requireAuth();
  if (!user) return;
  
  // Verificar que es administrador
  if (user.rol != 1) {
    alert("Acceso denegado: solo administradores pueden gestionar usuarios");
    location.hash = "#/productos";
    return;
  }

  const form = document.getElementById("formUsuario");
  const formCard = document.getElementById("formCard");
  const formTitle = document.getElementById("formTitle");
  const tablaBody = document.querySelector("#tablaUsuarios tbody");
  const msg = document.getElementById("usuariosMsg");
  const tableMsg = document.getElementById("usuariosTableMsg");
  const btnNuevo = document.getElementById("btnNuevoUser");
  const btnIrProductos = document.getElementById("btnIrProductosUser");
  const btnCancelar = document.getElementById("btnCancelarUser");

  // Estado del formulario
  let modoEdicion = false;
  let usuarioEnEdicion = null;

  // Mostrar saludo
  const top = document.querySelector(".top");
  if (top) {
    const info = document.createElement("div");
    info.className = "user-info";
    info.textContent = `Hola, ${user.name}`;
    info.style.marginLeft = "12px";
    top.appendChild(info);
  }

  // Función para renderizar la tabla
  function render() {
    const usuarios = Store.read().usuarios;
    tablaBody.innerHTML = "";
    
    if (usuarios.length === 0) {
      tableMsg.textContent = "No hay usuarios registrados";
      return;
    }

    tableMsg.textContent = "";

    usuarios.forEach((u) => {
      const tr = document.createElement("tr");
      const rolNames = {
        1: "Administrador",
        2: "Vendedor",
        3: "Cliente"
      };
      const rolName = rolNames[u.rol] || "Desconocido";

      tr.innerHTML = `
        <td>${u.id}</td>
        <td>${u.nro_identidad || "-"}</td>
        <td>${u.razon_social || "-"}</td>
        <td>${u.telefono || "-"}</td>
        <td>${u.correo || "-"}</td>
        <td><span class="badge role-${u.rol}">${rolName}</span></td>
        <td class="actions">
          <button class="btn-edit" data-id="${u.id}" title="Editar">✏️</button>
          <button class="btn-delete" data-id="${u.id}" title="Eliminar">🗑️</button>
        </td>
      `;
      tablaBody.appendChild(tr);
    });
  }

  // Función para limpiar formulario
  function limpiarFormulario() {
    form.reset();
    document.getElementById("id_usuario").value = "";
    modoEdicion = false;
    usuarioEnEdicion = null;
    formTitle.textContent = "Nuevo Usuario";
    msg.textContent = "";
    msg.className = "msg";
  }

  // Función para mostrar mensaje
  function mostrarMensaje(texto, tipo = "success") {
    msg.textContent = texto;
    msg.className = `msg ${tipo}`;
    setTimeout(() => {
      if (msg.textContent === texto) {
        msg.textContent = "";
        msg.className = "msg";
      }
    }, 3000);
  }

  // Abrir formulario para nuevo usuario
  btnNuevo.addEventListener("click", () => {
    limpiarFormulario();
    formCard.style.display = "block";
    document.getElementById("nro_identidad").focus();
  });

  // Cancelar edición
  btnCancelar.addEventListener("click", () => {
    limpiarFormulario();
    formCard.style.display = "none";
  });

  // Envío del formulario
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const id = document.getElementById("id_usuario").value.trim();
    const nro_identidad = document.getElementById("nro_identidad").value.trim();
    const razon_social = document.getElementById("razon_social").value.trim();
    const telefono = document.getElementById("telefono").value.trim();
    const correo = document.getElementById("correo").value.trim();
    const direccion = document.getElementById("direccion").value.trim();
    const rol = document.getElementById("rol").value;
    const password = document.getElementById("password").value;

    // Validar campos requeridos
    if (!nro_identidad) {
      mostrarMensaje("El DNI es requerido", "error");
      return;
    }

    if (!razon_social) {
      mostrarMensaje("El nombre es requerido", "error");
      return;
    }

    if (!rol) {
      mostrarMensaje("El rol es requerido", "error");
      return;
    }

    // Validar email si se proporciona
    if (correo && !validarEmail(correo)) {
      mostrarMensaje("El correo no es válido", "error");
      return;
    }

    if (id) {
      // Modo edición (UPDATE)
      const datosActualizacion = {
        nro_identidad,
        razon_social,
        telefono,
        correo,
        direccion,
        rol: parseInt(rol)
      };

      // Solo actualizar password si se proporciona uno nuevo
      if (password) {
        datosActualizacion.password = password;
      }

      const ok = Store.updateUsuario(parseInt(id), datosActualizacion);
      if (ok) {
        mostrarMensaje("Usuario actualizado correctamente", "success");
        limpiarFormulario();
        formCard.style.display = "none";
        render();
      } else {
        mostrarMensaje("Error al actualizar el usuario", "error");
      }
    } else {
      // Modo creación (CREATE)
      const nuevoUsuario = {
        nro_identidad,
        razon_social,
        telefono,
        correo,
        direccion,
        rol: parseInt(rol),
        password: password || nro_identidad
      };

      const resultado = Store.addUser(nuevoUsuario);
      if (resultado.status) {
        mostrarMensaje("Usuario registrado correctamente", "success");
        limpiarFormulario();
        formCard.style.display = "none";
        render();
      } else {
        mostrarMensaje(resultado.msg || "Error al registrar el usuario", "error");
      }
    }
  });

  // Delegación de eventos para editar y eliminar
  tablaBody.addEventListener("click", (e) => {
    if (e.target.matches(".btn-edit")) {
      const id = e.target.dataset.id;
      const usuarios = Store.read().usuarios;
      const u = usuarios.find((x) => x.id == id);
      
      if (!u) {
        mostrarMensaje("Usuario no encontrado", "error");
        return;
      }

      // Cargar datos en el formulario
      document.getElementById("id_usuario").value = u.id;
      document.getElementById("nro_identidad").value = u.nro_identidad || "";
      document.getElementById("razon_social").value = u.razon_social || "";
      document.getElementById("telefono").value = u.telefono || "";
      document.getElementById("correo").value = u.correo || "";
      document.getElementById("direccion").value = u.direccion || "";
      document.getElementById("rol").value = u.rol;
      document.getElementById("password").value = "";
      document.getElementById("password").placeholder = "Dejar vacío para no cambiar contraseña";

      modoEdicion = true;
      usuarioEnEdicion = u;
      formTitle.textContent = `Editar Usuario: ${u.razon_social}`;
      formCard.style.display = "block";
      document.getElementById("nro_identidad").focus();
    }

    if (e.target.matches(".btn-delete")) {
      const id = e.target.dataset.id;
      const usuarios = Store.read().usuarios;
      const u = usuarios.find((x) => x.id == id);

      if (!u) {
        mostrarMensaje("Usuario no encontrado", "error");
        return;
      }

      // Impedir eliminar la cuenta actual
      if (u.id === user.id) {
        mostrarMensaje("No puedes eliminar tu propia cuenta", "error");
        return;
      }

      if (confirm(`¿Eliminar al usuario "${u.razon_social}"? Esta acción no se puede deshacer.`)) {
        const eliminado = Store.deleteUsuario(id);
        if (eliminado) {
          mostrarMensaje("Usuario eliminado correctamente", "success");
          render();
        } else {
          mostrarMensaje("Error al eliminar el usuario", "error");
        }
      }
    }
  });

  // Botón volver
  btnIrProductos.addEventListener("click", () => {
    location.hash = "#/productos";
  });

  // Función para validar email
  function validarEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }

  // Render inicial
  render();
}
