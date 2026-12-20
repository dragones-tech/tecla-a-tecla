# Reemplaza el score / left de una pieza en pieces.ts por el de un archivo con la salida de ly2app.mjs (ya retocada).
# Uso: python3 setpiece.py <id> <archivo>   (el archivo contiene las líneas "score: `...`," y "left: `...`,")
import re, sys
pid, path = sys.argv[1], sys.argv[2]
import os
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'lib', 'pieces.ts')
s = open(p).read()
new = open(path).read()
start = s.index(f"id: '{pid}',")
end = s.index('\n  },', start)
block = s[start:end]
for field in ('score', 'left'):
    m = re.search(rf"{field}: `[\s\S]*?`,", new)
    if not m:
        continue
    old = re.search(rf"{field}: `[\s\S]*?`,", block)
    assert old, (pid, field)
    block = block[:old.start()] + m.group(0) + block[old.end():]
s = s[:start] + block + s[end:]
open(p, 'w').write(s)
print('ok', pid)
