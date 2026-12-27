"""Makes the small pictures in img/ from the game's own art. Run from the repo root: python3 prototypes/mini-games/tools/make-img.py"""
import json, pathlib
import math
from PIL import Image, ImageDraw, ImageEnhance, ImageOps
A = pathlib.Path('assets'); OUT = pathlib.Path('prototypes/mini-games/img')
CARDS = {
 'physical':'energy-art/physical.jpg','digital':'energy-art/digital.jpg','creative':'energy-art/creative.jpg','doner':'piecie-art/Broodje Doner.jpeg',
 'redbull':'piecie-art/Redbull.jpeg','ming':'mosje-art/Ming The Natural.png','kasteluck':'mosje-art/Coert Kasteluck.jpeg','gambler':'mosje-art/Jeffrey The Silent Gambler.png',
 'wild':'snelle-art/Lucky Coin.jpeg','melk':'piecie-art/kannetje-melk.jpeg','weed':'piecie-art/pot-of-weed.jpeg',
 'cats':'piecie-art/Bowie and Stormey.webp','wizard':'mosje-art/Gandoe The Unpredictable Wizard.jpeg','binti':'mosje-art/binti-the-sharp-tongue.jpg',
 'jeffrey':'mosje-art/Jeffrey-The-Strongman.JPG','tuk':'mosje-art/Michelle The Healing Spirit.jpeg','youri':'mosje-art/Youri The Speedrunner.jpg',
 'alyssa':'mosje-art/Alyssa The Bulldozer.png','cless':'mosje-art/Cless The Grinder.png','saiyan':'piecie-art/Super Saiyan Mos.png',
 'gandoe':'mosje-art/gandoe-the-destroyer.jpg','hit':'piecie-art/Boxing Gloves.jpeg','bam':'snelle-art/Nog Niet Klaar.jpeg','block':'snelle-art/Bodyguard.png','miss':'snelle-art/Je Weet Niet.webp'}
SCENES = {'punto':'place-art/Punto Banco.jpeg','coin':'snelle-art/Lucky Coin.jpeg','box':'place-art/De box.jpeg','arcade':'place-art/Place-Arcade.jpeg',
 'temminks':'snelle-art/Dubbele Temminks.jpeg','blensen':'snelle-art/Blensen.jpeg','booster':'piecie-art/Boosterpackkie.jpeg'}
# The roulette Mosjes in one picture: 8 across, one row per type, in the order of js/rules/roulette.js; Te Hard Gaan apart.
WHEEL = ['Jeffrey-The-Strongman.JPG','Michelle-Iron-Tuk.jpeg','Alyssa The Bulldozer.png','Ronald The Master Chef.png','Parkour West The Flow Fighter.png','gandoe-the-destroyer.jpg','Dancing DDR Chris.png','Coert Kasteluck.jpeg',
 'Gandoe The Unpredictable Wizard.jpeg','Youri The Speedrunner.jpg','coert-hawaiian-tech-savant.jpg','FPS Coert.png','Martin The Precision Driver West.jpeg','Jeffrey The Maple.png','Cless The Grinder.png','FPS West.png',
 'Ronald The Master Mind.jpeg','binti-the-sharp-tongue.jpg','Jeffrey The Silent Gambler.png','Ming The Natural.png','Michelle The Healing Spirit.jpeg','dj8020 the lucky mixer.png','Aad.png','Jisca The Maestro.png']
def find(p):
    f = A / p
    if f.exists(): return f
    return next(x for x in f.parent.iterdir() if x.name.lower() == f.name.lower())
OUT.mkdir(exist_ok=True)
for k, p in CARDS.items():
    ImageOps.fit(ImageOps.exif_transpose(Image.open(find(p))).convert('RGB'), (400, 600), Image.LANCZOS, centering=(.5, .3)).save(OUT / (k + '.webp'), quality=80)
for k, p in SCENES.items():
    im = ImageOps.exif_transpose(Image.open(find(p))).convert('RGB')
    ImageOps.fit(im, (600, 900), Image.LANCZOS).save(OUT / ('scene-' + k + '.webp'), quality=80)
