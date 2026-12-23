import os, sys
from PIL import Image, ImageDraw
R, out = sys.argv[1], sys.argv[2]; topics = sys.argv[3:]; T = 300; C = 6
for t in topics:
    d = os.path.join(R, t); fs = sorted(f for f in os.listdir(d) if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".avif")))
    rows = (len(fs) + C - 1) // C; H = T * 2 // 3
    im = Image.new("RGB", (C * T, rows * (H + 14)), "#111"); dr = ImageDraw.Draw(im)
    for i, f in enumerate(fs):
        x, y = (i % C) * T, (i // C) * (H + 14)
        try: p = Image.open(os.path.join(d, f)).convert("RGB"); p.thumbnail((T, H)); im.paste(p, (x, y + 14))
        except Exception as e: dr.text((x + 4, y + 20), "unreadable", fill="red")
        dr.text((x + 2, y), f"{i}: {f[:38]}", fill="white")
    im.save(f"{out}-{t}.jpg", quality=75)
