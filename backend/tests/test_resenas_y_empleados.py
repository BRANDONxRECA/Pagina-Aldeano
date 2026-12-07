"""Reseñas dinámicas (S32-S34) y panel de empleados (aceptar / rechazar pedidos)."""
import uuid

import pytest

from tests.conftest import auth, login

pytestmark = pytest.mark.anyio

PANEL = """{ pedidosEmpleados(pagina: 1, tamano: 50) { total items { codigo estado total
            cliente { nombre telefono } pago { id estado metodo } } } }"""


async def test_resenas_publicas_sin_datos_personales(api):
    r = await api.get("/api/v1/reviews")
    assert r.status_code == 200
    resenas = r.json()
    assert len(resenas) >= 2
    assert set(resenas[0]) == {"id", "author", "rating", "comment", "updated_at"}
    assert "@" not in r.text and "+569" not in r.text  # ni correo ni teléfono
    assert any(x["author"] == "Javiera R." for x in resenas)  # nombre + inicial


async def test_resena_requiere_sesion(api):
    r = await api.put("/api/v1/me/review", json={"rating": 5, "comment": "Muy rico todo"})
    assert r.status_code == 401


async def test_resena_requiere_pedido_exitoso(api):
    email = f"sinpedidos{uuid.uuid4().hex[:6]}@example.cl"
    await api.post("/api/v1/auth/register", json={"email": email, "password": "Segura123", "first_name": "Ana", "last_name": "Vera"})
    h = auth(await login(api, email, "Segura123"))
    r = await api.get("/api/v1/me/review", headers=h)
    assert r.json() == {"review": None, "eligible": False}
    r = await api.put("/api/v1/me/review", headers=h, json={"rating": 5, "comment": "Me encantó"})
    assert r.status_code == 403 and r.json()["error"]["code"] == "NOT_ELIGIBLE"


async def test_cliente_con_pedido_exitoso_crea_y_modifica_su_resena(api):
    h = auth(await login(api, "javiera@example.cl"))
    mia = (await api.get("/api/v1/me/review", headers=h)).json()
    assert mia["eligible"] is True and mia["review"]["rating"] == 5
    r = await api.put("/api/v1/me/review", headers=h, json={"rating": 4, "comment": "Volví y la lasaña sigue increíble."})
    assert r.status_code == 200 and r.json()["updated"] is True
    publicas = (await api.get("/api/v1/reviews")).json()
    javiera = [x for x in publicas if x["author"] == "Javiera R."]
    assert len(javiera) == 1 and javiera[0]["rating"] == 4  # una sola reseña por cliente, modificada
    # validación del servidor
    r = await api.put("/api/v1/me/review", headers=h, json={"rating": 9, "comment": "x"})
    assert r.status_code == 422


async def test_trabajador_no_puede_opinar(api):
    cocina = auth(await login(api, "cocina@lanonna.test"))
    assert (await api.put("/api/v1/me/review", headers=cocina, json={"rating": 5, "comment": "Hola hola"})).status_code == 403


async def test_panel_empleados_acepta_pedido_en_efectivo(api):
    cliente = auth(await login(api, "matias@example.cl"))
    code = (await api.post("/api/v1/orders", headers=cliente, json={
        "items": [{"product_id": 9, "quantity": 1}], "delivery_type": "RETIRO"})).json()["order_code"]
    await api.post("/api/v1/payments", headers=cliente | {"Idempotency-Key": uuid.uuid4().hex[:20]},
                   json={"order_code": code, "method": "EFECTIVO"})

    cocina = auth(await login(api, "cocina@lanonna.test"))
    r = await api.post("/api/v1/graphql", headers=cocina, json={"query": PANEL})
    assert "errors" not in r.json(), r.json()
    pedido = next(p for p in r.json()["data"]["pedidosEmpleados"]["items"] if p["codigo"] == code)
    assert pedido["estado"] == "PENDIENTE_PAGO" and pedido["pago"]["metodo"] == "EFECTIVO"
    assert pedido["cliente"]["nombre"].startswith("Matías")

    # Aceptar = confirmar el pago + comenzar la preparación
    assert (await api.post(f"/api/v1/payments/{pedido['pago']['id']}/confirm-manual", headers=cocina)).status_code == 200
    assert (await api.patch(f"/api/v1/orders/{code}/status", headers=cocina, json={"status": "PREPARANDO"})).status_code == 200
    assert (await api.get(f"/api/v1/orders/{code}", headers=cliente)).json()["status"] == "PREPARANDO"


async def test_panel_empleados_rechaza_pedido_pendiente(api):
    cliente = auth(await login(api, "matias@example.cl"))
    code = (await api.post("/api/v1/orders", headers=cliente, json={
        "items": [{"product_id": 11, "quantity": 1}], "delivery_type": "RETIRO"})).json()["order_code"]
    cocina = auth(await login(api, "cocina@lanonna.test"))
    r = await api.post(f"/api/v1/orders/{code}/cancel", headers=cocina)
    assert r.status_code == 200 and r.json()["status"] == "ANULADO"
    # un trabajador NO puede anular un pedido ya pagado (solo admin, con reembolso)
    r = await api.post("/api/v1/orders/P-1093/cancel", headers=cocina)
    assert r.status_code == 409


async def test_panel_empleados_solo_personal(api):
    cliente = auth(await login(api, "javiera@example.cl"))
    r = await api.post("/api/v1/graphql", headers=cliente, json={"query": PANEL})
    assert r.json()["errors"][0]["extensions"]["code"] == "FORBIDDEN"
