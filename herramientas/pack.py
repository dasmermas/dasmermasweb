# Arma pack.webp y pack.js con todos los iconos del pack de Windows 98, a 32 píxeles.
# Uso: python3 -I herramientas/pack.py win98-icons.zip   (hace falta Pillow)
# Los links guardan el nombre del icono: si se vuelve a armar, que no cambien los nombres.
import io, re, sys, zipfile
from PIL import Image
COLUMNAS, L = 40, 32
grupos = {}
with zipfile.ZipFile(sys.argv[1]) as z:
    for n in sorted(z.namelist()):
        if not n.lower().endswith('.png') or '__MACOSX' in n: continue
        nombre = n.split('/')[-1][:-4]
        m = re.match(r'(.+)-\d+$', nombre)
        grupos.setdefault(m.group(1) if m else nombre, []).append(Image.open(io.BytesIO(z.read(n))).convert('RGBA'))
def elegir(l):      # el de 32 con más colores; si no hay, el más grande, llevado a 32
    justos = [i for i in l if i.size == (L, L)]
    if justos: return max(justos, key=lambda i: len(i.getcolors(2048)))
    i = max(l, key=lambda i: i.size[0] * i.size[1])
    if max(i.size) > L: i.thumbnail((L, L), Image.LANCZOS)
    r = Image.new('RGBA', (L, L)); r.paste(i, ((L - i.width) // 2, (L - i.height) // 2)); return r
vistos, orden = {}, []
# Ante dos iguales gana el nombre que se entiende: sin números al final.
for nombre in sorted(grupos, key=lambda n: (bool(re.search(r'\d', n)), n)):
    i = elegir(grupos[nombre])
    if not i.getbbox(): continue
    b = Image.composite(i, Image.new('RGBA', i.size), i.getchannel('A')).tobytes()
    if b in vistos: continue
    vistos[b] = 1; orden.append((nombre, i))
hoja = Image.new('RGBA', (COLUMNAS * L, -(-len(orden) // COLUMNAS) * L))
for k, (_, i) in enumerate(orden): hoja.paste(i, (k % COLUMNAS * L, k // COLUMNAS * L))
hoja.save('pack.webp', lossless=True, quality=100, method=6)
with open('pack.js', 'w', encoding='utf-8') as f:
    f.write('// Hecho por herramientas/pack.py: los nombres de los iconos de pack.webp, en orden, de a %d por fila.\n' % COLUMNAS)
    f.write("const PACK = `" + '\n'.join(' '.join(n for n, _ in orden[k:k + COLUMNAS]) for k in range(0, len(orden), COLUMNAS)) + "`.split(/\\s+/);\n")
print(len(orden), hoja.size)
