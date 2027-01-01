# League try-out: pictures of every Mosje that plays, and of every card and both mats for the live board. python3 tools/pictures.py <out folder>
import io, json, re, subprocess, sys, pathlib
from PIL import Image, ImageOps
root = pathlib.Path(__file__).resolve().parents[3]; out = pathlib.Path(sys.argv[1]) / 'img'; out.mkdir(parents=True, exist_ok=True)
js = ("const fs=require('fs'),vm=require('vm');const c=vm.createContext({});c.globalThis=c;c.window=c;"
      "for(const f of ['js/deck.js','js/app/bot-decks.js'])vm.runInContext(fs.readFileSync('prototypes/bench-v2/'+f,'utf8'),c);"
      "const ids=new Set(c.MosjesBotDecks.concat(c.MOSJES_DECK.decks.filter(d=>d.id==='sterke-jongens')).flatMap(d=>Object.keys(d.cards)));"
      "console.log(JSON.stringify(c.MOSJES_DECK.cards.filter(x=>ids.has(x.id)).map(x=>[x.id,x.art,x.kind])))")
cards = out.parent / 'cards'; cards.mkdir(exist_ok=True)
for cid, art, kind in json.loads(subprocess.check_output(['node', '-e', js], cwd=root)):
    im = ImageOps.exif_transpose(Image.open(root / art)).convert('RGB'); im.thumbnail((1000, 1000))
    im.save(cards / (cid + '.webp'), quality=80)
    if kind == 'mosje': im.save(out / (cid + '.webp'), quality=80)
# the card 1337 is not in the live game yet: its picture comes from the branch it was made on
raw = subprocess.check_output(['git', 'show', 'origin/claude/project-thread-l92x2y:assets/energy-art/1337.webp'], cwd=root)
im = Image.open(io.BytesIO(raw)).convert('RGB'); im.thumbnail((1000, 1000)); im.save(cards / '1337.webp', quality=80)
im = Image.open(root / 'assets/mat-art/mat-star-valley.webp').convert('RGB'); im.thumbnail((1920, 1920)); im.save(out / 'bg.webp', quality=78)
for mat in ('mat-water', 'mat-fire'):
    im = Image.open(root / 'assets/mat-art' / (mat + '.webp')).convert('RGB'); im.thumbnail((2000, 2000)); im.save(cards / (mat + '.webp'), quality=80)
