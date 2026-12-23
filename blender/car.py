"""Unbadged A6-style saloon, traced from reference/car. Nose +x, z up, standing on z = 0, metres.
Run: blender -b -P blender/car.py [-- stills turntable]
Writes public/models/car.glb; with flags, renders to blender/out/car_*."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon, interpolate_bezier
from common import *

SITE = os.path.dirname(ROOT)
reset()

# ---------- reference coordinates: pixels of the side view scaled to 1600 px wide ----------
S = 278.0                                   # px per metre
def X(px): return (801 - px) / S
def Z(py): return (628 - py) / S
def side(pts): return [(X(a), Z(b)) for a, b in pts]

def smooth_through(k):
    """Monotone cubic through knots (x, v): no corners at the knots and no overshoot."""
    xs, vs = [p[0] for p in k], [p[1] for p in k]
    d = [(vs[i+1] - vs[i]) / (xs[i+1] - xs[i]) for i in range(len(k) - 1)]
    m = [d[0]] + [0 if a * b <= 0 else 2 * a * b / (a + b) for a, b in zip(d, d[1:])] + [d[-1]]
    def f(x):
        if x <= xs[0]: return vs[0]
        if x >= xs[-1]: return vs[-1]
        i = next(i for i in range(len(d)) if x <= xs[i+1])
        h = xs[i+1] - xs[i]; t = (x - xs[i]) / h
        return ((2*t**3 - 3*t*t + 1) * vs[i] + (t**3 - 2*t*t + t) * h * m[i]
                + (-2*t**3 + 3*t*t) * vs[i+1] + (t**3 - t*t) * h * m[i+1])
    return f

def curve(pts):
    """pts: (px, py) along the car -> z(x)."""
    return smooth_through(sorted(side(pts)))

TOP = curve([(115, 428), (135, 411), (200, 385), (300, 362), (400, 347), (490, 336), (520, 323), (600, 277), (700, 235),
             (760, 222), (850, 213), (920, 211), (1000, 214), (1090, 225), (1180, 254), (1260, 286), (1325, 308), (1440, 318),
             (1465, 340), (1488, 362)])
BELT = curve([(115, 440), (135, 420), (200, 397), (300, 374), (400, 360), (500, 350), (600, 346), (850, 337), (1100, 329),
              (1300, 322), (1440, 326), (1488, 372)])
CREASE = curve([(115, 455), (200, 415), (300, 395), (500, 378), (850, 362), (1150, 352), (1400, 356), (1488, 390)])
BOTTOM = curve([(115, 562), (150, 574), (230, 580), (900, 576), (1100, 575), (1330, 570), (1420, 558), (1488, 540)])

L0, L1 = X(1488), X(115)                    # rear, front
AXLES, WR, ARCH = (X(343), X(1207)), 0.363, 0.425

half = smooth_through([(L0, .84), (L0 + .12, .895), (L0 + .45, .925), (-1.4, .945), (1.3, .945), (2.0, .915),
                       (L1 - .2, .88), (L1, .82)])        # plan view half width

def arch(x):
    for a in AXLES:
        if abs(x - a) < ARCH: return Z(527) + math.sqrt(ARCH ** 2 - (x - a) ** 2)
    return 0

# ---------- materials ----------
def mat(name, rgb, metal=0.0, rough=0.5, coat=0.0, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = 2.0
    return m

PAINT = mat("paint", (0.004, 0.012, 0.055), 0.65, 0.28, coat=1.0)   # dark navy
GLASS = mat("glass", (0.008, 0.012, 0.014), 0.3, 0.04, coat=1.0)
TRIM = mat("trim_black", (0.006, 0.006, 0.007), 0.0, 0.25)
RUBBER = mat("rubber", (0.012, 0.012, 0.012), 0.0, 0.85)
CHROME = mat("chrome", (0.75, 0.76, 0.78), 1.0, 0.12)
ALLOY = mat("alloy", (0.55, 0.56, 0.58), 1.0, 0.28)
GUN = mat("gunmetal", (0.06, 0.065, 0.07), 0.8, 0.45)
LOGO_WHITE = mat("logo_white", (0.88, 0.87, 0.84), 0.0, 0.4)
LAMP = mat("lamp", (0.30, 0.33, 0.36), 0.9, 0.08, coat=1.0)
DRL = mat("drl", (0.9, 0.93, 1.0), 0.0, 0.3, emit=(0.8, 0.86, 1.0))
TAIL = mat("taillamp", (0.20, 0.004, 0.004), 0.1, 0.1, coat=1.0)
TAILLIT = mat("taillit", (0.5, 0.01, 0.01), 0.0, 0.2, emit=(0.8, 0.02, 0.01))
PLATE = mat("plate", (0.7, 0.7, 0.68), 0.0, 0.4)

def obj(name, verts, faces, mats, fmat=None, sharp=35):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for m in mats if isinstance(mats, list) else [mats]: me.materials.append(m)
    if fmat:
        for p, i in zip(me.polygons, fmat): p.material_index = i
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(sharp))
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return o

# ---------- body loft ----------
def spline(p, n=4):
    """Catmull-Rom through p, endpoints kept, so each group keeps a hard edge at its ends."""
    q = [p[0]] + p + [p[-1]]
    out = []
    for i in range(1, len(q) - 2):
        for s in range(n):
            t = s / n
            out.append(tuple(0.5 * (2 * q[i][c] + (q[i+1][c] - q[i-1][c]) * t + (2*q[i-1][c] - 5*q[i][c] + 4*q[i+1][c] - q[i+2][c]) * t*t
                             + (3*q[i][c] - q[i-1][c] - 3*q[i+1][c] + q[i+2][c]) * t**3) for c in (0, 1)))
    return out + [p[-1]]

def section(x):
    """Half cross-section as (y, z), from the middle of the floor to the middle of the roof."""
    w, zb, a = half(x), BOTTOM(x), arch(x)
    zt, belt, cr = TOP(x), BELT(x), CREASE(x)
    belt = min(belt, zt - 0.012); cr = min(cr, belt - 0.03)
    up = lambda z, k: max(z, a + k) if a else z
    g = min(max((zt - belt) / 0.42, 0), 1)   # 0 = bonnet or boot lid, 1 = full glasshouse
    yr = 0.70 * w + (0.57 - 0.70 * w) * g
    zr = belt + (zt - belt) * (0.6 + 0.27 * g)
    floor = [(0, zb), (0.62, zb), (0.62, up(zb, 0.03)), (0.9 * w, up(zb, 0))]
    flank = [(0.93 * w, up(zb + 0.02, 0.006)), (0.975 * w, up(zb + 0.17, 0.02)), (w, up(0.60, 0.035)), (0.985 * w, up(cr, 0.05))]
    shoulder = [flank[-1], (0.915 * w, up(belt, 0.065))]
    top = [shoulder[-1], ((0.915 * w + yr) / 2 + 0.012 * g, (shoulder[-1][1] + zr) / 2), (yr, zr), (yr * 0.6, zr + (zt - zr) * 0.75), (0, zt)]
    return floor + spline(flank, 5)[:-1] + spline(shoulder, 2)[:-1] + spline(top, 5)

N_FLOOR = 3     # faces below the flank are dark underside

def nose_pull(x, y, w):
    """Rounds both ends in plan view: the corners sit further back than the centre line."""
    u = min(abs(y) / w, 1) ** 3
    f = max(0, 1 - (L1 - x) / 0.45); r = max(0, 1 - (x - L0) / 0.40)
    return x - 0.17 * u * f * f + 0.13 * u * r * r

def body():
    xs, x = [], L0
    while x < L1 - 1e-4:
        xs.append(x)
        x += 0.014 if min(x - L0, L1 - x) < 0.12 else 0.035
    arcs = [a + ARCH * math.cos(math.radians(t)) for a in AXLES for t in range(0, 181, 4)]
    xs = sorted(xs + [L1] + arcs)
    xs = [x for i, x in enumerate(xs) if i == 0 or x - xs[i-1] > 0.002]
    rings = []
    def ring(x, shrink=1.0):
        half_ = section(x)
        d, R_ = min(x - L0, L1 - x), 0.09         # quarter-round where the flanks meet the nose and tail
        if d < R_:
            k = 1 - (1 - math.sqrt(1 - (1 - max(d, 0) / R_) ** 2)) * 0.11
            zm = (BOTTOM(x) + TOP(x)) / 2
            half_ = [(y * k, zm + (z - zm) * k) for y, z in half_]
        full = [(y * shrink, z) for y, z in half_] + [(-y * shrink, z) for y, z in reversed(half_[1:-1])]
        return [(nose_pull(x, y, half(x)), y, z) for y, z in full]
    rings += [ring(L0, k / 8) for k in range(0, 8)]   # end caps: the end section shrunk to the centre
    rings += [ring(x) for x in xs]
    rings += [ring(L1, k / 8) for k in range(7, -1, -1)]
    n = len(rings[0]); h = len(section(0))
    verts = [v for r in rings for v in r]
    faces, fm = [], []
    for i in range(len(rings) - 1):
        for j in range(n):
            k = (j + 1) % n
            faces.append((i*n + j, i*n + k, (i+1)*n + k, (i+1)*n + j))
            jj = j if j < h - 1 else n - 1 - j
            fm.append(1 if jj < N_FLOOR else 0)
    o = obj("shell", verts, faces, [PAINT, TRIM], fm)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0015)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    o.data.set_sharp_from_angle(angle=math.radians(50))
    tree = BVHTree.FromBMesh(bm); bm.free()
    return o, tree

SHELL, TREE = body()

# ---------- decals: a 2D outline projected onto the shell along one view axis ----------
VIEW = {  # (u, v) -> ray origin, direction
    "left":  lambda u, v: (Vector((u, 3, v)), Vector((0, -1, 0))),
    "right": lambda u, v: (Vector((u, -3, v)), Vector((0, 1, 0))),
    "front": lambda u, v: (Vector((4, u, v)), Vector((-1, 0, 0))),
    "rear":  lambda u, v: (Vector((-4, u, v)), Vector((1, 0, 0))),
    "top":   lambda u, v: (Vector((u, v, 3)), Vector((0, 0, -1))),
}

def project(view, u, v, off):
    o, d = VIEW[view](u, v)
    hit, nrm, _, _ = TREE.ray_cast(o, d)
    if hit is None:
        hit, nrm, _, _ = TREE.find_nearest(o + d * (abs(o.dot(d)) - 0.4))
    if nrm.dot(d) > 0: nrm = -nrm
    return hit + nrm * off, nrm

def mesh2d(view, verts2d, tris_, m, off, cell=0.09):
    """Subdivides a flat triangulation to `cell`, then wraps it on the shell."""
    bm = bmesh.new()
    vs = [bm.verts.new((u, v, 0)) for u, v in verts2d]
    for t in tris_:
        try: bm.faces.new([vs[i] for i in t])
        except ValueError: pass
    for _ in range(8):
        long = [e for e in bm.edges if e.calc_length() > cell]
        if not long: break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1)
        bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.verts.index_update()
    pts = [project(view, v.co.x, v.co.y, off) for v in bm.verts]
    faces = []
    for f in bm.faces:
        ids = [v.index for v in f.verts]
        a, b, c = (pts[i][0] for i in ids[:3])
        if (b - a).cross(c - a).dot(pts[ids[0]][1]) < 0: ids.reverse()
        faces.append(ids)
    bm.free()
    return obj(f"decal_{m.name}", [p for p, _ in pts], faces, m, sharp=60)

def decal(view, poly, m, off=0.004, cell=None):
    cell = cell or (0.04 if view in ('front', 'rear') else 0.065)
    tris_ = tessellate_polygon([[Vector((u, v, 0)) for u, v in poly]])
    return mesh2d(view, poly, tris_, m, off, cell)

def line(view, pts, m, r=0.004, off=0.004, closed=False):
    pts = pts + [pts[0]] if closed else pts
    path = []
    for (a, b), (c, d) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(c - a, d - b) / 0.035))
        path += [project(view, a + (c - a) * i / n, b + (d - b) * i / n, off)[0] for i in range(n)]
    path.append(project(view, *pts[-1], off)[0])
    cu = bpy.data.curves.new("line", "CURVE"); cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = r, 2 if r > 0.006 else 1, True
    sp = cu.splines.new("POLY"); sp.points.add(len(path) - 1)
    for p, co in zip(sp.points, path): p.co = (*co, 1)
    o = bpy.data.objects.new("line", cu); bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    return o

def soft(pts, n=5):
    """Rounds a closed outline."""
    out = []
    for i in range(len(pts)):
        a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]
        p = tuple(b[j] + (a[j] - b[j]) * 0.22 for j in (0, 1)); q = tuple(b[j] + (c[j] - b[j]) * 0.22 for j in (0, 1))
        out += [tuple((1-t)**2 * p[j] + 2*t*(1-t) * b[j] + t*t * q[j] for j in (0, 1)) for t in (i_ / n for i_ in range(n + 1))]
    return out

# ---------- glass ----------
DLO = side([(540, 345), (600, 303), (670, 262), (735, 241), (800, 233), (880, 231), (960, 233), (1040, 241), (1085, 250),
            (1140, 268), (1200, 293), (1248, 321), (1225, 326), (1100, 328), (850, 336), (700, 342)])
DLO = soft(DLO)
for v in ("left", "right"):
    decal(v, DLO, GLASS, 0.009, 0.05)
    decal(v, side([(866, 233), (892, 233), (884, 332), (845, 334)]), TRIM, 0.013, 0.05)    # B pillar
    decal(v, side([(1074, 247), (1088, 251), (1130, 327), (1108, 328)]), TRIM, 0.013, 0.05) # quarter divider
    line(v, DLO, CHROME, 0.007, 0.009, closed=True)

def mirrored(half_):   # (x, y>=0) from front to back -> closed outline
    return half_ + [(x, -y) for x, y in reversed(half_)]
screen = mirrored([(1.13, 0.0), (1.10, 0.45), (1.00, 0.74), (0.36, 0.56), (0.28, 0.40), (0.25, 0.0)][:])
screen = soft(screen)
decal("top", screen, GLASS, 0.008, 0.06)
line("top", screen, TRIM, 0.008, closed=True)
rear_screen = mirrored([(-1.10, 0.0), (-1.13, 0.36), (-1.17, 0.54), (-1.72, 0.66), (-1.78, 0.45), (-1.80, 0.0)])
rear_screen = soft(rear_screen)
decal("top", rear_screen, GLASS, 0.008, 0.06)
line("top", rear_screen, TRIM, 0.008, closed=True)

# ---------- doors, sills, arches ----------
for v in ("left", "right"):
    for path in ([(525, 350), (509, 400), (512, 558), (838, 550), (835, 420), (853, 338)],
                 [(838, 550), (1043, 545), (1112, 450), (1150, 352), (1128, 330)]):
        line(v, side(path), TRIM, 0.0032, 0.002)
    for x0, y0 in ((755, 385), (1048, 377)):                 # handles
        line(v, side([(x0, y0), (x0 + 74, y0 - 3)]), CHROME, 0.017, 0.014)
        line(v, side([(x0 + 4, y0 + 9), (x0 + 70, y0 + 6)]), TRIM, 0.006, 0.004)
    line(v, side([(465, 566), (1088, 563)]), CHROME, 0.006, 0.008)
    decal(v, side([(464, 568), (1088, 565), (1088, 576), (464, 578)]), TRIM, 0.005)
    line(v, side([(150, 492), (300, 396), (520, 392), (840, 380)])[1:], PAINT, 0.004, 0.002)   # lower shoulder line
    line(v, side([(560, 530), (900, 522), (1070, 505)]), PAINT, 0.006, 0.001)                  # sill crease
    for a in AXLES:
        line(v, [(a + (ARCH + .02) * math.cos(t), Z(527) + (ARCH + .02) * math.sin(t)) for t in (math.radians(d) for d in range(-22, 203, 6))], PAINT, 0.005, -0.002)

# ---------- front ----------
def sym(pts): return pts + [(-u, v) for u, v in reversed(pts)]
grille = sym([(0.10, 0.665), (0.47, 0.655), (0.57, 0.565), (0.42, 0.255)])
decal("front", grille, TRIM, 0.006)
line("front", grille, CHROME, 0.014, 0.012, closed=True)
for i, z in enumerate((0.30, 0.37, 0.44, 0.51, 0.58)):
    w = 0.42 + (z - 0.235) * 0.40
    line("front", [(-w, z), (0, z), (w, z)], GUN, 0.006, 0.012)
decal("front", [(-0.15, 0.36), (0.15, 0.36), (0.15, 0.49), (-0.15, 0.49)], PLATE, 0.024)
for s in (1, -1):
    m = lambda pts: [(s * u, v) for u, v in pts]
    lamp = m([(0.55, 0.69), (0.65, 0.722), (0.79, 0.732), (0.77, 0.652), (0.65, 0.625)])
    decal("front", lamp, LAMP, 0.008)
    line("front", lamp, TRIM, 0.007, 0.008, closed=True)
    line("front", m([(0.57, 0.690), (0.67, 0.714), (0.77, 0.722)]), DRL, 0.007, 0.018)
    line("front", m([(0.66, 0.640), (0.75, 0.660)]), DRL, 0.005, 0.018)
    decal("front", m([(0.60, 0.47), (0.77, 0.50), (0.76, 0.27), (0.56, 0.27)]), TRIM, 0.005)
    line("front", m([(0.74, 0.47), (0.73, 0.31), (0.61, 0.30)]), CHROME, 0.009, 0.010)
line("front", [(-0.50, 0.232), (0, 0.228), (0.50, 0.232)], CHROME, 0.008, 0.006)
for v, s in (("left", 1), ("right", -1)):                     # headlamp wrap
    decal(v, side([(152, 422), (228, 408), (192, 446), (156, 448)]), LAMP, 0.006)

# ---------- rear ----------
for s in (1, -1):
    m = lambda pts: [(s * u, v) for u, v in pts]
    lamp = m([(0.38, 0.905), (0.78, 0.935), (0.77, 0.805), (0.46, 0.815)])
    decal("rear", lamp, TAIL, 0.008)
    for u in (0.55, 0.65, 0.75):
        line("rear", m([(u, 0.828), (u + 0.015, 0.868)]), TAILLIT, 0.008, 0.012)
    line("rear", m([(0.40, 0.897), (0.77, 0.918)]), TAILLIT, 0.006, 0.014)
    tip = m([(0.42, 0.415), (0.70, 0.415), (0.68, 0.355), (0.45, 0.355)])
    decal("rear", tip, TRIM, 0.012)
    line("rear", tip, CHROME, 0.012, 0.016, closed=True)
    line("rear", m([(0.52, 0.505), (0.76, 0.51)]), TAIL, 0.012, 0.008)
for v in ("left", "right"):
    decal(v, side([(1386, 357), (1448, 356), (1452, 376), (1438, 400), (1422, 399)]), TAIL, 0.012, 0.03)
line("rear", [(-0.40, 0.905), (0, 0.908), (0.40, 0.905)], CHROME, 0.010, 0.012)
decal("rear", [(-0.27, 0.71), (0.27, 0.71), (0.27, 0.855), (-0.27, 0.855)], PLATE, 0.010)
decal("rear", [(-0.74, 0.44), (0.74, 0.44), (0.68, 0.335), (-0.68, 0.335)], TRIM, 0.005)
line("rear", [(-0.40, 0.385), (0, 0.385), (0.40, 0.385)], CHROME, 0.008, 0.012)
line("rear", [(-0.55, 0.985), (-0.42, 0.66), (0.42, 0.66), (0.55, 0.985)], TRIM, 0.0032, 0.003)   # boot shut line

# ---------- mirrors and antenna ----------
def blob(name, loc, scale, m, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1)
    for v in bm.verts:                       # squared-off ellipsoid
        v.co = Vector([math.copysign(abs(c) ** 0.7, c) * s for c, s in zip(v.co, scale)])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(m); me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    return o

for s in (1, -1):
    blob("mirror", (0.70, s * 1.02, 1.09), (0.085, 0.125, 0.068), PAINT, (0, 0, s * 0.12))
    blob("mirror_under", (0.70, s * 1.015, 1.035), (0.07, 0.115, 0.025), TRIM, (0, 0, s * 0.12))
    blob("mirror_glass", (0.632, s * 1.025, 1.09), (0.012, 0.105, 0.05), CHROME, (0, 0, s * 0.12))
    blob("mirror_arm", (0.73, s * 0.90, 1.02), (0.05, 0.09, 0.02), TRIM)
fin = [(-0.96, 0.02), (-1.16, 0.02), (-1.14, 0.06)]
obj("fin", [(x, y, TOP(x) - 0.02 + z) for y in (-1, 1) for x, z in fin for y in (y * 0.01,)],
    [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], PAINT)

# ---------- HMS logo on the front doors ----------
def logo(width=1.02, cx=X(673), cz=Z(458)):
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=os.path.join(SITE, "public", "brand", "logo-horizontal-dark.svg"))
    parts = [o for o in bpy.data.objects if o not in before]
    for o in parts: o.data.resolution_u = 10
    dg = bpy.context.evaluated_depsgraph_get()
    flat, outline = [], []
    for o in parts:
        if not o.data.materials:             # the fill="none" shield outline
            for sp in o.data.splines:
                p = sp.bezier_points
                for i in range(len(p)):
                    a, b = p[i], p[(i + 1) % len(p)]
                    outline += [o.matrix_world @ v for v in interpolate_bezier(a.co, a.handle_right, b.handle_left, b.co, 6)]
            continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        me.calc_loop_triangles()
        vs = [o.matrix_world @ v.co for v in me.vertices]
        # the SVG importer's shader is lost on glTF export, so give the colour a standard material
        rgb = tuple(o.data.materials[0].diffuse_color)[:3]
        std = bpy.data.materials.get(f"logo_{rgb}") or mat(f"logo_{rgb}", rgb, 0.0, 0.4)
        flat.append((vs, [tuple(t.vertices) for t in me.loop_triangles], std))
    for o in parts: bpy.data.objects.remove(o)
    xs = [v.x for vs, _, _ in flat for v in vs]; ys = [v.y for vs, _, _ in flat for v in vs]
    k = width / (max(xs) - min(xs)); mx, my = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    for view, s in (("left", -1), ("right", 1)):             # s: which way the reader's right points
        for i, (vs, ts, m) in enumerate(flat):
            mesh2d(view, [(cx + s * (v.x - mx) * k, cz + (v.y - my) * k) for v in vs], ts, m, 0.006 + i * 0.00015, cell=0.05)
        line(view, [(cx + s * (v.x - mx) * k, cz + (v.y - my) * k) for v in outline], LOGO_WHITE, 0.0035, 0.008, closed=True)

logo()

def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name; o.data.name = name
    return o

join([SHELL] + [o for o in bpy.context.scene.objects if o is not SHELL], "body")

# ---------- wheels ----------
def revolve(profile, seg, m, name):
    """profile: (radius, y) pairs, spun about the y axis."""
    n = len(profile)
    verts = [(r * math.cos(a), y, r * math.sin(a)) for a in (2 * math.pi * i / seg for i in range(seg)) for r, y in profile]
    faces = [(i*n + j, i*n + j + 1, ((i+1) % seg)*n + j + 1, ((i+1) % seg)*n + j) for i in range(seg) for j in range(n - 1)]
    return obj(name, verts, faces, m)

def prism(quad, y0, y1, m):
    verts = [(x, y, z) for y in (y0, y1) for x, z in quad]
    return obj("spoke", verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m)

def wheel(k, x, s):
    parts = [
        revolve([(.29, -.115), (.335, -.128), (.358, -.108), (.363, -.06), (.357, -.052), (.363, -.044), (.363, -.008), (.357, 0),
                 (.363, .008), (.363, .044), (.357, .052), (.363, .06), (.358, .108), (.338, .128), (.29, .115)], 72, RUBBER, "tyre"),
        revolve([(.29, .115), (.286, .122), (.270, .118), (.258, .09), (.258, -.11), (.29, -.115)], 72, ALLOY, "rim"),
        revolve([(.001, .045), (.17, .045), (.19, .02), (.258, .01)], 48, GUN, "back"),
        revolve([(.001, .122), (.035, .122), (.066, .11), (.07, .07)], 32, ALLOY, "hub"),
        revolve([(.001, .125), (.024, .123)], 24, TRIM, "cap"),
    ]
    pt = lambda r, a: (r * math.cos(a), r * math.sin(a))
    for i in range(5):
        base = math.pi / 2 + i * 2 * math.pi / 5
        for t in (-1, 1):                      # twin spokes splaying from the hub
            quad = [pt(.055, base + t * .30), pt(.262, base + t * .36), pt(.262, base + t * .21), pt(.055, base + t * .02)]
            parts.append(prism(quad, .085, .108, ALLOY))
        parts.append(prism([pt(.07, base + .55), pt(.225, base + .628 + .04), pt(.225, base + .628 - .04), pt(.07, base + .70)], .06, .08, GUN))
    o = join(parts, f"wheel_{k}")
    bm = bmesh.new(); bm.from_mesh(o.data)
    if s < 0: bmesh.ops.scale(bm, vec=(1, -1, 1), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    o.data.set_sharp_from_angle(angle=math.radians(35))
    o.location = (x, s * 0.785, WR)

for k, (x, s) in enumerate((x, s) for x in AXLES for s in (1, -1)):
    wheel(k, x, s)

n = tris()
print("TRIS", n)
assert n <= 200000, "over triangle budget"   # above BUDGET["tris"]: Draco keeps the file small
assert sum(o.name.startswith("wheel_") for o in bpy.context.scene.objects) == 4
export_glb(os.path.join(SITE, "public", "models", "car.glb"), draco=True)

# ---------- studio renders (not part of the GLB) ----------
FLAGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if FLAGS:
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
    nt = sc.world.node_tree
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(SITE, "public", "models", "sky.hdr"))
    nt.links.new(env.outputs["Color"], nt.nodes["Background"].inputs["Color"])
    nt.nodes["Background"].inputs["Strength"].default_value = 0.45
    floor = bpy.data.meshes.new("floor")
    floor.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)])
    floor.materials.append(mat("floor", (0.03, 0.035, 0.035), 0.0, 0.35))
    sc.collection.objects.link(bpy.data.objects.new("floor", floor))
    for loc, e, size in (((3, 4, 4), 260, 3), ((-4, -3, 3.5), 140, 4), ((0, 0, 4.5), 120, 6), ((5, -2, 1.5), 60, 2)):
        l = bpy.data.lights.new("a", "AREA"); l.energy, l.size = e, size
        o = bpy.data.objects.new("a", l); o.location = loc; sc.collection.objects.link(o)
        o.rotation_euler = (Vector((0, 0, 0.6)) - o.location).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.cameras.new("c"); cam.lens = 70
    co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    def shoot(name, az, el, dist, w=1600, h=900, samples=48):
        t = Vector((0, 0, 0.65))
        a, b = math.radians(az), math.radians(el)
        co.location = t + Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b))) * dist
        co.rotation_euler = (t - co.location).to_track_quat("-Z", "Y").to_euler()
        render(os.path.join(OUT, name), w, h, samples)
    if "stills" in FLAGS:
        shoot("car_front34.png", 38, 10, 11.5)
        shoot("car_side.png", 90, 3, 11.5)
        shoot("car_rear34.png", 142, 12, 11.5)
        shoot("car_front.png", 0, 6, 9)
        shoot("car_rear.png", 180, 8, 9)
    if "turntable" in FLAGS:
        for i in range(48):
            shoot(f"turn/{i:02d}.png", i * 7.5, 11, 12.5, 960, 540, 24)
