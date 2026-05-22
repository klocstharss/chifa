// router.js - hash-based simple router
const Router = (() => {
  const routes = {
    "#/login": "views/login.html",
    "#/productos": "views/productos.html",
    "#/catalogo": "views/catalogo.html",
    "#/usuarios": "views/usuarios.html",
    "#/categorias": "views/categorias.html",
    "#/ventas": "views/ventas.html",
    "#/pedidos": "views/pedidos.html",
    "#/mis-pedidos": "views/mis-pedidos.html",
    "#/registro": "views/registro.html",
    "#/reportes": "views/reportes.html",
  };

  function loadRoute() {
    const hash = location.hash || "#/login";
    const view = routes[hash] || "views/404.html";
    
    // Cargar el menú en todas las páginas excepto en login y 404
    const shouldLoadMenu = hash !== "#/login" && hash !== "#/404";
    
    fetch(view)
      .then((r) => r.text())
      .then((html) => {
        document.getElementById("app").innerHTML = html;
        
        // Cargar el menú si es necesario
        if (shouldLoadMenu && typeof loadMenu === "function") {
          loadMenu();
        }
        
        // Call view-specific init if exists
        const viewName = hash.replace("#/", "");
        const initName = viewName + "Init";
        if (window[initName] && typeof window[initName] === "function") {
          window[initName]();
        }
      })
      .catch((err) => {
        document.getElementById("app").innerHTML =
          "<h2>Error cargando vista</h2>";
        console.error(err);
      });
  }

  window.addEventListener("hashchange", loadRoute);
  window.addEventListener("load", () => {
    if (!location.hash) location.hash = "#/login";
    loadRoute();
  });

  return { loadRoute };
})();
