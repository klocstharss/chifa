// debug.js - global runtime error capture and simple overlay for easier debugging
(function () {
  function formatError(e) {
    try {
      if (typeof e === "string") return e;
      if (e && e.stack) return e.stack;
      if (e && e.message) return e.message;
      return JSON.stringify(e);
    } catch (err) {
      return String(e);
    }
  }

  function showOverlay(title, details) {
    let overlay = document.getElementById("debugOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "debugOverlay";
      overlay.style =
        "position:fixed;left:10px;right:10px;top:10px;background:#fff;border:2px solid #b00;padding:12px;z-index:99999;max-height:70vh;overflow:auto;box-shadow:0 6px 18px rgba(0,0,0,0.2)";
      overlay.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong id="debugTitle"></strong><div><button id="debugCopy">Copiar</button> <button id="debugClose">Cerrar</button></div></div><pre id="debugDetails" style="white-space:pre-wrap;font-size:12px"></pre>`;
      document.body.appendChild(overlay);
      document
        .getElementById("debugClose")
        .addEventListener("click", () => overlay.remove());
      document.getElementById("debugCopy").addEventListener("click", () => {
        const text = document.getElementById("debugDetails").textContent || "";
        if (navigator.clipboard && navigator.clipboard.writeText)
          navigator.clipboard.writeText(text);
        else alert("Copia manual: " + text.substring(0, 2000));
      });
    }
    document.getElementById("debugTitle").textContent = title;
    document.getElementById("debugDetails").textContent = details;
    try {
      localStorage.setItem("chifa_last_error", details);
    } catch (e) {}
  }

  window.addEventListener("error", (ev) => {
    try {
      const msg = `${ev.message} at ${ev.filename}:${ev.lineno}:${
        ev.colno
      }\n\n${ev.error && ev.error.stack ? ev.error.stack : ""}`;
      console.error("Global error captured:", ev.error || ev.message, ev);
      showOverlay("Runtime error", msg);
    } catch (e) {
      console.error(e);
    }
  });

  window.addEventListener("unhandledrejection", (ev) => {
    try {
      const details = formatError(ev.reason);
      console.error("Unhandled rejection:", ev.reason);
      showOverlay("Unhandled Promise Rejection", details);
    } catch (e) {
      console.error(e);
    }
  });

  // expose helper to read last error
  window.debugGetLastError = function () {
    try {
      return localStorage.getItem("chifa_last_error");
    } catch (e) {
      return null;
    }
  };
})();
