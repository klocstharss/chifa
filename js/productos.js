// productos.js - lógica para la vista de productos
function productosInit() {
  const user = requireAuth();
  if (!user) return;

  function formatCurrency(n) {
    return Number(n).toLocaleString("es-PE", {
      style: "currency",
      currency: "PEN",
    });
  }

  const form = document.getElementById("formProducto");
  const tablaBody = document.querySelector("#tablaProductos tbody");
  const msg = document.getElementById("productosMsg");
  const btnNuevo = document.getElementById("btnNuevoProducto");
  const btnCancelar = document.getElementById("btnCancelar");

  function resetForm() {
    form.reset();
    document.getElementById("id_producto").value = "";
  }

  function render() {
    const productos = Store.getProductos();
    tablaBody.innerHTML = "";
    productos.forEach((p) => {
      const tr = document.createElement("tr");
      const categoria = Store.findCategoriaById
        ? Store.findCategoriaById(p.id_categoria)
        : null;
      const nombreCat = categoria ? categoria.nombre : "Sin categoría";
      tr.innerHTML = `
        <td><img src="${p.imagen || "assets/no-image.png"}" class="thumb"/></td>
        <td>${p.nombre}</td>
        <td>${nombreCat}</td>
        <td>${formatCurrency(
          Store.aplicarIGV(p.precio)
        )} <small style="color:#666">(incl. IGV)</small></td>
        <td>
          <button data-id="${p.id}" class="add">Agregar</button>
          <button data-id="${p.id}" class="edit">Editar</button>
          <button data-id="${p.id}" class="del">Eliminar</button>
        </td>`;
      tablaBody.appendChild(tr);
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("id_producto").value;
    const codigo = document.getElementById("codigo").value.trim();
    const nombre = document.getElementById("nombre").value.trim();
    const id_categoria =
      parseInt(document.getElementById("id_categoria").value) || 1;
    const detalle = document.getElementById("detalle").value.trim();
    const precio = parseFloat(document.getElementById("precio").value) || 0;

    const file = document.getElementById("imagen").files[0];

    let imagenData = "";
    if (file) {
      imagenData = await readFileAsDataURL(file);
    }

    if (!nombre) {
      msg.textContent = "Nombre requerido";
      setTimeout(() => (msg.textContent = ""), 2000);
      return;
    }

    if (id) {
      const payload = { codigo, nombre, detalle, precio, id_categoria };
      if (imagenData) payload.imagen = imagenData;
      const ok = Store.updateProducto(id, payload);
      msg.textContent = ok ? "Actualizado" : "Error al actualizar";
    } else {
      Store.addProducto({
        codigo,
        nombre,
        detalle,
        precio,
        imagen: imagenData,
        id_categoria,
      });
      msg.textContent = "Registrado";
    }
    resetForm();
    render();
    setTimeout(() => (msg.textContent = ""), 2000);
  });

  tablaBody.addEventListener("click", (e) => {
    if (e.target.matches(".add")) {
      const id = e.target.dataset.id;
      const prod = Store.getProductos().find((x) => x.id == id);
      if (!prod) return;
      const qtyStr = prompt("Cantidad a vender", "1");
      const cantidad = parseInt(qtyStr) || 0;
      if (cantidad <= 0) {
        msg.textContent = "Cantidad inválida";
        setTimeout(() => (msg.textContent = ""), 2000);
        return;
      }
      const res = Store.addOrUpdateTemporal({ id_producto: prod.id, cantidad });
      msg.textContent = res.status ? "Agregado al carrito" : res.msg;
      render();
      setTimeout(() => (msg.textContent = ""), 2000);
      return;
    }

    if (e.target.matches(".edit")) {
      const id = e.target.dataset.id;
      const prod = Store.getProductos().find((x) => x.id == id);
      if (!prod) return;
      document.getElementById("id_producto").value = prod.id;
      document.getElementById("codigo").value = prod.codigo;
      document.getElementById("nombre").value = prod.nombre;
      document.getElementById("id_categoria").value = prod.id_categoria || 1;
      document.getElementById("detalle").value = prod.detalle;
      document.getElementById("precio").value = prod.precio;
    }
    if (e.target.matches(".del")) {
      const id = e.target.dataset.id;
      if (!confirm("Eliminar producto?")) return;
      Store.deleteProducto(id);
      render();
    }
  });

  btnNuevo.addEventListener("click", resetForm);
  btnCancelar.addEventListener("click", resetForm);

  // Manejo de categorías: carga el select con las categorías actuales
  window.updateCategoriaSelect = function () {
    const sel = document.getElementById("id_categoria");
    if (!sel) return;
    sel.innerHTML = "";
    Store.getCategorias().forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.nombre;
      sel.appendChild(opt);
    });
  };

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
  }

  updateCategoriaSelect();
  render();
}
