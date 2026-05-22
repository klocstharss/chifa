// ventas.js - manejo de carrito y ventas
function ventasInit() {
  const user = requireAuth();
  if (!user) return;

  const tablaBody = document.querySelector("#tablaTemporales tbody");
  const totalEl = document.getElementById("carritoTotal");
  const ventasListEl = document.getElementById("ventasList");
  const msg = document.getElementById("ventaMsg");
  const btnIrProductos = document.getElementById("btnIrProductos");
  const btnLogoutVenta = document.getElementById("btnLogoutVenta");

  function render() {
    const temporales = Store.getTemporales();
    tablaBody.innerHTML = "";
    let total = 0;
    temporales.forEach((t) => {
      const tr = document.createElement("tr");
      const subtotal = t.precio * t.cantidad;
      total += subtotal;
      tr.innerHTML = `
        <td>${t.nombre}</td>
        <td>${formatCurrency(t.precio)}</td>
        <td>${t.cantidad}</td>
        <td>${formatCurrency(subtotal)}</td>
        <td>
          <button data-id="${t.id}" class="upd">Editar</button>
          <button data-id="${t.id}" class="del">Eliminar</button>
        </td>`;
      tablaBody.appendChild(tr);
    });
    totalEl.textContent = "Total: " + formatCurrency(total);
    renderVentasList();
  }

  function renderVentasList() {
    const ventas = Store.listVentas();
    ventasListEl.innerHTML = "";
    if (!ventas.length) {
      ventasListEl.innerHTML = "<p>No hay ventas</p>";
      return;
    }
    ventas.forEach((v) => {
      const d = document.createElement("div");
      d.className = "card";
      d.innerHTML = `<strong>${v.fecha}</strong> - ${
        v.cliente ? v.cliente.nombre : "Cliente genérico"
      } - Total: ${formatCurrency(v.total)} <button data-id="${
        v.id
      }" class="verVenta">Ver</button>`;
      ventasListEl.appendChild(d);
    });

    // handler para ver venta
    ventasListEl.addEventListener("click", (e) => {
      if (e.target.matches(".verVenta")) {
        const id = e.target.dataset.id;
        const venta = Store.listVentas().find((x) => x.id == id);
        if (!venta) return;
        const win = window.open("", "_blank");
        const html = `<!doctype html><html><head><meta charset="utf-8"><title>Venta ${
          venta.id
        }</title><style>body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse}td,th{padding:6px;border:1px solid #ccc}button.print{background:#1976d2;color:#fff;border:none;padding:8px 12px;border-radius:4px;cursor:pointer}</style></head><body><h2>Venta ${
          venta.id
        }</h2><div style="margin:8px 0"><button class="print" onclick="window.print()">Imprimir</button></div><p>Fecha: ${
          venta.fecha
        }</p><p>Cliente: ${
          venta.cliente ? venta.cliente.nombre : "Genérico"
        }</p><table><thead><tr><th>Nombre</th><th>Precio</th><th>Cantidad</th><th>Subtotal</th></tr></thead><tbody>${venta.items
          .map(
            (i) =>
              `<tr><td>${i.nombre}</td><td>${formatCurrency(
                i.precio
              )}</td><td>${i.cantidad}</td><td>${formatCurrency(
                i.precio * i.cantidad
              )}</td></tr>`
          )
          .join("")}</tbody></table><h3>Total: ${formatCurrency(
          venta.total
        )}</h3></body></html>`;
        win.document.write(html);
        win.document.close();
      }
    });
  }

  tablaBody.addEventListener("click", (e) => {
    if (e.target.matches(".upd")) {
      const id = e.target.dataset.id;
      const qtyStr = prompt("Nueva cantidad", "1");
      const cantidad = parseInt(qtyStr) || 0;
      if (cantidad <= 0) {
        msg.textContent = "Cantidad inválida";
        setTimeout(() => (msg.textContent = ""), 2000);
        return;
      }
      const res = Store.updateTemporal(id, cantidad);
      msg.textContent = res.status ? "Cantidad actualizada" : res.msg;
      render();
      setTimeout(() => (msg.textContent = ""), 2000);
      return;
    }
    if (e.target.matches(".del")) {
      const id = e.target.dataset.id;
      if (!confirm("Eliminar del carrito?")) return;
      Store.deleteTemporal(id);
      render();
    }
  });

  // Pagos local state
  let pagos = [];

  function renderPayments() {
    const tbody = document.querySelector("#paymentsTable tbody");
    if (!tbody) return;
    tbody.innerHTML = "";
    pagos.forEach((p, i) => {
      const tr = document.createElement("tr");
      const comproHtml = p.comprobante
        ? `<a href="${p.comprobante}" target="_blank">Ver</a>`
        : "";
      tr.innerHTML = `<td>${p.metodo}</td><td>${formatCurrency(
        p.monto
      )}</td><td>${
        p.nro_operacion || ""
      }</td><td>${comproHtml}</td><td><button data-i="${i}" class="delPago">Eliminar</button></td>`;
      tbody.appendChild(tr);
    });
    const total = Store.getTemporales().reduce(
      (acc, it) => acc + it.precio * it.cantidad,
      0
    );
    const pagado = pagos.reduce((acc, p) => acc + Number(p.monto || 0), 0);
    const falta = Math.round((total - pagado) * 100) / 100;
    const remEl = document.getElementById("remainingToPay");
    if (remEl)
      remEl.textContent = "Falta pagar: " + formatCurrency(Math.max(0, falta));
    const btnConfirm = document.getElementById("btnConfirmPayment");
    if (btnConfirm) btnConfirm.disabled = pagado < total;
  }

  // preview del comprobante al seleccionar archivo
  const paymentComprobanteEl = document.getElementById("paymentComprobante");
  const comprobantePreview = document.getElementById("comprobantePreview");
  const paymentMethodEl = document.getElementById("paymentMethod");
  const yapeQrEl = document.getElementById("yapeQr");
  const copyYapeBtn = document.getElementById("copyYape");
  const yapeNumberEl = document.getElementById("yapeNumber");

  // Show/Hide QR section depending on selected payment method
  function updateYapeVisibility() {
    if (!paymentMethodEl || !yapeQrEl) return;
    yapeQrEl.style.display =
      paymentMethodEl.value === "yape" ? "block" : "none";
  }
  const paymentAmountEl = document.getElementById("paymentAmount");
  const paymentOperacionEl = document.getElementById("paymentOperacion");
  const yapeMontoEl = document.getElementById("yapeMonto");
  const yapeOperacionDisplayEl = document.getElementById(
    "yapeOperacionDisplay"
  );

  function updateYapeDetails() {
    if (yapeMontoEl && paymentAmountEl) {
      const val = parseFloat(paymentAmountEl.value) || 0;
      yapeMontoEl.textContent = formatCurrency(val);
    }
    if (yapeOperacionDisplayEl && paymentOperacionEl) {
      const op = (paymentOperacionEl.value || "").trim();
      yapeOperacionDisplayEl.textContent = op ? op : "-";
    }
  }

  if (paymentMethodEl) {
    paymentMethodEl.addEventListener("change", () => {
      updateYapeVisibility();
      updateYapeDetails();
    });
    updateYapeVisibility();
  }
  if (copyYapeBtn && yapeNumberEl) {
    copyYapeBtn.addEventListener("click", () => {
      const num = yapeNumberEl.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(num).then(
          () => alert("Número copiado al portapapeles"),
          () => alert("Copie manualmente: " + num)
        );
      } else {
        alert("Copie manualmente: " + num);
      }
    });
  }
  if (paymentAmountEl)
    paymentAmountEl.addEventListener("input", updateYapeDetails);
  if (paymentOperacionEl)
    paymentOperacionEl.addEventListener("input", updateYapeDetails);
  // Ensure initial display is correct
  updateYapeDetails();

  if (paymentComprobanteEl && comprobantePreview) {
    paymentComprobanteEl.addEventListener("change", () => {
      const file = paymentComprobanteEl.files[0];
      comprobantePreview.innerHTML = "";
      if (!file) return;
      const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
      const maxSize = 2 * 1024 * 1024; // 2MB
      if (!allowedTypes.includes(file.type)) {
        comprobantePreview.textContent = "Tipo no permitido (jpg/png/pdf)";
        paymentComprobanteEl.value = "";
        setTimeout(() => (comprobantePreview.textContent = ""), 3000);
        return;
      }
      if (file.size > maxSize) {
        comprobantePreview.textContent = "Archivo demasiado grande (máx 2MB)";
        paymentComprobanteEl.value = "";
        setTimeout(() => (comprobantePreview.textContent = ""), 3000);
        return;
      }
      if (file.type === "application/pdf") {
        comprobantePreview.innerHTML = `<a href="#" id="previewPdfLink">Ver PDF seleccionado</a>`;
        const link = comprobantePreview.querySelector("#previewPdfLink");
        readFileAsDataURL(file)
          .then((data) => {
            link.href = data;
            link.target = "_blank";
          })
          .catch(() => {});
      } else {
        const img = document.createElement("img");
        img.style.maxWidth = "200px";
        img.style.maxHeight = "200px";
        readFileAsDataURL(file)
          .then((data) => {
            img.src = data;
            comprobantePreview.appendChild(img);
          })
          .catch(() => {});
      }
    });
  }

  // agregar pago (con validación en el momento de agregar)
  document
    .getElementById("btnAddPayment")
    .addEventListener("click", async () => {
      const metodo = document.getElementById("paymentMethod").value;
      const monto =
        parseFloat(document.getElementById("paymentAmount").value) || 0;
      const nro =
        (document.getElementById("paymentOperacion") || {}).value || "";
      const fileInput = document.getElementById("paymentComprobante");
      if (monto <= 0) {
        msg.textContent = "Monto inválido";
        setTimeout(() => (msg.textContent = ""), 2000);
        return;
      }
      // If Yape, require operation number (user must paste the transacción/número)
      if (metodo === "yape" && !nro) {
        msg.textContent = "Ingrese número de operación para Yape";
        setTimeout(() => (msg.textContent = ""), 3000);
        return;
      }
      let comprobanteData = "";
      if (fileInput && fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
        const maxSize = 2 * 1024 * 1024;
        if (!allowedTypes.includes(file.type)) {
          msg.textContent = "Tipo de comprobante no permitido (jpg/png/pdf)";
          setTimeout(() => (msg.textContent = ""), 3000);
          fileInput.value = "";
          comprobantePreview.innerHTML = "";
          return;
        }
        if (file.size > maxSize) {
          msg.textContent = "Comprobante demasiado grande (máx 2MB)";
          setTimeout(() => (msg.textContent = ""), 3000);
          fileInput.value = "";
          comprobantePreview.innerHTML = "";
          return;
        }
        try {
          comprobanteData = await readFileAsDataURL(file);
        } catch (e) {
          console.error(e);
        }
      }
      pagos.push({
        metodo,
        monto,
        nro_operacion: nro,
        comprobante: comprobanteData,
      });
      document.getElementById("paymentAmount").value = "";
      if (fileInput) fileInput.value = "";
      document.getElementById("paymentOperacion").value = "";
      comprobantePreview.innerHTML = "";
      renderPayments();
    });

  document.getElementById("paymentsTable").addEventListener("click", (e) => {
    if (e.target.matches(".delPago")) {
      const idx = parseInt(e.target.dataset.i);
      pagos.splice(idx, 1);
      renderPayments();
    }
  });

  document.getElementById("btnClearPayments").addEventListener("click", () => {
    pagos = [];
    renderPayments();
  });

  document.getElementById("btnConfirmPayment").addEventListener("click", () => {
    // Collect cliente and tipo
    const cliente = {
      nombre: document.getElementById("nombre_cliente").value.trim(),
      dni: document.getElementById("dni_cliente").value.trim(),
      direccion: document.getElementById("direccion_cliente").value.trim(),
    };
    const tipo = document.getElementById("tipo_comprobante").value;
    // If cliente info not provided in form but user is logged in, associate venta to user
    const clienteParam = cliente.nombre
      ? cliente
      : user
      ? { id: user.id, nombre: user.name }
      : null;
    const res = Store.completarVentaConPago(clienteParam, tipo, user.id, pagos);
    if (!res.status) {
      msg.textContent = res.msg;
      setTimeout(() => (msg.textContent = ""), 2000);
      return;
    }
    msg.textContent = "Venta completada";
    // abrir recibo
    const venta = res.venta;
    const win = window.open("", "_blank");
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Venta ${
      venta.id
    }</title><style>body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse}td,th{padding:6px;border:1px solid #ccc}button.print{background:#1976d2;color:#fff;border:none;padding:8px 12px;border-radius:4px;cursor:pointer}</style></head><body><h2>Venta ${
      venta.id
    }</h2><div style="margin:8px 0"><button class="print" onclick="window.print()">Imprimir</button></div><p>Fecha: ${
      venta.fecha
    }</p><p>Cliente: ${
      venta.cliente ? venta.cliente.nombre : "Genérico"
    }</p><table><thead><tr><th>Nombre</th><th>Precio</th><th>Cantidad</th><th>Subtotal</th></tr></thead><tbody>${venta.items
      .map(
        (i) =>
          `<tr><td>${i.nombre}</td><td>${formatCurrency(i.precio)}</td><td>${
            i.cantidad
          }</td><td>${formatCurrency(i.precio * i.cantidad)}</td></tr>`
      )
      .join("")}</tbody></table><h3>Total: ${formatCurrency(
      venta.total
    )}</h3><h4>Pagos: ${venta.pagos
      .map((p) => p.metodo + ": " + p.monto)
      .join(", ")} </h4><h4>Cambio: ${formatCurrency(
      venta.change || 0
    )}</h4></body></html>`;
    win.document.write(html);
    win.document.close();

    pagos = [];
    render();
    renderPayments();
    setTimeout(() => (msg.textContent = ""), 2000);
  });

  function formatCurrency(n) {
    return Number(n).toLocaleString("es-PE", {
      style: "currency",
      currency: "PEN",
    });
  }

  btnIrProductos.addEventListener("click", () => {
    const cur = localStorage.getItem("chifa_current_user");
    if (cur && JSON.parse(cur).rol == 3) location.hash = "#/catalogo";
    else location.hash = "#/productos";
  });
  btnLogoutVenta.addEventListener("click", () => logout());

  // mostrar saludo con el usuario
  const top = document.querySelector(".top");
  if (top) {
    const info = document.createElement("div");
    info.className = "user-info";
    info.textContent = `Hola, ${user.name}`;
    info.style.marginLeft = "12px";
    top.appendChild(info);
  }

  // actualizar lista de ventas si cambia el store (ej. historial restablecido)
  window.addEventListener("store:ventasChanged", (e) => {
    // si la acción es 'clear' o 'add' o similar, re-renderizamos
    try {
      renderVentasList();
    } catch (err) {}
  });

  render();
}
