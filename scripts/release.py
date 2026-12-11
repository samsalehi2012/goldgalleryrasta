#!/usr/bin/env python3
"""Mark a new release, so phones load the new files on their next visit.

  python3 scripts/release.py          # next number: rasta-v56 -> rasta-v57
  python3 scripts/release.py --same   # keep the number, only write it into the pages

It sets VERSION in sw.js and writes the same number as ?v= on every local script and
style in index.html and admin.html. A new address is never taken from the browser's
memory or its 10-minute cache, so the new page always gets the new scripts with it.
"""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
sw = root / 'sw.js'
src = sw.read_text(encoding='utf-8')
n = int(re.search(r"const VERSION = 'rasta-v(\d+)';", src).group(1))
if '--same' not in sys.argv:
    n += 1
    src = re.sub(r"const VERSION = 'rasta-v\d+';", f"const VERSION = 'rasta-v{n}';", src)
    sw.write_text(src, encoding='utf-8')
asset = re.compile(r'((?:src|href)="assets/[^"?]+\.(?:js|css))(?:\?v=\d+)?"')
for page in ('index.html', 'admin.html'):
    p = root / page
    s = p.read_text(encoding='utf-8')
    s, k = asset.subn(lambda m: f'{m.group(1)}?v={n}"', s)
    p.write_text(s, encoding='utf-8')
    print(f'{page}: {k} files marked v{n}')
print(f'sw.js: rasta-v{n}')
