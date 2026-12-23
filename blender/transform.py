"""Motorbike turns into the car: wheels split in two, the bike folds into a chassis and the car's
panels swing out on arms. Run: blender -b -P blender/transform.py [-- frames]
Writes public/models/transform_bike_car.glb, one clip. Its first frame is motorbike.glb and its last
is car.glb, so the site can swap to them at either end."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, math
from mathutils import Vector, Euler
from common import *
from shift import *
import bike

SITE = os.path.dirname(ROOT)
reset()
B = bike.build()
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(SITE, "public", "models", "car.glb"))
car = {o.name.split(".")[0] if not o.name.startswith("wheel_") else "car_" + o.name[:7]: o
       for o in bpy.data.objects if o not in before and o.type == "MESH"}
shell = car.pop("body")
for o in [shell, *car.values()]:
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.select_all(action="DESELECT"); shell.select_set(True); bpy.context.view_layer.objects.active = shell
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# ---------- cut the car into panels ----------
bm = bmesh.new(); bm.from_mesh(shell.data)
for axis, at in [(0, v) for v in (1.95, 1.05, -.13, -1.25, -2.15)] + [(1, .6), (1, -.6), (2, .34), (2, 1.06), (2, 1.36)]:
    co, no = Vector(), Vector(); co[axis], no[axis] = at, 1
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
bm.to_mesh(shell.data); bm.free()

def region(c):
    x, y, z = c; side = "l" if y > 0 else "r"; wide = abs(y) > .6
    if z > 1.36: return "roof"
    if x > 1.95: return "nose"
    if x < -2.15: return "bumper"
    if z > 1.06: return "glass_" + side if wide else ("screen" if x > 0 else "rearscreen")
    if z < .34 and not wide: return "floor"
    if x > 1.05: return "fender_" + side if wide else ("hood" if z > .6 else "floor")
    if x < -1.25: return "quarter_" + side if wide else ("trunk" if z > .7 else "floor")
    if wide: return ("door_f_" if x > -.13 else "door_r_") + side
    if z > .85: return "screen" if x > 0 else "rearscreen"
    return "floor"

names = [region(p.center) for p in shell.data.polygons]

# name: hinge (x, y, z), folded rotation (deg), folded offset, time window
D = {"floor":      ((0, 0, .30),       (0, 0, 90),    (0, 0, .1),    (.16, .44)),
     "nose":       ((1.95, 0, .50),    (0, 100, 0),   (.3, 0, 0),    (.40, .68)),
     "bumper":     ((-2.15, 0, .55),   (0, -100, 0),  (-.3, 0, 0),   (.43, .70)),
     "hood":       ((1.05, 0, .93),    (0, -115, 0),  (0, 0, .25),   (.56, .83)),
     "trunk":      ((-1.25, 0, 1.02),  (0, 115, 0),   (0, 0, .25),   (.59, .85)),
     "roof":       ((-1.2, 0, 1.38),   (0, -55, 0),   (0, 0, .55),   (.66, .91)),
     "screen":     ((1.1, 0, 1.0),     (0, -95, 0),   (0, 0, .2),    (.70, .92)),
     "rearscreen": ((-1.75, 0, 1.08),  (0, 95, 0),    (0, 0, .2),    (.72, .93))}
for s, k in (("l", 1), ("r", -1)):
    D.update({f"fender_{s}":  ((1.5, k*.9, .34),   (-k*105, 0, 0), (0, k*.35, 0), (.30, .62)),
              f"quarter_{s}": ((-1.75, k*.9, .34), (-k*105, 0, 0), (0, k*.35, 0), (.33, .65)),
              f"door_f_{s}":  ((.45, k*.93, .34),  (-k*110, 0, 0), (0, k*.3, 0),  (.44, .73)),
              f"door_r_{s}":  ((-.7, k*.93, .34),  (-k*110, 0, 0), (0, k*.3, 0),  (.49, .77)),
              f"glass_{s}":   ((-.3, k*.9, 1.06),  (k*150, 0, 0),  (0, k*.15, 0), (.64, .89))})

panels = {}
for name in D:
    o = shell.copy(); o.data = shell.data.copy(); o.name = name; o.data.name = name
    bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f, n in zip(bm.faces, names) if n != name], context="FACES")
    bm.to_mesh(o.data); bm.free()
    if not o.data.polygons: bpy.data.objects.remove(o); continue
    h = Vector(D[name][0])
    mid = sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices) - h
    o.data.transform(__import__("mathutils").Matrix.Translation(-h))
    panels[name] = (o, h, mid)
assert not set(names) - set(D), "a face has no panel"
bpy.data.objects.remove(shell)

def panel_pose(name, t):
    o, h, mid = panels[name]
    _, fold, off, (a, b) = D[name]
    u = span(t, a, b)
    core = Vector((h.x * .3, 0, .55)) - mid * .2
    loc = core.lerp(h + Vector(off) * (1 - ease(span(u, .55, 1))), ease(span(u, 0, .6)))
    size = 0 if t <= a else .2 + .8 * ease(span(u, 0, .65))
    return loc + hop(t), rad(fold) * (1 - snap(span(u, .42, 1))), Vector((size, size, size))

for name, (o, _, _) in panels.items():
    tracks.append((o, lambda t, n=name: panel_pose(n, t)))

# hydraulic arms that push each panel out from the core
steel = bike.mat("arm_steel", (0.7, 0.72, 0.74), 1.0, 0.2)
dark = bike.mat("arm_dark", (0.03, 0.032, 0.036), 0.8, 0.4)
for name in panels:
    if name == "floor": continue
    def arm(t, part, n=name):
        o, h, mid = panels[n]
        a, b = D[n][3]
        u = span(t, a, b)
        loc, rot, sc = panel_pose(n, t)
        tip = loc + Euler(rot).to_matrix() @ (mid * sc.x)
        root = Vector((h.x * .45, mid.y * .15, .42)) + hop(t)
        v = tip - root
        thick = math.sin(math.pi * u) ** .35 if 0 < u < 1 else 0
        length = v.length * (.55 if part else .95)
        return root + v.normalized() * length / 2, Vector(v.to_track_quat("Z", "Y").to_euler()), Vector((thick, thick, length))
    for part, (r, m) in enumerate(((.016, steel), (.032, dark))):
        tracks.append((rod(r, m), lambda t, p=part, f=arm: f(t, p)))

# the bike: burst open, fold into the chassis, then shrink away once the panels cover it
folding(B["tank"],     (0, 0, .45),    (0, -35, 0), (1.45, 0, .72),  (0, 0, 90),   .66)
folding(B["seat"],     (-.3, 0, .42),  (0, 40, 0),  (-.45, 0, .62),  (0, 0, 180),  .70)
folding(B["bars"],     (.35, 0, .4),   (0, -50, 0), (1.65, 0, .45),  (0, 90, 0),   .76, (1, 1.8, 1))
folding(B["headlamp"], (.45, 0, .18),  (0, 0, 0),   (2.15, 0, .65),  (0, 0, 0),    .58)
folding(B["forks"],    (.35, 0, .12),  (0, -22, 0), (1.65, 0, .36),  (0, -62, 0),  .76, (1, 4.5, 1))
folding(B["engine"],   (0, 0, .14),    (0, 0, 0),   (1.45, 0, .52),  (0, 0, 90),   .72)
folding(B["frame"],    (0, 0, .1),     (0, 0, 0),   (0, 0, .34),     (90, 0, 0),   .70, (2.3, 1, 1))
folding(B["tail"],     (-.45, 0, .18), (0, 30, 0),  (-2.3, 0, .72),  (0, 0, 0),    .58)
for name, burst, tilt, goal, turn, gone in (
        ("fender_f", (.25, .45, .4),   (0, -40, 0), (1.65, .78, .74),  (0, 0, 0),  .62),
        ("fender_r", (-.25, .45, .4),  (0, 40, 0),  (-1.46, .78, .74), (0, 0, 0),  .64),
        ("exhaust",  (0, .5, -.02),    (0, 0, 8),   (-.7, .5, .30),    (0, 0, 0),  .72),
        ("shocks",   (-.2, .42, .15),  (20, 0, 0),  (-1.46, .55, .48), (45, 0, 0), .74),
        ("sidebox",  (0, .55, .05),    (-35, 0, 0), (-.1, .82, .5),    (0, 0, 0),  .56)):
    left, right = B[name], twin(B[name], name + "_b")         # each splits into a left and a right
    base = left.location.copy()
    for o, k in ((left, 1), (right, -1)):
        o.location = base
        folding(o, (burst[0], k*burst[1], burst[2]), (k*tilt[0], tilt[1], k*tilt[2]), (goal[0], k*goal[1], goal[2]), (k*turn[0], turn[1], turn[2]), gone)

# wheels: each splits into two, which roll out to the car's four corners
for i, (end, ax) in enumerate((("wheel_0", car["car_wheel_0"].location.x), ("wheel_1", car["car_wheel_2"].location.x))):
    for j, k in enumerate((1, -1)):
        src, home = B[end], B[end].location.copy()
        w = src if k == 1 else twin(src, end + "_b")
        real = car[f"car_wheel_{2*i + j}"]
        goal = real.matrix_world.translation.copy()
        def move(t, home=home, goal=goal):
            out, along = ease(span(t, .10, .36)), ease(span(t, .24, .52))
            return Vector((home.x + (goal.x - home.x) * along, goal.y * out, home.z + (goal.z - home.z) * along)), along
        def old(t, move=move):
            loc, a = move(t)
            g = 1 + (.363 / bike.WR - 1) * a
            return loc, Vector((0, 4 * math.pi * ease(span(t, .08, .62)), 0)), Vector((g, 1 + a, g)) * (t < SWAP)
        def new(t, move=move):
            loc, _ = move(t)
            return loc, Vector((0, 4 * math.pi * ease(span(t, .08, .62)), 0)), Vector((1, 1, 1)) * (t >= SWAP)
        tracks += [(w, old), (real, new)]

bake(os.path.join(SITE, "public", "models", "transform_bike_car.glb"))

if "frames" in sys.argv:
    sc = bpy.context.scene
    studio(os.path.join(SITE, "public", "models", "sky.hdr"))
    for f in range(0, FRAMES + 1, 2):
        sc.frame_set(f)
        shoot(f"xf/{f // 2:02d}.png", -68, 11, 12.5, 960, 540, 16, (0, 0, .7))
