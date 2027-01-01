#!/usr/bin/env python3
"""Pone en index.html una marca (?v=...) a cada .js y .css, que cambia solo cuando cambia el archivo.
Así los celulares no siguen usando la copia vieja después de publicar.

Uso, antes de publicar: python3 herramientas/version.py
"""
import hashlib, re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
pagina = RAIZ / 'index.html'
marca = lambda m: f'{m[1]}="{m[2]}?v={hashlib.md5((RAIZ / m[2]).read_bytes()).hexdigest()[:8]}"'
pagina.write_text(re.sub(r'(src|href)="([\w-]+\.(?:js|css))(?:\?v=\w+)?"', marca, pagina.read_text('utf-8')), 'utf-8')
