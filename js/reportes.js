// reportes.js - filtros y exportes de ventas
function reportesInit() {
  const user = requireAuth();
  if (!user) return;

  const btnIrVentas = document.getElementById("btnIrVentas");
  if (btnIrVentas)
    btnIrVentas.addEventListener("click", () => (location.hash = "#/ventas"));

  const btnFiltrar = document.getElementById("btnFiltrar");
  const btnResetResults = document.getElementById("btnResetResults");
  const btnExportPDFRep = document.getElementById("btnExportPDFRep");

  const tablaBody = document.querySelector("#tablaReportes tbody");
  const totalesEl = document.getElementById("totalesPorMetodo");

  function getFilters() {
    return {
      fecha_inicio: document.getElementById("fecha_inicio").value,
      fecha_fin: document.getElementById("fecha_fin").value,
      tipo: document.getElementById("f_tipo").value,
      metodo: document.getElementById("f_metodo").value,
      busqueda: document.getElementById("q").value.trim(),
    };
  }

  function render() {
    const f = getFilters();
    const ventas = Store.filtrarVentas(f);
    tablaBody.innerHTML = "";
    let total = 0;
    ventas.forEach((v) => {
      const tr = document.createElement("tr");
      const pagosText = (v.pagos || [])
        .map((p) => `${p.metodo}: ${Number(p.monto).toFixed(2)}`)
        .join("<br/>");
      tr.innerHTML = `<td>${v.id}</td><td>${new Date(
        v.fecha
      ).toLocaleString()}</td><td>${
        v.cliente ? v.cliente.nombre : ""
      }</td><td>${
        v.tipo_comprobante || ""
      }</td><td>${pagosText}</td><td>${Number(v.total).toFixed(2)}</td>`;
      tablaBody.appendChild(tr);
      total += Number(v.total || 0);
    });

    const totalsByMetodo = Store.totalesPorMetodo(ventas);
    totalesEl.innerHTML =
      "<h4>Totales por método</h4>" +
      Object.keys(totalsByMetodo)
        .map(
          (m) => `<div>${m}: S/${Number(totalsByMetodo[m]).toFixed(2)}</div>`
        )
        .join("") +
      `<h4>Gran Total: S/${total.toFixed(2)}</h4>`;
  }

  btnFiltrar.addEventListener("click", () => render());

  if (btnResetResults) {
    btnResetResults.addEventListener("click", () => {
      // only admin can clear sales history
      if (!user || user.rol != 1) {
        alert(
          "Acceso restringido: sólo administradores pueden restablecer el historial de ventas."
        );
        return;
      }
      if (
        !confirm(
          "Esta acción eliminará todo el historial de ventas y no se podrá deshacer. ¿Desea continuar?"
        )
      )
        return;
      const res = Store.clearVentas();
      render();
      // feedback temporal
      if (totalesEl) {
        const note = document.createElement("div");
        note.className = "report-note";
        note.textContent = `Historial restablecido (${
          res && res.cleared ? res.cleared : 0
        } ventas eliminadas)`;
        totalesEl.insertAdjacentElement("afterbegin", note);
        setTimeout(() => note.remove(), 3000);
      }
    });
  }

  btnExportPDFRep.addEventListener("click", () => {
    const ventas = Store.filtrarVentas(getFilters());
    if (!ventas.length) {
      alert("No hay ventas para exportar");
      return;
    }
    const totalsByMetodo = Store.totalesPorMetodo(ventas);
    let html = `<div style="font-family:Arial;padding:10px">`;
    html += `<h2>Reporte de Ventas</h2><p>Generado: ${new Date().toLocaleString()}</p>`;
    html +=
      "<h3>Totales por método</h3>" +
      Object.keys(totalsByMetodo)
        .map(
          (m) => `<div>${m}: S/${Number(totalsByMetodo[m]).toFixed(2)}</div>`
        )
        .join("");
    html += `<h3>Detalle</h3><table style="width:100%;border-collapse:collapse"><thead><tr><th style="border:1px solid #ccc;padding:6px">ID</th><th style="border:1px solid #ccc;padding:6px">Fecha</th><th style="border:1px solid #ccc;padding:6px">Cliente</th><th style="border:1px solid #ccc;padding:6px">Tipo</th><th style="border:1px solid #ccc;padding:6px">Pagos</th><th style="border:1px solid #ccc;padding:6px">Total</th></tr></thead><tbody>`;
    ventas.forEach((v) => {
      const pagosText = (v.pagos || [])
        .map((p) => `${p.metodo}: ${Number(p.monto).toFixed(2)}`)
        .join(", ");
      html += `<tr><td style="border:1px solid #ccc;padding:6px">${
        v.id
      }</td><td style="border:1px solid #ccc;padding:6px">${new Date(
        v.fecha
      ).toLocaleString()}</td><td style="border:1px solid #ccc;padding:6px">${
        v.cliente ? v.cliente.nombre : ""
      }</td><td style="border:1px solid #ccc;padding:6px">${
        v.tipo_comprobante || ""
      }</td><td style="border:1px solid #ccc;padding:6px">${pagosText}</td><td style="border:1px solid #ccc;padding:6px">${Number(
        v.total
      ).toFixed(2)}</td></tr>`;
    });
    html += "</tbody></table></div>";

    const opt = {
      margin: 10,
      filename: `reporte_ventas_${new Date().toISOString().slice(0, 10)}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    };
    const container = document.createElement("div");
    container.style.padding = "10px";
    container.innerHTML = html;
    document.body.appendChild(container);
    html2pdf()
      .set(opt)
      .from(container)
      .save()
      .then(() => container.remove());
  });

  // inicializar
  render();

  // saludo
  const top = document.querySelector(".top");
  if (top) {
    const info = document.createElement("div");
    info.className = "user-info";
    info.textContent = `Hola, ${user.name}`;
    info.style.marginLeft = "12px";
    top.appendChild(info);
  }
}
