import json, sys
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/inter/InterDisplay-Black.ttf'
import glob
cands = glob.glob('/usr/share/fonts/**/InterDisplay-Black*', recursive=True) + glob.glob('/usr/share/fonts/**/Inter*Black*', recursive=True)
F = cands[0]
FB = (glob.glob('/usr/share/fonts/**/InterDisplay-Bold.*', recursive=True) or [F])[0]
gyms = json.load(open(sys.argv[1]))
for g in gyms:
    color = g['color']
    # icon: always a square badge (used for app & desktop icon)
    if g.get('logo'):
        src = Image.open(g['logo']).convert('RGBA')
        S = 512; ic = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        if src.width == src.height:
            ic = src.resize((S, S), Image.LANCZOS)
        else:
            d = ImageDraw.Draw(ic); d.rounded_rectangle((0, 0, S, S), 96, fill='white')
            w = S - 60; h = int(src.height * w / src.width); s2 = src.resize((w, h), Image.LANCZOS)
            ic.paste(s2, (30, (S - h) // 2), s2)
    else:
        S = 512; ic = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(ic)
        d.rounded_rectangle((0, 0, S, S), 110, fill=color)
        ini = g.get('initials') or ''.join(w[0] for w in g['name'].replace('&', '').split()[:2]).upper()
        f = ImageFont.truetype(F, 250 if len(ini) <= 2 else 190)
        bb = d.textbbox((0, 0), ini, font=f); d.text(((S - (bb[2] - bb[0])) / 2 - bb[0], 150 - bb[1] + 0), ini, font=f, fill='white')
        label = (g.get('short') or g['name']).upper()
        size = 52
        while True:
            f2 = ImageFont.truetype(FB, size); b2 = d.textbbox((0, 0), label, font=f2)
            if b2[2] - b2[0] <= S - 120 or size <= 24: break
            size -= 2
        d.text(((S - (b2[2] - b2[0])) / 2 - b2[0], 400 - b2[1]), label, font=f2, fill=(255, 255, 255, 230))
        d.line((S / 2 - 40, 380, S / 2 + 40, 380), fill=(255, 255, 255, 160), width=6)
        g['logo'] = f"logos/{g['id']}.png"; ic.save(g['logo'])
    ic.save(f"logos/{g['id']}-icon.png")
    ic.save(f"logos/{g['id']}.ico", sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
    g['icon'] = f"logos/{g['id']}-icon.png"; g['ico'] = f"logos/{g['id']}.ico"
json.dump(gyms, open(sys.argv[2], 'w'), indent=1)
print('ok', len(gyms))
