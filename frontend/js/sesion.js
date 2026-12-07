// Sesión compartida por todas las páginas: modal de acceso / registro, barra de navegación
// según el rol y redirección del personal al panel de empleados.
(function () {
  const MODAL = `
  <div class="modal fade" id="modalSesion" tabindex="-1" aria-labelledby="tituloSesion" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content bg-dark text-white border-secondary">
        <div class="modal-header border-secondary">
          <h5 class="modal-title text-warning" id="tituloSesion">Acceder a La Nonna</h5>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Cerrar"></button>
        </div>
        <div class="modal-body">
          <ul class="nav nav-tabs mb-3" role="tablist">
            <li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-login" type="button">Iniciar sesión</button></li>
            <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-registro" type="button">Crear cuenta</button></li>
          </ul>
          <div id="aviso-sesion"></div>
          <div class="tab-content">
            <form class="tab-pane fade show active" id="tab-login">
              <input id="sesion-email" type="email" class="form-control mb-2" placeholder="Correo" required autocomplete="username">
              <input id="sesion-pwd" type="password" class="form-control mb-2" placeholder="Contraseña" required autocomplete="current-password">
              <button class="btn btn-warning w-100 fw-bold" type="submit">Ingresar</button>
              <p class="small text-white-50 mt-2 mb-0">Clientes y trabajadores usan este mismo acceso. Si tu cuenta es de
                trabajador, te llevaremos al <b>panel de empleados</b>.</p>
            </form>
            <form class="tab-pane fade" id="tab-registro">
              <div class="row g-2">
                <div class="col-6"><input id="reg-nombre" class="form-control" placeholder="Nombre" required maxlength="80"></div>
                <div class="col-6"><input id="reg-apellido" class="form-control" placeholder="Apellido" required maxlength="80"></div>
              </div>
              <input id="reg-email" type="email" class="form-control mt-2" placeholder="Correo" required autocomplete="username">
              <input id="reg-fono" class="form-control mt-2" placeholder="Teléfono (opcional, ej. +56912345678)" maxlength="20">
              <input id="reg-pwd" type="password" class="form-control mt-2" placeholder="Contraseña (mín. 8, letras y números)"
                     required minlength="8" autocomplete="new-password">
              <button class="btn btn-warning w-100 fw-bold mt-3" type="submit">Crear cuenta</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const $ = id => document.getElementById(id);
  let modal;

  function avisoSesion(html, tipo = "danger") { $("aviso-sesion").innerHTML = `<div class="alert alert-${tipo} py-2 small">${html}</div>`; }

  function pintarNavbar() {
    const u = Sesion.usuario;
    document.querySelectorAll("[data-solo]").forEach(el => {
      const quien = el.dataset.solo;
      const visible = (quien === "CLIENTE" && Sesion.esCliente) || (quien === "PERSONAL" && Sesion.esPersonal);
      el.classList.toggle("d-none", !visible);
    });
    document.querySelectorAll("[data-oculto-personal]").forEach(el => el.classList.toggle("d-none", Sesion.esPersonal));
    const zona = $("zona-sesion");
    if (!zona) return;
    if (u) {
      zona.innerHTML = `<span class="navbar-text text-white-50 me-2 small"><i class="bi bi-person-circle"></i> ${esc(u.email)}</span>
        <button id="btn-salir" class="btn btn-outline-light btn-sm">Salir</button>`;
      $("btn-salir").addEventListener("click", cerrarSesion);
    } else {
      zona.innerHTML = `<button class="btn btn-outline-warning" data-bs-toggle="modal" data-bs-target="#modalSesion">Acceder</button>`;
    }
    actualizarBadgeCarrito();
  }

  function despuesDeIngresar() {
    if (Sesion.esPersonal) { window.location.href = "empleados.php"; return; }
    modal.hide();
    pintarNavbar();
    document.dispatchEvent(new CustomEvent("sesion-cambiada"));
  }

  async function cerrarSesion() {
    try { await NonnaAPI.logout(); } catch (e) { /* igual se cierra en el navegador */ }
    Sesion.limpiar();
    if (document.body.dataset.requiereSesion) { window.location.href = "index.php"; return; }
    pintarNavbar();
    document.dispatchEvent(new CustomEvent("sesion-cambiada"));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.body.insertAdjacentHTML("beforeend", MODAL);
    modal = new bootstrap.Modal($("modalSesion"));
    $("modalSesion").addEventListener("show.bs.modal", () => { $("aviso-sesion").innerHTML = ""; });

    $("tab-login").addEventListener("submit", async ev => {
      ev.preventDefault();
      try {
        Sesion.guardar(await NonnaAPI.login($("sesion-email").value.trim(), $("sesion-pwd").value));
        $("sesion-pwd").value = "";
        despuesDeIngresar();
      } catch (e) { avisoSesion("No se pudo iniciar sesión: " + textoError(e)); }
    });

    $("tab-registro").addEventListener("submit", async ev => {
      ev.preventDefault();
      const email = $("reg-email").value.trim(), pwd = $("reg-pwd").value;
      const datos = { email, password: pwd, first_name: $("reg-nombre").value.trim(), last_name: $("reg-apellido").value.trim() };
      if ($("reg-fono").value.trim()) datos.phone = $("reg-fono").value.trim();
      try {
        await NonnaAPI.registrar(datos);
        Sesion.guardar(await NonnaAPI.login(email, pwd));
        $("tab-registro").reset();
        despuesDeIngresar();
      } catch (e) {
        const campos = e.code === "VALIDATION_ERROR" ? " Revisa el correo, el teléfono y que la contraseña combine letras y números." : "";
        avisoSesion("No se pudo crear la cuenta: " + textoError(e) + campos);
      }
    });

    pintarNavbar();
  });

  // API para las páginas
  window.abrirLogin = () => modal && modal.show();
  window.pintarNavbar = pintarNavbar;
})();
