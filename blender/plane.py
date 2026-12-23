"""Unbadged twin-jet airliner, traced from the three-view drawing in reference/plane. Nose +x, z up, gear up.
Run: blender -b -P blender/plane.py [-- stills turntable]
Writes public/models/plane.glb (one part, body): 17 units long, the engines resting on z = 0."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math
import numpy as np
from mathutils import Vector, Matrix
from common import *
from bike import mat, mesh, tube, blob, join, shield, S as LOGO_S

SITE = os.path.dirname(ROOT)
reset()

# ---------- reference coordinates: pixels of the drawing enlarged to 1452 px wide (nose left) ----------
S = 1318 / 37.57                              # px per metre, from the overall length
def X(px): return (697 - px) / S
def Z(py): return (1540 - py) / S             # 1540 is the underside of the engines
def P(px, py, y=0.0): return Vector((X(px), y, Z(py)))
TAU = 2 * math.pi

NAVY = mat("plane_navy", (0.004, 0.012, 0.055), 0.65, 0.25, 1.0)    # the car's navy
GOLD = mat("plane_gold", (0.58, 0.38, 0.07), 1.0, 0.3)               # brand #C9A54A
GREY = mat("plane_grey", (0.32, 0.34, 0.37), 0.6, 0.35, 0.5)
ALU = mat("plane_alu", (0.55, 0.56, 0.58), 1.0, 0.22)
GLASS = mat("plane_glass", (0.035, 0.055, 0.075), 0.7, 0.04, 1.0)
WINDOW = mat("plane_window", (0.35, 0.42, 0.5), 0.8, 0.08, 1.0, (0.09, 0.08, 0.05))    # lit cabin
TRIM = mat("plane_trim", (0.006, 0.006, 0.007), 0.0, 0.4)
RED = mat("plane_red", (0.3, 0.004, 0.004), 0.0, 0.15, 1.0, (0.6, 0.0, 0.0))
GREEN = mat("plane_green", (0.004, 0.3, 0.05), 0.0, 0.15, 1.0, (0.0, 0.6, 0.1))

def loft(rings, m, sharp=45, caps=True):
    n, k = len(rings[0]), len(rings)
    verts = [v for r in rings for v in r]
    faces = [(i*n + j, i*n + (j+1) % n, (i+1)*n + (j+1) % n, (i+1)*n + j) for i in range(k - 1) for j in range(n)]
    if caps: faces += [tuple(range(n - 1, -1, -1)), tuple(range((k - 1) * n, k * n))]
    return mesh("loft", verts, faces, m, sharp)

def fine(knots, step):
    out = []
    for a, b in zip(knots, knots[1:]):
        n = max(1, round((b - a) / step))
        out += [a + (b - a) * i / n for i in range(n)]
    return out + [knots[-1]]

# ---------- fuselage: (px, top, bottom, half width px) ----------
FUS = [(38, 1444, 1452, 3), (45, 1434, 1464, 18), (60, 1419, 1475, 35), (75, 1405, 1480, 46), (95, 1391, 1484, 56), (115, 1380, 1486, 62),
       (140, 1371, 1488, 66), (170, 1361, 1490, 69), (210, 1355, 1491, 70), (260, 1353, 1492, 70), (1030, 1353, 1492, 70),
       (1100, 1355, 1480, 66), (1160, 1357, 1465, 56), (1220, 1361, 1444, 43), (1280, 1366, 1420, 28), (1320, 1370, 1403, 18), (1356, 1375, 1391, 8)]
PX = [c[0] for c in FUS]
def section(px):
    top, bot, w = (float(np.interp(px, PX, [c[i] for c in FUS])) for i in (1, 2, 3))
    return Z(top), Z(bot), w / S
def skin(px, t, off=0.0, s=1):
    """A point on the fuselage: t = -pi/2 keel, 0 side, pi/2 roof; s picks the side."""
    top, bot, w = section(px)
    c, sn = math.cos(t), math.sin(t)
    return Vector((X(px), s * c * (w + off), (top + bot) / 2 + sn * ((top - bot) / 2 + off)))
def t_at(px, py):
    top, bot, _ = section(px)
    return math.asin(max(-1, min(1, (Z(py) - (top + bot) / 2) / ((top - bot) / 2))))

def fuselage():
    px = fine([38, 45, 52, 60, 75, 95, 115, 140, 170, 210, 260], 9) + fine([260, 1030], 55)[1:] + fine(PX[PX.index(1030):], 20)[1:]
    parts = [loft([[skin(x, TAU * i / 64) for i in range(64)] for x in px], NAVY)]
    parts.append(loft([[skin(x, TAU * i / 24, -.01) + Vector((X(1360) - X(x), 0, 0)) for i in range(24)] for x in (1356, 1354)], TRIM))   # APU exhaust
    return parts

def patch(corners, m, off=.02, n=8):
    """A pane on the skin, both sides. corners: (px, t) front-low, rear-low, rear-top, front-top."""
    out = []
    for s in (1, -1):
        a, b, c, d = (np.array(k, float) for k in corners)
        verts = []
        for i in range(n + 1):
            lo, hi = a + (b - a) * i / n, d + (c - d) * i / n
            for j in range(n + 1):
                px, t = lo + (hi - lo) * j / n
                verts.append(skin(px, t, off, s))
        faces = [(i*(n+1) + j, i*(n+1) + j + 1, (i+1)*(n+1) + j + 1, (i+1)*(n+1) + j) for i in range(n) for j in range(n)]
        out.append(mesh("pane", verts, faces, m, 80))
    return out

def line(pts, r, m, off=.012):
    """A line painted along both sides through (px, py) points."""
    path = []
    for (a, b), (c, d) in zip(pts, pts[1:]):
        path += [(a + (c - a) * i / 24, b + (d - b) * i / 24) for i in range(24)]
    path.append(pts[-1])
    return [tube([skin(px, t_at(px, py), off, s) for px, py in path], r, m) for s in (1, -1)]

def windows():
    parts = []
    for corners in ([(80, .93), (103, .55), (116, 1.12), (97, 1.52)],        # cockpit: front, side, rear panes
                    [(107, .53), (132, .38), (137, .88), (119, 1.08)],
                    [(136, .38), (157, .44), (152, .72), (141, .84)]):
        parts += patch(corners, GLASS)
        for s in (1, -1):                                                    # frame, so the glass reads on the navy
            edge = [np.array(a, float) + (np.array(b, float) - a) * i / 10 for a, b in zip(corners, corners[1:] + corners[:1]) for i in range(10)]
            parts.append(tube([skin(px, t, .03, s) for px, t in edge + edge[:1]], .022, ALU))
    for px in np.arange(253, 1006, 17.6):
        if 522 < px < 590: continue                                          # the overwing exits carry their own
        for s in (1, -1):
            ring = [(px + 4 * math.copysign(abs(math.cos(a)) ** .7, math.cos(a)), 1404 - 6.5 * math.copysign(abs(math.sin(a)) ** .7, math.sin(a)))
                    for a in (TAU * i / 12 for i in range(12))]
            parts.append(mesh("win", [skin(x, t_at(x, y), .02, s) for x, y in ring], [tuple(range(12))], WINDOW, 80))
    for a, b, top, bot in ((198, 233, 1376, 1443), (1058, 1093, 1376, 1443), (530, 548, 1389, 1426), (560, 578, 1389, 1426)):
        parts += line([(a, top), (b, top), (b, bot), (a, bot), (a, top)], .022, ALU)
    for px in (539, 569):
        parts += patch([(px - 4, t_at(px, 1411)), (px + 4, t_at(px, 1411)), (px + 4, t_at(px, 1398)), (px - 4, t_at(px, 1398))], WINDOW, n=2)
    return parts

def livery():
    return (line([(75, 1462), (170, 1446), (300, 1430), (900, 1428), (1040, 1418), (1140, 1388), (1230, 1368)], .075, GOLD)
            + line([(170, 1457), (300, 1441), (905, 1439), (1045, 1429), (1150, 1398)], .03, GOLD))

# ---------- flying surfaces ----------
def half_t(f, thick):
    """Half thickness of the aerofoil at chord fraction f, as a fraction of the chord."""
    return 5 * thick * (.2969 * math.sqrt(f) - .126 * f - .3516 * f * f + .2843 * f ** 3 - .1015 * f ** 4)

def foil(le, chord, thick, up, n=16):
    """A closed aerofoil section: leading edge at `le`, chord running aft."""
    fs = [(1 - math.cos(math.pi * i / n)) / 2 for i in range(n + 1)]
    return ([le + Vector((-f * chord, 0, 0)) + up * (half_t(f, thick) * chord) for f in fs[::-1]]
            + [le + Vector((-f * chord, 0, 0)) - up * (half_t(f, thick) * chord) for f in fs[1:-1]])

# (distance from the centreline px, leading edge px, trailing edge px, mid height py)
WING = [(40, 472, 697, 1470), (70, 487, 697, 1468), (232, 571, 697, 1452), (400, 657, 747, 1432), (590, 755, 803, 1409)]
def wing_at(off, f, up=0.0):
    """A point on the wing: span position in px, chord fraction, +1 upper or -1 lower surface."""
    a, b, c = (float(np.interp(off, [w[0] for w in WING], [w[i] for w in WING])) for i in (1, 2, 3))
    chord = X(a) - X(b)
    return Vector((X(a) - f * chord, off / S, Z(c) + up * (half_t(f, .11) * chord + .012)))

def mirror(o):
    o.data.transform(Matrix.Scale(-1, 4, (0, 1, 0))); o.data.flip_normals()
    return o

def wings():
    out = []
    for s in (1, -1):
        parts = []
        z = Vector((0, 0, 1))
        rings = [foil(P(a, c, off / S), X(a) - X(b), .11, z) for off, a, b, c in WING]
        parts.append(loft(rings, GREY, 35))
        tip = [(590, 755, 803, 1409, 0), (606, 766, 809, 1405, 25), (617, 778, 814, 1394, 55), (624, 794, 821, 1374, 75), (630, 822, 838, 1324, 80)]
        rings = [foil(P(a, c, off / S), X(a) - X(b), .09, Vector((0, -math.sin(math.radians(r)), math.cos(math.radians(r))))) for off, a, b, c, r in tip]
        parts.append(loft(rings, NAVY, 35))                                  # sharklet
        parts.append(tube([rings[0][16], rings[1][16], rings[2][16], rings[3][16], rings[4][16]], .03, GOLD))
        parts.append(tube([wing_at(o, 0, 0) for o in np.linspace(75, 588, 12)], .05, ALU))       # slat leading edge
        for up in (1, -1):                                                   # flap, aileron and spoiler seams
            parts.append(tube([wing_at(o, .74, up) for o in np.linspace(75, 575, 30)], .018, TRIM))
            for o, f in ((75, .74), (232, .74), (440, .74), (575, .74)):
                parts.append(tube([wing_at(o, g, up) for g in np.linspace(f, .97, 6)], .018, TRIM))
        for off in (170, 291, 413):                                          # flap track fairings
            c = wing_at(off, .82, -1)
            parts.append(blob(c + Vector((0, 0, -.16)), (1.55, .17, .25), GREY))
        parts.append(blob(wing_at(590, .2, 0) + Vector((0, .06, 0)), (.16, .08, .08), RED if s > 0 else GREEN))
        out += parts if s > 0 else [mirror(o) for o in unrotated(parts)]
    return out

def unrotated(objs):
    """Bakes each object to a mesh in world space, so it can be mirrored."""
    for o in objs:
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.convert(target="MESH")
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return [bpy.data.objects[o.name] for o in objs]

# (height py, leading edge px, trailing edge px)
FIN = [(1372, 1010, 1272), (1352, 1055, 1277), (1335, 1095, 1282), (1315, 1115, 1286), (1155, 1253, 1325), (1143, 1268, 1326)]
def fin_at(px, py, off, s):
    a, b = (float(np.interp(py, [f[0] for f in FIN][::-1], [f[i] for f in FIN][::-1])) for i in (1, 2))
    f = max(0.001, min(.999, (px - a) / (b - a)))
    return Vector((X(px), s * (half_t(f, .09) * (b - a) / S + off), Z(py)))

def tail():
    rings = [foil(P(a, py), X(a) - X(b), .09, Vector((0, 1, 0))) for py, a, b in FIN]
    parts = [loft(rings, NAVY, 35)]
    for s in (1, -1):
        parts.append(tube([fin_at(px, py, 0, s) for px, py in zip(np.linspace(1240, 1305, 20), np.linspace(1356, 1147, 20))], .016, TRIM))   # rudder
        for k, r in ((0, .11), (20, .04)):                                   # gold sweep across the foot of the fin
            parts.append(tube([fin_at(px, py - k, .02, s) for px, py in zip(np.linspace(1105, 1272, 24), np.linspace(1350, 1292, 24))], r, GOLD))
        stab = [(30, 1152, 1278, 1398), (219, 1278, 1322, 1373)]
        wing = [loft([foil(P(a, c, off / S), X(a) - X(b), .09, Vector((0, 0, 1))) for off, a, b, c in stab], GREY, 35),
                tube([P(a, c, off / S) for off, a, b, c in stab], .04, ALU)]
        parts += wing if s > 0 else [mirror(o) for o in unrotated(wing)]
    return parts

# ---------- engines ----------
def lathe(profile, m, at, seg=48):
    """(x px, radius px) pairs spun about a fore-and-aft axis through `at`."""
    rings = [[Vector((X(px), at.y + r / S * math.cos(t), at.z + r / S * math.sin(t))) for t in (TAU * i / seg for i in range(seg))] for px, r in profile]
    return loft(rings, m, 40, caps=False)

def engines():
    parts = []
    for s in (1, -1):
        at = Vector((0, s * 201 / S, Z(1501)))
        parts += [lathe([(448, 36), (462, 39), (505, 39), (535, 36), (562, 29)], NAVY, at),
                  lathe([(462, 32), (447, 31), (437, 33), (434, 35.5), (438, 37), (448, 36)], ALU, at),     # intake lip
                  lathe([(462, 32), (480, 31), (482, 1)], TRIM, at),                                       # duct and fan back
                  lathe([(562, 29), (556, 25), (540, 24)], TRIM, at),
                  lathe([(545, 24), (590, 22), (625, 17)], ALU, at),                                       # core nozzle
                  lathe([(618, 12), (648, 1)], TRIM, at),                                                  # plug
                  lathe([(450, 1), (462, 7), (480, 12)], ALU, at),                                         # spinner
                  lathe([(520, 39.3), (525, 39.2)], GOLD, at)]
        hub = Vector((X(472), at.y, at.z))
        for i in range(20):
            a = TAU * i / 20
            out, side = Vector((0, math.cos(a), math.sin(a))), Vector((0, -math.sin(a), math.cos(a)))
            verts = [hub + out * (r / S) + side * (w / S) + Vector((d / S, 0, 0)) for r, w, d in ((9, -2, 2), (30.5, -5, 1), (30.5, 3, -5), (9, 3, -3))]
            parts.append(mesh("blade", verts, [(0, 1, 2, 3)], ALU, 80))
        pylon = [(490, 1464), (575, 1446), (665, 1458), (640, 1478), (560, 1476), (500, 1470)]
        n, half = len(pylon), .13
        verts = [P(a, b, at.y + k * half) for k in (-1, 1) for a, b in pylon]
        faces = [tuple(range(n)), tuple(range(2*n - 1, n - 1, -1))] + [(i, i + n, (i+1) % n + n, (i+1) % n) for i in range(n)]
        parts.append(mesh("pylon", verts, faces, GREY, 30))
    return parts

def extras():
    parts = []
    belly = [(400, 1462, 1488, 20), (440, 1448, 1499, 62), (500, 1444, 1505, 82), (700, 1444, 1505, 82), (760, 1450, 1500, 68), (815, 1465, 1488, 20)]
    parts.append(loft([[Vector((X(px), w / S * math.copysign(abs(math.cos(t)) ** .7, math.cos(t)),
                                (Z(a) + Z(b)) / 2 + (Z(a) - Z(b)) / 2 * math.copysign(abs(math.sin(t)) ** .7, math.sin(t)))) for t in (TAU * i / 32 for i in range(32))]
                       for px, a, b, w in belly], NAVY))
    for px in (232, 812):                                                    # blade antennas
        parts.append(tube([P(px, 1354), P(px + 12, 1338)], .05, ALU))
    parts.append(blob(P(600, 1352), (.16, .1, .11), RED))                    # beacon
    return parts

# ---------- HMS logo: the lockup on the forward fuselage, the shield on the fin ----------
def marks():
    parts = []
    for s in (1, -1):
        lift = lambda off: .02 + (off - .0025) * 30                          # colour layers far enough apart to survive Draco
        def body_on(px, py, off, s=s):                                       # px, py arrive in logo pixels, centred on 0
            qx, qy = 345 - px / LOGO_S * S, 1378 + py / LOGO_S * S
            return skin(qx, t_at(qx, qy), lift(off), s)
        def on_fin(px, py, off, s=s):
            return fin_at(1247 - px / LOGO_S * S, 1240 + py / LOGO_S * S, lift(off), s)
        parts += shield({}, body_on, s, width=5.8, centre=(0, 0), svg="logo-horizontal-dark.svg")
        parts += shield({}, on_fin, s, width=1.55, centre=(0, 0))
    return parts

body = fuselage() + windows() + livery() + wings() + tail() + engines() + extras()
o = join(body + marks(), "body", Vector((0, 0, 0)))
o.data.transform(Matrix.Scale(17.0 / 37.57, 4))                              # the site's plane is 17 units long

n = tris()
print("TRIS", n, "DIMS", [round(d, 2) for d in o.dimensions], "MINZ", round(min(v.co.z for v in o.data.vertices), 3))
assert n <= 200000, "over triangle budget"
assert {x.name for x in bpy.context.scene.objects} == {"body"}
export_glb(os.path.join(SITE, "public", "models", "plane.glb"), draco=True)

if "stills" in sys.argv:
    studio(os.path.join(SITE, "public", "models", "sky.hdr"))
    for l in [x for x in bpy.context.scene.objects if x.type == "LIGHT"]:    # the studio is car-sized
        l.location *= 4; l.data.size *= 4; l.data.energy *= 16
    t = (0, 0, 1.8)
    shoot("plane_side.png", 90, 0, 37, target=t)
    shoot("plane_34.png", 40, 14, 40, target=t)
    shoot("plane_rear34.png", -130, 12, 40, target=t)
    shoot("plane_front.png", 0, 3, 40, target=t)
    shoot("plane_logo.png", 80, 6, 14, target=(3.8, 0, 1.4))
    if "turntable" in sys.argv:
        for i in range(48):
            shoot(f"planeturn/{i:02d}.png", i * 7.5, 12, 42, 960, 540, 24, target=t)
