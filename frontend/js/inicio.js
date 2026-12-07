// Reseñas dinámicas: lista pública + crear / modificar la propia (requiere sesión y un pedido exitoso).
document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const estrellas = n => [1, 2, 3, 4, 5].map(i => `<i class="bi bi-star${i <= n ? "-fill" : ""}"></i>`).join("");

  async function cargarResenas() {
    try {
      const lista = await NonnaAPI.resenas();
      $("lista-resenas").innerHTML = lista.length ? lista.map(r => `
        <div class="col-12 col-md-6">
          <div class="p-3 rounded-3 h-100 border border-secondary border-opacity-25" style="background-color: rgba(255,255,255,.05);">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="text-white fw-bold">${esc(r.author)}</span>
              <div class="text-warning small">${estrellas(r.rating)} <span class="text-white ms-1 fw-bold">${r.rating}/5</span></div>
            </div>
            <p class="text-white-50 small mb-0">"${esc(r.comment)}"</p>
          </div>
        </div>`).join("") : `<div class="text-white-50 text-center">Todavía no hay opiniones. ¡Sé el primero!</div>`;
    } catch (e) {
      $("lista-resenas").innerHTML = `<div class="text-danger text-center small">No se pudieron cargar las opiniones: ${textoError(e)}</div>`;
    }
  }

  async function pintarMiResena() {
    const zona = $("zona-mi-resena");
    if (!Sesion.usuario) {
      zona.innerHTML = `<div class="text-center text-white-50">¿Ya probaste nuestros platos?
        <button class="btn btn-outline-warning btn-sm ms-2" onclick="abrirLogin()">Inicia sesión para opinar</button></div>`;
      return;
    }
    if (!Sesion.esCliente) { zona.innerHTML = ""; return; }
    try {
      const { review, eligible } = await NonnaAPI.miResena();
      if (!eligible) {
        zona.innerHTML = `<div class="text-center text-white-50"><i class="bi bi-info-circle"></i>
          Podrás dejar tu opinión después de tu primer pedido pagado. <a href="carta.php">Ver la carta</a></div>`;
        return;
      }
      const r = review || { rating: 5, comment: "" };
      zona.innerHTML = `
        <form id="form-resena" class="mx-auto" style="max-width: 600px;">
          <h6 class="text-warning fw-bold">${review ? "Modificar mi opinión" : "Deja tu opinión"}</h6>
          ${review ? `<p class="small text-white-50 mb-2">Tu opinión actual: <i>"${esc(review.comment)}"</i></p>` : ""}
          <div class="d-flex align-items-center gap-2 mb-2">
            <label for="resena-puntaje" class="small">Puntaje</label>
            <select id="resena-puntaje" class="form-select form-select-sm" style="width:auto">
              ${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${n === r.rating ? "selected" : ""}>${"★".repeat(n)} (${n})</option>`).join("")}
            </select>
          </div>
          <textarea id="resena-texto" class="form-control mb-2" rows="3" minlength="5" maxlength="500" required
                    placeholder="${review ? "Escribe aquí tu nueva opinión" : "Cuéntanos tu experiencia"}"></textarea>
          <div class="d-flex justify-content-between align-items-center">
            <span id="resena-aviso" class="small"></span>
            <button class="btn btn-warning btn-sm fw-bold">${review ? "Guardar cambios" : "Publicar opinión"}</button>
          </div>
        </form>`;
      $("form-resena").addEventListener("submit", async ev => {
        ev.preventDefault();
        try {
          const res = await NonnaAPI.guardarResena(+$("resena-puntaje").value, $("resena-texto").value.trim());
          await cargarResenas();
          await pintarMiResena();
          $("resena-aviso").innerHTML = `<span class="text-success">${res.updated ? "Opinión actualizada" : "¡Gracias por tu opinión!"}</span>`;
        } catch (e) { $("resena-aviso").innerHTML = `<span class="text-danger">${textoError(e)}</span>`; }
      });
    } catch (e) {
      zona.innerHTML = `<div class="text-danger small text-center">${textoError(e)}</div>`;
    }
  }

  document.addEventListener("sesion-cambiada", pintarMiResena);
  cargarResenas();
  pintarMiResena();
});
