"""Makes the small pictures in img/ from the game's own art. Run from the repo root: python3 prototypes/mini-games/tools/make-img.py"""
import json, pathlib
from PIL import Image, ImageFilter, ImageOps
A = pathlib.Path('assets'); OUT = pathlib.Path('prototypes/mini-games/img')
CARDS = {
 'physical':'energy-art/physical.jpg','digital':'energy-art/digital.jpg','creative':'energy-art/creative.jpg','doner':'piecie-art/Broodje Doner.jpeg',
 'redbull':'piecie-art/Redbull.jpeg','ming':'mosje-art/Ming The Natural.png','kasteluck':'mosje-art/Coert Kasteluck.jpeg','gambler':'mosje-art/Jeffrey The Silent Gambler.png',
 'wild':'snelle-art/Lucky Coin.jpeg','booster':'piecie-art/Boosterpackkie.jpeg','melk':'piecie-art/kannetje-melk.jpeg','weed':'piecie-art/pot-of-weed.jpeg',
 'cats':'piecie-art/Bowie and Stormey.webp','wizard':'mosje-art/Gandoe The Unpredictable Wizard.jpeg','binti':'mosje-art/binti-the-sharp-tongue.jpg',
 'jeffrey':'mosje-art/Jeffrey-The-Strongman.JPG','tuk':'mosje-art/Michelle The Healing Spirit.jpeg','youri':'mosje-art/Youri The Speedrunner.jpg',
 'alyssa':'mosje-art/Alyssa The Bulldozer.png','cless':'mosje-art/Cless The Grinder.png','saiyan':'piecie-art/Super Saiyan Mos.png',
 'gandoe':'mosje-art/gandoe-the-destroyer.jpg','hit':'piecie-art/Boxing Gloves.jpeg','bam':'snelle-art/Nog Niet Klaar.jpeg','block':'snelle-art/Bodyguard.png','miss':'snelle-art/Je Weet Niet.webp'}
SCENES = {'punto':'place-art/Punto Banco.jpeg','kluis':'piecie-art/Toploader.jpeg','box':'place-art/De box.jpeg','natuur':'place-art/place-Zo is Natuur.jpeg','arcade':'place-art/Place-Arcade.jpeg',
 'boel':'place-art/Dooie Boel.jpeg','temminks':'snelle-art/Dubbele Temminks.jpeg','blensen':'snelle-art/Blensen.jpeg','booster':'piecie-art/Boosterpackkie.jpeg'}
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
    ImageOps.fit(im, (960, 540), Image.LANCZOS, centering=(.5, .45)).filter(ImageFilter.GaussianBlur(14)).save(OUT / ('back-' + k + '.webp'), quality=70)
sheet = Image.new('RGB', (1600, 840))
for i, p in enumerate(WHEEL):
    im = ImageOps.exif_transpose(Image.open(find('mosje-art/' + p))).convert('RGB'); w = round(im.width * .86); h = round(w * 1.4)
    top = round(max(0, im.height - h) * .22)
    sheet.paste(im.crop(((im.width - w) // 2, top, (im.width + w) // 2, top + h)).resize((200, 280), Image.LANCZOS), (i % 8 * 200, i // 8 * 280))
sheet.save(OUT / 'mosjes.webp', quality=82)
# Playmats, sharp, behind the card tables; and as the cloth itself.
for k, p in {'boel': 'dooie-boel', 'temminks': 'red-skyline', 'blensen': 'star-valley', 'arcade': 'silverstone'}.items():
    im = Image.open(find('mat-art/mat-' + p + '.webp')).convert('RGB'); w = round(im.height * 1.95)
    im.crop(((im.width - w) // 2, 0, (im.width + w) // 2, im.height)).save(OUT / ('back-' + k + '.webp'), quality=72)
for k in ['water', 'nebula']:
    im = Image.open(find('mat-art/mat-' + k + '.webp')).convert('RGB').resize((1400, 408), Image.LANCZOS)
    both = Image.new('RGB', (1400, 816)); both.paste(im, (0, 0)); both.paste(ImageOps.flip(im), (0, 408))      # mirrored, so it repeats without a seam
    whole = Image.new('RGB', (2800, 816)); whole.paste(both, (0, 0)); whole.paste(ImageOps.mirror(both), (1400, 0))
    whole.save(OUT / ('cloth-' + k + '.webp'), quality=66)
ImageOps.fit(Image.open(find('piecie-art/Te hard gaan.jpeg')).convert('RGB'), (400, 400), Image.LANCZOS, centering=(.5, .25)).save(OUT / 'zero.webp', quality=82)
