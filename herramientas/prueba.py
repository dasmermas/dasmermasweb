#!/usr/bin/env python3
"""Arma la copia de prueba de Comunidad, la de dasmermas.org/prueba, con las cuentas encendidas.
La clave que lleva es la pública de Supabase, no es secreta. Las fotos y audios del Pañol no se copian, se leen de la página principal.

Uso: python3 herramientas/prueba.py <carpeta del sitio>/prueba
"""
import re, shutil, sys
from pathlib import Path

RAIZ, LUGAR = Path(__file__).resolve().parent.parent, Path(sys.argv[1]).resolve()
assert LUGAR.name == 'prueba', 'La carpeta se tiene que llamar prueba'
shutil.rmtree(LUGAR, ignore_errors=True)
(LUGAR / 'supabase').mkdir(parents=True)
pagina = (RAIZ / 'index.html').read_text('utf-8')
for n in re.findall(r'(?:src|href)="([\w.-]+\.\w+)', pagina) + ['letra-negrita.woff2', 'pack.webp', 'fondo.webp']:
    shutil.copy(RAIZ / n, LUGAR / n)
shutil.copy(RAIZ / 'supabase/cliente-2.121.0.js', LUGAR / 'supabase')

def cambiar(n, antes, despues):
    t = (LUGAR / n).read_text('utf-8')
    assert antes in t, f'{n}: no está {antes}'
    (LUGAR / n).write_text(t.replace(antes, despues), 'utf-8')

cambiar('cuenta.js', "{ url: '', clave: '' }", "{ url: 'https://kmqcdbtegzexxgmuuwbm.supabase.co', clave: 'sb_publishable_LmIOq_VuAo-apfgyf1kD_g_KzeNEqap' }")
cambiar('panol.js', 'panol/', '../panol/')
pagina = re.sub(r'<meta name="claude:search"[^>]*>', '<meta name="robots" content="noindex">', pagina).replace('<title>Das Mermas</title>', '<title>Das Mermas (prueba)</title>')
import hashlib
pagina = re.sub(r'"([\w-]+\.(?:js|css))\?v=\w+"', lambda m: f'"{m[1]}?v={hashlib.md5((LUGAR / m[1]).read_bytes()).hexdigest()[:8]}"', pagina)
(LUGAR / 'index.html').write_text(pagina, 'utf-8')
