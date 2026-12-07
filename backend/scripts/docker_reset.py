"""Deja Docker listo desde cero, en el orden correcto (evita el error "Access denied for user 'svc_...'").

    .venv\\Scripts\\python scripts\\docker_reset.py          (pide confirmación)
    .venv\\Scripts\\python scripts\\docker_reset.py --si     (sin preguntar)

Pasos:
  1) docker compose down -v      -> apaga todo y BORRA la base de prueba (volumen de MySQL)
  2) prepare_db.py               -> secretos + db/generated/setup-docker.sql con esas mismas contraseñas
  3) docker compose up --build -d
  4) espera a que todos los contenedores estén "healthy" y muestra el estado

Por qué: MySQL crea los usuarios svc_* SOLO la primera vez que arranca con un volumen vacío.
Si después cambian los secretos (por ejemplo, al descomprimir una versión nueva del proyecto,
que no trae la carpeta secrets/), la base conserva las contraseñas viejas y los servicios no
pueden conectarse. Recrear la base con los secretos actuales los vuelve a sincronizar.
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


def docker(*args: str, check: bool = True, capture: bool = False) -> subprocess.CompletedProcess:
    print("  $ docker compose " + " ".join(args))
    return subprocess.run(["docker", "compose", *args], cwd=ROOT, check=check, text=True,
                          capture_output=capture, encoding="utf-8", errors="replace")


def estado() -> list[dict]:
    out = docker("ps", "-a", "--format", "json", check=False, capture=True).stdout.strip()
    if not out:
        return []
    try:
        data = json.loads(out)
        return data if isinstance(data, list) else [data]
    except json.JSONDecodeError:  # versiones nuevas: un JSON por línea
        return [json.loads(line) for line in out.splitlines() if line.strip().startswith("{")]


def main() -> int:
    if shutil.which("docker") is None:
        print("No se encontró Docker. Abre Docker Desktop y vuelve a intentarlo.")
        return 1
    if "--si" not in sys.argv:
        r = input("Esto apaga los contenedores y BORRA la base de datos de prueba (se vuelve a crear). ¿Continuar? [s/N] ")
        if r.strip().lower() not in ("s", "si", "sí", "y", "yes"):
            print("Cancelado.")
            return 0

    print("\n1) Apagando contenedores y borrando la base anterior…")
    docker("down", "-v", "--remove-orphans")

    # Si Docker se levantó alguna vez sin el archivo, creó una CARPETA con ese nombre: se elimina.
    sql_docker = ROOT / "db" / "generated" / "setup-docker.sql"
    if sql_docker.is_dir():
        shutil.rmtree(sql_docker)

    print("\n2) Generando secretos y el script de la base…")
    from scripts.prepare_db import main as prepare
    if prepare() != 0:
        return 1

    print("\n3) Construyendo y levantando los contenedores (la primera vez tarda varios minutos)…")
    docker("up", "--build", "-d")

    print("\n4) Esperando a que todo esté sano…")
    limite = time.time() + 300
    while True:
        filas = estado()
        pendientes = [f for f in filas if f.get("Health") not in ("", None, "healthy") or f.get("State") != "running"]
        if filas and not pendientes:
            break
        if time.time() > limite:
            print("\nAlgunos contenedores no quedaron sanos a tiempo:")
            for f in pendientes:
                print(f"  - {f.get('Service')}: {f.get('State')} {f.get('Health') or ''}")
            print("Revisa el detalle con:  docker compose logs <servicio> --tail 30")
            return 1
        sanos = len(filas) - len(pendientes)
        print(f"  {sanos}/{len(filas)} listos…")
        time.sleep(5)

    print()
    for f in sorted(filas, key=lambda x: x.get("Service", "")):
        print(f"  {f.get('Service', '?'):12s} {f.get('State', '?'):8s} {f.get('Health') or ''}")
    print("\nTodo listo:")
    print("  Frontend:     http://localhost:8080")
    print("  API Gateway:  http://localhost:8000/api/v1/products")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except subprocess.CalledProcessError as e:
        print(f"\nFalló un comando de Docker (código {e.returncode}). ¿Está abierto Docker Desktop?")
        sys.exit(1)
