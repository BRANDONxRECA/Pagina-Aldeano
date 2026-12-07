"""Verifica los secretos del proyecto (Módulos 6 y 7) SIN mostrar ningún valor.

    .venv\\Scripts\\python scripts\\verificar_secretos.py

Comprueba que cada secreto exista y sea un archivo, que sea fuerte y distinto de los demás, que cada
contenedor reciba SOLO los que necesita, que las contraseñas coincidan con el SQL generado y que
ningún valor esté escrito en el código, la documentación o el frontend.
Resultado: docs/evidencias/secretos-<fecha>.md
"""
from __future__ import annotations

import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from scripts.gen_secrets import SERVICE_PAIRS  # noqa: E402

BASES = ("auth", "clients", "inventory", "orders", "payments")
OMITIR = {".venv", "venv", "secrets", "generated", "data", ".run", "__pycache__", ".git"}


def secretos_esperados() -> dict[str, set[str]]:
    """Qué secretos necesita cada contenedor, deducido de quién llama a quién (mínimo privilegio)."""
    esperado: dict[str, set[str]] = {"mysql": {"mysql-root-password"}, "auth": {"jwt-private-key"},
                                     "payments": {"payments-webhook-secret", "provider-api-key"},
                                     "provider": {"payments-webhook-secret", "provider-api-key"}}
    for svc in BASES:
        esperado.setdefault(svc, set()).add(f"db-{svc}-password")
    for llamador, destino in SERVICE_PAIRS:
        for svc in (llamador, destino):
            esperado.setdefault(svc, set()).add(f"svc-{llamador}-to-{destino}")
    return esperado


def secretos_montados() -> dict[str, set[str]]:
    """Qué secretos monta docker-compose.yml en cada contenedor."""
    texto = (ROOT / "docker-compose.yml").read_text(encoding="utf-8")
    servicios = texto.split("\nservices:\n", 1)[1].split("\nnetworks:\n", 1)[0]
    montado = {}
    for nombre, cuerpo in re.findall(r"^  ([\w-]+):[^\n]*\n((?:(?:    [^\n]*)?\n)*)", servicios + "\n", re.M):
        lista = re.search(r"^    secrets: \[(.*?)\]", cuerpo, re.S | re.M)
        if lista:
            montado[nombre] = {s.strip() for s in lista.group(1).split(",") if s.strip()}
    return montado


def revisar() -> list[tuple[str, bool, str]]:
    filas: list[tuple[str, bool, str]] = []
    carpeta = ROOT / "secrets"
    esperado, montado = secretos_esperados(), secretos_montados()
    todos = sorted(set().union(*esperado.values()))

    carpetas = [n for n in todos if (carpeta / n).is_dir()]
    faltan = [n for n in todos if not (carpeta / n).exists()]
    valores = {n: (carpeta / n).read_text(encoding="utf-8").strip() for n in todos if (carpeta / n).is_file()}
    filas.append(("Los secretos existen y son archivos", not carpetas and not faltan,
                  f"{len(valores)} de {len(todos)}" + (f" · son carpetas: {len(carpetas)}" if carpetas else "")
                  + (f" · faltan: {len(faltan)}" if faltan else "")))
    debiles = [n for n, v in valores.items() if len(v) < 32]
    filas.append(("Son fuertes (32 caracteres o más, aleatorios)", bool(valores) and not debiles, ", ".join(debiles) or "todos"))
    filas.append(("No se repite el mismo secreto en dos usos", bool(valores) and len(set(valores.values())) == len(valores),
                  f"{len(set(valores.values()))} valores distintos"))

    distintos = [s for s in sorted(set(esperado) | set(montado)) if esperado.get(s, set()) != montado.get(s, set())]
    filas.append(("Cada contenedor recibe solo los secretos que necesita", not distintos,
                  "revisar: " + ", ".join(distintos) if distintos else f"{len(montado)} contenedores"))

    sql = ROOT / "db" / "generated" / "setup-docker.sql"
    texto = sql.read_text(encoding="utf-8") if sql.is_file() else ""
    claves = dict(re.findall(r"CREATE USER 'svc_(\w+)'@'%'\s+IDENTIFIED BY '([^']+)'", texto))
    filas.append(("Las contraseñas coinciden con el SQL que crea los usuarios de MySQL",
                  bool(claves) and all(claves.get(s) == valores.get(f"db-{s}-password") for s in BASES),
                  f"{len(claves)} usuarios" if claves else "falta ejecutar prepare_db.py"))

    filtrados = []
    for base in (ROOT, ROOT.parent / "frontend"):
        for f in base.rglob("*") if base.is_dir() else ():
            if not f.is_file() or OMITIR & set(f.relative_to(base).parts) or f.stat().st_size > 2_000_000:
                continue
            contenido = f.read_text(encoding="utf-8", errors="ignore")
            if any(v in contenido for v in valores.values()):
                filtrados.append(f.name)
    filas.append(("Ningún secreto está escrito en el código, la documentación o el frontend",
                  bool(valores) and not filtrados, ", ".join(filtrados) or "sin coincidencias"))
    ignorados = (ROOT / ".gitignore").read_text(encoding="utf-8")
    filas.append(("Git ignora los secretos y el SQL con contraseñas",
                  "secrets/" in ignorados and "db/generated/" in ignorados, ".gitignore"))
    return filas


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    filas = revisar()
    for nombre, ok, detalle in filas:
        print(f"{'OK   ' if ok else 'FALLA'} {nombre} ({detalle})")
    bien = all(ok for _, ok, _ in filas)
    salida = ROOT / "docs" / "evidencias" / f"secretos-{datetime.now():%Y%m%d-%H%M%S}.md"
    salida.parent.mkdir(parents=True, exist_ok=True)
    tabla = "\n".join(f"| {n} | {'✅' if ok else '❌'} | {d} |" for n, ok, d in filas)
    salida.write_text(f"# Verificación de secretos\n\nFecha: {datetime.now():%Y-%m-%d %H:%M} · no se muestra ningún valor.\n\n"
                      f"| Comprobación | Resultado | Detalle |\n|---|---|---|\n{tabla}\n", encoding="utf-8")
    print(f"\n{'TODO OK' if bien else 'HAY FALLAS: ejecuta scripts/docker_reset.py'} -> {salida.relative_to(ROOT)}")
    return 0 if bien else 1


if __name__ == "__main__":
    sys.exit(main())
