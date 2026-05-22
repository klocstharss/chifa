// categorias.js - CRUD para categorías
function categoriasInit() {
  const user = requireAuth();
  if (!user) return;

  const form = document.getElementById("formCategoria");
  const tablaBody = document.querySelector("#tablaCategorias tbody");
  const msg = document.getElementById("categoriasMsg");
  const btnIrProductos = document.getElementById("btnIrProductosCat");
  const btnCancelar = document.getElementById("btnCancelarCat");

  function render() {
    const cats = Store.getCategorias();
    tablaBody.innerHTML = "";
    cats.forEach((c) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${c.nombre}</td><td><button data-id="${c.id}" class="edit">Editar</button> <button data-id="${c.id}" class="del">Eliminar</button></td>`;
      tablaBody.appendChild(tr);
    });
    // Trigger update of categoria select in productos if exists
    if (window.updateCategoriaSelect) window.updateCategoriaSelect();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("id_categoria").value;
    const nombre = document.getElementById("nombre_categoria").value.trim();
    if (!nombre) {
      msg.textContent = "Nombre requerido";
      return;
    }

    if (id) {
      const ok = Store.updateCategoria(parseInt(id), nombre);
      msg.textContent = ok ? "Actualizado" : "Error al actualizar";
    } else {
      Store.addCategoria(nombre);
      msg.textContent = "Registrado";
    }
    form.reset();
    render();
    setTimeout(() => (msg.textContent = ""), 2000);
  });

  tablaBody.addEventListener("click", (e) => {
    if (e.target.matches(".edit")) {
      const id = e.target.dataset.id;
      const c = Store.getCategorias().find((x) => x.id == id);
      if (!c) return;
      document.getElementById("id_categoria").value = c.id;
      document.getElementById("nombre_categoria").value = c.nombre;
    }
    if (e.target.matches(".del")) {
      const id = e.target.dataset.id;
      if (!confirm("Eliminar categoría?")) return;
      Store.deleteCategoria(id);
      render();
    }
  });

  btnIrProductos.addEventListener(
    "click",
    () => (location.hash = "#/productos")
  );
  btnCancelar.addEventListener("click", () => {
    form.reset();
  });

  // mostrar saludo con el usuario
  const top = document.querySelector(".top");
  if (top) {
    const info = document.createElement("div");
    info.className = "user-info";
    info.textContent = `Hola, ${user.name}`;
    info.style.marginLeft = "12px";
    top.appendChild(info);
  }

  render();
}
