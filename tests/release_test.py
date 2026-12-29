"""The release number must be the same in js/version.js, sw.js and CHANGELOG.md,
and every script in index.html must be in the offline cache. Run: python3 tests/release_test.py"""
import pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
rd = lambda f: (R / f).read_text()
v = re.search(r'APP_VERSION = "(\d+\.\d+\.\d+)"', rd("js/version.js")).group(1)
sw = re.search(r'CACHE = "tile-layout-([^"]+)"', rd("sw.js")).group(1)
cl = re.search(r"^## \[([^\]]+)\]", rd("CHANGELOG.md"), re.M).group(1)
js = re.findall(r'<script src="(js/[^"]+)"', rd("index.html"))
miss = [f for f in js if f'"./{f}"' not in rd("sw.js") or not (R / f).exists()]
ok = v == sw == cl and not miss
print("ok" if ok else "FAIL", v, sw, cl, miss)
sys.exit(0 if ok else 1)
