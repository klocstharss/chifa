// mis-pedidos.js - vista para cliente ver sus pedidos
function misPedidosInit() {
  const user = requireAuth();
  if (!user) return;
  // Mis Pedidos is not available for clients anymore
  if (user.rol == 3) {
    alert("Acceso denegado");
    location.hash = "#/catalogo";
    return;
  }
  const listEl = document.getElementById("misPedidosList");
  const filtroEstado = document.getElementById("filtroEstado");
  const btnPedidosPendientes = document.getElementById("btnPedidosPendientes");
  const noResultsMsg = document.getElementById("noPedidosMessage");

  if (filtroEstado) {
    filtroEstado.addEventListener("change", () => render());
  }

  if (btnPedidosPendientes) {
    btnPedidosPendientes.addEventListener("click", () => {
      filtroEstado.value = "pendiente";
      render();
    });
  }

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
    const countPagadas = pedidos.filter((p) => p.estado === "pagado").length;

    document.getElementById("countPendientes").textContent = countPendientes;
    document.getElementById("countProceso").textContent = countProceso;
    document.getElementById("countEnviados").textContent = countEnviados;
    document.getElementById("countNegados").textContent = countNegados;
    const cp = document.getElementById("countPagadas");
    if (cp) cp.textContent = countPagadas;
  }

  // Función para filtrar pedidos
  function filtrarPedidos(pedidos) {
    const estado = filtroEstado ? filtroEstado.value : "";

    let resultado = pedidos;

    // Filtrar por estado
    if (estado) {
      resultado = resultado.filter((p) => p.estado === estado);
    }

    return resultado;
  }

  function render() {
    // Robust selection: match pedidos by cliente.id, or as fallback by cliente.nombre === user.name
    const dbPedidos = (Store.read().pedidos || []).slice();
    const todosPedidos = dbPedidos
      .filter((p) => {
        if (!p.cliente) return false;
        if (p.cliente.id != null)
          return String(p.cliente.id) === String(user.id);
        // fallback: match by name (for legacy entries)
        return (p.cliente.nombre || "").trim() === (user.name || "").trim();
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha));

    // Actualizar estadísticas (incluye ventas en estado 'pagado')
    const ventasDb = Store.listVentas() || [];
    // map ventas to pedido-like objects when they belong to this user
    const ventasParaUser = ventasDb
      .filter((v) => {
        if (!v.cliente) return false;
        if (v.cliente.id != null)
          return String(v.cliente.id) === String(user.id);
        return (v.cliente.nombre || "").trim() === (user.name || "").trim();
      })
      .map((v) => ({
        id: v.id,
        fecha: v.fecha,
        items: v.items || [],
        total: v.total,
        estado: "pagado",
        notas: "",
        tipo: "venta",
        cliente: v.cliente || null,
      }));

    const merged = todosPedidos.concat(ventasParaUser);
    actualizarEstadisticas(merged);
    const pedidosFiltrados = filtrarPedidos(merged);

    // Clear list safely
    if (!listEl) return;
    listEl.innerHTML = "";

    // Mostrar mensaje si no hay resultados
    if (pedidosFiltrados.length === 0) {
      if (noResultsMsg) noResultsMsg.style.display = "block";
      return;
    } else {
      if (noResultsMsg) noResultsMsg.style.display = "none";
    }

    // Renderizar pedidos filtrados
    pedidosFiltrados.forEach((p) => {
      const d = document.createElement("div");
      d.className = "card pedido-card";

      // Determinar clase para el estado
      const estadoClass = `estado-${p.estado}`;
      const estadoText =
        {
          pendiente: "Pendiente",
          en_proceso: "En proceso",
          enviado: "Enviado",
          negado: "Negado",
          pagado: "Pagada",
        }[p.estado] || p.estado;

      const headerTitle =
        p.tipo === "venta" ? `Venta #${p.id}` : `Pedido #${p.id}`;
      d.innerHTML = `
        <div class="pedido-header">
          <h4>${headerTitle}</h4>
          <span class="${estadoClass}">${estadoText}</span>
        </div>
        <div class="pedido-info">
          <div class="pedido-fecha">${new Date(p.fecha).toLocaleString()}</div>
          <div class="pedido-total">Total: S/${Number(p.total).toFixed(2)}</div>
        </div>
        <div class="pedido-items">
          <h5>Productos:</h5>
          <ul>
            ${(p.items || [])
              .map(
                (i) =>
                  `<li>${i.nombre} x${i.cantidad} - S/${Number(
                    i.precio * i.cantidad
                  ).toFixed(2)}</li>`
              )
              .join("")}
          </ul>
        </div>
        ${
          p.notas
            ? `<div class="pedido-notas"><h5>Notas:</h5><p>${p.notas}</p></div>`
            : ""
        }
      `;

      // Add attribute to allow clicking for details if needed
      d.dataset.pedidoId = p.id;
      listEl.appendChild(d);
    });
  }

  window.addEventListener("store:pedidosChanged", () => render());
  // Also update when new ventas are recorded so they appear in the history
  window.addEventListener("store:ventasChanged", () => render());
  render();
  // alias for router (route contains hyphen)
  window["mis-pedidosInit"] = misPedidosInit;
}
