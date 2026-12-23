"""Unbadged light turbine helicopter, traced from a side view in reference/helicopter. Nose +x, z up, skids on z = 0, metres.
Run: blender -b -P blender/helicopter.py [-- stills turntable]
Writes public/models/helicopter.glb: body, rotor_main (spins about the mast), rotor_tail (spins about its own y axle)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math
import numpy as np
from mathutils import Vector
from common import *
from bike import mat, mesh, tube, smooth_path, disc, blob, join, shield, S as LOGO_S

SITE = os.path.dirname(ROOT)
reset()

# ---------- reference coordinates: pixels of the 1920 px side view (nose left) ----------
S = 215.0                                    # px per metre
def X(px): return (850 - px) / S
def Z(py): return (1248 - py) / S
def P(px, py, y=0.0): return Vector((X(px), y, Z(py)))
TAU = 2 * math.pi

NAVY = mat("heli_navy", (0.004, 0.012, 0.055), 0.65, 0.25, 1.0)     # the car's navy
GOLD = mat("heli_gold", (0.58, 0.38, 0.07), 1.0, 0.3)                # brand #C9A54A
GLASS = mat("heli_glass", (0.035, 0.055, 0.075), 0.7, 0.04, 1.0)
TRIM = mat("heli_trim", (0.006, 0.006, 0.007), 0.0, 0.35)
ALU = mat("heli_alu", (0.4, 0.41, 0.43), 1.0, 0.35)
BLADE = mat("heli_blade", (0.02, 0.021, 0.024), 0.5, 0.4)
RED = mat("heli_red", (0.3, 0.004, 0.004), 0.0, 0.15, 1.0, (0.6, 0.0, 0.0))
WHITE = mat("heli_white", (0.75, 0.76, 0.78), 0.0, 0.2, 1.0, (0.3, 0.3, 0.3))

# ---------- cabin: cross sections along the length (px, top, bottom, half width) ----------
CAB = [(34, 990, 1055, .02), (44, 955, 1078, .22), (75, 900, 1103, .40), (130, 848, 1122, .54), (200, 815, 1132, .63),
       (300, 800, 1136, .68), (420, 798, 1136, .69), (540, 800, 1134, .66), (640, 822, 1128, .60), (720, 850, 1115, .54),
       (800, 882, 1098, .47), (862, 892, 1082, .40), (905, 902, 1040, .30), (912, 925, 1000, .18)]
PX = [c[0] for c in CAB]
def section(px):
    r = max(0, min(34, px - PX[0], PX[-1] - px))              # averaged: no kinks to show in the outline
    top, bot, w = (float(np.mean(np.interp(np.linspace(px - r, px + r, 9), PX, [c[i] for c in CAB]))) for i in (1, 2, 3))
    return Z(top), Z(bot), w
def skin(px, t, off=0.0):
    """A point on the cabin: t = -pi/2 keel, 0 left side, pi/2 roof."""
    top, bot, w = section(px)
    c, s = math.cos(t), math.sin(t)
    return Vector((X(px), math.copysign(abs(c) ** .8, c) * (w + off), (top + bot) / 2 + math.copysign(abs(s) ** .8, s) * ((top - bot) / 2 + off)))
def t_at(px, py):
    """Angle on the left side that stands at height py."""
    top, bot, _ = section(px)
    u = max(-1, min(1, (Z(py) - (top + bot) / 2) / ((top - bot) / 2)))
    return math.asin(math.copysign(abs(u) ** 1.25, u))

def loft(rings, m, sharp=50):
    n, k = len(rings[0]), len(rings)
    verts = [v for r in rings for v in r]
    faces = [(i*n + j, i*n + (j+1) % n, (i+1)*n + (j+1) % n, (i+1)*n + j) for i in range(k - 1) for j in range(n)]
    faces += [tuple(range(n - 1, -1, -1)), tuple(range((k - 1) * n, k * n))]
    return mesh("loft", verts, faces, m, sharp)

def fine(knots, step):
    """Smooth the cross-section stations so reflections show no kinks."""
    out = []
    for a, b in zip(knots, knots[1:]):
        n = max(1, round((b - a) / step))
        out += [a + (b - a) * i / n for i in range(n)]
    return out + [knots[-1]]

def cabin():
    return loft([[skin(px, -math.pi / 2 + TAU * i / 64) for i in range(64)] for px in fine(PX, 22)], NAVY)

def patch(left, right, m, off=0.006, n=14, sides=(1, -1)):
    """A panel lying on the skin between two edges, each a list of (px, py) from top to bottom."""
    out = []
    for s in sides:
        edge = lambda pts, f: (np.interp(f, np.linspace(0, 1, len(pts)), [p[0] for p in pts]), np.interp(f, np.linspace(0, 1, len(pts)), [p[1] for p in pts]))
        verts = []
        for i in range(n + 1):
            (ax, ay), (bx, by) = edge(left, i / n), edge(right, i / n)
            for j in range(n + 1):
                px, py = ax + (bx - ax) * j / n, ay + (by - ay) * j / n
                v = skin(px, t_at(px, py), off); v.y *= s
                verts.append(v)
        faces = [(i*(n+1) + j, i*(n+1) + j + 1, (i+1)*(n+1) + j + 1, (i+1)*(n+1) + j) for i in range(n) for j in range(n)]
        out.append(mesh("patch", verts, faces, m, 80))
    return out

def stripe(pts, r, m, off=0.004):
    """A line painted along both sides."""
    path = []
    for (a, b), (c, d) in zip(pts, pts[1:]):
        path += [(a + (c - a) * i / 16, b + (d - b) * i / 16) for i in range(16)]
    path.append(pts[-1])
    out = []
    for s in (1, -1):
        vs = [skin(px, t_at(px, py), off) for px, py in path]
        for v in vs: v.y *= s
        out.append(tube(vs, r, m))
    return out

def windows():
    parts = patch([(120, 862), (72, 930), (48, 1000)], [(150, 858), (122, 930), (100, 1008)], GLASS)        # windscreen side
    parts += patch([(176, 843), (142, 930), (112, 1004)], [(270, 842), (250, 910), (234, 978)], GLASS)        # front door
    parts += patch([(292, 844), (270, 910), (252, 972)], [(372, 846), (362, 900), (345, 948)], GLASS)         # rear door
    for pts in ([(120, 862), (150, 858), (122, 930), (100, 1008), (48, 1000), (72, 930), (120, 862)],          # window frames
                [(176, 843), (270, 842), (250, 910), (234, 978), (112, 1004), (142, 930), (176, 843)],
                [(292, 844), (372, 846), (362, 900), (345, 948), (252, 972), (270, 910), (292, 844)]):
        parts += stripe(pts, .007, ALU, .007)
    # front windscreen, wrapped over the nose
    rings = []
    for px in fine([40, 70, 110, 160], 14):
        lo = .18 if px < 60 else .02
        rings.append([skin(px, lo + (math.pi - 2 * lo) * i / 32, .005) for i in range(33)])
    n = 33
    faces = [(i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j) for i in range(len(rings) - 1) for j in range(n - 1)]
    parts.append(mesh("screen", [v for r in rings for v in r], faces, GLASS, 80))
    parts.append(tube([skin(px, math.pi / 2, .006) for px in fine([40, 70, 110, 160], 10)], .012, TRIM))      # centre post
    # door seams and handles
    for pts in ([(178, 830), (130, 940), (106, 1030), (112, 1095)], [(282, 830), (250, 940), (228, 1040), (226, 1112)], [(384, 834), (372, 930), (340, 1040), (338, 1116)]):
        parts += stripe(pts, .0045, TRIM, .002)
    for px in (246, 356):
        parts += stripe([(px - 22, 1000), (px, 998)], .012, ALU, .012)
    mouth = P(905, 940)
    parts.append(blob(mouth, (.07, .21, .2), TRIM, .8))
    return parts

# the engine cowl that carries the mast and boom: (px, top, bottom, half width)
COWL = [(420, 800, 830, .12), (500, 772, 845, .28), (600, 778, 860, .32), (680, 794, 880, .28), (745, 788, 884, .215), (790, 800, 868, .12)]
def cowl():
    rings = []
    for px, top, bot, w in COWL:
        mid, h = (Z(top) + Z(bot)) / 2, (Z(top) - Z(bot)) / 2
        rings.append([Vector((X(px), w * math.copysign(abs(math.cos(t)) ** .7, math.cos(t)), mid + h * math.copysign(abs(math.sin(t)) ** .7, math.sin(t))))
                      for t in (TAU * i / 32 for i in range(32))])
    parts = [loft(rings, NAVY, 40)]
    for px in (622, 652, 682):                                           # intake slots behind the mast
        w = float(np.interp(px, [c[0] for c in COWL], [c[3] for c in COWL]))
        for y in (w + .002, -w - .002):
            parts.append(tube([P(px + 16, 806, y), P(px + 8, 850, y)], .022, TRIM))
    return parts

def livery():
    return (stripe([(40, 1052), (130, 1020), (300, 985), (500, 958), (815, 940)], .016, GOLD)
            + stripe([(410, 958), (600, 936), (822, 922)], .007, GOLD))

# ---------- tail ----------
def boom():
    a, b = P(740, 835), P(1690, 738)
    parts = []
    rings = []
    for i in range(25):
        f = i / 24; r = .205 - .14 * f; c = a.lerp(b, f)
        rings.append([c + Vector((0, r * math.cos(TAU * j / 32), r * math.sin(TAU * j / 32))) for j in range(32)])
    parts.append(loft(rings, NAVY))
    for px in (1500, 1585):                                              # gold warning bands ahead of the tail rotor
        f = (X(px) - a.x) / (b.x - a.x)
        parts.append(tube([a.lerp(b, f - .02), a.lerp(b, f + .02)], .209 - .14 * f, GOLD))
    parts.append(disc(b, .085, .09, ALU))                                # tail gearbox
    return parts

def plate(pts, half, y, m, bevel):
    """A side outline given thickness."""
    n = len(pts)
    verts = [(X(a), y + s * half, Z(b)) for s in (-1, 1) for a, b in pts]
    faces = [tuple(range(n)), tuple(range(2*n - 1, n - 1, -1))] + [(i, i + n, (i+1) % n + n, (i+1) % n) for i in range(n)]
    o = mesh("plate", verts, faces, m, 30)
    mod = o.modifiers.new("b", "BEVEL"); mod.width, mod.segments, mod.limit_method = bevel, 3, "ANGLE"
    return o

def tail():
    fin_y = -.11                                                          # the fin stands to the right of the tail rotor
    parts = [plate([(1698, 726), (1772, 478), (1816, 478), (1790, 726)], .022, fin_y, NAVY, .02),
             plate([(1694, 752), (1790, 750), (1812, 910), (1752, 912)], .022, fin_y, NAVY, .02),
             plate([(1655, 726), (1800, 726), (1800, 754), (1668, 752)], .03, fin_y * .5, NAVY, .01),
             plate([(1740, 742), (1830, 748), (1880, 752), (1830, 757), (1750, 756)], .40, -.45, NAVY, .006),     # horizontal stabiliser
             tube([P(1772, 500, fin_y - .024), P(1736, 700, fin_y - .024)], .008, GOLD),
             tube([P(1772, 500, fin_y + .024), P(1736, 700, fin_y + .024)], .008, GOLD),
             tube(smooth_path([P(1775, 915, fin_y), P(1800, 945, fin_y), P(1848, 970, fin_y)]), .016, TRIM)]      # tail skid
    parts.append(blob(P(1388, 744), (.04, .035, .05), RED))              # beacon
    for px, py in ((688, 796), (800, 788), (1025, 771)):                  # antennas
        parts.append(tube([P(px, py), P(px + 38, py - 82)], .009, WHITE))
    for s, m in ((1, RED), (-1, WHITE)):
        parts.append(blob(Vector((X(1810), -.45 + s * .41, Z(750))), (.03, .02, .02), m))
    return parts

# ---------- mast fairing, skids ----------
def mast():
    stations = [(800, 420, 650, .34), (770, 438, 610, .27), (740, 448, 592, .20), (620, 462, 578, .17), (497, 481, 560, .14)]
    rings = []
    for py, a, b, w in stations:
        cx, lx = (X(a) + X(b)) / 2, (X(a) - X(b)) / 2
        rings.append([Vector((cx + lx * math.copysign(abs(math.cos(t)) ** .7, math.cos(t)), w * math.copysign(abs(math.sin(t)) ** .9, math.sin(t)), Z(py)))
                      for t in (TAU * i / 40 for i in range(40))])
    return [loft(rings, NAVY, 40), tube([P(510, 500), P(510, 418)], .045, ALU)]

def skids():
    parts = []
    for s in (1, -1):
        y = s * .92
        parts.append(tube(smooth_path([P(42, 1190, y), P(68, 1222, y), P(112, 1236, y), P(220, 1238, y)]) + [P(540, 1240, y)], .038, TRIM))
        for top_px, foot_px in ((308, 222), (600, 494)):                  # the struts splay out from under the cabin
            parts.append(tube(smooth_path([P(top_px, 1112, s * .34), P((top_px * 2 + foot_px) / 3, 1150, s * .66), P(foot_px, 1236, y)]), .045, ALU))
    for px in (308, 600):
        parts.append(tube([P(px, 1112, -.36), P(px, 1112, .36)], .045, ALU))
    return parts

# ---------- rotors ----------
def blade(root, along, chord_axis, length, chord, thick):
    """A flat aerofoil from `root` out along `along`, with gold tips."""
    parts = []
    up = along.cross(chord_axis).normalized()
    for a, b, m in ((0, .93, BLADE), (.93, 1, GOLD)):
        rings = []
        for i in range(9):
            r = length * (a + (b - a) * i / 8)
            c = root + along * r
            rings.append([c + chord_axis * (chord / 2 * math.cos(t)) + up * (thick / 2 * math.sin(t)) for t in (TAU * j / 12 for j in range(12))])
        parts.append(loft(rings, m, 30))
    return parts

def rotor_main():
    hub = P(510, 432)
    parts = [disc_z(hub, .12, .07, ALU), disc_z(hub + Vector((0, 0, -.14)), .15, .015, TRIM)]
    for s in (1, -1):
        x = Vector((s, 0, 0))
        parts += blade(hub + x * .34 + Vector((0, 0, .02)), x, Vector((0, 1, 0)), 4.25, .23, .028)
        parts += [tube([hub, hub + x * .36 + Vector((0, 0, .02))], .045, ALU),
                  tube([hub + x * .22 + Vector((0, s * .11, 0)), hub + x * .1 + Vector((0, s * .12, -.14))], .014, TRIM)]     # pitch links
    parts.append(tube([hub + Vector((0, -.19, .04)), hub + Vector((0, .19, .04))], .03, ALU))      # teeter bolt
    return join(parts, "rotor_main", hub)

def disc_z(at, r, half, m):
    o = disc(Vector((0, 0, 0)), r, half, m)
    o.rotation_euler, o.location = (math.pi / 2, 0, 0), at
    return o

def rotor_tail():
    hub = P(1712, 738, .13)
    parts = [disc(hub, .055, .05, ALU), tube([hub + Vector((0, -.12, 0)), hub]  , .025, ALU)]
    for s in (1, -1):
        parts += blade(hub + Vector((0, 0, s * .06)), Vector((0, 0, s)), Vector((1, 0, 0)), .69, .12, .016)
    return join(parts, "rotor_tail", hub)

# ---------- HMS logo: the lockup on the rear cabin, the shield on the mast fairing ----------
def marks():
    parts = []
    for s in (1, -1):
        def cabin_on(px, py, off, s=s):                                # px, py arrive in logo pixels, centred on 0
            qx, qy = 520 - px / LOGO_S * S, 885 + py / LOGO_S * S
            v = skin(qx, t_at(qx, qy), off + .004); v.y *= s
            return v
        def mast_on(px, py, off, s=s):
            z = Z(640) - py / LOGO_S
            w = float(np.interp(z, [Z(740), Z(620), Z(497)], [.20, .17, .14]))
            return Vector((X(514) + px / LOGO_S, s * (w + off + .002), z))
        parts += shield({}, cabin_on, s, width=1.25, centre=(0, 0), svg="logo-horizontal-dark.svg")
        parts += shield({}, mast_on, s, width=.2, centre=(0, 0))
    return parts
body = [cabin()] + cowl() + windows() + livery() + boom() + tail() + mast() + skids()

join(body + marks(), "body", Vector((0, 0, 0)))
rotor_main(); rotor_tail()

n = tris()
print("TRIS", n)
assert n <= 200000, "over triangle budget"
assert {o.name for o in bpy.context.scene.objects} == {"body", "rotor_main", "rotor_tail"}
export_glb(os.path.join(SITE, "public", "models", "helicopter.glb"), draco=True)

if "stills" in sys.argv:
    studio(os.path.join(SITE, "public", "models", "sky.hdr"))
    for l in [o for o in bpy.context.scene.objects if o.type == "LIGHT"]:   # the studio is car-sized
        l.location *= 2; l.data.size *= 2; l.data.energy *= 4
    t = (.6, 0, 1.8)
    shoot("helicopter_side.png", 90, 2, 24, target=t)
    shoot("helicopter_34.png", 40, 12, 24, target=t)
    shoot("helicopter_right.png", -115, 8, 24, target=t)
    shoot("helicopter_logo.png", 82, 4, 8.5, target=(1.4, 0, 1.6))
    if "turntable" in sys.argv:
        for i in range(48):
            shoot(f"heliturn/{i:02d}.png", i * 7.5, 10, 27, 960, 540, 24, target=t)
