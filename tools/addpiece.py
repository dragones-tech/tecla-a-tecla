# Añade una pieza nueva a pieces.ts (antes de la pieza `before`) con la salida de ly2app.mjs.
# Uso: python3 addpiece.py meta.json salida.txt
# meta.json: {"id","title","source","clef","time","meter","key","expression","before"}
import json, re, sys
meta = json.load(open(sys.argv[1]))
out = open(sys.argv[2]).read()
import os
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'lib', 'pieces.ts')
s = open(p).read()
assert f"id: '{meta['id']}'," not in s, 'ya existe'
score = re.search(r"score: `[\s\S]*?`,", out).group(0)
left = re.search(r"left: `[\s\S]*?`,", out)
lt = re.search(r"leftTreble: \[[^\]]*\],", out)
q = lambda v: json.dumps(v, ensure_ascii=False)
src = meta['source']
chunks = [src[i:i + 110] for i in range(0, len(src), 110)]
src_js = ' +\n      '.join(q(c) for c in chunks)
lines = [
    '  {',
    f"    id: '{meta['id']}',",
    f"    title: {q(meta['title'])},",
    f"    source:\n      {src_js},",
    f"    clef: '{meta.get('clef', 'treble')}',",
]
if meta.get('time'): lines.append(f"    time: '{meta['time']}',")
lines.append(f"    meter: {meta['meter']},")
if meta.get('key'): lines.append(f"    key: '{meta['key']}',")
if meta.get('expression'): lines.append(f"    expression: {q(meta['expression'])},")
if lt: lines.append('    ' + lt.group(0))
lines.append('    ' + score)
if left: lines.append('    ' + left.group(0))
lines.append('  },')
block = '\n'.join(lines) + '\n'
anchor = f"  {{\n    id: '{meta['before']}',"
assert s.count(anchor) == 1, anchor
s = s.replace(anchor, block + anchor, 1)
open(p, 'w').write(s)
print('añadida', meta['id'])
