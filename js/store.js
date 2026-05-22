// store.js - API simple para localStorage
const Store = (() => {
  const LS_KEY = "chifa_db_v1";

  function defaultData() {
    return {
      usuarios: [
        {
          id: 1,
          nro_identidad: "00000001",
          razon_social: "Admin",
          password: "admin",
          rol: 1,
        },
        {
          id: 2,
          nro_identidad: "00000002",
          razon_social: "Vendedor",
          password: "vendedor",
          rol: 2,
        },
        {
          id: 3,
          nro_identidad: "10000000",
          razon_social: "Cliente Demo",
          password: "cliente",
          rol: 3,
        },
      ],
      categorias: [{ id: 1, nombre: "General" }],
      productos: [
        {
          id: 1,
          codigo: "P001",
          nombre: "Arroz",
          detalle: "Arroz 1kg",
          precio: 10.5,
          imagen: "",
          id_categoria: 1,
        },
      ],
      ventas: [],
      temporales: [], // carrito temporal
      pedidos: [], // pedidos realizados por clientes
    };
  }
  // IGV configuration: apply IGV to displayed/sale prices (e.g., 18%)
  const IGV_RATE = 0.18;
  function aplicarIGV(value) {
    const n = Number(value || 0);
    return Math.round(n * (1 + IGV_RATE) * 100) / 100;
  }

  // Pedidos (orders)
  function addPedido(pedido) {
    const db = read(); // pedido: { cliente: { id, nombre, dni }, items, total, estado }
    pedido.id = Date.now();
    pedido.fecha = new Date().toISOString();
    pedido.estado = pedido.estado || "pendiente";
    db.pedidos.push(pedido);
    db.temporales = []; // clear cart
    write(db);
    try {
      window.dispatchEvent(
        new CustomEvent("store:pedidosChanged", {
          detail: { action: "add", pedido },
        })
      );
      window.dispatchEvent(
        new CustomEvent("store:temporalesChanged", {
          detail: { action: "clear" },
        })
      );
    } catch (e) {}
    return pedido;
  }
  function listPedidos() {
    // Ensure we always return an array even if stored DB is missing the property
    return read().pedidos || [];
  }
  function listPedidosByUser(userId) {
    return read().pedidos.filter(
      (p) =>
        p.cliente && p.cliente.id && String(p.cliente.id) === String(userId)
    );
  }
  function updatePedidoStatus(id, estado) {
    const db = read();
    const idx = db.pedidos.findIndex((p) => p.id == id);
    if (idx === -1) return false;
    db.pedidos[idx].estado = estado;
    write(db);
    try {
      window.dispatchEvent(
        new CustomEvent("store:pedidosChanged", {
          detail: { action: "update", pedido: db.pedidos[idx] },
        })
      );
    } catch (e) {}
    return true;
  }

  function deletePedido(id) {
    const db = read();
    const orig = db.pedidos.length;
    db.pedidos = db.pedidos.filter((p) => p.id != id);
    write(db);
    const deleted = db.pedidos.length < orig;
    if (deleted) {
      try {
        window.dispatchEvent(
          new CustomEvent("store:pedidosChanged", {
            detail: { action: "delete", id },
          })
        );
      } catch (e) {}
    }
    return deleted;
  }

  function read() {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) {
      const d = defaultData();
      localStorage.setItem(LS_KEY, JSON.stringify(d));
      return d;
    }
    try {
      const parsed = JSON.parse(raw) || {};
      const d = defaultData();
      
      // Asegurar que los usuarios predeterminados existan
      let usuarios = parsed.usuarios || d.usuarios;
      
      // Verificar si existen los usuarios predeterminados y agregarlos si no existen
      const defaultUsers = d.usuarios;
      defaultUsers.forEach(defaultUser => {
        const exists = usuarios.some(u => u.nro_identidad === defaultUser.nro_identidad);
        if (!exists) {
          usuarios.push(defaultUser);
        }
      });
      
      // Merge parsed DB with defaults so missing arrays/properties are provided
      const merged = Object.assign({}, d, parsed, {
        usuarios: usuarios,
        categorias: parsed.categorias || d.categorias,
        productos: Array.isArray(parsed.productos)
          ? parsed.productos.map((p) => {
              // Strip legacy `stock` field if present
              const { stock, ...rest } = p || {};
              return rest;
            })
          : d.productos,
        ventas: parsed.ventas || d.ventas,
        temporales: parsed.temporales || d.temporales,
        pedidos: parsed.pedidos || d.pedidos,
      });
      
      // Guardar los cambios si se agregaron usuarios predeterminados
      if (usuarios !== parsed.usuarios) {
        write(merged);
      }

      // If any product had legacy 'stock', persist cleaned DB back to localStorage
      const needsCleanup =
        Array.isArray(parsed.productos) &&
        parsed.productos.some(
          (p) => p && Object.prototype.hasOwnProperty.call(p, "stock")
        );
      if (needsCleanup) {
        try {
          write(merged);
        } catch (e) {
          // Fallback in case write is not available for some reason
          localStorage.setItem(LS_KEY, JSON.stringify(merged));
        }
      }

      return merged;
    } catch (e) {
      // If JSON is corrupted, reset to defaults
      const d = defaultData();
      localStorage.setItem(LS_KEY, JSON.stringify(d));
      return d;
    }
  }

  function write(data) {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }

  // Usuarios
  function findUserByNro(nro) {
    const db = read();
    const q = String(nro || "").trim();
    // exact trimmed match first
    let user = db.usuarios.find(
      (u) => String(u.nro_identidad || "").trim() === q
    );
    if (user) return user;
    // fallback: compare numeric form (ignore leading zeros)
    const qNoZeros = q.replace(/^0+/, "");
    if (qNoZeros) {
      user = db.usuarios.find(
        (u) => String(u.nro_identidad || "").replace(/^0+/, "") === qNoZeros
      );
      if (user) return user;
    }
    // last resort: try matching by razon_social (case-insensitive)
    const qLower = q.toLowerCase();
    user = db.usuarios.find(
      (u) =>
        String(u.razon_social || "")
          .toLowerCase()
          .trim() === qLower
    );
    return user;
  }

  function existePersona(nro) {
    return !!findUserByNro(nro);
  }

  function addUser(user) {
    const db = read();
    user.nro_identidad = String(user.nro_identidad || "").trim();
    if (existePersona(user.nro_identidad))
      return { status: false, msg: "DNI ya existe" };
    user.id = Date.now();
    user.password = user.password || user.nro_identidad; // default password
    user.rol = parseInt(user.rol) || 2;
    db.usuarios.push(user);
    write(db);
    return { status: true, id: user.id };
  }

  function getUsuarios() {
    return read().usuarios;
  }
  function getUsuarioById(id) {
    const db = read();
    return db.usuarios.find((u) => u.id == id);
  }
  function updateUsuario(id, payload) {
    const db = read();
    const idx = db.usuarios.findIndex((u) => u.id == id);
    if (idx === -1) return false;
    db.usuarios[idx] = Object.assign({}, db.usuarios[idx], payload);
    write(db);
    return true;
  }
  function deleteUsuario(id) {
    const db = read();
    const orig = db.usuarios.length;
    db.usuarios = db.usuarios.filter((u) => u.id != id);
    write(db);
    return db.usuarios.length < orig;
  }

  // Productos
  function getProductos() {
    return read().productos;
  }
  function addProducto(p) {
    const db = read();
    p.id = Date.now();
    db.productos.push(p);
    write(db);
    return p;
  }
  function updateProducto(id, payload) {
    const db = read();
    const idx = db.productos.findIndex((x) => x.id == id);
    if (idx === -1) return false;
    db.productos[idx] = Object.assign({}, db.productos[idx], payload);
    write(db);
    return true;
  }
  function deleteProducto(id) {
    const db = read();
    db.productos = db.productos.filter((x) => x.id != id);
    write(db);
    return true;
  }

  // Categorías
  function getCategorias() {
    return read().categorias;
  }
  function findCategoriaById(id) {
    const db = read();
    return db.categorias.find((c) => c.id == id);
  }
  function addCategoria(nombre) {
    const db = read();
    const cat = { id: Date.now(), nombre };
    db.categorias.push(cat);
    write(db);
    return cat;
  }
  function updateCategoria(id, nombre) {
    const db = read();
    const idx = db.categorias.findIndex((c) => c.id == id);
    if (idx === -1) return false;
    db.categorias[idx].nombre = nombre;
    write(db);
    return true;
  }
  function deleteCategoria(id) {
    const db = read();
    const origLen = db.categorias.length;
    db.categorias = db.categorias.filter((c) => c.id != id);
    write(db);
    return db.categorias.length < origLen;
  }

  // Temporales (carrito)
  function getTemporales() {
    return read().temporales;
  }

  function findProductoById(id) {
    const db = read();
    return db.productos.find((p) => p.id == id);
  }
  function getCantidadEnTemporales(id_producto) {
    const db = read();
    const t = db.temporales.find((x) => x.id_producto == id_producto);
    return t ? t.cantidad : 0;
  }

  function validarStockProducto(
    id_producto,
    cantidadAdicionalOrDeseada,
    options = { mode: "add" }
  ) {
    // For this app (chifa) products are prepared instantly — stock checks are not required.
    // Keep function for compatibility: return true if product exists.
    const producto = findProductoById(id_producto);
    return !!producto;
  }

  function addOrUpdateTemporal({ id_producto, cantidad }) {
    const db = read();
    const producto = findProductoById(id_producto);
    if (!producto) return { status: false, msg: "Producto no existe" };
    const existing = db.temporales.find((x) => x.id_producto == id_producto);
    const current = existing ? existing.cantidad : 0;

    let item;
    if (existing) {
      existing.cantidad = current + cantidad;
      item = existing;
    } else {
      item = {
        id: Date.now(),
        id_producto,
        nombre: producto.nombre,
        // store temporales precio as price including IGV for sales calculations and receipts
        precio: aplicarIGV(producto.precio),
        cantidad,
      };
      db.temporales.push(item);
    }
    write(db);
    // Emit event so UI (cart) can update live
    try {
      window.dispatchEvent(
        new CustomEvent("store:temporalesChanged", {
          detail: { action: "addOrUpdate", item },
        })
      );
    } catch (e) {}
    return { status: true, item };
  }

  function updateTemporal(id, cantidad) {
    const db = read();
    const idx = db.temporales.findIndex((x) => x.id == id);
    if (idx === -1) return { status: false, msg: "Temporal no encontrado" };
    const t = db.temporales[idx];
    const producto = findProductoById(t.id_producto);
    if (!producto) return { status: false, msg: "Producto no encontrado" };
    t.cantidad = cantidad;
    write(db);
    try {
      window.dispatchEvent(
        new CustomEvent("store:temporalesChanged", {
          detail: { action: "update", item: t },
        })
      );
    } catch (e) {}
    return { status: true, item: t };
  }

  function deleteTemporal(id) {
    const db = read();
    const origLen = db.temporales.length;
    db.temporales = db.temporales.filter((x) => x.id != id);
    write(db);
    const ok = db.temporales.length < origLen;
    try {
      window.dispatchEvent(
        new CustomEvent("store:temporalesChanged", {
          detail: { action: "delete", id },
        })
      );
    } catch (e) {}
    return { status: ok };
  }

  function clearTemporales() {
    const db = read();
    db.temporales = [];
    write(db);
    try {
      window.dispatchEvent(
        new CustomEvent("store:temporalesChanged", {
          detail: { action: "clear" },
        })
      );
    } catch (e) {}
  }

  // Ventas
  function getTemporalesTotal() {
    const db = read();
    const temporales = db.temporales || [];
    return temporales.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  }

  function completarVenta(clienteObj, tipo_comprobante, id_vendedor) {
    // Backwards compatible: completa venta sin datos de pagos (asume pago al contado)
    return completarVentaConPago(clienteObj, tipo_comprobante, id_vendedor, [
      { metodo: "efectivo", monto: getTemporalesTotal() },
    ]);
  }

  function completarVentaConPago(
    clienteObj,
    tipo_comprobante,
    id_vendedor,
    pagos
  ) {
    const db = read();
    const temporales = db.temporales;
    if (!temporales || temporales.length === 0)
      return { status: false, msg: "Carrito vacío" };

    // Stock validation removed: products are prepared on demand. Ensure product exists.
    for (const it of temporales) {
      const p = db.productos.find((x) => x.id == it.id_producto);
      if (!p) return { status: false, msg: "Producto no encontrado" };
    }

    const total = temporales.reduce(
      (acc, it) => acc + it.precio * it.cantidad,
      0
    );
    const totalPagos = (pagos || []).reduce(
      (s, p) => s + Number(p.monto || 0),
      0
    );
    if (totalPagos < total)
      return { status: false, msg: "Pagos insuficientes" };

    const change = Math.round((totalPagos - total) * 100) / 100;
    const venta = {
      id: Date.now(),
      fecha: new Date().toISOString(),
      cliente: clienteObj || null,
      tipo_comprobante,
      items: temporales.map((i) => ({ ...i })),
      total,
      vendedor: id_vendedor || null,
      pagos,
      totalPagos,
      change,
    };
    db.ventas.push(venta);
    db.temporales = [];
    write(db);
    try {
      window.dispatchEvent(
        new CustomEvent("store:ventasChanged", { detail: { venta } })
      );
      window.dispatchEvent(
        new CustomEvent("store:temporalesChanged", {
          detail: { action: "clear" },
        })
      );
    } catch (e) {}

    // If the venta is associated to a cliente, create an associated pedido
    try {
      if (venta.cliente) {
        addPedido({
          cliente: venta.cliente,
          items: venta.items,
          total: venta.total,
        });
      }
    } catch (e) {
      // ignore
    }

    return { status: true, venta };
  }

  function addVenta(v) {
    const db = read();
    v.id = Date.now();
    db.ventas.push(v);
    write(db);
    return v;
  }
  function listVentas() {
    return read().ventas;
  }

  function clearVentas() {
    const db = read();
    const orig = db.ventas.length;
    db.ventas = [];
    write(db);
    try {
      window.dispatchEvent(
        new CustomEvent("store:ventasChanged", { detail: { action: "clear" } })
      );
    } catch (e) {}
    return { status: true, cleared: orig };
  }

  function filtrarVentas({
    fecha_inicio,
    fecha_fin,
    tipo = "",
    metodo = "",
    busqueda = "",
  } = {}) {
    let ventas = read().ventas.slice();
    if (fecha_inicio) {
      const fi = new Date(fecha_inicio);
      ventas = ventas.filter((v) => new Date(v.fecha) >= fi);
    }
    if (fecha_fin) {
      const ff = new Date(fecha_fin);
      // include the whole day
      ff.setHours(23, 59, 59, 999);
      ventas = ventas.filter((v) => new Date(v.fecha) <= ff);
    }
    if (tipo)
      ventas = ventas.filter(
        (v) => (v.tipo_comprobante || "").toLowerCase() === tipo.toLowerCase()
      );
    if (metodo) {
      ventas = ventas.filter((v) =>
        (v.pagos || []).some(
          (p) => (p.metodo || "").toLowerCase() === metodo.toLowerCase()
        )
      );
    }
    if (busqueda) {
      const q = busqueda.toLowerCase();
      ventas = ventas.filter((v) => {
        const cliente = v.cliente
          ? (v.cliente.nombre || "") + " " + (v.cliente.dni || "")
          : "";
        if (
          (v.id && String(v.id).includes(q)) ||
          cliente.toLowerCase().includes(q)
        )
          return true;
        // search item names
        if (
          (v.items || []).some((i) =>
            (i.nombre || "").toLowerCase().includes(q)
          )
        )
          return true;
        return false;
      });
    }
    return ventas;
  }

  function totalesPorMetodo(ventas) {
    const totals = {};
    (ventas || []).forEach((v) => {
      if (v.pagos && v.pagos.length) {
        v.pagos.forEach((p) => {
          const m = p.metodo || "otro";
          totals[m] = (totals[m] || 0) + Number(p.monto || 0);
        });
      } else {
        // fallback: allocate to 'efectivo'
        totals["efectivo"] = (totals["efectivo"] || 0) + (v.total || 0);
      }
    });
    return totals;
  }

  return {
    read,
    write,
    findUserByNro,
    // User management
    getUsuarios,
    getUsuarioById,
    addUser,
    updateUsuario,
    deleteUsuario,
    getCategorias,
    findCategoriaById,
    addCategoria,
    updateCategoria,
    deleteCategoria,
    getProductos,
    addProducto,
    updateProducto,
    deleteProducto,
    findProductoById,
    getTemporales,
    addOrUpdateTemporal,
    updateTemporal,
    deleteTemporal,
    clearTemporales,
    getTemporalesTotal,
    completarVenta,
    completarVentaConPago,
    addVenta,
    listVentas,
    filtrarVentas,
    totalesPorMetodo,
    clearVentas,
    addPedido,
    listPedidos,
    listPedidosByUser,
    updatePedidoStatus,
    deletePedido,
    // Utility: get price including IGV
    aplicarIGV,
  };
})();
