"""Unbadged three-axle sleeper coach, traced from reference/bus. Nose +x, z up, standing on z = 0, metres.
Run: blender -b -P blender/bus.py [-- stills]
Writes public/models/bus.glb."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, math
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from common import *
from bike import mat, mesh, tube, revolve, disc, blob, join, link

SITE = os.path.dirname(ROOT)
reset()

# ---------- reference coordinates: pixels of the side view scaled to 1800 px wide, nose to the left ----------
S = 113.0                                    # px per metre
def X(px): return (915 - px) / S
def Z(py): return (573 - py) / S
def side(pts): return [(X(a), Z(b)) for a, b in pts]

PAINT = mat("bus_paint", (0.004, 0.012, 0.055), 0.65, 0.28, 1.0)     # the car's navy
GLASS = mat("bus_glass", (0.006, 0.008, 0.010), 0.3, 0.05, 1.0)
PANE = mat("bus_pane", (0.030, 0.038, 0.045), 0.5, 0.08, 1.0)
TRIM = mat("bus_trim", (0.006, 0.006, 0.007), 0.0, 0.3)
SEAM = mat("bus_seam", (0.001, 0.002, 0.008), 0.2, 0.5)
RUBBER = mat("bus_rubber", (0.012, 0.012, 0.012), 0.0, 0.85)
CHROME = mat("bus_chrome", (0.75, 0.76, 0.78), 1.0, 0.12)
ALLOY = mat("bus_alloy", (0.55, 0.56, 0.58), 1.0, 0.3)
GOLD = mat("bus_gold", (0.58, 0.38, 0.07), 1.0, 0.3)                  # brand #C9A54A
LAMP = mat("bus_lamp", (0.30, 0.33, 0.36), 0.9, 0.08, 1.0)
DRL = mat("bus_drl", (0.9, 0.93, 1.0), 0.0, 0.3, emit=(0.8, 0.86, 1.0))
AMBER = mat("bus_amber", (0.8, 0.25, 0.01), 0.0, 0.15, 1.0)
TAIL = mat("bus_tail", (0.20, 0.004, 0.004), 0.1, 0.1, 1.0, (0.12, 0.0, 0.0))
PLATE = mat("bus_plate", (0.7, 0.7, 0.68), 0.0, 0.4)

# ---------- the shell as three functions of height: nose, tail and half width ----------
def profile(knots):
    zs, vs = zip(*knots)
    return lambda z: float(np.mean(np.interp(np.linspace(z - 0.16, z + 0.16, 9), zs, vs)))   # averaged: no kinks to show in the reflections
XF = profile([(Z(535), X(84)), (Z(505), X(70)), (Z(426), X(70)), (Z(347), X(80)), (Z(234), X(101)), (Z(194), X(120)), (Z(170), X(146)), (3.66, X(185))])
XR = profile([(0.34, X(1750)), (0.55, X(1760)), (Z(290), X(1757)), (Z(200), X(1742)), (3.66, X(1722))])
HW = profile([(0.34, 1.25), (0.6, 1.30), (2.0, 1.30), (3.3, 1.23), (3.52, 1.18), (3.62, 1.10), (3.66, 1.0)])

def round_end(y, w, radius, bow):
    """How far the surface sits back from the end of the bus at half width y."""
    a = min(abs(y), w); u = max(a - (w - radius), 0)
    return radius - math.sqrt(max(radius ** 2 - u ** 2, 0)) + bow * (a / w) ** 2

def front_x(y, z): return XF(z) - round_end(y, HW(z), 0.34, 0.12)
def rear_x(y, z): return XR(z) + round_end(y, HW(z), 0.18, 0.04)

def half_at(x, z):
    """Half width of the shell at (x, z): the inverse of the two end curves."""
    w = HW(z)
    for end, sign in ((front_x, 1), (rear_x, -1)):
        if sign * (x - end(w, z)) > 0:
            lo, hi = 0.0, w
            for _ in range(24):
                mid = (lo + hi) / 2
                lo, hi = (mid, hi) if sign * (end(mid, z) - x) > 0 else (lo, mid)
            return lo
    return w

def shell():
    zs = sorted(set([0.34, 0.4, 3.45, 3.52, 3.58, 3.62, 3.66] + [float(z) for z in np.arange(0.48, 3.45, 0.09)]))
    ang = [math.sin(math.radians(a)) for a in range(-90, 91, 5)]
    rings = []
    for z in zs:
        w = HW(z)
        ring = [(front_x(w * s, z), w * s, z) for s in ang]          # right to left across the nose
        ring += [(rear_x(w * s, z), w * s, z) for s in reversed(ang)]  # left to right across the tail
        rings.append(ring)
    n = len(rings[0])
    verts = [v for r in rings for v in r]
    faces = [(i*n + j, i*n + (j+1) % n, (i+1)*n + (j+1) % n, (i+1)*n + j) for i in range(len(rings) - 1) for j in range(n)]
    faces += [tuple(range(n - 1, -1, -1)), tuple(range((len(rings) - 1) * n, len(rings) * n))]
    return mesh("shell", verts, faces, PAINT)

SHELL = shell()
FRONT_AXLE, AXLES, WR = X(368), [X(368), X(1235), X(1394)], 0.52

# wheel wells
SHELL.data.materials.append(TRIM)
for x in AXLES:
    for s in (1, -1):
        cut = disc(Vector((x, s * 1.20, WR)), 0.62, 0.45, TRIM, 48)
        mod = SHELL.modifiers.new("arch", "BOOLEAN"); mod.object, mod.operation = cut, "DIFFERENCE"
        bpy.context.view_layer.objects.active = SHELL
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(cut)
SHELL.data.set_sharp_from_angle(angle=math.radians(40))

# ---------- roof: front fairing, air conditioner, rear hump, hatches ----------
def extrude(pts, hw, m, bevel):
    n = len(pts)
    verts = [(x, s * hw, z) for s in (-1, 1) for x, z in pts]
    faces = [tuple(range(n)), tuple(range(2*n - 1, n - 1, -1))] + [(i, i + n, (i+1) % n + n, (i+1) % n) for i in range(n)]
    o = mesh("roof", verts, faces, m)
    mod = o.modifiers.new("b", "BEVEL"); mod.width, mod.segments, mod.limit_method = bevel, 4, "ANGLE"
    return o

extrude(side([(190, 164), (235, 142), (300, 136), (520, 145), (700, 160), (700, 170), (190, 170)]), 0.98, PAINT, 0.08)
extrude(side([(720, 166), (740, 143), (870, 141), (1150, 150), (1165, 166)]), 0.80, PAINT, 0.05)
extrude(side([(1425, 166), (1500, 138), (1690, 133), (1722, 160), (1722, 170), (1425, 170)]), 1.04, PAINT, 0.07)
for a, b in ((490, 600), (1190, 1305)):
    extrude(side([(a, 164), (a + 10, 154), (b - 10, 154), (b, 164)]), 0.55, TRIM, 0.02)
for px in range(765, 870, 22):               # air conditioner vents
    for s in (1, -1):
        extrude(side([(px, 158), (px + 4, 148), (px + 13, 148), (px + 9, 158)]), 0.004, TRIM, 0.001).location.y = s * 0.802

# ---------- decals: a flat outline wrapped onto one face of the shell ----------
def surface(view, u, v, off):
    """left/right: (u, v) = (x, z). front/rear: (u, v) = (y, z)."""
    if view in ("left", "right"):
        s = 1 if view == "left" else -1
        u = max(min(u, front_x(HW(v) - 0.04, v)), rear_x(HW(v) - 0.04, v))
        return Vector((u, s * (half_at(u, v) + off), v))
    if view == "front": return Vector((front_x(u, v) + off, u, v))
    return Vector((rear_x(u, v) - off, u, v))

OUTWARD = {"left": (0, 1, 0), "right": (0, -1, 0), "front": (1, 0, 0), "rear": (-1, 0, 0)}

def wrap(view, verts2d, tris_, m, off, cell=0.09):
    bm = bmesh.new()
    vs = [bm.verts.new((u, v, 0)) for u, v in verts2d]
    for t in tris_:
        try: bm.faces.new([vs[i] for i in t])
        except ValueError: pass
    for _ in range(9):
        long = [e for e in bm.edges if e.calc_length() > cell]
        if not long: break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1)
        bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.verts.index_update()
    pts = [surface(view, v.co.x, v.co.y, off) for v in bm.verts]
    out = Vector(OUTWARD[view])
    faces = []
    for f in bm.faces:
        ids = [v.index for v in f.verts]
        a, b, c = (pts[i] for i in ids[:3])
        if (b - a).cross(c - a).dot(out) < 0: ids.reverse()
        faces.append(ids)
    bm.free()
    me = bpy.data.meshes.new("decal"); me.from_pydata([tuple(p) for p in pts], [], faces)
    me.shade_smooth()
    return link("decal", me, m)

def decal(view, poly, m, off=0.006, cell=None):
    cell = cell or (0.09 if view in ("front", "rear") else 0.16)
    return wrap(view, poly, tessellate_polygon([[Vector((u, v, 0)) for u, v in poly]]), m, off, cell)

def line(view, pts, m, r=0.006, off=0.006, closed=False):
    pts = pts + [pts[0]] if closed else pts
    path = []
    for (a, b), (c, d) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(c - a, d - b) / 0.08))
        path += [surface(view, a + (c - a) * i / n, b + (d - b) * i / n, off) for i in range(n)]
    path.append(surface(view, *pts[-1], off))
    return tube(path, r, m)

def rect(a, b, c, d): return [(a, b), (c, b), (c, d), (a, d)]

# ---------- sides ----------
for v in ("left", "right"):
    decal(v, side([(118, 208), (232, 189), (1435, 187), (1522, 152), (1700, 150), (1602, 356), (232, 358), (215, 300), (105, 300)]), GLASS, 0.022, 0.11)
    for a, b in ((335, 450), (530, 665), (725, 870), (920, 1065), (1135, 1260), (1345, 1455)):      # sleeper windows
        decal(v, side([(a, 207), (b, 207), (b - 8, 250), (a + 8, 250)]), PANE, 0.028, 0.16)
    for a, b in ((330, 455), (530, 655), (730, 855), (930, 1055), (1135, 1260), (1345, 1470)):
        decal(v, side([(a + 8, 303), (b - 8, 303), (b, 354), (a, 354)]), PANE, 0.028, 0.16)
    line(v, side([(232, 372), (1590, 372), (1700, 180)]), GOLD, 0.016, 0.004)
    line(v, side([(232, 383), (1600, 383), (1712, 190)]), GOLD, 0.006, 0.003)
    for px in (262, 448, 640, 826, 1012, 1140, 1468):                                               # luggage hatches
        line(v, side([(px, 414), (px, 528)]), SEAM, 0.006, 0.001)
    line(v, side([(448, 414), (1140, 414)]), SEAM, 0.006, 0.001)
    decal(v, side([(452, 527), (1138, 527), (1138, 537), (452, 537)]), TRIM)
    for px in (545, 733, 920, 1074, 1500):
        disc(surface(v, X(px), Z(511), 0.008), 0.035, 0.012, AMBER, 12)
    decal(v, side([(1484, 432), (1592, 432), (1592, 512), (1484, 512)]), TRIM)                      # engine vent
    for px in range(1494, 1590, 12):
        line(v, side([(px, 438), (px, 506)]), SEAM, 0.008, 0.012)
    for py in (262, 296, 330):                                                                      # rear pillar slots
        decal(v, side([(1732, py), (1746, py - 8), (1746, py + 14), (1732, py + 20)]), TRIM, 0.01)

# front door, on the kerb side (India drives on the left)
line("left", side([(132, 250), (228, 250), (228, 540), (132, 532)]), SEAM, 0.008, 0.010, closed=True)
decal("left", side([(140, 262), (218, 262), (218, 410), (140, 470)]), GLASS, 0.026)
line("left", side([(206, 420), (206, 460)]), CHROME, 0.014, 0.030)

# ---------- front ----------
decal("front", [(-1.16, 1.42), (1.16, 1.42), (1.20, 2.9), (1.02, 3.30), (-1.02, 3.30), (-1.20, 2.9)], GLASS, 0.022)
decal("front", [(-1.14, 1.42), (1.14, 1.42), (0.92, 0.98), (-0.92, 0.98)], TRIM, 0.010)
line("front", [(-0.90, 1.33), (-0.5, 1.23), (0, 1.20), (0.5, 1.23), (0.90, 1.33)], CHROME, 0.018, 0.016)
for y0 in (-0.75, 0.05):                                                      # wipers
    line("front", [(y0, 1.45), (y0 + 0.62, 1.68)], TRIM, 0.014, 0.030)
    line("front", [(y0 + 0.12, 1.63), (y0 + 0.75, 1.66)], TRIM, 0.009, 0.026)
line("front", [(-1.05, 3.40), (1.05, 3.40)], GOLD, 0.010, 0.008)
for s in (1, -1):
    m = lambda pts: [(s * u, v) for u, v in pts]
    lamp = m([(0.88, 0.82), (1.20, 0.90), (1.18, 0.46), (1.02, 0.44)])
    decal("front", lamp, LAMP, 0.010)
    line("front", lamp, TRIM, 0.010, 0.012, closed=True)
    line("front", m([(0.92, 0.79), (1.03, 0.52), (1.14, 0.50)]), DRL, 0.014, 0.022)
    line("front", m([(1.15, 0.84), (1.14, 0.62)]), DRL, 0.012, 0.022)
decal("front", [(-0.80, 0.62), (0.80, 0.62), (0.62, 0.38), (-0.62, 0.38)], TRIM, 0.010)
for z in (0.45, 0.53):
    line("front", [(-0.66, z), (0.66, z)], ALLOY, 0.007, 0.016)
decal("front", rect(-0.27, 0.70, 0.27, 0.84), PLATE, 0.014)

# ---------- rear ----------
decal("rear", [(-0.98, 3.05), (0.98, 3.05), (1.02, 3.40), (0.85, 3.52), (-0.85, 3.52), (-1.02, 3.40)], GLASS, 0.022)
line("rear", [(-0.86, 0.62), (-0.86, 1.62), (-0.70, 1.78), (0.70, 1.78), (0.86, 1.62), (0.86, 0.62)], SEAM, 0.008, 0.002)
for z in (1.55, 1.24):
    decal("rear", rect(-0.78, z - 0.07, 0.78, z + 0.07), TRIM, 0.010)
    line("rear", [(-0.72, z), (0.72, z)], CHROME, 0.012, 0.018)
line("rear", [(-1.0, 2.0), (1.0, 2.0)], GOLD, 0.014, 0.006)
for s in (1, -1):
    m = lambda pts: [(s * u, v) for u, v in pts]
    decal("rear", m([(1.08, 1.68), (1.24, 1.52), (1.24, 0.55), (1.08, 0.55)]), TAIL, 0.012)
    for z in (0.68, 0.88, 1.08):
        lens = disc(Vector((0, 0, 0)), 0.055, 0.012, AMBER if z == 0.88 else TAIL, 20)   # disc() points along y
        lens.rotation_euler, lens.location = (0, 0, math.radians(90)), surface("rear", s * 1.16, z, 0.022)
decal("rear", rect(-0.27, 0.66, 0.27, 0.82), PLATE, 0.012)
decal("rear", [(-1.22, 0.50), (1.22, 0.50), (1.20, 0.36), (-1.20, 0.36)], TRIM, 0.010)

# ---------- mirrors ----------
for s in (1, -1):
    tube([Vector((X(190), s * 1.10, 3.05)), Vector((7.55, s * 1.36, 3.05)), Vector((7.78, s * 1.46, 2.86)), Vector((7.82, s * 1.47, 2.52))], 0.055, PAINT)
    blob(Vector((7.80, s * 1.47, 2.28)), (0.09, 0.12, 0.28), TRIM, 0.6)
    blob(Vector((7.72, s * 1.47, 2.28)), (0.012, 0.095, 0.24), CHROME, 0.6)

# ---------- HMS logo across the luggage hatches ----------
def logo(width=4.3, cx=0.85, cz=1.15):
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=os.path.join(SITE, "public", "brand", "logo-horizontal-dark.svg"))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new: o.data.resolution_u = 8
    dg = bpy.context.evaluated_depsgraph_get()
    flat = []
    for o in new:
        if not o.data.materials: continue     # the fill="none" shield outline
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.calc_loop_triangles()
        # the SVG importer's shader is lost on glTF export, so give the colour a standard material
        rgb = tuple(o.data.materials[0].diffuse_color)[:3]
        flat.append(([o.matrix_world @ v.co for v in me.vertices], [tuple(t.vertices) for t in me.loop_triangles], mat(f"logo_{rgb}", rgb, 0.0, 0.4)))
    for o in new: bpy.data.objects.remove(o)
    xs = [v.x for vs, _, _ in flat for v in vs]; ys = [v.y for vs, _, _ in flat for v in vs]
    k = width / (max(xs) - min(xs)); mx, my = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    for view, s in (("left", -1), ("right", 1)):             # s: which way the reader's right points
        for i, (vs, ts, m) in enumerate(flat):
            wrap(view, [(cx + s * (v.x - mx) * k, cz + (v.y - my) * k) for v in vs], ts, m, 0.012 + i * 0.0002, cell=0.2)

logo()
join([SHELL] + [o for o in bpy.context.scene.objects if o is not SHELL], "body", Vector((0, 0, 0)))

# ---------- wheels ----------
def wheel(k, x, s):
    at = Vector((x, s * 1.08, WR))
    o = lambda r: [(a, s * b) for a, b in r]     # profiles are drawn with the outer face at +y
    parts = [
        revolve(o([(.34, -.15), (.47, -.16), (.51, -.13), (.52, -.07), (.505, -.06), (.52, -.05), (.52, .05), (.505, .06), (.52, .07), (.51, .13), (.47, .16), (.34, .15)]), 56, RUBBER, at),
        revolve(o([(.345, .15), (.335, .165), (.30, .15), (.285, .09), (.25, .06), (.12, .07), (.11, .14), (.001, .15)]), 56, ALLOY, at),
        revolve(o([(.001, .19), (.06, .185), (.075, .14)]), 24, CHROME, at),
    ]
    for i in range(10):                          # hand holes and wheel nuts
        a = 2 * math.pi * i / 10
        parts.append(disc(at + Vector((.205 * math.cos(a), s * .067, .205 * math.sin(a))), .048, .012, TRIM, 16))
        parts.append(disc(at + Vector((.093 * math.cos(a), s * .15, .093 * math.sin(a))), .014, .018, CHROME, 8))
    join(parts, f"wheel_{k}", at.copy())

for k, (x, s) in enumerate((x, s) for x in AXLES for s in (1, -1)):
    wheel(k, x, s)

n = tris()
print("TRIS", n)
assert n <= 200000, "over triangle budget"   # above BUDGET["tris"]: Draco keeps the file small
assert sum(o.name.startswith("wheel_") for o in bpy.context.scene.objects) == 6
export_glb(os.path.join(SITE, "public", "models", "bus.glb"), draco=True)

if "stills" in sys.argv:
    studio(os.path.join(SITE, "public", "models", "sky.hdr"))
    for l in [o for o in bpy.context.scene.objects if o.type == "LIGHT"]:   # the studio is car-sized
        l.location *= 2.6; l.data.size *= 2.6; l.data.energy *= 6.5
    t = (0, 0, 1.8)
    shoot("bus_side.png", 90, 2, 34, target=t)
    shoot("bus_34.png", 38, 8, 33, target=t)
    shoot("bus_rear34.png", 142, 10, 33, target=t)
    shoot("bus_front.png", 0, 4, 28, target=t)
    shoot("bus_rear.png", 180, 6, 28, target=t)
    if "turntable" in sys.argv:
        for i in range(48):
            shoot(f"busturn/{i:02d}.png", i * 7.5, 10, 36, 960, 540, 24, target=t)
