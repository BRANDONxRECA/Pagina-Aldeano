"""Errores típicos de MySQL: el servicio debe decir qué hacer, no solo "Error interno"."""
import httpx
import pymysql
import pytest
from sqlalchemy.exc import OperationalError, ProgrammingError

from common.service import create_app

pytestmark = pytest.mark.anyio

app = create_app("prueba-bd")
CASOS = {
    "tabla": ProgrammingError("SELECT ... FROM reviews", {}, pymysql.err.ProgrammingError(1146, "Table 'nonna_clients.reviews' doesn't exist")),
    "columna": OperationalError("SELECT products.image", {}, pymysql.err.OperationalError(1054, "Unknown column 'products.image' in 'field list'")),
    "acceso": OperationalError("connect", {}, pymysql.err.OperationalError(1045, "Access denied for user 'svc_inventory'@'172.18.0.5'")),
    "caida": OperationalError("connect", {}, pymysql.err.OperationalError(2003, "Can't connect to MySQL server on 'mysql'")),
    "sqlite": OperationalError("SELECT", {}, Exception("no such table: reviews")),
}


@app.get("/falla/{caso}")
async def falla(caso: str):
    raise CASOS[caso]


@pytest.mark.parametrize("caso,status,codigo", [
    ("tabla", 503, "DB_OUTDATED"), ("columna", 503, "DB_OUTDATED"), ("sqlite", 503, "DB_OUTDATED"),
    ("acceso", 503, "DB_ACCESS_DENIED"), ("caida", 503, "DB_UNAVAILABLE"),
])
async def test_error_de_base_con_mensaje_claro(caso, status, codigo):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://x") as c:
        r = await c.get(f"/falla/{caso}")
    assert r.status_code == status
    err = r.json()["error"]
    assert err["code"] == codigo
    if codigo != "DB_UNAVAILABLE":
        assert "docker_reset.py" in err["message"]
    assert "svc_inventory" not in r.text and "172.18" not in r.text  # no se filtran detalles internos
