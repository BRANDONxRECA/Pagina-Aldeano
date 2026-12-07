"""Crea las 5 bases en SQLite con el mismo esquema y datos ficticios del script MySQL.

Se usa para pruebas automatizadas y para levantar el sistema sin MySQL
(``python scripts/run_local.py --sqlite``). Las contraseñas de prueba son:
    javiera@example.cl / Cliente123   matias@example.cl / Cliente123
    cocina@lanonna.test / Trabajador123   admin@lanonna.test / Admin12345
(Solo datos de prueba; en MySQL se usan los hashes del script del equipo.)
"""
from __future__ import annotations

import os
import sys
from datetime import date, datetime
from pathlib import Path

import bcrypt
from sqlalchemy import create_engine, insert

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from common import tables as t  # noqa: E402

# Carta real del restaurante (la misma del frontend). Canelones (6) sin stock para mostrar "Sin stock".
CATALOG = [
    (1, 1, "PAS-SPAG", "Spaghetti Bolognesa", "Salsa de tomate y carne cocinada a fuego lento.", "fideos con salsa.jpg", 7500),
    (2, 1, "PAS-FETT", "Fettuccine Alfredo", "Crema, mantequilla y parmesano.", "fettuccine.jpg", 7900),
    (3, 1, "PAS-RAVI", "Ravioles de Ricotta", "Rellenos de ricotta y espinaca, salsa pomodoro.", "ravioles.jpg", 8200),
    (4, 1, "PAS-LASA", "Lasaña de Carne", "Ragú de vacuno y bechamel casera.", "lasana.jpg", 8500),
    (5, 1, "PAS-NOQU", "Ñoquis al Pesto", "Pesto de albahaca y piñones.", "ñoquis.jpg", 7800),
    (6, 1, "PAS-CANE", "Canelones de Espinaca", "Espinaca, ricotta y salsa blanca gratinada.", "canoles.jpg", 8100),
    (7, 1, "PAS-ALBO", "Fideos con Albóndigas", "Albóndigas caseras en salsa pomodoro.", "albondigas.jpg", 8400),
    (8, 3, "ENT-BRUS", "Bruschetta Clásica", "Pan tostado, tomate, albahaca y aceite de oliva.", "bruschetta.jpg", 4900),
    (9, 2, "PIZ-MARG", "Pizza Margarita", "Tomate, mozzarella y albahaca fresca.", "p_margarita.jpg", 9500),
    (10, 2, "PIZ-4QUE", "Pizza Cuatro Quesos", "Mozzarella, gorgonzola, parmesano y provolone.", "p_cuatro_q.jpg", 10900),
    (11, 2, "PIZ-PEPP", "Pizza Pepperoni", "Mozzarella y pepperoni.", "p_pepperoni.jpg", 10200),
    (12, 2, "PIZ-CALZ", "Calzone Relleno", "Jamón, mozzarella y ricotta.", "calzone_relleno.jpg", 11500),
    (13, 3, "BEB-LATA", "Bebida en lata", "350 ml, sabores variados.", None, 1500),
]
STOCK = {1: 30, 2: 25, 3: 25, 4: 20, 5: 25, 6: 0, 7: 30, 8: 35, 9: 20, 10: 20, 11: 20, 12: 15, 13: 50}

TEST_PASSWORDS = {
    "javiera@example.cl": "Cliente123", "matias@example.cl": "Cliente123",
    "cocina@lanonna.test": "Trabajador123", "admin@lanonna.test": "Admin12345",
}


