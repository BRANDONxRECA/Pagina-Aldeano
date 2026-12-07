<!DOCTYPE html>
<html lang="es">
    <head>
        <title>Quienes somos - Restaurante "La Nonna"</title>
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
        <div class="container my-auto py-4" style="max-width: 900px;">
            <div class="p-4 rounded-4 shadow-lg mb-4 text-center text-white" style="background-color: rgba(20, 5, 10, 0.75); backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.15);">
                <h3 class="text-warning fw-bold mb-3" style="letter-spacing: 1px;">Quienes somos</h3>
                <p class="mb-0 text-light" style="line-height: 1.6;">
                    En Pastas Frescas "La Nonna" llevamos la verdadera tradición de la cocina italiana directo a tu mesa en Maipú.
                    Elaboramos artesanalmente cada porción de ravioles, lasañas y tallarines frescos con recetas tradicionales de familia,
                    seleccionando siempre ingredientes de la más alta calidad para ofrecerte un sabor único e inconfundible.
                </p>
            </div>
            <div class="p-4 rounded-4 shadow-lg text-center text-white" style="background-color: rgba(20, 5, 10, 0.75); backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.15);">
                <h5 class="text-warning fw-bold mb-3">Nuestro Local y Especialidades</h5>
                <div class="row g-3 justify-content-center">
                    <div class="col-12 col-md-6">
                        <div class="card bg-dark text-white border-secondary">
                            <img src="imagenes/lasana.jpg" class="card-img-top" alt="Nuestra Cocina" style="height: 180px; object-fit: cover;">
                            <div class="card-body py-2"><p class="card-text small text-white-50 mb-0">Preparación artesanal diaria</p></div>
                        </div>
                    </div>
                    <div class="col-12 col-md-6">
                        <div class="card bg-dark text-white border-secondary">
                            <img src="imagenes/ravioles.jpg" class="card-img-top" alt="Platos Destacados" style="height: 180px; object-fit: cover;">
                            <div class="card-body py-2"><p class="card-text small text-white-50 mb-0">Ravioles frescos hechos a mano</p></div>
                        </div>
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
    </body>
</html>
