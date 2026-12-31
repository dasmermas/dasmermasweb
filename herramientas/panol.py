#!/usr/bin/env python3
"""Pasa la carpeta PAÑOL MERMA a la página: copia los archivos a panol/ y escribe panol.js.

Uso: python3 herramientas/panol.py "PAÑOL MERMA" "Vectores"
Cada carpeta de PAÑOL MERMA es un proyecto. Su icono es el .png de Vectores con el nombre más parecido;
si no hay ninguno, se achica la tapa.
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

def corchetes(t):   # Bandcamp cambia los corchetes por guiones al bajar: «Taylor -instrumental-» es «Taylor [instrumental]»
    return re.sub(r' -([^-]+)-?$', r' [\1]', t)

def leer(archivo):   # el Bloc de notas puede guardar en UTF-8 o en ANSI
    datos = archivo.read_bytes()
    try:
        texto = datos.decode('utf-8-sig')
    except UnicodeDecodeError:
        texto = datos.decode('cp1252', 'replace')
    return texto.replace('\r\n', '\n').strip()

def ano(archivo):
    d = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-of', 'json', '-show_entries', 'format_tags=date', str(archivo)], capture_output=True, check=True).stdout)
    return d.get('format', {}).get('tags', {}).get('date', '')

def natural(p):   # 2 va antes que 10
    return [int(x) if x.isdigit() else x.lower() for x in re.split(r'(\d+)', p.name)]

def main(origen, vectores):
    destino = RAIZ / 'panol'
    pngs = {simple(re.sub(r'\s*-\s*Icono$', '', p.stem)): p for p in Path(vectores).glob('*.png')}
    obras, iconos, usados = [], {}, set()

    def archivos(carpeta, cid, base, crudo=''):   # lo que hay en una carpeta; las de adentro van primero
        (destino / base).mkdir(parents=True, exist_ok=True)
        for sub in sorted((p for p in carpeta.iterdir() if p.is_dir()), key=natural):
            nombre = unicodedata.normalize('NFC', sub.name)
            sid = f'{cid}-{simple(nombre)}'
            obras.append({'id': sid, 'tipo': 'carpeta', 'nombre': nombre, 'carpeta': cid})
            archivos(sub, sid, f'{base}/{simple(nombre)}')
        for f in sorted((p for p in carpeta.iterdir() if p.is_file()), key=natural):
            ext = f.suffix[1:].lower()
            tipo = next((t for t, e in TIPOS.items() if ext in e.split()), None)
            if not tipo or f.stat().st_size >= TOPE:
                print('Queda afuera:', f.name)
                continue
            titulo = unicodedata.normalize('NFC', f.stem)
            corto = titulo
            if crudo:
                corto = corchetes(re.sub(rf'^DAS MERMAS\s*-\s*{re.escape(crudo)}-?\s*-\s*', '', titulo, flags=re.I))
            ruta = f'panol/{base}/{simple(corto)}.{ext}'
            assert ruta not in usados, ruta
            usados.add(ruta)
            shutil.copyfile(f, RAIZ / ruta)
            o = {'id': f'{cid}-{simple(corto)}-{ext}', 'tipo': tipo, 'nombre': corto, 'archivo': ruta, 'original': f'{titulo}.{ext}', 'peso': peso(f.stat().st_size), 'carpeta': cid}
            if tipo == 'cancion' and ano(f):
                o['fecha'] = ano(f)
            if tipo == 'texto':
                o['nombre'] += '.txt'
                o['texto'] = leer(f)
                o['medida'] = [420, 400] if len(o['texto']) > 300 else [320, 190]
            if tipo == 'foto' and ext != 'gif':   # una copia liviana para mirar; se descarga la original
                o['liviana'] = f'panol/{base}/{simple(corto)}-liviana.webp'
                usados.add(o['liviana'])
                im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
                im.thumbnail((1200, 1200))
                im.save(RAIZ / o['liviana'], quality=82, method=6)
                o['mini'] = f'panol/{base}/{simple(corto)}-mini.webp'   # la que se ve en la vista de iconos
                usados.add(o['mini'])
                im.thumbnail((216, 144))
                im.save(RAIZ / o['mini'], quality=75, method=6)
            obras.append(o)

    for carpeta in sorted(p for p in Path(origen).iterdir() if p.is_dir()):
        crudo = re.sub(r'^DAS MERMAS\s*-\s*', '', unicodedata.normalize('NFC', carpeta.name), flags=re.I)
        nombre = corchetes(crudo)
        cid = simple(nombre)
        proyecto = {'id': cid, 'tipo': 'carpeta', 'nombre': nombre, 'carpeta': 'panol'}
        parecido, tapa = difflib.get_close_matches(cid, pngs, 1, .8), carpeta / 'Tapa.jpg'
        if parecido or tapa.exists():
            iconos[cid] = icono(pngs[parecido[0]] if parecido else tapa)
            proyecto['icono'] = cid
        if not parecido:
            print('Sin icono en Vectores:', nombre)
        obras.append(proyecto)
        archivos(carpeta, cid, cid, crudo)
    for viejo in destino.rglob('*'):
        if viejo.is_file() and str(viejo.relative_to(RAIZ)).replace('\\', '/') not in usados:
            print('Ya no está en el Pañol:', viejo.relative_to(RAIZ))
    linea = lambda x: json.dumps(x, ensure_ascii=False)
    (RAIZ / 'panol.js').write_text('// Lo que hay en el Pañol. Lo escribe herramientas/panol.py a partir de la carpeta PAÑOL MERMA: no hace falta tocarlo a mano.\n'
        + f'Object.assign(ICONOS, {linea(iconos)});\nCONTENIDO.push(\n' + ',\n'.join('  ' + linea(o) for o in obras) + '\n);\n', 'utf-8')
    print(len(obras), 'elementos')

if __name__ == '__main__':
    main(*sys.argv[1:3])
