// Panel exclusivo de empleados: aceptar pedidos y avanzar su preparación.
// Datos: GraphQL pedidosEmpleados (orders + payments + clients). Acciones: REST a payments y orders.
document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const QUERY = `{ pedidosEmpleados(pagina: 1, tamano: 50) { total items {
      codigo estado total creadoEn tipoEntrega direccionEntrega
      items { nombre cantidad }
      cliente { nombre telefono }
      pago { id metodo estado } } } }`;
  const METODOS = { EFECTIVO: "Efectivo", TRANSFERENCIA: "Transferencia", WEBPAY: "Tarjeta" };
  const SIGUIENTE = { PREPARANDO: ["LISTO", "Marcar listo"], LISTO: ["ENTREGADO", "Marcar entregado"] };
  let pedidos = [];

  const aviso = (html, tipo = "info") => { $("aviso").innerHTML = `<div class="alert alert-${tipo} py-2">${html}</div>`; };

  if (!Sesion.esPersonal) {
    $("panel").innerHTML = `<div class="text-center py-4"><i class="bi bi-shield-lock fs-1 text-warning"></i>
      <p class="mt-2">Esta página es exclusiva para empleados.</p>
      <button class="btn btn-warning fw-bold" onclick="abrirLogin()">Iniciar sesión como empleado</button></div>`;
    return;
  }

  function acciones(o) {
    const b = [];
    if (o.estado === "PENDIENTE_PAGO") {
      if (o.pago && o.pago.metodo !== "WEBPAY" && o.pago.estado === "INICIADO") {
        b.push(`<button class="btn btn-success btn-sm accion" data-tipo="aceptar" data-codigo="${esc(o.codigo)}">
                <i class="bi bi-check-lg"></i> Aceptar (${METODOS[o.pago.metodo]})</button>`);
      } else {
        b.push(`<span class="small text-white-50">${o.pago ? "Esperando pago con tarjeta" : "Sin pago registrado"}</span>`);
      }
      b.push(`<button class="btn btn-outline-danger btn-sm accion" data-tipo="rechazar" data-codigo="${esc(o.codigo)}">Rechazar</button>`);
    } else if (o.estado === "PAGADO") {
      b.push(`<button class="btn btn-success btn-sm accion" data-tipo="preparar" data-codigo="${esc(o.codigo)}">
              <i class="bi bi-check-lg"></i> Aceptar y preparar</button>`);
    } else if (SIGUIENTE[o.estado]) {
      b.push(`<button class="btn btn-warning btn-sm accion" data-tipo="avanzar" data-codigo="${esc(o.codigo)}">${SIGUIENTE[o.estado][1]}</button>`);
    }
    return b.join(" ");
  }

  function pintar() {
    const porAceptar = pedidos.filter(o => ["PENDIENTE_PAGO", "PAGADO"].includes(o.estado)).length;
    $("resumen").textContent = `${porAceptar} por aceptar · ${pedidos.length - porAceptar} en curso · actualizado ${new Date().toLocaleTimeString("es-CL")}`;
    if (!pedidos.length) { $("panel").innerHTML = `<p class="text-white-50">No hay pedidos pendientes. 🎉</p>`; return; }
    $("panel").innerHTML = pedidos.map(o => `
      <div class="col-12 col-md-6 col-xl-4">
        <div class="p-3 h-100 rounded-3 border ${["PENDIENTE_PAGO", "PAGADO"].includes(o.estado) ? "border-warning" : "border-secondary"}" style="background-color: rgba(255,255,255,.04)">
          <div class="d-flex justify-content-between align-items-center">
            <b>${esc(o.codigo)}</b> ${badgeEstado(o.estado)}
          </div>
          <div class="small text-white-50 mt-1">${fechaLocal(o.creadoEn).toLocaleString("es-CL")} ·
            ${o.tipoEntrega === "DESPACHO" ? `Despacho: ${esc(o.direccionEntrega)}` : "Retiro en local"}</div>
          <div class="small mt-1"><i class="bi bi-person"></i> ${esc(o.cliente?.nombre || "—")}
            ${o.cliente?.telefono ? `· ${esc(o.cliente.telefono)}` : ""}</div>
          <ul class="small mt-2 mb-2 ps-3">${o.items.map(i => `<li>${i.cantidad}x ${esc(i.nombre)}</li>`).join("")}</ul>
          <div class="d-flex justify-content-between align-items-center small mb-2">
            <span>${o.pago ? `${METODOS[o.pago.metodo] || esc(o.pago.metodo)} · ${esc(o.pago.estado)}` : "Sin pago"}</span>
            <b class="text-warning">${formatoCLP(o.total)}</b>
          </div>
          <div class="d-flex flex-wrap gap-2">${acciones(o)}</div>
        </div>
      </div>`).join("");
    document.querySelectorAll(".accion").forEach(b => b.addEventListener("click", () => ejecutar(b)));
  }

  async function ejecutar(boton) {
    const o = pedidos.find(p => p.codigo === boton.dataset.codigo);
    boton.disabled = true;
    try {
      switch (boton.dataset.tipo) {
        case "aceptar":   // confirma el pago (efectivo / transferencia) y comienza la preparación
          await NonnaAPI.confirmarPago(o.pago.id);
          await NonnaAPI.cambiarEstado(o.codigo, "PREPARANDO");
          aviso(`Pedido <b>${esc(o.codigo)}</b> aceptado: pago confirmado y en preparación.${cidTexto()}`, "success");
          break;
        case "preparar":
          await NonnaAPI.cambiarEstado(o.codigo, "PREPARANDO");
          aviso(`Pedido <b>${esc(o.codigo)}</b> aceptado y en preparación.${cidTexto()}`, "success");
          break;
        case "avanzar":
          await NonnaAPI.cambiarEstado(o.codigo, SIGUIENTE[o.estado][0]);
          aviso(`Pedido <b>${esc(o.codigo)}</b> → ${badgeEstado(SIGUIENTE[o.estado][0])}${cidTexto()}`, "success");
          break;
        case "rechazar":
          if (!confirm(`¿Rechazar el pedido ${o.codigo}? Se liberará el stock reservado.`)) { boton.disabled = false; return; }
          await NonnaAPI.anularPedido(o.codigo);
          aviso(`Pedido <b>${esc(o.codigo)}</b> rechazado.${cidTexto()}`, "secondary");
          break;
      }
    } catch (e) {
      aviso(`No se pudo completar la acción: ${textoError(e)}${cidTexto()}`, "danger");
    }
    cargar();
  }

  async function cargar() {
    try {
      const r = await NonnaAPI.graphql(QUERY);
      pedidos = r.data.pedidosEmpleados.items;
      pintar();
    } catch (e) {
      if (e.status === 401) { window.location.href = "index.php"; return; }
      aviso("No se pudieron cargar los pedidos: " + textoError(e), "danger");
    }
  }

  $("btn-actualizar").addEventListener("click", cargar);
  setInterval(cargar, 15000);  // revisa pedidos nuevos cada 15 s
  cargar();
});
