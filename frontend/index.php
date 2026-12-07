<!DOCTYPE html>
<html lang="es">
    <head>
        <title>Inicio - Restaurante "La Nonna"</title>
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
                        <li class="nav-item" data-oculto-personal><a class="nav-link" href="carrito.php">Carrito <span id="badge-carrito" class="badge rounded-pill bg-warning text-dark d-none">0</span></a></li>
                        <li class="nav-item d-none" data-solo="CLIENTE"><a class="nav-link" href="historial.php">Historial</a></li>
                        <li class="nav-item d-none" data-solo="PERSONAL"><a class="nav-link" href="empleados.php"><i class="bi bi-clipboard-check"></i> Panel empleados</a></li>
                    </ul>
                    <div id="zona-sesion" class="d-flex align-items-center"></div>
                </div>
            </div>
        </nav>
        <div class="container my-auto py-4">
            <div class="p-4 rounded-4 shadow-lg mx-auto" style="max-width: 900px; background-color: rgba(20, 5, 10, 0.75); backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.15);">
                <h3 class="text-center text-white mb-4 fw-bold" style="letter-spacing: 1px;">Platos Más Pedidos</h3>
                <div class="row g-4 justify-content-center text-center">
                    <div class="col-12 col-md-4">
                        <div class="card h-100 bg-dark text-white border-secondary shadow-sm">
                            <img src="imagenes/fideos con salsa.jpg" class="card-img-top" alt="Spaghetti Bolognesa" style="height: 160px; object-fit: cover;">
                            <div class="card-body py-2">
                                <a href="carta.php" class="text-decoration-none text-warning fw-bold stretched-link">Spaghetti Bolognesa</a>
                            </div>
                        </div>
                    </div>
                    <div class="col-12 col-md-4">
                        <div class="card h-100 bg-dark text-white border-secondary shadow-sm">
                            <img src="imagenes/albondigas.jpg" class="card-img-top" alt="Fideos con Albóndigas" style="height: 160px; object-fit: cover;">
                            <div class="card-body py-2">
                                <a href="carta.php" class="text-decoration-none text-warning fw-bold stretched-link">Fideos con Albóndigas</a>
                            </div>
                        </div>
                    </div>
                    <div class="col-12 col-md-4">
                        <div class="card h-100 bg-dark text-white border-secondary shadow-sm">
                            <img src="imagenes/lasana.jpg" class="card-img-top" alt="Lasaña de Carne" style="height: 160px; object-fit: cover;">
                            <div class="card-body py-2">
                                <a href="carta.php" class="text-decoration-none text-warning fw-bold stretched-link">Lasaña de Carne</a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <!-- Reseñas dinámicas: GET /api/v1/reviews · PUT /api/v1/me/review -->
        <div class="container my-4">
            <div class="p-4 rounded-4 shadow-lg mx-auto" style="max-width: 900px; background-color: rgba(20, 5, 10, 0.75); backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.15);">
                <h4 class="text-center text-warning mb-4 fw-bold" style="letter-spacing: 1px;">Opiniones de Nuestros Clientes</h4>
                <div id="lista-resenas" class="row g-4 justify-content-center">
                    <div class="text-white-50 text-center">Cargando opiniones…</div>
                </div>
                <hr class="border-secondary my-4">
                <div id="zona-mi-resena"></div>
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
        <script src="js/inicio.js"></script>
    </body>
</html>
