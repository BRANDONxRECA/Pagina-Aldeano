// Historial del cliente desde la base de datos (GraphQL misPedidos: orders + payments + inventory).
document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const QUERY = `query($p:Int!,$t:Int!){ misPedidos(pagina:$p,tamano:$t){ total items {
      codigo estado total creadoEn tipoEntrega
      items { nombre cantidad subtotal }
      pago { metodo estado numeroBoleta } } } }`;
  const METODOS = { EFECTIVO: "Efectivo", TRANSFERENCIA: "Transferencia", WEBPAY: "Tarjeta" };

  function pedirLogin() {
    $("historial").innerHTML = `<div class="text-center py-4">
      <i class="bi bi-lock fs-1 text-warning"></i>
      <p class="mt-2">Inicia sesión para ver tu historial de compras.</p>
      <button class="btn btn-warning fw-bold" onclick="abrirLogin()">Iniciar sesión</button></div>`;
  }

  async function cargar() {
    if (!Sesion.usuario) { pedirLogin(); return; }
    if (!Sesion.esCliente) { $("historial").innerHTML = `<p>El historial es para clientes. <a href="empleados.php">Ir al panel de empleados</a></p>`; return; }
    try {
      const r = await NonnaAPI.graphql(QUERY, { p: 1, t: 20 });
      const pedidos = r.data.misPedidos.items;
      if (!pedidos.length) {
        $("historial").innerHTML = `<p class="text-white-50">Aún no tienes pedidos. <a href="carta.php">Ver la carta</a></p>`;
        return;
      }
      $("historial").innerHTML = pedidos.map(o => `
        <div class="p-3 mb-3 rounded-3 border border-secondary border-opacity-50" style="background-color: rgba(255,255,255,.04)">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div><b>${esc(o.codigo)}</b> <span class="text-white-50 small">· ${fechaLocal(o.creadoEn).toLocaleDateString("es-CL")} ·
              ${o.tipoEntrega === "DESPACHO" ? "Despacho" : "Retiro"}</span></div>
            <div>${badgeEstado(o.estado)}</div>
          </div>
          <div class="text-white-50 small mt-1">${o.items.map(i => `${i.cantidad}x ${esc(i.nombre)}`).join(", ")}</div>
          <div class="d-flex flex-wrap justify-content-between align-items-center mt-2 gap-2">
            <span class="small">${o.pago ? `Pago: ${METODOS[o.pago.metodo] || esc(o.pago.metodo)}${o.pago.numeroBoleta ? ` · Boleta ${esc(o.pago.numeroBoleta)}` : ""}` : "Sin pago registrado"}</span>
            <span class="text-warning fw-bold">${formatoCLP(o.total)}</span>
          </div>
          ${o.estado === "PENDIENTE_PAGO" ? `<button class="btn btn-outline-danger btn-sm mt-2 anular" data-codigo="${esc(o.codigo)}">Cancelar pedido</button>` : ""}
        </div>`).join("");
      document.querySelectorAll(".anular").forEach(b => b.addEventListener("click", async () => {
        if (!confirm(`¿Cancelar el pedido ${b.dataset.codigo}?`)) return;
        try { await NonnaAPI.anularPedido(b.dataset.codigo); cargar(); }
        catch (e) { $("aviso").innerHTML = `<div class="alert alert-danger py-2">No se pudo cancelar: ${textoError(e)}</div>`; }
      }));
      if (r.errors) $("aviso").innerHTML = `<div class="alert alert-warning py-2 small">Algunos datos no se pudieron cargar.</div>`;
    } catch (e) {
      if (e.status === 401) { pintarNavbar(); pedirLogin(); return; }
      $("aviso").innerHTML = `<div class="alert alert-danger py-2">No se pudo cargar el historial: ${textoError(e)}</div>`;
    }
  }

  document.addEventListener("sesion-cambiada", cargar);
  cargar();
});
