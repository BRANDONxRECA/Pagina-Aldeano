// Carrito del navegador: solo guarda ids y cantidades (los precios SIEMPRE se vuelven a pedir a la API).
const Carrito = {
  clave: "nonna_carrito",
  leer() { try { return JSON.parse(localStorage.getItem(this.clave)) || {}; } catch (e) { return {}; } },
  guardar(c) { localStorage.setItem(this.clave, JSON.stringify(c)); actualizarBadgeCarrito(); },
  agregar(id, cantidad = 1) { const c = this.leer(); c[id] = Math.min(20, (c[id] || 0) + cantidad); this.guardar(c); },
  fijar(id, cantidad) { const c = this.leer(); if (cantidad > 0) c[id] = Math.min(20, cantidad); else delete c[id]; this.guardar(c); },
  quitar(id) { this.fijar(id, 0); },
  vaciar() { this.guardar({}); },
  unidades() { return Object.values(this.leer()).reduce((a, b) => a + b, 0); },
};

function actualizarBadgeCarrito() {
  const b = document.getElementById("badge-carrito");
  if (!b) return;
  const n = Carrito.unidades();
  b.textContent = n;
  b.classList.toggle("d-none", n === 0);
}
