#!/usr/bin/env python3
"""Pasa la carpeta PAÑOL MERMA a la página: copia los archivos a panol/ y escribe panol.js.

Uso: python3 herramientas/panol.py "PAÑOL MERMA" "Vectores"
Cada carpeta de PAÑOL MERMA es un proyecto. Su icono es el .png de Vectores con el nombre más parecido.
Necesita Pillow y ffprobe.
"""
import base64, difflib, io, json, re, shutil, subprocess, sys, unicodedata
from pathlib import Path
from PIL import Image, ImageOps

TIPOS = {'cancion': 'mp3 wav ogg m4a flac', 'video': 'mp4 webm', 'foto': 'jpg jpeg png webp gif', 'texto': 'txt'}
RAIZ = Path(__file__).resolve().parent.parent
TOPE = 100 * 1024 * 1024   # GitHub no acepta archivos más grandes

def simple(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')

def peso(n):
    return f'{max(1, round(n / 1024))} KB' if n < 1024 * 1024 else f'{n / 1048576:.1f} MB'.replace('.', ',')

def icono(png):
    def chica(n):
        s = io.BytesIO()
        Image.open(png).convert('RGBA').resize((n, n), Image.BOX).save(s, 'PNG', optimize=True)
        return base64.b64encode(s.getvalue()).decode()
    return [chica(32), chica(16)]

def ano(archivo):
    d = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-of', 'json', '-show_entries', 'format_tags=date', str(archivo)], capture_output=True, check=True).stdout)
    return d.get('format', {}).get('tags', {}).get('date', '')

def main(origen, vectores):
    destino = RAIZ / 'panol'
    pngs = {simple(re.sub(r'\s*-\s*Icono$', '', p.stem)): p for p in Path(vectores).glob('*.png')}
    obras, iconos, usados = [], {}, set()
    for carpeta in sorted(p for p in Path(origen).iterdir() if p.is_dir()):
        nombre = re.sub(r'^DAS MERMAS\s*-\s*', '', unicodedata.normalize('NFC', carpeta.name), flags=re.I)
        cid = simple(nombre)
        proyecto = {'id': cid, 'tipo': 'carpeta', 'nombre': nombre, 'carpeta': 'panol'}
        parecido = difflib.get_close_matches(cid, pngs, 1, .8)
        if parecido:
            iconos[cid] = icono(pngs[parecido[0]])
            proyecto['icono'] = cid
        else:
            print('Sin icono:', nombre)
        obras.append(proyecto)
        (destino / cid).mkdir(parents=True, exist_ok=True)
        for f in sorted(p for p in carpeta.iterdir() if p.is_file()):
            ext = f.suffix[1:].lower()
            tipo = next((t for t, e in TIPOS.items() if ext in e.split()), None)
            if not tipo or f.stat().st_size >= TOPE:
                print('Queda afuera:', f.name)
                continue
            titulo = unicodedata.normalize('NFC', f.stem)
            corto = re.sub(rf'^DAS MERMAS\s*-\s*{re.escape(nombre)}\s*-\s*', '', titulo, flags=re.I)
            ruta = f'panol/{cid}/{simple(corto)}.{ext}'
            assert ruta not in usados, ruta
            usados.add(ruta)
            shutil.copyfile(f, RAIZ / ruta)
            o = {'id': f'{cid}-{simple(corto)}', 'tipo': tipo, 'nombre': corto, 'archivo': ruta, 'original': f'{titulo}.{ext}', 'peso': peso(f.stat().st_size), 'carpeta': cid}
            if tipo == 'cancion' and ano(f):
                o['fecha'] = ano(f)
            if tipo == 'texto':
                o['texto'] = f.read_text('utf-8')
            if tipo == 'foto' and ext != 'gif':   # una copia liviana para mirar; se descarga la original
                o['liviana'] = f'panol/{cid}/{simple(corto)}-liviana.webp'
                usados.add(o['liviana'])
                im = ImageOps.exif_transpose(Image.open(f))
                im.thumbnail((1200, 1200))
                im.save(RAIZ / o['liviana'], quality=82, method=6)
            obras.append(o)
    for viejo in destino.rglob('*'):
        if viejo.is_file() and str(viejo.relative_to(RAIZ)).replace('\\', '/') not in usados:
            print('Ya no está en el Pañol:', viejo.relative_to(RAIZ))
    linea = lambda x: json.dumps(x, ensure_ascii=False)
    (RAIZ / 'panol.js').write_text('// Lo que hay en el Pañol. Lo escribe herramientas/panol.py a partir de la carpeta PAÑOL MERMA: no hace falta tocarlo a mano.\n'
        + f'Object.assign(ICONOS, {linea(iconos)});\nCONTENIDO.push(\n' + ',\n'.join('  ' + linea(o) for o in obras) + '\n);\n', 'utf-8')
    print(len(obras), 'elementos')

if __name__ == '__main__':
    main(*sys.argv[1:3])
