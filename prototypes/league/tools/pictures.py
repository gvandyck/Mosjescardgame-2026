# League try-out: small pictures of every Mosje that plays. python3 tools/pictures.py <out folder>
import json, re, subprocess, sys, pathlib
from PIL import Image, ImageOps
root = pathlib.Path(__file__).resolve().parents[3]; out = pathlib.Path(sys.argv[1]) / 'img'; out.mkdir(parents=True, exist_ok=True)
js = ("const fs=require('fs'),vm=require('vm');const c=vm.createContext({});c.globalThis=c;c.window=c;"
      "for(const f of ['js/deck.js','js/app/bot-decks.js'])vm.runInContext(fs.readFileSync('prototypes/bench-v2/'+f,'utf8'),c);"
      "const ids=new Set(c.MosjesBotDecks.concat(c.MOSJES_DECK.decks.filter(d=>d.id==='sterke-jongens')).flatMap(d=>Object.keys(d.cards)));"
      "console.log(JSON.stringify(c.MOSJES_DECK.cards.filter(x=>x.kind==='mosje'&&ids.has(x.id)).map(x=>[x.id,x.art])))")
for cid, art in json.loads(subprocess.check_output(['node', '-e', js], cwd=root)):
    im = ImageOps.exif_transpose(Image.open(root / art)).convert('RGB'); im.thumbnail((1000, 1000)); im.save(out / (cid + '.webp'), quality=80)
im = Image.open(root / 'assets/mat-art/mat-star-valley.webp').convert('RGB'); im.thumbnail((1920, 1920)); im.save(out / 'bg.webp', quality=78)
