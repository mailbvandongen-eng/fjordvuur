# Kleurenkaart van KayKit (CC0) met Noords gras: het geelgroene vlak wordt frisser groen.
# python3 -I tools/atlas.py  (bron: /tmp/fjord-dl/hex/.../Textures/hexagons_medieval.png)
from PIL import Image
src = '/tmp/fjord-dl/hex/addons/kaykit_medieval_hexagon_pack/Textures/hexagons_medieval.png'
im = Image.open(src).convert('RGBA'); px = im.load()
boven, onder = (132, 186, 84), (58, 112, 46)
for y in range(512, 768):
    f = (y - 512) / 255
    c = tuple(round(boven[i] + (onder[i] - boven[i]) * f) for i in range(3))
    for x in range(0, 128): px[x, y] = c + (255,)
im.save('assets/beeld/hexagons_medieval.png', optimize=True)
print('ok')
