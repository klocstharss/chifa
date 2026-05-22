// cart.js - UI persistente del carrito (botón flotante + modal)
(function () {
  function formatCurrency(n) {
    return Number(n).toLocaleString("es-PE", {
      style: "currency",
      currency: "PEN",
    });
  }

  function createFloatingButton() {
    const btn = document.createElement("button");
    btn.className = "cart-button";
    btn.innerHTML = '<span class="icon">🛒</span><span class="badge">0</span>';
    btn.title = "Ver carrito";
    document.body.appendChild(btn);
    return btn;
  }

  function updateCartVisibility() {
    const btn = document.querySelector(".cart-button");
    const modal = document.querySelector(".cart-modal");
    if (!btn) return;
    const hash = location.hash || "#/login";
    const hiddenOn = ["#/login", "#/registro"];
    if (hiddenOn.includes(hash)) {
      btn.style.display = "none";
      if (modal) modal.classList.remove("open");
    } else btn.style.display = "";
  }

  function createModal() {
    const modal = document.createElement("div");
    modal.className = "cart-modal";
    modal.innerHTML = `
      <div class="cart-modal-inner">
        <h3>Carrito</h3>
        <div class="cart-items"><table><thead><tr><th>Nombre</th><th>Precio</th><th>Cant.</th><th>Subtotal</th><th></th></tr></thead><tbody></tbody></table></div>
        <div class="cart-footer"><div class="total">Total: ${formatCurrency(
          0
        )}</div>
        <div class="actions"><button class="checkoutBtn">Ir a checkout</button> <button class="closeCart">Cerrar</button></div></div>
      </div>`;
    document.body.appendChild(modal);
    return modal;
  }

  function updateUI() {
    const temporales = Store.getTemporales() || [];
    const btn = document.querySelector(".cart-button");
    const badge = btn && btn.querySelector(".badge");
    if (badge) badge.textContent = temporales.length;

    const modal = document.querySelector(".cart-modal");
    if (!modal) return;
    const tbody = modal.querySelector("tbody");
    tbody.innerHTML = "";
    let total = 0;
    temporales.forEach((t) => {
      const tr = document.createElement("tr");
      const sub = t.precio * t.cantidad;
      total += sub;
      tr.innerHTML = `<td>${t.nombre}</td><td>${formatCurrency(
        t.precio
      )}</td><td>${t.cantidad}</td><td>${formatCurrency(
        sub
      )}</td><td><button class="editItem" data-id="${
        t.id
      }">✏️</button> <button class="delItem" data-id="${
        t.id
      }">🗑️</button></td>`;
      tbody.appendChild(tr);
    });
    modal.querySelector(".total").textContent =
      "Total: " + formatCurrency(total);
    // Set checkout button label depending on user role (clients see 'Pedir ahora')
    const cur = localStorage.getItem("chifa_current_user");
    const checkoutBtn = modal.querySelector(".checkoutBtn");
    if (checkoutBtn) {
      if (!cur) checkoutBtn.textContent = "Ir a checkout";
      else {
        const user = JSON.parse(cur);
        checkoutBtn.textContent =
          user.rol == 3 ? "Pedir ahora" : "Ir a checkout";
      }
    }
  }

  function setup() {
    const btn = createFloatingButton();
    const modal = createModal();

    btn.addEventListener("click", () => modal.classList.add("open"));
    modal.addEventListener("click", (e) => {
      if (e.target.classList.contains("closeCart"))
        modal.classList.remove("open");
      if (e.target.classList.contains("checkoutBtn")) {
        modal.classList.remove("open");
        location.hash = "#/ventas";
      }
      if (e.target.matches(".editItem")) {
        const id = e.target.dataset.id;
        const qty = prompt("Nueva cantidad", "1");
        const cantidad = parseInt(qty) || 0;
        if (cantidad <= 0) return alert("Cantidad inválida");
        const res = Store.updateTemporal(id, cantidad);
        if (!res.status) alert(res.msg || "Error");
        updateUI();
      }
      if (e.target.matches(".delItem")) {
        const id = e.target.dataset.id;
        if (!confirm("Eliminar del carrito?")) return;
        Store.deleteTemporal(id);
        updateUI();
      }
    });

    // close on ESC
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") modal.classList.remove("open");
    });

    // listen to store events
    window.addEventListener("store:temporalesChanged", () => updateUI());

    // hide/show on route change
    window.addEventListener("hashchange", () => updateCartVisibility());

    // initial
    updateCartVisibility();
    updateUI();
  }

  // bootstrap on load
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", setup);
  else setup();
})();
