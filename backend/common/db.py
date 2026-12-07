"""Conexión a la base propia de cada servicio.

Cada microservicio usa SOLO su base (nonna_<servicio>) y su propio usuario MySQL
(svc_<servicio>), creado por db/nonna_workbench_setup.sql con permisos mínimos.
La contraseña se obtiene del SecretProvider con la referencia ``db-<servicio>-password``.

Para pruebas automatizadas se puede definir ``<SERVICIO>_DATABASE_URL`` (por ejemplo
una base SQLite temporal); en ese caso no se usa ninguna contraseña.
"""
from __future__ import annotations

import os
import re
import time
from urllib.parse import quote_plus

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine

from common.secrets import get_secret

_ENGINES: dict[str, Engine] = {}


def database_url(service: str) -> str:
    override = os.environ.get(f"{service.upper()}_DATABASE_URL")
    if override:
        return override
    host = os.environ.get("DB_HOST", "127.0.0.1")
    port = os.environ.get("DB_PORT", "3306")
    user = f"svc_{service}"
    password = quote_plus(get_secret(f"db-{service}-password"))
    return f"mysql+pymysql://{user}:{password}@{host}:{port}/nonna_{service}?charset=utf8mb4"


_SQL_VERB = re.compile(r"^\s*(SELECT|INSERT|UPDATE|DELETE)\b", re.I)
_SQL_TABLES = re.compile(r"\b(?:FROM|INTO|UPDATE|JOIN)\s+`?(\w+)`?", re.I)


def _log_persistence(engine: Engine, service: str) -> None:
    """Log de persistencia: operación, tablas, filas y tiempo. Nunca valores ni parámetros
    (así no quedan datos personales ni secretos en los logs)."""
    from common.service import get_logger  # import diferido: evita ciclo

    log = get_logger(service)
    database = f"nonna_{service}"

    @event.listens_for(engine, "before_cursor_execute")
    def _before(conn, cursor, statement, parameters, context, executemany):
        conn.info.setdefault("_t0", []).append(time.perf_counter())

    @event.listens_for(engine, "after_cursor_execute")
    def _after(conn, cursor, statement, parameters, context, executemany):
        t0 = conn.info["_t0"].pop() if conn.info.get("_t0") else time.perf_counter()
        verb = _SQL_VERB.match(statement)
        if not verb:
            return  # PRAGMA, SET, etc.
        op = verb.group(1).upper()
        tables = ",".join(dict.fromkeys(t for t in _SQL_TABLES.findall(statement) if t.upper() not in ("SELECT",)))
        rows = cursor.rowcount if cursor.rowcount is not None and cursor.rowcount >= 0 else "?"
        action = "consultó" if op == "SELECT" else "modificó"
        log.info(f"PERSISTENCIA: {action} {database} -> {op} {tables}",
                 extra={"fields": {"filas": rows, "ms": round((time.perf_counter() - t0) * 1000, 1)}})


def get_engine(service: str) -> Engine:
    if service not in _ENGINES:
        url = database_url(service)
        kwargs: dict = {"future": True}
        if url.startswith("mysql"):
            kwargs.update(pool_pre_ping=True, pool_recycle=1800, pool_size=10, max_overflow=10)
        else:
            kwargs.update(connect_args={"check_same_thread": False, "timeout": 30})
        engine = create_engine(url, **kwargs)
        if os.environ.get("LOG_SQL", "1") == "1":
            _log_persistence(engine, service)
        _ENGINES[service] = engine
    return _ENGINES[service]


def reset_engines() -> None:
    for engine in _ENGINES.values():
        engine.dispose()
    _ENGINES.clear()
