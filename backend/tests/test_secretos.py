"""Generación de secretos: carpetas creadas por Docker y mínimo privilegio por contenedor."""
import pytest

from scripts.gen_secrets import generate
from scripts.verificar_secretos import secretos_esperados, secretos_montados


def test_reemplaza_las_carpetas_vacias_que_crea_docker(tmp_path):
    """Caso real: `docker compose up` antes de prepare_db.py deja TODOS los secretos como carpetas."""
    nombres = set().union(*secretos_esperados().values())
    for n in nombres:
        (tmp_path / n).mkdir()
    generate(tmp_path)
    assert all((tmp_path / n).is_file() and (tmp_path / n).read_text(encoding="utf-8") for n in nombres)


def test_no_borra_carpetas_con_contenido(tmp_path):
    (tmp_path / "db-auth-password").mkdir()
    (tmp_path / "db-auth-password" / "algo.txt").write_text("x")
    with pytest.raises(SystemExit, match="docker compose down -v"):
        generate(tmp_path)
    assert (tmp_path / "db-auth-password" / "algo.txt").exists()


def test_conserva_los_secretos_que_ya_existen(tmp_path):
    generate(tmp_path)
    antes = (tmp_path / "db-auth-password").read_text(encoding="utf-8")
    assert generate(tmp_path) == []
    assert (tmp_path / "db-auth-password").read_text(encoding="utf-8") == antes


def test_cada_contenedor_recibe_solo_sus_secretos():
    assert secretos_montados() == secretos_esperados()
