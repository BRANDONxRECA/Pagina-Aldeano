// Carta conectada a la base de datos (GET /api/v1/products): precio o "Sin stock" y botón para agregar al carrito.
document.addEventListener("DOMContentLoaded", async () => {
  const $ = id => document.getElementById(id);
  const toast = new bootstrap.Toast($("toast-agregado"), { delay: 2200 });

  function fila(p) {
    const img = p.image
      ? `<img src="imagenes/${encodeURIComponent(p.image)}" class="rounded-circle me-3 flex-shrink-0" style="width:48px;height:48px;object-fit:cover" alt="">`
      : `<div class="rounded-circle me-3 flex-shrink-0 bg-secondary d-flex align-items-center justify-content-center" style="width:48px;height:48px"><i class="bi bi-cup-straw"></i></div>`;
    const precio = p.available
      ? `<span class="text-warning fw-bold">${formatoCLP(p.price_clp)}</span>`
      : `<span class="badge bg-secondary">Sin stock</span>`;
    const boton = Sesion.esPersonal ? "" : `<button class="btn btn-sm ${p.available ? "btn-warning" : "btn-outline-secondary"} ms-2 agregar"
        data-id="${p.id}" data-nombre="${esc(p.name)}" ${p.available ? "" : "disabled"} title="Agregar al carrito">
        <i class="bi bi-cart-plus"></i></button>`;
    return `<div class="d-flex align-items-center justify-content-between py-2 border-bottom border-secondary border-opacity-25 ${p.available ? "" : "opacity-50"}">
        <div class="d-flex align-items-center">${img}
          <div><div class="fw-bold">${esc(p.name)}</div><small class="text-white-50" style="font-size:.8rem">${esc(p.description)}</small></div>
        </div>
        <div class="d-flex align-items-center text-nowrap">${precio}${boton}</div>
      </div>`;
  }

  async function cargar() {
    try {
      const productos = await NonnaAPI.productos();
      const categorias = [...new Set(productos.map(p => p.category))];
      $("carta").innerHTML = categorias.map(c => `
        <div class="col-12 col-lg-6">
          <h4 class="text-warning text-center border-bottom border-secondary border-opacity-50 pb-2 mb-2 fw-bold">${esc(c)}</h4>
          ${productos.filter(p => p.category === c).map(fila).join("")}
        </div>`).join("");
      document.querySelectorAll(".agregar").forEach(b => b.addEventListener("click", () => {
        Carrito.agregar(+b.dataset.id, 1);
        $("toast-texto").textContent = `${b.dataset.nombre} agregado (${Carrito.leer()[b.dataset.id]} en el carrito)`;
        toast.show();
      }));
    } catch (e) {
      $("carta").innerHTML = "";
      $("aviso").innerHTML = `<div class="alert alert-danger">No se pudo cargar la carta: ${textoError(e)}</div>`;
    }
  }

  document.addEventListener("sesion-cambiada", cargar);
  cargar();
});
