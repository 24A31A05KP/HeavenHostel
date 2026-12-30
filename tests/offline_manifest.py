"""Regenerate the cache listing after editing frontend files."""
from pathlib import Path
import json,hashlib
game=Path(__file__).resolve().parents[1]/'frontend'
skip={'js/sw.js','offline-list.js'}
paths=sorted(p.relative_to(game).as_posix() for p in game.rglob('*') if p.is_file() and p.relative_to(game).as_posix() not in skip and p.suffix in {'.js','.glb','.wav','.webp','.mp3','.jpeg','.ogg','.jpg','.png','.svg','.webmanifest','.css','.html','.woff2'})
h=hashlib.sha256()
for file in paths:
 h.update(file.encode());h.update((game/file).read_bytes())
data='self.hostelVersion="93-'+h.hexdigest()[:14]+'";\nself.hostelFiles='+json.dumps(paths,indent=2)+';\n'
(game/'offline-list.js').write_text(data)
print(len(paths),sum((game/f).stat().st_size for f in paths))
