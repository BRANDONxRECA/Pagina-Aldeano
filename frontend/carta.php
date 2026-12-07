<!DOCTYPE html>
<html lang="es">
    <head>
        <title>Carta - Restaurante "La Nonna"</title>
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
                        <li class="nav-item"><a class="nav-link active" href="carta.php">Carta</a></li>
                        <li class="nav-item" data-oculto-personal><a class="nav-link" href="carrito.php">Carrito <span id="badge-carrito" class="badge rounded-pill bg-warning text-dark d-none">0</span></a></li>
                        <li class="nav-item d-none" data-solo="CLIENTE"><a class="nav-link" href="historial.php">Historial</a></li>
                        <li class="nav-item d-none" data-solo="PERSONAL"><a class="nav-link" href="empleados.php"><i class="bi bi-clipboard-check"></i> Panel empleados</a></li>
                    </ul>
                    <div id="zona-sesion" class="d-flex align-items-center"></div>
                </div>
            </div>
        </nav>
        <div class="container my-5 pt-2 flex-grow-1">
            <div class="card shadow-lg mx-auto border-0 text-white p-4" style="max-width: 1100px; background-color: rgba(18, 5, 10, 0.88); backdrop-filter: blur(10px); border-radius: 16px;">
                <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                    <h3 class="text-warning fw-bold mb-0">Nuestra Carta</h3>
                    <a href="carrito.php" class="btn btn-outline-warning btn-sm" data-oculto-personal><i class="bi bi-cart3"></i> Ver carrito</a>
                </div>
                <div id="aviso"></div>
                <div id="carta" class="row g-4"><div class="text-white-50">Cargando la carta desde el servidor…</div></div>
            </div>
        </div>
        <div class="toast-container position-fixed bottom-0 end-0 p-3">
            <div id="toast-agregado" class="toast text-bg-dark border border-warning" role="status">
                <div class="toast-body d-flex justify-content-between align-items-center gap-2">
                    <span id="toast-texto">Agregado</span>
                    <a href="carrito.php" class="btn btn-warning btn-sm">Ir al carrito</a>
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
        <script src="js/carta.js"></script>
    </body>
</html>
