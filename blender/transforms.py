"""The approved motorbike-to-car transformation (transform.py) for the other changes of traveller.
Works from the finished GLBs: both bodies are cut into panels on a grid; the old ones burst and fold
away, the new ones unfold on arms, and the wheels move across.
Run: blender -b -P blender/transforms.py -- <old> <new> [frames]
Writes public/models/transform_<old>_<new>.glb, one clip."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, math
from mathutils import Vector, Euler, Matrix
from common import *
from shift import *

SITE = os.path.dirname(ROOT)
MODELS = os.path.join(SITE, "public", "models")
# panel cuts per vehicle, in metres: along x, across y, up z
CUTS = {"bicycle":    ((-.25, .2),           (0,),                (.6,)),
        "motorbike":  ((-.45, .3),           (0,),                (.45, .85)),
        "car":        ((1.95, 1.05, -.13, -1.25, -2.15), (-.6, .6), (.34, 1.06, 1.36)),
        "bus":        ((5.6, 2.8, 0, -2.8, -5.4), (-1.2, 1.2),    (.9, 2.4, 3.4)),
        "helicopter": ((1.8, 0, -1.7, -3.2), (-.55, .55),         (1.0, 2.4)),
        "plane":      ((5, 1.5, -2, -5.5),   (-4.5, -1.3, 1.3, 4.5), (2.2, 3.4))}
CORE_Z = {"bicycle": .55, "motorbike": .55, "car": .6, "bus": 1.9, "helicopter": 1.7, "plane": 2.6}

old_name, new_name = sys.argv[sys.argv.index("--") + 1:][:2]
reset()

def active(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o

def load(name):
    """{part name: object}, unparented; body geometry in world space, other parts keep their origin."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name + ".glb"))
    out = {}
    for o in [o for o in bpy.data.objects if o not in before and o.type == "MESH"]:
        active(o)
        bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
        part = o.name.split(".")[0]
        bpy.ops.object.transform_apply(location=part == "body", rotation=True, scale=True)
        o.name = f"{name}_{part}"
        out[part] = o
    return out

def bounds(o):
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    return (Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)]))

def cut(body, name):
    """Cut the body into one object per grid cell, each with its origin at the cell's own box centre."""
    cuts = CUTS[name]
    bm = bmesh.new(); bm.from_mesh(body.data)
    for axis, ats in enumerate(cuts):
        for at in ats:
            co, no = Vector(), Vector(); co[axis], no[axis] = at, 1
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    bm.to_mesh(body.data); bm.free()
    keys = [tuple(sum(p.center[i] > v for v in cuts[i]) for i in range(3)) for p in body.data.polygons]
    out = []
    for n, key in enumerate(sorted(set(keys))):
        o = body.copy(); o.data = body.data.copy(); o.name = o.data.name = f"{name}_p{n}"
        bpy.context.collection.objects.link(o)
        bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f, k in zip(bm.faces, keys) if k != key], context="FACES")
        bm.to_mesh(o.data); bm.free()
        lo, hi = bounds(o)
        mid = (lo + hi) / 2
        o.data.transform(Matrix.Translation(-mid)); o.location = mid
        out.append((o, lo, hi))
    bpy.data.objects.remove(body)
    return out

A, B = load(old_name), load(new_name)
boxA, boxB = bounds(A["body"]), bounds(B["body"])
lenA, lenB = boxA[1].x - boxA[0].x, boxB[1].x - boxB[0].x
size = max(lenA, lenB)
s = min(max(size / 4.9, .4), 2.5)                 # motion scales with the car, the pair it was designed on
coreA, coreB = Vector((0, 0, CORE_Z[old_name])), Vector((0, 0, CORE_Z[new_name]))
fit = min(1, lenB / lenA)                         # old parts must end up hidden inside the new body

