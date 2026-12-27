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
SCENES = {'punto':'place-art/Punto Banco.jpeg','kluis':'piecie-art/Toploader.jpeg','box':'place-art/De box.jpeg','natuur':'place-art/place-Zo is Natuur.jpeg','arcade':'place-art/Place-Arcade.jpeg'}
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
