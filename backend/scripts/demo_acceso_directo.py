"""Demostración: un backend IMPIDE las llamadas que no traen la credencial correcta.

Se ejecuta DENTRO de la red privada (desde el contenedor del gateway), porque los
backends no publican puertos hacia afuera:

    docker compose exec api-gateway python scripts/demo_acceso_directo.py

Luego revisar:  docker compose logs orders --tail 20
"""
import os
import urllib.error
import urllib.request

ORDERS = os.environ.get("ORDERS_URL", "http://orders:8000")

CASOS = [
    ("Sin credencial de servicio (se hace pasar por usuario ADMIN)",
     {"X-User-Id": "4", "X-User-Role": "ADMIN", "X-User-Email": "admin@lanonna.test"}),
    ("Con una credencial de servicio inventada",
     {"X-Service-Name": "api-gateway", "X-Service-Token": "credencial-falsa-123",
      "X-User-Id": "4", "X-User-Role": "ADMIN", "X-User-Email": "admin@lanonna.test"}),
]

for titulo, headers in CASOS:
    req = urllib.request.Request(ORDERS + "/orders", headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            print(f"[{r.status}] {titulo}: PERMITIDA (no debería ocurrir)")
    except urllib.error.HTTPError as e:
        print(f"[{e.code}] {titulo}: RECHAZADA por el backend -> {e.read().decode()[:120]}")