# ---------- the old machine ----------
loose = [o for n, o in A.items() if n != "body" and not n.startswith("wheel_")]
wheelsA = [A[n] for n in sorted(A) if n.startswith("wheel_")]
wheelsB = [B[n] for n in sorted(B) if n.startswith("wheel_")]
panelsA = cut(A["body"], old_name)

def fold_old(o, order, n=0):
    d = o.location - coreA
    k = (d.y > .05) - (d.y < -.05)
    folding(o, (d.x * .18, k * .45 * s, .25 * s + max(d.z, 0) * .15), (k * 25, (1 if d.x > 0 else -1) * 20, 0),
            (d.x * fit * .2, d.y * fit * .1, coreB.z),            # each part tumbles its own way, so no
            (90 * (n % 3) * k, 90 * (n % 2), 90 * (n // 2 % 2 + 1)), .52 + .22 * order,   # miniature of the old one
            (fit * .45,) * 3, s)

for i, (o, _, _) in enumerate(panelsA):
    fold_old(o, i / max(1, len(panelsA) - 1), i)
for o in loose:
    if "rotor" in o.name:                         # spins down while the blades fold in
        folding(o, (0, 0, .5 * s), (0, 0, 120), (o.location.x * .2, 0, coreB.z), (0, 0, 540), .62, (.12, .12, .5), s)
    else: fold_old(o, .5)
if not wheelsB:                                   # no wheels on the new machine: they tuck into its belly
    for o in wheelsA: fold_old(o, .7)

# ---------- the new machine ----------
steel_mat = bpy.data.materials.new("arm_steel"); dark_mat = bpy.data.materials.new("arm_dark")
for m, rgb, metal, rough in ((steel_mat, (.7, .72, .74), 1.0, .2), (dark_mat, (.03, .032, .036), .8, .4)):
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough

def unfold(o, mid, hinge, fold, off, window, arm=True, spin=0):
    """mid: hinge to centre of the part. The part's origin is moved to its hinge."""
    home = o.location.copy()
    o.data.transform(Matrix.Translation(home - hinge))
    a, b = window
    def pose(t):
        u = span(t, a, b)
        core = Vector((hinge.x * .3, 0, coreB.z)) - mid * .2
        loc = core.lerp(hinge + off * (1 - ease(span(u, .55, 1))), ease(span(u, 0, .6)))
        k = 0 if t <= a else .2 + .8 * ease(span(u, 0, .65))
        rot = rad(fold) * (1 - snap(span(u, .42, 1)))
        rot.z += spin * (1 - ease(u))
        return loc + hop(t, s), rot, Vector((k, k, k))
    tracks.append((o, pose))
    if not arm: return
    def rods(t, part):
        u = span(t, a, b)
        loc, rot, sc = pose(t)
        tip = loc + Euler(rot).to_matrix() @ (mid * sc.x)
        v = tip - Vector((hinge.x * .45, (hinge.y + mid.y) * .15, coreB.z * .75)) - hop(t, s)
        thick = math.sin(math.pi * u) ** .35 if 0 < u < 1 else 0
        length = v.length * (.55 if part else .95)
        return tip - v + v.normalized() * length / 2, Vector(v.to_track_quat("Z", "Y").to_euler()), Vector((thick, thick, length))
    for part, (r, m) in enumerate(((.016, steel_mat), (.032, dark_mat))):
        tracks.append((rod(r * s, m), lambda t, p=part: rods(t, p)))

# B's panels: floor first, then the low sides, the ends, the upper sides, and the top last
height, half_w = boxB[1].z - boxB[0].z, (boxB[1].y - boxB[0].y) / 2
mid_x = (boxB[0].x + boxB[1].x) / 2
panelsB = cut(B["body"], new_name)
for o, lo, hi in panelsB:
    c = o.location.copy()
    zn, end = (c.z - boxB[0].z) / height, abs(c.x - mid_x) / (lenB / 2)
    k = 1 if c.y > 0 else -1
    front = 1 if c.x > mid_x else -1
    late = .04 * (boxB[1].x - c.x) / lenB          # nose to tail
    if zn > .68 and end < .7:                      # roof, glass, fin
        hinge, fold, off, win = Vector((c.x, c.y, lo.z)), (0, -front * 80, 0), Vector((0, 0, .4 * s)), (.66, .89)
    elif abs(c.y) > min(.3 * half_w, 1.2):         # sides and wings swing up from the inner edge
        inner = lo.y if k > 0 else hi.y
        hinge, fold, off = Vector((c.x, inner, lo.z)), (-k * 105, 0, 0), Vector((0, k * .35 * s, 0))
        win = (.30, .62) if zn < .4 else (.46, .76)
    elif end > .5:                                 # nose and tail
        inner = lo.x if front > 0 else hi.x
        hinge, fold, off, win = Vector((inner, c.y, c.z)), (0, front * 100, 0), Vector((front * .3 * s, 0, 0)), (.40, .69)
    elif zn < .4:                                  # floor
        hinge, fold, off, win = c, (0, 0, 90), Vector((0, 0, .1 * s)), (.16, .44)
    else:
        hinge, fold, off, win = Vector((c.x, c.y, lo.z)), (0, -front * 95, 0), Vector((0, 0, .25 * s)), (.56, .83)
    unfold(o, c - hinge, hinge, fold, off, (win[0] + late, win[1] + late), arm=len(o.data.polygons) > 150 and win[0] > .16)

# rotors and other loose parts of the new machine
for n, o in B.items():
    if n == "body" or n.startswith("wheel_"): continue
    at = o.location.copy()
    unfold(o, Vector(), at, (0, 0, 0), Vector((0, 0, .5 * s)), (.66, .93), arm=False, spin=4 * math.pi)

# ---------- wheels: each new one rolls out from the nearest old one, splitting it if need be ----------
def wheel_dims(o):
    lo, hi = bounds(o)
    return (hi.z - lo.z) / 2, hi.y - lo.y

if wheelsA and wheelsB:
    used = set()
    dimsA = {o: wheel_dims(o) for o in wheelsA}
    homes = {o: o.location.copy() for o in wheelsA}
    for n, real in enumerate(wheelsB):
        goal = real.location.copy()
        src = min(wheelsA, key=lambda o: abs(homes[o].x / lenA - goal.x / lenB) * 10 + abs(homes[o].y / lenA - goal.y / lenB))
        w = twin(src, f"{src.name}_{n}") if src in used else src
        used.add(src)
        (r0, w0), (r1, w1) = dimsA[src], wheel_dims(real)
        def move(t, home=homes[src], goal=goal):
            out, along = ease(span(t, .10, .36)), ease(span(t, .24, .52))
            return Vector((home.x + (goal.x - home.x) * along, home.y + (goal.y - home.y) * out, home.z + (goal.z - home.z) * along)), along
        def old(t, move=move, g=r1 / r0, wide=w1 / w0):
            loc, a = move(t)
            k = 1 + (g - 1) * a
            return loc, Vector((0, 4 * math.pi * ease(span(t, .08, .62)), 0)), Vector((k, 1 + (wide - 1) * a, k)) * (t < SWAP)
        def new(t, move=move):
            return move(t)[0], Vector((0, 4 * math.pi * ease(span(t, .08, .62)), 0)), Vector((1, 1, 1)) * (t >= SWAP)
        tracks += [(w, old), (real, new)]
    assert len(used) == len(wheelsA), "an old wheel was left behind"

bake(os.path.join(MODELS, f"transform_{old_name}_{new_name}.glb"))

if "frames" in sys.argv:
    sc = bpy.context.scene
    studio(os.path.join(MODELS, "sky.hdr"))
    for i, f in enumerate((0, 16, 32, 48, 60, 72, 84, 96)):
        sc.frame_set(f)
        shoot(f"xf_{old_name}_{new_name}/{i}.png", -62, 13, size * 2.4, 640, 360, 12, (0, 0, size * .1))
