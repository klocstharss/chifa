// pedidos.js - vista para admin / vendedor
function pedidosInit() {
  const user = requireAuth();
  if (!user) return;
  if (user.rol == 3) {
    alert("Acceso denegado");
    location.hash = "#/catalogo";
    return;
  }
  const tbody = document.querySelector("#tablaPedidos tbody");
  const btnRefresh = document.getElementById("btnRefreshPedidos");
  if (btnRefresh) btnRefresh.addEventListener("click", () => render());
  const filtroEstado = document.getElementById("filtroEstado");
  if (filtroEstado) filtroEstado.addEventListener("change", () => render());
  const busquedaInput = document.getElementById("busquedaPedido");
  if (busquedaInput) busquedaInput.addEventListener("input", () => render());

  // Elementos del modal
  const modal = document.getElementById("modalDetallePedido");
  const closeModal = document.querySelector(".close");
  const btnCancelarModal = document.getElementById("btnCancelarModal");
  const btnGuardarCambios = document.getElementById("btnGuardarCambios");

  // Variables para el pedido seleccionado
  let pedidoSeleccionado = null;

  // Función para actualizar las estadísticas
  function actualizarEstadisticas(pedidos) {
    const countPendientes = pedidos.filter(
      (p) => p.estado === "pendiente"
    ).length;
    const countProceso = pedidos.filter(
      (p) => p.estado === "en_proceso"
    ).length;
    const countEnviados = pedidos.filter((p) => p.estado === "enviado").length;
    const countNegados = pedidos.filter((p) => p.estado === "negado").length;

    const elPend = document.getElementById("countPendientes");
    const elProc = document.getElementById("countProceso");
    const elEnv = document.getElementById("countEnviados");
    const elNeg = document.getElementById("countNegados");

    if (elPend) elPend.textContent = countPendientes;
    if (elProc) elProc.textContent = countProceso;
    if (elEnv) elEnv.textContent = countEnviados;
    if (elNeg) elNeg.textContent = countNegados;
  }

  // Función para filtrar pedidos
  function filtrarPedidos(pedidos) {
    const estado = filtroEstado ? filtroEstado.value : "";
    const busqueda = busquedaInput ? busquedaInput.value.toLowerCase() : "";

    let resultado = pedidos;

    // Filtrar por estado
    if (estado) {
      resultado = resultado.filter((p) => p.estado === estado);
    }

    // Filtrar por búsqueda
    if (busqueda) {
      resultado = resultado.filter((p) => {
        const idMatch = String(p.id).includes(busqueda);
        const clienteMatch =
          p.cliente &&
          p.cliente.nombre &&
          p.cliente.nombre.toLowerCase().includes(busqueda);
        return idMatch || clienteMatch;
      });
    }

    return resultado;
  }

  // Función para abrir el modal con detalles del pedido
  function abrirModalDetalles(pedido) {
    pedidoSeleccionado = pedido;

    // Llenar datos del pedido
    document.getElementById("detalleId").textContent = pedido.id;
    document.getElementById("detalleFecha").textContent = new Date(
      pedido.fecha
    ).toLocaleString();
    document.getElementById("detalleCliente").textContent = pedido.cliente
      ? pedido.cliente.nombre
      : "Sin cliente";
    document.getElementById("detalleEstado").value = pedido.estado;
    document.getElementById("detalleTotal").textContent = `S/${Number(
      pedido.total
    ).toFixed(2)}`;

    // Cargar items del pedido
    const tbodyItems = document.querySelector("#tablaDetalleItems tbody");
    tbodyItems.innerHTML = "";

    (pedido.items || []).forEach((item) => {
      const tr = document.createElement("tr");
      const subtotal = item.precio * item.cantidad;
      tr.innerHTML = `<td>${item.nombre}</td><td>${
        item.cantidad
      }</td><td>S/${Number(item.precio).toFixed(2)}</td><td>S/${Number(
        subtotal
      ).toFixed(2)}</td>`;
      tbodyItems.appendChild(tr);
    });

    // Cargar notas si existen
    document.getElementById("notasPedido").value = pedido.notas || "";

    // Mostrar modal
    modal.style.display = "block";
  }

  // Función para cerrar el modal
  function cerrarModal() {
    modal.style.display = "none";
    pedidoSeleccionado = null;
  }

  // Configurar eventos del modal
  if (closeModal) closeModal.addEventListener("click", cerrarModal);
  if (btnCancelarModal) btnCancelarModal.addEventListener("click", cerrarModal);

  // Guardar cambios del pedido
  if (btnGuardarCambios) {
    btnGuardarCambios.addEventListener("click", () => {
      if (!pedidoSeleccionado) return;

      const nuevoEstado = document.getElementById("detalleEstado").value;
      const notas = document.getElementById("notasPedido").value;

      // Actualizar estado
      const okEstado = Store.updatePedidoStatus(
        pedidoSeleccionado.id,
        nuevoEstado
      );

      if (!okEstado) {
        alert("Error al actualizar el estado del pedido");
        return;
      }

      // Actualizar notas (si existe la función en Store)
      const db = Store.read();
      const pedidoIdx = db.pedidos.findIndex(
        (p) => p.id == pedidoSeleccionado.id
      );
      if (pedidoIdx !== -1) {
        db.pedidos[pedidoIdx].notas = notas;
        Store.write(db);
      }

      // Cerrar modal y actualizar tabla
      cerrarModal();
      render();

      alert("Cambios guardados correctamente");
    });
  }

  // Cerrar modal al hacer clic fuera del contenido
  window.addEventListener("click", (e) => {
    if (e.target === modal) {
      cerrarModal();
    }
  });

  function render() {
    // If the table body isn't present (view not mounted), avoid rendering and exit gracefully
    if (!tbody) return;

    const todosPedidos = Store.listPedidos()
      .slice()
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
    const pedidosFiltrados = filtrarPedidos(todosPedidos);

    // Actualizar estadísticas con todos los pedidos
    actualizarEstadisticas(todosPedidos);

    // Limpiar tabla
    tbody.innerHTML = "";

    // Mostrar mensaje si no hay resultados
    const noResultsMsg = document.getElementById("noPedidosMessage");
    if (pedidosFiltrados.length === 0) {
      if (noResultsMsg) noResultsMsg.style.display = "block";
      return;
    } else {
      if (noResultsMsg) noResultsMsg.style.display = "none";
    }

    // Llenar tabla con pedidos filtrados
    pedidosFiltrados.forEach((p) => {
      const tr = document.createElement("tr");
      const estadoClass = `estado-${p.estado}`;
      const estadoText =
        {
          pendiente: "Pendiente",
          en_proceso: "En proceso",
          enviado: "Enviado",
          negado: "Negado",
        }[p.estado] || p.estado;

      tr.innerHTML = `
        <td>${p.id}</td>
        <td>${new Date(p.fecha).toLocaleString()}</td>
        <td>${p.cliente ? p.cliente.nombre : ""}</td>
        <td>${(p.items || [])
          .map((i) => i.nombre + " x" + i.cantidad)
          .join("<br/>")}</td>
        <td>S/${Number(p.total).toFixed(2)}</td>
        <td><span class="${estadoClass}">${estadoText}</span></td>
        <td>
          <button data-id="${p.id}" class="btn-detalle">Ver detalles</button>
          <button data-id="${
            p.id
          }" class="btn-estado toProceso">En proceso</button>
          <button data-id="${p.id}" class="btn-estado toNegado">Negado</button>
          <button data-id="${
            p.id
          }" class="btn-estado toEnviado">Enviado</button>
          <button data-id="${p.id}" class="btn-delete">Eliminar</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  tbody.addEventListener("click", (e) => {
    // Botón para ver detalles
    if (e.target.matches(".btn-detalle")) {
      const id = e.target.dataset.id;
      const pedido = Store.listPedidos().find((p) => p.id == id);
      if (pedido) {
        abrirModalDetalles(pedido);
      }
      return;
    }

    // Botones para cambiar estado
    if (
      e.target.matches(".toProceso") ||
      e.target.matches(".toNegado") ||
      e.target.matches(".toEnviado")
    ) {
      const id = e.target.dataset.id;
      const estado = e.target.matches(".toProceso")
        ? "en_proceso"
        : e.target.matches(".toNegado")
        ? "negado"
        : "enviado";

      if (confirm(`¿Cambiar el estado del pedido ${id} a ${estado}?`)) {
        const ok = Store.updatePedidoStatus(id, estado);
        if (!ok) return alert("Error al actualizar");
        render();
      }
      return;
    }

    // Botón para eliminar pedido individualmente
    if (e.target.matches(".btn-delete")) {
      const id = e.target.dataset.id;
      if (
        !confirm(`¿Eliminar el pedido ${id}? Esta acción no se puede deshacer.`)
      )
        return;
      const ok = Store.deletePedido(id);
      if (!ok) return alert("Error al eliminar el pedido");
      render();
      alert("Pedido eliminado correctamente");
      return;
    }
  });

  // listen to changes (only render if view is present)
  window.addEventListener("store:pedidosChanged", (e) => {
    try {
      if (document.querySelector("#tablaPedidos tbody")) render();
    } catch (err) {}
  });

  // initial render if view is present
  if (document.querySelector("#tablaPedidos tbody")) render();
}