def seed(data_dir: Path) -> dict[str, str]:
    data_dir.mkdir(parents=True, exist_ok=True)
    urls = {}
    rounds = int(os.environ.get("BCRYPT_ROUNDS", "12"))
    for svc, md in t.METADATA_BY_SERVICE.items():
        path = data_dir / f"nonna_{svc}.db"
        if path.exists():
            path.unlink()
        url = f"sqlite:///{path.as_posix()}"
        engine = create_engine(url)
        md.create_all(engine)
        with engine.begin() as c:
            if svc == "auth":
                h = {e: bcrypt.hashpw(p.encode(), bcrypt.gensalt(rounds)).decode() for e, p in TEST_PASSWORDS.items()}
                c.execute(insert(t.users), [
                    {"id": 1, "email": "javiera@example.cl", "password_hash": h["javiera@example.cl"], "role": "CLIENTE"},
                    {"id": 2, "email": "matias@example.cl", "password_hash": h["matias@example.cl"], "role": "CLIENTE"},
                    {"id": 3, "email": "cocina@lanonna.test", "password_hash": h["cocina@lanonna.test"], "role": "TRABAJADOR"},
                    {"id": 4, "email": "admin@lanonna.test", "password_hash": h["admin@lanonna.test"], "role": "ADMIN"},
                ])
                c.execute(insert(t.staff_profiles), [
                    {"user_id": 3, "first_name": "Carla", "last_name": "Soto", "position": "Cocina", "hired_at": date(2024, 3, 1)},
                    {"user_id": 4, "first_name": "Andrés", "last_name": "Muñoz", "position": "Administración", "hired_at": date(2022, 1, 10)},
                ])
            elif svc == "clients":
                c.execute(insert(t.clients), [
                    {"id": 1, "auth_user_id": 1, "run": "11111111-1", "first_name": "Javiera", "last_name": "Rojas", "email": "javiera@example.cl", "phone": "+56911111111"},
                    {"id": 2, "auth_user_id": 2, "run": "22222222-2", "first_name": "Matías", "last_name": "Pérez", "email": "matias@example.cl", "phone": "+56922222222"},
                ])
                c.execute(insert(t.addresses), [
                    {"client_id": 1, "street": "Calle Ficticia 123", "commune": "Maipú", "reference": "Casa azul", "is_default": True},
                    {"client_id": 2, "street": "Pasaje Ejemplo 456", "commune": "Maipú", "reference": None, "is_default": True},
                ])
                c.execute(insert(t.reviews), [
                    {"client_id": 1, "rating": 5, "comment": "La pasta fresca casera es simplemente de otro nivel. ¡Totalmente recomendado!"},
                    {"client_id": 2, "rating": 4, "comment": "Excelente relación precio-calidad. La pizza llega bien caliente y la atención es rápida."},
                ])
            elif svc == "inventory":
                c.execute(insert(t.categories), [{"id": 1, "name": "Pastas"}, {"id": 2, "name": "Pizzas y especiales"},
                                                 {"id": 3, "name": "Entradas y bebidas"}])
                c.execute(insert(t.products), [dict(zip(("id", "category_id", "sku", "name", "description", "image", "price_clp"), p))
                                               for p in CATALOG])
                c.execute(insert(t.stock), [{"product_id": k, "quantity_available": v, "quantity_reserved": 0} for k, v in STOCK.items()])
            elif svc == "orders":
                c.execute(insert(t.orders), [
                    {"id": 1, "order_code": "P-1042", "client_id": 1, "status": "ENTREGADO", "delivery_type": "DESPACHO", "delivery_address": "Calle Ficticia 123, Maipú", "subtotal_clp": 23500, "delivery_fee_clp": 0, "total_clp": 23500, "created_at": datetime(2026, 9, 2, 13, 10)},
                    {"id": 2, "order_code": "P-1058", "client_id": 1, "status": "ENTREGADO", "delivery_type": "RETIRO", "delivery_address": None, "subtotal_clp": 16400, "delivery_fee_clp": 0, "total_clp": 16400, "created_at": datetime(2026, 9, 10, 20, 5)},
                    {"id": 3, "order_code": "P-1093", "client_id": 2, "status": "PREPARANDO", "delivery_type": "DESPACHO", "delivery_address": "Pasaje Ejemplo 456, Maipú", "subtotal_clp": 14400, "delivery_fee_clp": 0, "total_clp": 14400, "created_at": datetime(2026, 9, 15, 19, 40)},
                    {"id": 4, "order_code": "P-1094", "client_id": 2, "status": "LISTO", "delivery_type": "RETIRO", "delivery_address": None, "subtotal_clp": 10900, "delivery_fee_clp": 0, "total_clp": 10900, "created_at": datetime(2026, 9, 14, 12, 30)},
                ])
                c.execute(insert(t.order_items), [
                    {"order_id": 1, "product_id": 4, "product_name": "Lasaña de Carne", "unit_price_clp": 8500, "quantity": 1},
                    {"order_id": 1, "product_id": 1, "product_name": "Spaghetti Bolognesa", "unit_price_clp": 7500, "quantity": 2},
                    {"order_id": 2, "product_id": 3, "product_name": "Ravioles de Ricotta", "unit_price_clp": 8200, "quantity": 2},
                    {"order_id": 3, "product_id": 9, "product_name": "Pizza Margarita", "unit_price_clp": 9500, "quantity": 1},
                    {"order_id": 3, "product_id": 8, "product_name": "Bruschetta Clásica", "unit_price_clp": 4900, "quantity": 1},
                    {"order_id": 4, "product_id": 10, "product_name": "Pizza Cuatro Quesos", "unit_price_clp": 10900, "quantity": 1},
                ])
            elif svc == "payments":
                c.execute(insert(t.payments), [
                    {"id": i, "order_id": i, "client_id": cid, "amount_clp": amt, "method": "WEBPAY", "provider_token": f"tok_test_000{i}", "status": "AUTORIZADO", "idempotency_key": f"seed-pay-000{i}"}
                    for i, cid, amt in ((1, 1, 23500), (2, 1, 16400), (3, 2, 14400), (4, 2, 10900))])
                c.execute(insert(t.receipts), [{"payment_id": i, "receipt_number": f"B-00000{i}"} for i in range(1, 5)])
        engine.dispose()
        urls[svc] = url
    return urls


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "data"
    for svc, url in seed(out).items():
        print(svc, url)
