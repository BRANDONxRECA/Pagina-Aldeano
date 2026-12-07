<!DOCTYPE html>
<html lang="es">
    <head>
        <title>Carrito - Restaurante "La Nonna"</title>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
        <link rel="stylesheet" href="style.css">
        <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
    </head>
    <body class="d-flex flex-column min-vh-100">
        <nav class="navbar navbar-expand-sm bg-dark navbar-dark">
            <div class="container-fluid">
                <a class="navbar-brand fw-bold text-warning" href="index.php">🍝 La Nonna</a>
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#collapsibleNavbar" aria-label="Menú">
                    <span class="navbar-toggler-icon"></span>
                </button>
                <div class="collapse navbar-collapse" id="collapsibleNavbar">
                    <ul class="navbar-nav me-auto">
                        <li class="nav-item"><a class="nav-link" href="carta.php">Carta</a></li>
                        <li class="nav-item" data-oculto-personal><a class="nav-link active" href="carrito.php">Carrito <span id="badge-carrito" class="badge rounded-pill bg-warning text-dark d-none">0</span></a></li>
                        <li class="nav-item d-none" data-solo="CLIENTE"><a class="nav-link" href="historial.php">Historial</a></li>
                        <li class="nav-item d-none" data-solo="PERSONAL"><a class="nav-link" href="empleados.php"><i class="bi bi-clipboard-check"></i> Panel empleados</a></li>
                    </ul>
                    <div id="zona-sesion" class="d-flex align-items-center"></div>
                </div>
            </div>
        </nav>
        <div class="container my-5 pt-2 flex-grow-1" style="max-width: 1000px;">
            <div id="aviso" class="mb-3"></div>
            <div class="row g-4">
                <div class="col-12 col-md-7">
                    <div class="p-3 rounded-3 text-white" style="background-color: rgba(20, 5, 10, 0.80); backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.15);">
                        <h5 class="text-warning fw-bold border-bottom border-secondary pb-2 mb-2"><i class="bi bi-cart3"></i> Tu pedido</h5>
                        <div id="lista-carrito"><div class="text-white-50 py-3">Cargando…</div></div>
                        <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top border-secondary">
                            <span>Total estimado <small class="d-block text-white-50" style="font-size:.75rem">El total oficial lo calcula el servidor</small></span>
                            <b id="total-estimado" class="text-warning fs-4">$0</b>
                        </div>
                    </div>
                </div>
                <div class="col-12 col-md-5">
                    <div class="p-3 rounded-3 text-white d-flex flex-column gap-3" style="background-color: rgba(20, 5, 10, 0.80); backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.15);">
                        <div>
                            <h6 class="text-warning fw-bold mb-2">Entrega</h6>
                            <div class="form-check"><input class="form-check-input" type="radio" name="entrega" id="entrega-retiro" value="RETIRO" checked>
                                <label class="form-check-label" for="entrega-retiro">Retiro en el local</label></div>
                            <div class="form-check"><input class="form-check-input" type="radio" name="entrega" id="entrega-despacho" value="DESPACHO">
                                <label class="form-check-label" for="entrega-despacho">Despacho a domicilio</label></div>
                            <div id="bloque-direccion" class="d-none mt-2">
                                <select id="direccion" class="form-select form-select-sm"></select>
                                <details class="mt-2 small"><summary class="text-warning" style="cursor:pointer">Agregar dirección</summary>
                                    <form id="form-direccion" class="mt-2">
                                        <input id="dir-calle" class="form-control form-control-sm mb-1" placeholder="Calle y número" required minlength="3">
                                        <input id="dir-comuna" class="form-control form-control-sm mb-1" placeholder="Comuna" required minlength="2">
                                        <input id="dir-ref" class="form-control form-control-sm mb-1" placeholder="Referencia (opcional)">
                                        <button class="btn btn-outline-warning btn-sm w-100">Guardar dirección</button>
                                    </form>
                                </details>
                            </div>
                        </div>
                        <div>
                            <h6 class="text-warning fw-bold mb-2">Pago</h6>
                            <div class="form-check"><input class="form-check-input" type="radio" name="pago" id="pago-efectivo" value="EFECTIVO" checked>
                                <label class="form-check-label" for="pago-efectivo">Efectivo</label></div>
                            <div class="form-check"><input class="form-check-input" type="radio" name="pago" id="pago-transferencia" value="TRANSFERENCIA">
                                <label class="form-check-label" for="pago-transferencia">Transferencia</label></div>
                            <div class="form-check"><input class="form-check-input" type="radio" name="pago" id="pago-tarjeta" value="WEBPAY">
                                <label class="form-check-label" for="pago-tarjeta">Tarjeta (Webpay de prueba)</label></div>
                        </div>
                        <button id="btn-confirmar" class="btn btn-warning fw-bold">Confirmar pedido</button>
                        <a href="carta.php" class="btn btn-outline-light btn-sm"><i class="bi bi-plus-lg"></i> Agregar más platos desde la carta</a>
                    </div>
                </div>
            </div>
        </div>
        <div class="container-fluid bg-dark mt-auto py-3 text-white text-center">
            <div class="row">
                <div class="col-4 text-start ps-4">
                    <a href="quienes_somos.php" style="color:gray; text-decoration: none;"><strong>Quienes somos</strong></a>
                </div>
                <div class="col-4" style="color:gray"><strong>LocalLaNonna@gmail.com</strong></div>
                <div class="col-4"></div>
            </div>
        </div>
        <script src="js/config.js"></script>
        <script src="js/api.js"></script>
        <script src="js/carrito-store.js"></script>
        <script src="js/sesion.js"></script>
        <script src="js/carrito.js"></script>
    </body>
</html>
