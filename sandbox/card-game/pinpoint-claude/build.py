# Makes the copy of Pinpoint that runs inside Claude. Usage: python3 build.py <game folder> <output folder>
import sys, shutil, os
src, out = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); shutil.rmtree(out, ignore_errors=True); shutil.copytree(src, out)
for f in ("sw.js", "manifest.webmanifest"): os.remove(f"{out}/{f}")
shutil.copy(f"{here}/ask.js", out); t = open(f"{out}/index.html").read()
def r(a, b):
    global t
    assert t.count(a) == 1, a; t = t.replace(a, b)
r('<meta name="robots" content="noindex" />\n', ''); r('<link rel="manifest" href="manifest.webmanifest" />\n', '')
r('<title>Pinpoint: how close can you get? | Nick Thompson Design</title>', '<title>Pinpoint</title>\n<meta name="claude:search" content="Pinpoint is a family quiz game where every answer is a number. Players pass one phone round, guess a lowest and highest number, and the smallest range with the answer in it wins. Anyone can add a question mid-game and Claude looks up the answer. Orange, playful, with map pins. Similar to a range-guessing board game." />')
os.remove(f"{out}/lookup.js"); r('<script src="lookup.js?v=1"></script>\n', '')
r('<script src="questions.js', '<script src="ask.js"></script>\n<script src="questions.js')
r('"serviceWorker" in navigator && !inApp', 'false'); r('${inApp ? "" : `<details><summary>Add it to your home screen', '${true ? "" : `<details><summary>Add it to your home screen')
open(f"{out}/index.html", "w").write(t)
