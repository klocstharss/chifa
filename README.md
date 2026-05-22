# Chifa - Frontend local (HTML/CSS/JS)

Pequeña app migrada a frontend puro usando localStorage.

Cómo usar

1. Abre `app/index.html` en el navegador (o sirve con un servidor local) .
2. Login de prueba: DNI `00000001` / contraseña `admin` (Administrador) o `00000002` / `vendedor` (Vendedor).
3. Navega entre `Productos`, `Ventas`, `Categorías` y (si eres admin) `Usuarios`.
4. Las imágenes se guardan como base64 en localStorage.
5. Exporta ventas a PDF desde la vista `Reportes` (Exportar PDF) y en la vista `Ventas` puedes abrir el recibo de una venta completada.
6. Checkout: en la vista `Ventas` puedes agregar uno o varios pagos (Yape, Plin). Cada pago puede incluir número de operación y comprobante (imagen o PDF). Se validan tipos (jpg/png/pdf) y tamaño máximo (2MB). El sistema valida que la suma de pagos cubra el total y calcula cambio automáticamente. Los precios mostrados incluyen IGV.
7. Reportes: en la vista `Reportes` puedes filtrar por fecha, tipo de comprobante y método de pago; generar un PDF descargable (Exportar PDF) con el detalle y totales por método.
   Notas

- Los datos se guardan en localStorage bajo la clave `chifa_db_v1`. Para reiniciar, borra esa entrada o usa las herramientas del navegador.
- No hay backend: todo es local y para demostración.

Pruebas básicas a realizar

- Registrar/editar/eliminar productos
- Añadir al carrito y completar ventas (no hay gestión de stock, los platos se preparan al instante)
- CRUD de categorías y usuarios
- Exportar PDF de ventas desde Reportes
- Rol cliente: los clientes pueden registrarse, ver el catálogo, añadir al carrito y crear pedidos; los pedidos llegan a Admin/Vendedor y pueden cambiar estado (pendiente → en_proceso / negado / enviado)

Si quieres que haga un bundle (minificación), o que lo convierta a un SPA con rutas limpias, dime y lo hago.