# Tumble's tile (Gandalf, 27 Dec 2026: a dragon): the head of the Leaf Dragon playmat on top, fading to dark where the name stands.
mat = Image.open(find('mat-art/mat-leaf-dragon.webp')).convert('RGB').crop((190, 0, 890, 816)); tile = Image.new('RGB', (700, 1050), (13, 20, 38))
fade = Image.new('L', (1, 816)); fade.putdata([255 if y < 640 else round(255 * (816 - y) / 176) for y in range(816)])
tile.paste(mat, (0, 0), fade.resize(mat.size)); tile.resize((600, 900), Image.LANCZOS).save(OUT / 'scene-dragon.webp', quality=84)
sheet = Image.new('RGB', (1600, 840))
for i, p in enumerate(WHEEL):
    im = ImageOps.exif_transpose(Image.open(find('mosje-art/' + p))).convert('RGB'); w = round(im.width * .86); h = round(w * 1.4)
    top = round(max(0, im.height - h) * .22)
    ImageOps.fit(im, (400, 476), Image.LANCZOS, centering=(.5, .16)).save(OUT / ('w-%s-%d.webp' % (['physical', 'digital', 'creative'][i // 8], i % 8)), quality=80)
    sheet.paste(im.crop(((im.width - w) // 2, top, (im.width + w) // 2, top + h)).resize((200, 280), Image.LANCZOS), (i % 8 * 200, i // 8 * 280))
sheet.save(OUT / 'mosjes.webp', quality=82)
# The picture behind each game: a clean, dark playmat (Gandalf, 27 Dec 2026: "easy clean ones like the space ones", and not too bright).
# (playmat, which part of it: 0 = left, 1 = right, mirrored or not, brightness)
for k, (p, at, flip, light) in {'boel': ('milky-way', .35, 0, 1), 'temminks': ('galaxy', .5, 0, .65), 'blensen': ('star-valley', .5, 0, .65), 'arcade': ('galaxy', 0, 0, 1), 'booster': ('nebula', .8, 0, .62),
                                'box': ('milky-way', .7, 1, 1), 'natuur': ('milky-way', 0, 0, 1), 'punto': ('milky-way', 1, 0, 1)}.items():
    im = Image.open(find('mat-art/mat-' + p + '.webp')).convert('RGB'); w = round(im.height * 1.95); x = round((im.width - w) * at)
    im = im.crop((x, 0, x + w, im.height)).resize((2106, 1080), Image.LANCZOS)
    ImageEnhance.Brightness(ImageOps.mirror(im) if flip else im).enhance(light).save(OUT / ('back-' + k + '.webp'), quality=88)
ImageOps.fit(Image.open(find('piecie-art/Te hard gaan.jpeg')).convert('RGB'), (400, 400), Image.LANCZOS, centering=(.5, .25)).save(OUT / 'zero.webp', quality=82)
ImageOps.fit(Image.open(find('piecie-art/Te hard gaan.jpeg')).convert('RGB'), (400, 476), Image.LANCZOS, centering=(.5, .3)).save(OUT / 'w-zero.webp', quality=80)
# Dikke Sp*n's tile (Gandalf, 27 Dec 2026: a house looks odd next to all that space): the Mosjes wheel itself, in space.
N, RAD, IN, S = 25, 465, 262, 2                               # slices, outer and inner edge, drawn twice as big for smooth edges
big = ImageEnhance.Brightness(ImageOps.fit(Image.open(OUT / 'back-boel.webp'), (600 * S, 900 * S), Image.LANCZOS)).enhance(1.25)
ids = ['zero'] + ['%s-%d' % (['physical', 'digital', 'creative'][i % 3], i // 3) for i in range(24)]
colour = {'physical': (217, 84, 30), 'digital': (23, 137, 168), 'creative': (165, 47, 184), 'zero': (86, 80, 115)}
for i, name in enumerate(ids):
    wide, high = round(2 * RAD * math.tan(math.pi / N) * S), (RAD - IN) * S; full = RAD * S + 40
    one = Image.new('RGBA', (2 * full, 2 * full)); pic = ImageOps.fit(Image.open(OUT / ('w-' + name + '.webp')).convert('RGB'), (wide, high), Image.LANCZOS, centering=(.5, .2))
    one.paste(pic, (full - wide // 2, full - RAD * S)); shape = Image.new('L', one.size); d = ImageDraw.Draw(shape); half = 180 / N - .55
    ring = lambda dr, r, fill: dr.pieslice((full - r * S, full - r * S, full + r * S, full + r * S), -90 - half, -90 + half, fill=fill)
    ring(ImageDraw.Draw(one), IN + 20, colour[name.split('-')[0]]); ring(d, RAD, 255); d.ellipse((full - IN * S, full - IN * S, full + IN * S, full + IN * S), fill=0); one.putalpha(shape)
    one = one.rotate(-(i - 3) * 360 / N, Image.BICUBIC); big.paste(one, (300 * S - full, 535 * S - full), one)
big.resize((600, 900), Image.LANCZOS).save(OUT / 'scene-wheel.webp', quality=86)
