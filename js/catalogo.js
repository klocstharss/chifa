// catalogo.js - catálogo público / clientes
function catalogoInit() {
  // optional auth (user may be client or visitor)
  const cur = localStorage.getItem("chifa_current_user");
  const user = cur ? JSON.parse(cur) : null;

  const q = document.getElementById("qCatalog");
  const sortEl = document.getElementById("sortCatalog");
  const btnBuscar = document.getElementById("btnBuscarCatalog");
  const container = document.getElementById("catalogItems");
  function formatCurrency(n) {
    return Number(n).toLocaleString("es-PE", {
      style: "currency",
      currency: "PEN",
    });
  }

  function render() {
    let prods = Store.getProductos().slice();
    const term = ((q && q.value) || "").trim().toLowerCase();
    if (term)
      prods = prods.filter(
        (p) =>
          p.nombre.toLowerCase().includes(term) ||
          (p.detalle || "").toLowerCase().includes(term)
      );
    const sort = sortEl.value;
    if (sort === "precio_asc")
      prods.sort(
        (a, b) => Store.aplicarIGV(a.precio) - Store.aplicarIGV(b.precio)
      );
    else if (sort === "precio_desc")
      prods.sort(
        (a, b) => Store.aplicarIGV(b.precio) - Store.aplicarIGV(a.precio)
      );
    else prods.sort((a, b) => a.nombre.localeCompare(b.nombre));

    container.innerHTML = "";
    prods.forEach((p) => {
      const card = document.createElement("div");
      card.className = "prod-card";
      card.innerHTML = `<img src="${p.imagen || "assets/no-image.png"}"/><h4>${
        p.nombre
      }</h4><div class="precio">${formatCurrency(
        Store.aplicarIGV(p.precio)
      )} <small style="color:#666">(incl. IGV)</small></div><div class="acciones"></div>`;
      const acciones = card.querySelector(".acciones");
      const btn = document.createElement("button");
      btn.textContent = "Agregar";
      btn.addEventListener("click", () => {
        if (!user) {
          alert("Debes iniciar sesión o registrarte como cliente para pedir");
          return;
        }
        if (user.rol != 3) {
          alert("Solo clientes pueden agregar al carrito");
          return;
        }
        const qty = prompt("Cantidad", "1");
        const cantidad = parseInt(qty) || 0;
        if (cantidad <= 0) return alert("Cantidad inválida");
        const res = Store.addOrUpdateTemporal({ id_producto: p.id, cantidad });
        if (!res.status) return alert(res.msg || "Error");
        alert("Agregado al carrito");
      });
      acciones.appendChild(btn);
      container.appendChild(card);
    });
  }

  if (btnBuscar) btnBuscar.addEventListener("click", () => render());
  // render catalog on load
  render();
}
