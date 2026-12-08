# 🐳 Cómo iniciar La Nonna con Docker

Esta guía levanta el sistema completo en tu computador: **frontend, API Gateway, Auth Service, backends y MySQL**,
cada uno en su propio contenedor. Está pensada para Windows 10/11 y PowerShell.

---

## 1. Instalar lo necesario (una sola vez)

| Programa | Para qué | Cómo comprobar que quedó bien |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Ejecuta los contenedores | Abrirlo y esperar a que diga **Engine running** |
| [Python 3.12 o superior](https://www.python.org/downloads/) (al instalar, marca *Add python.exe to PATH*) | Genera los secretos y el script de la base de datos | `python --version` |
| Chrome o Edge | Usar la página | — |

> Docker Desktop debe estar **abierto** cada vez que uses el sistema. Si está cerrado, los comandos fallan con
> `error during connect`.

## 2. Copiar el proyecto a una ruta corta

Descomprime el zip (o clona el repositorio) en **`C:\Solemne3-LaNonna`**. Adentro deben quedar las carpetas
`frontend\` y `backend\`.

- Usa una **ruta corta**: las rutas muy largas de Windows impiden instalar algunas librerías.
- **No** lo pongas dentro de `C:\xampp\htdocs`: Apache podría publicar los archivos del backend, secretos incluidos.

## 3. Abrir PowerShell en la carpeta del backend

```powershell
cd C:\Solemne3-LaNonna\backend
```

**Todos los comandos de esta guía se ejecutan desde esa carpeta.**

## 4. Preparar Python (solo la primera vez)

```powershell
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
```

> Si usas Anaconda o Miniconda (la terminal muestra `(base)`), puedes omitir el `venv` y escribir
> `python -m pip install -r requirements.txt`. En ese caso, en los pasos siguientes usa `python` en vez de `.venv\Scripts\python`.

## 5. Levantar todo con un solo comando

```powershell
.venv\Scripts\python scripts\docker_reset.py
```

Cuando pregunte, responde **`s`**. El script hace, en este orden:

1. `docker compose down -v`: apaga los contenedores y borra la base de **prueba** anterior.
2. Genera los secretos (carpeta `secrets\`) y el script de la base (`db\generated\`). Ninguno se sube a git.
3. `docker compose up --build -d`: construye y levanta los 11 contenedores.
4. Espera a que todos estén sanos y muestra **Todo listo**.

La primera vez tarda varios minutos, porque Docker descarga las imágenes.

> ⚠️ **No ejecutes `docker compose up` antes de este paso.** Si los secretos no existen, Docker crea carpetas vacías con
> sus nombres y después aparece `PermissionError`. Si ya te pasó, basta con ejecutar `docker_reset.py`, que lo repara solo.

## 6. Comprobar que funciona

```powershell
docker compose ps
```

Todos deben decir `Up ... (healthy)`, salvo `frontend`, que solo dice `Up`.

| Dirección | Qué es |
|---|---|
| <http://localhost:8080> | **La página de La Nonna** (frontend) |
| <http://localhost:8000> | API Gateway (único punto de entrada al backend) |
| <http://localhost:8009> | Proveedor de pagos de prueba (simula Webpay) |

MySQL y los backends **no** publican puertos: solo se puede llegar a ellos a través del API Gateway.

**Usuarios de prueba (datos ficticios)**

| Correo | Contraseña | Rol |
|---|---|---|
| `javiera@example.cl` | `Cliente123` | Cliente |
| `matias@example.cl` | `Cliente123` | Cliente |
| `cocina@lanonna.test` | `Trabajador123` | Trabajador (entra directo al Panel de empleados) |
| `admin@lanonna.test` | `Admin12345` | Administrador |

**Verificar los secretos** (no muestra ningún valor; deja la evidencia en `docs\evidencias\`):

```powershell
.venv\Scripts\python scripts\verificar_secretos.py
```

## 7. Uso diario

| Quiero… | Comando |
|---|---|
| Apagar todo (los datos se conservan) | `docker compose down` |
| Volver a prender | `docker compose up -d` |
| Ver el estado | `docker compose ps` |
| Ver los logs de un contenedor | `docker compose logs api-gateway --tail 30` |
| Seguir los logs en vivo (salir con Ctrl + C) | `docker compose logs -f api-gateway auth orders` |
| Aplicar un cambio del frontend | `docker compose up --build -d frontend` |
| **Instalar una versión nueva del proyecto** | `.venv\Scripts\python scripts\docker_reset.py` |

> Usa `docker_reset.py` **solo** para instalar una versión nueva o para reiniciar la base desde cero: borra los pedidos y
> las reseñas de prueba. Para apagar y prender en el día a día, usa `down` y `up -d`, **sin** `-v`.

Contenedores disponibles: `frontend`, `api-gateway`, `auth`, `clients`, `inventory`, `orders`, `payments`, `graphql`,
`analytics`, `provider` y `mysql`.

## 8. Si algo falla

| Síntoma | Solución |
|---|---|
| `error during connect` o `docker: command not found` | Docker Desktop no está abierto. Ábrelo y espera *Engine running*. |
| `PermissionError ... secrets\db-auth-password` | Se levantó Docker antes de generar los secretos. Ejecuta `docker_reset.py`. |
| `Access denied for user 'svc_...'` en los logs | Los secretos no coinciden con los que guardó MySQL (pasa al instalar una versión nueva sobre una base antigua). Ejecuta `docker_reset.py`. |
| La página dice *La base de datos está desactualizada* | La base se creó con una versión anterior. Ejecuta `docker_reset.py`. |
| Un contenedor no llega a `healthy` | Revisa la causa con `docker compose logs <contenedor> --tail 30`. |
| `port is already allocated` (8000, 8080 u 8009) | Otro programa usa ese puerto. Ciérralo y vuelve a ejecutar `docker compose up -d`. |
| La página dice *No se pudo conectar con el API Gateway* | Revisa `docker compose ps` y abre la página desde `http://localhost:8080`, no con doble clic sobre el archivo. |
| Error **CORS** en la consola del navegador | Usa exactamente `http://localhost:8080` o `http://127.0.0.1:8080`. |
| Muchos errores después de un cambio grande | `docker_reset.py` deja todo como recién instalado. |

## 9. Desinstalar o liberar espacio

```powershell
docker compose down -v --rmi local
```

Borra los contenedores, la base de prueba y las imágenes que construyó el proyecto. Las imágenes descargadas de
Internet (MySQL, PHP y Python) se pueden borrar desde Docker Desktop, en *Images*.
