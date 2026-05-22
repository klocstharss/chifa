// menu.js - manejo del menú de navegación según rol
function initMenu() {
  const cur = localStorage.getItem("chifa_current_user");
  if (!cur) return;
  
  const user = JSON.parse(cur);
  
  // Obtener elementos del menú
  const menuAdmin = document.getElementById("menuAdmin");
  const menuVendedor = document.getElementById("menuVendedor");
  const menuCliente = document.getElementById("menuCliente");
  const menuUserName = document.getElementById("menuUserName");
  const menuLogout = document.getElementById("menuLogout");
  
  // Mostrar el menú correspondiente al rol del usuario
  switch(user.rol) {
    case 1: // Administrador
      if (menuAdmin) menuAdmin.style.display = "block";
      break;
    case 2: // Vendedor
      if (menuVendedor) menuVendedor.style.display = "block";
      break;
    case 3: // Cliente
      if (menuCliente) menuCliente.style.display = "block";
      break;
  }
  
  // Mostrar nombre del usuario
  if (menuUserName) menuUserName.textContent = `Hola, ${user.name}`;
  
  // Configurar logout
  if (menuLogout) {
    menuLogout.addEventListener("click", () => {
      logout();
    });
  }
}

// Función para inyectar el menú en una página
function loadMenu() {
  const cur = localStorage.getItem("chifa_current_user");
  if (!cur) return;
  
  // Cargar el HTML del menú
  fetch("views/menu.html")
    .then((r) => r.text())
    .then((html) => {
      // Insertar el menú al principio del body
      const app = document.getElementById("app");
      if (app) {
        app.insertAdjacentHTML("afterbegin", html);
        // Inicializar el menú después de insertarlo
        initMenu();
      }
    })
    .catch((err) => {
      console.error("Error al cargar el menú:", err);
    });
}