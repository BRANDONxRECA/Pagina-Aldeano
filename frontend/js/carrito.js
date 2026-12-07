// Carrito: platos agregados desde la carta -> pedido (POST /orders) + pago (POST /payments).
document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  let catalogo = {};

  const aviso = (html, tipo = "info") => { $("aviso").innerHTML = `<div class="alert alert-${tipo} py-2 mb-0">${html}</div>`; };
  const tipoEntrega = () => $("entrega-despacho").checked ? "DESPACHO" : "RETIRO";
  const metodoPago = () => document.querySelector("input[name=pago]:checked").value;

  function pintar() {
    const items = Object.entries(Carrito.leer());
    if (!items.length) {
      $("lista-carrito").innerHTML = `<div class="text-white-50 py-4 text-center">Tu carrito está vacío.<br>
        <a href="carta.php" class="btn btn-warning btn-sm mt-2">Ver la carta</a></div>`;
      $("total-estimado").textContent = "$0";
      return;
    }
    let total = 0;
    $("lista-carrito").innerHTML = items.map(([id, q]) => {
      const p = catalogo[id];
      if (!p) return "";
      const sub = p.price_clp * q;
      if (p.available) total += sub;
      return `<div class="d-flex justify-content-between align-items-center py-2 border-bottom border-secondary border-opacity-25">
        <div><div class="fw-bold">${esc(p.name)}</div>
          <small class="${p.available ? "text-white-50" : "text-danger"}">${p.available ? formatoCLP(p.price_clp) + " c/u" : "Sin stock: quítalo para continuar"}</small></div>
        <div class="d-flex align-items-center gap-2">
          <div class="btn-group btn-group-sm">
            <button class="btn btn-outline-light menos" data-id="${id}">−</button>
            <span class="btn btn-dark disabled text-white">${q}</span>
            <button class="btn btn-outline-light mas" data-id="${id}" ${p.available ? "" : "disabled"}>+</button>
          </div>
          <span class="text-warning" style="min-width:80px;text-align:right">${formatoCLP(sub)}</span>
          <button class="btn btn-sm btn-link text-danger quitar" data-id="${id}" title="Quitar"><i class="bi bi-x-lg"></i></button>
        </div></div>`;
    }).join("");
    $("total-estimado").textContent = formatoCLP(total);
    document.querySelectorAll(".mas").forEach(b => b.onclick = () => { Carrito.agregar(+b.dataset.id, 1); pintar(); });
    document.querySelectorAll(".menos").forEach(b => b.onclick = () => { Carrito.fijar(+b.dataset.id, (Carrito.leer()[b.dataset.id] || 1) - 1); pintar(); });
    document.querySelectorAll(".quitar").forEach(b => b.onclick = () => { Carrito.quitar(+b.dataset.id); pintar(); });
  }

  async function cargarCatalogo() {
    try {
      catalogo = Object.fromEntries((await NonnaAPI.productos()).map(p => [p.id, p]));
      // limpia del carrito productos que ya no existen en la carta
      Object.keys(Carrito.leer()).forEach(id => { if (!catalogo[id]) Carrito.quitar(+id); });
      pintar();
    } catch (e) { aviso("No se pudo cargar la carta: " + textoError(e), "danger"); }
  }

  async function cargarDirecciones() {
    if (!Sesion.esCliente) { $("direccion").innerHTML = `<option value="">Inicia sesión para ver tus direcciones</option>`; return; }
    try {
      const dirs = await NonnaAPI.direcciones();
      $("direccion").innerHTML = dirs.map(d => `<option value="${d.id}" ${d.is_default ? "selected" : ""}>${esc(d.street)}, ${esc(d.commune)}</option>`).join("")
        || `<option value="">Aún no tienes direcciones: agrega una</option>`;
    } catch (e) { /* el detalle queda en la pestaña Red */ }
  }

  document.querySelectorAll("input[name=entrega]").forEach(r => r.addEventListener("change", () =>
    $("bloque-direccion").classList.toggle("d-none", tipoEntrega() !== "DESPACHO")));

  $("form-direccion").addEventListener("submit", async ev => {
    ev.preventDefault();
    if (!Sesion.esCliente) { abrirLogin(); return; }
    try {
      await NonnaAPI.agregarDireccion({ street: $("dir-calle").value.trim(), commune: $("dir-comuna").value.trim(),
        reference: $("dir-ref").value.trim() || null, is_default: true });
      ev.target.reset(); ev.target.closest("details").open = false;
      await cargarDirecciones();
    } catch (e) { aviso("No se pudo guardar la dirección: " + textoError(e), "danger"); }
  });

  $("btn-confirmar").addEventListener("click", async () => {
    if (!Sesion.esCliente) { aviso("Inicia sesión como cliente para confirmar tu pedido.", "warning"); abrirLogin(); return; }
    const items = Object.entries(Carrito.leer()).map(([id, q]) => ({ product_id: +id, quantity: q }));
    if (!items.length) { aviso("Tu carrito está vacío. Agrega platos desde la carta.", "warning"); return; }
    if (items.some(i => !catalogo[i.product_id]?.available)) { aviso("Hay platos sin stock en tu carrito: quítalos para continuar.", "warning"); return; }
    if (tipoEntrega() === "DESPACHO" && !$("direccion").value) { aviso("Elige o agrega una dirección de despacho.", "warning"); return; }
    $("btn-confirmar").disabled = true;
    try {
      // Solo se envían ids y cantidades: precios y total los calcula el backend.
      const pedido = await NonnaAPI.crearPedido(items, tipoEntrega(), +$("direccion").value);
      const cidPedido = NonnaAPI.ultimoCid;
      const pago = await NonnaAPI.pagar(pedido.order_code, metodoPago());
      Carrito.vaciar();
      pintar();
      let extra = "El local revisará tu pedido y lo aceptará en breve.";
      if (pago.redirect_url) {
        extra = `<a class="btn btn-warning btn-sm ms-1" target="_blank" rel="noopener" href="${esc(pago.redirect_url)}?html=1">Pagar con tarjeta</a>`;
      }
      aviso(`Pedido <b>${esc(pedido.order_code)}</b> enviado · total ${formatoCLP(pedido.total_clp)} · ${badgeEstado(pedido.status)}
             <span class="font-monospace small opacity-75">cid ${esc(cidPedido)}</span><br>${extra}
             <a href="historial.php" class="ms-1">Ver mi historial</a>`, "success");
    } catch (e) {
      aviso("No se pudo crear el pedido: " + textoError(e) + cidTexto(), "danger");
      cargarCatalogo();
    } finally { $("btn-confirmar").disabled = false; }
  });

  document.addEventListener("sesion-cambiada", cargarDirecciones);
  cargarCatalogo();
  cargarDirecciones();
});
