"""The walker: Mixamo's Remy with its in-place Walk, dressed in a blue blazer, blue trousers and a white shirt. Faces +x, z up, metres.
Remy's body is deleted under its T-shirt and shorts, so those become the jacket and hips; sleeves, trouser legs, shirt front,
lapels, collar and buttons are added here. Needs "reference/walker/Walking - clothes.fbx" (FBX Binary, With Skin, In Place, 30 fps).
Run: blender -b -P blender/walker.py [-- stills turntable]
Writes public/models/walker.glb, with the Walk clip and the rider clips from rider.py (add `rider` to render them)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from common import *
from bike import SITE, mat
import rider

reset()
bpy.ops.import_scene.fbx(filepath=os.path.join(SITE, "reference", "walker", "Walking - clothes.fbx"))
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
obj = bpy.data.objects
obj.remove(obj["Eyelashes"])                 # they read as heavy eyeliner
body, tops, bottoms = obj["Body"], obj["Tops"], obj["Bottoms"]
bpy.context.view_layer.update()
top = max((o.matrix_world @ v.co).z for o in obj if o.type == "MESH" for v in o.data.vertices)
arm.scale *= 1.8 / top
arm.data.pose_position = "REST"              # edit in the T pose: arms along x, facing -y
bpy.context.view_layer.update()

SUIT = mat("walker_suit", (0.010, 0.040, 0.150), 0.0, 0.75)
LAPEL = mat("walker_lapel", (0.005, 0.018, 0.075), 0.0, 0.5)
TROUSER = mat("walker_trouser", (0.008, 0.030, 0.110), 0.0, 0.8)
SHIRT = mat("walker_shirt", (0.75, 0.76, 0.78), 0.0, 0.7)
BUTTON = mat("walker_button", (0.006, 0.008, 0.02), 0.2, 0.35)
STUD = mat("walker_stud", (0.35, 0.37, 0.40), 0.0, 0.4)
COLLAR_POINT = mat("walker_point", (0.60, 0.62, 0.66), 0.0, 0.7)   # a shade darker so the collar reads

def bone(n):
    b = next(b for b in arm.data.bones if b.name.endswith(":" + n))
    return b.name, arm.matrix_world @ b.head_local

def edit(o, fn):
    """Run fn on the mesh with its points in world space."""
    mw = o.matrix_world.copy()
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(mw)
    bm.normal_update()
    fn(bm)
    bm.transform(mw.inverted()); bm.to_mesh(o.data); bm.free()

def cut(bm, co, no, clear=False, where=lambda f: True):
    faces = [f for f in bm.faces if where(f)]
    geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=clear)

def delete(bm, test):
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if test(f.calc_center_median())], context="FACES")

def inflate(bm, d):
    bm.normal_update()
    moves = [(v, v.normal * d) for v in bm.verts]
    for v, m in moves: v.co += m

def only(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0

# ---------- shirt front and jacket body ----------
V_LOW, V_TOP, V_HALF, COLLAR = 1.17, 1.48, 0.062, 1.462
FRONT = 0.03
def in_v(c):
    return c.y < FRONT and V_LOW < c.z and abs(c.x) < V_HALF * (c.z - V_LOW) / (V_TOP - V_LOW)

def dress(bm, slot):
    front = lambda f: f.calc_center_median().y < FRONT
    for s in (1, -1):
        cut(bm, Vector((0, 0, V_LOW)), Vector((V_TOP - V_LOW, 0, -s * V_HALF)).normalized(), where=front)
    for f in bm.faces:
        c = f.calc_center_median()
        if c.z < COLLAR and abs(c.x) < 0.25: f.material_index = slot[1] if in_v(c) else slot[0]

def torso(bm):
    for s in (1, -1): cut(bm, Vector((s * 0.205, 0, 0)), Vector((s, 0, 0)), clear=True)
    for f in bm.faces: f.material_index = 0
    dress(bm, (0, 1))
    inflate(bm, 0.009)
    for v in bm.verts:                       # a blazer sits below the hips
        if v.co.z < 1.0: v.co.z -= (1.0 - v.co.z) * 0.55; v.co.x *= 1.035; v.co.y *= 1.035
only(tops, SUIT); tops.data.materials.append(SHIRT)
edit(tops, torso)

body.data.materials.append(SUIT); body.data.materials.append(SHIRT)
n_mats = len(body.data.materials)
def neck_and_hands(bm):
    delete(bm, lambda c: c.z < 1.2 or (0.2 < abs(c.x) < 0.668 and c.z > 1.3))
    cut(bm, Vector((0, 0, COLLAR)), Vector((0, 0, 1)))
    dress(bm, (n_mats - 2, n_mats - 1))
    bm.normal_update()
    for v in {v for f in bm.faces if f.material_index >= n_mats - 2 for v in f.verts}:
        v.co += v.normal * 0.004

# ---------- tubes: sleeves, trouser legs, cuffs, collar ----------
def rigged(name, verts, faces, weights, m):
    """A new mesh bound to the skeleton; weights is one {bone: weight} per vertex, verts in world space."""
    o = tops.copy(); o.name = name
    me = bpy.data.meshes.new(name); inv = tops.matrix_world.inverted()
    me.from_pydata([tuple(inv @ v) for v in verts], [], faces)
    me.materials.append(m); me.shade_smooth(); o.data = me
    bpy.context.collection.objects.link(o)
    o.vertex_groups.clear()
    for i, w in enumerate(weights):
        for b, x in w.items():
            (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([i], x, "REPLACE")
    return o

def loft(name, rings, m, seg=24):
    """rings: (centre, axis, ra, rb, weights). ra lies across the body, rb front to back."""
    verts, weights = [], []
    for c, axis, ra, rb, w in rings:
        v = axis.orthogonal().normalized()
        side = Vector((0, 1, 0))                     # y is across every tube here
        u = axis.cross(side).normalized()
        for i in range(seg):
            a = 2 * math.pi * i / seg
            verts.append(c + u * ra * math.cos(a) + side * rb * math.sin(a))
            weights.append(w)
    faces = [(r * seg + i, r * seg + (i + 1) % seg, (r + 1) * seg + (i + 1) % seg, (r + 1) * seg + i)
             for r in range(len(rings) - 1) for i in range(seg)]
    return rigged(name, verts, faces, weights, m)

def blend(a, b, t):
    t = min(max(t, 0), 1)
    return {a: 1 - t, b: t}

def interp(table, x):
    for (x0, *a), (x1, *b) in zip(table, table[1:]):
        if x <= x1:
            t = (x - x0) / (x1 - x0)
            return [p + (q - p) * min(max(t, 0), 1) for p, q in zip(a, b)]
    return table[-1][1:]

for s, side in ((1, "Left"), (-1, "Right")):
    (b_up, hip), (b_leg, knee), (_, ankle) = bone(side + "UpLeg"), bone(side + "Leg"), bone(side + "Foot")
    #           height  radius across, front-back
    profile = [(0.085, 0.060, 0.068), (0.25, 0.062, 0.064), (0.524, 0.068, 0.072), (0.65, 0.080, 0.085), (0.80, 0.092, 0.102)]
    rings = []
    for i in range(33):
        z = 0.80 - (0.80 - 0.085) * i / 32
        c = knee.lerp(hip, (z - knee.z) / (hip.z - knee.z)) if z > knee.z else ankle.lerp(knee, (z - ankle.z) / (knee.z - ankle.z))
        c.z = z
        ra, rb = interp(profile, z)
        rings.append((c, Vector((0, 0, -1)), ra, rb, blend(b_up, b_leg, (knee.z + 0.07 - z) / 0.14)))
    loft(f"trouser_{side}", rings, TROUSER)

    (b_arm, sh), (b_fore, elbow), (b_hand, wrist) = bone(side + "Arm"), bone(side + "ForeArm"), bone(side + "Hand")
    profile = [(0.17, 0.058, 0.064), (0.215, 0.069, 0.073), (0.28, 0.062, 0.062), (0.446, 0.047, 0.048), (0.56, 0.044, 0.044), (0.668, 0.035, 0.038)]
    def arm_ring(x, ra, rb):
        c = sh.lerp(elbow, (x - sh.x * s) / (elbow.x * s - sh.x * s)) if x < elbow.x * s else elbow.lerp(wrist, (x - elbow.x * s) / (wrist.x * s - elbow.x * s))
        w = blend(b_arm, b_fore, (x - elbow.x * s + 0.06) / 0.12)
        if x > wrist.x * s - 0.05: w = blend(b_fore, b_hand, (x - wrist.x * s + 0.05) / 0.1)
        return (Vector((s * x, c.y, c.z)), Vector((s, 0, 0)), ra, rb, w)
    xs = [0.17 + (0.668 - 0.17) * i / 24 for i in range(25)]
    loft(f"sleeve_{side}", [arm_ring(x, *interp(profile, x)) for x in xs], SUIT)
    loft(f"cuff_{side}", [arm_ring(x, r, r + 0.003) for x, r in ((0.655, 0.031), (0.672, 0.033), (0.69, 0.031))], SHIRT)

edit(body, neck_and_hands)

(b_neck, neck), (b_chest, _) = bone("Neck"), bone("Spine2")
skin = [body.matrix_world @ v.co for v in body.data.vertices]
rings = []
for z, grow in ((1.448, 0.016), (1.475, 0.008), (1.502, 0.004)):
    band = [p for p in skin if abs(p.z - 1.49) < 0.012 and abs(p.x) < 0.09]
    cy = (min(p.y for p in band) + max(p.y for p in band)) / 2
    ra, rb = max(abs(p.x) for p in band), (max(p.y for p in band) - min(p.y for p in band)) / 2
    rings.append((Vector((0, cy, z)), Vector((0, 0, 1)), ra + grow, rb + grow, blend(b_chest, b_neck, 0.5)))
collar = loft("collar", rings, SHIRT)
def open_front(bm):
    front, back = min(v.co.y for v in bm.verts), max(v.co.y for v in bm.verts)
    for v in bm.verts:
        near = 1 - (v.co.y - front) / (back - front)      # 1 at the throat
        if v.co.z > 1.46: v.co.z -= 0.04 * max(0.0, (near - 0.75) / 0.25)
edit(collar, open_front)

# ---------- trousers' hips ----------
only(bottoms, TROUSER)
def hips(bm):
    cut(bm, Vector((0, 0, 0.76)), Vector((0, 0, -1)), clear=True)
    inflate(bm, 0.003)
    for v in bm.verts:
        if v.co.z >= 0.9: continue
        (_, hip), (_, knee) = (bone(("Left" if v.co.x > 0 else "Right") + n) for n in ("UpLeg", "Leg"))
        c = knee.lerp(hip, (v.co.z - knee.z) / (hip.z - knee.z))
        dx, dy = v.co.x - c.x, v.co.y - c.y
        out = math.hypot(dx / 0.090, dy / 0.100) / (1 + max(0.0, v.co.z - 0.8) * 1.5)
        if out > 1: v.co.x, v.co.y = c.x + dx / out, c.y + dy / out
edit(bottoms, hips)

# ---------- lapels, collar points and buttons, laid on the chest ----------
surface_v, surface_f, surface_w = [], [], []
for o in (tops, body):
    base = len(surface_v)
    for v in o.data.vertices:
        surface_v.append(o.matrix_world @ v.co)
        surface_w.append({o.vertex_groups[g.group].name: g.weight for g in v.groups})
    surface_f += [[base + i for i in p.vertices] for p in o.data.polygons]
chest = BVHTree.FromPolygons(surface_v, surface_f)

def on_chest(x, z, lift):
    hit, _, face, _ = chest.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
    assert hit, f"no chest at {x:.3f} {z:.3f}"
    near = min(surface_f[face], key=lambda i: (surface_v[i] - hit).length)
    return hit + Vector((0, -lift, 0)), surface_w[near]

def strip(name, pairs, m, lift):
    """pairs: ((x, z), (x, z)) edges of a band, subdivided across so it hugs the chest."""
    across, verts, weights = 6, [], []
    for (ax, az), (bx, bz) in pairs:
        for i in range(across):
            t = i / (across - 1)
            p, w = on_chest(ax + (bx - ax) * t, az + (bz - az) * t, lift)
            verts.append(p); weights.append(w)
    faces = [(r * across + i, r * across + i + 1, (r + 1) * across + i + 1, (r + 1) * across + i)
             for r in range(len(pairs) - 1) for i in range(across - 1)]
    a, b, c = (verts[i] for i in faces[len(faces) // 2][:3])
    if (b - a).cross(c - a).y > 0: faces = [f[::-1] for f in faces]
    rigged(name, verts, faces, weights, m)

def edge_x(z): return V_HALF * (z - V_LOW) / (V_TOP - V_LOW)
for s in (1, -1):
    pairs = []
    for i in range(17):
        z = V_LOW + (1.445 - V_LOW) * i / 16
        w = interp([(V_LOW, 0.004), (1.36, 0.042), (1.385, 0.024), (1.40, 0.044), (1.445, 0.012)], z)[0]   # notched
        pairs.append(((s * (edge_x(z) - 0.004), z), (s * (edge_x(z) + w), z)))
    strip(f"lapel_{s}", pairs, LAPEL, 0.012)
    strip(f"point_{s}", [((s * 0.004, 1.452), (s * 0.038, 1.458)), ((s * 0.014, 1.436), (s * 0.038, 1.446)),
                         ((s * 0.028, 1.418), (s * 0.033, 1.420))], COLLAR_POINT, 0.014)

def disc(name, x, z, r, m, lift):
    c, w = on_chest(x, z, lift)
    verts = [c + Vector((r * math.cos(a), 0, r * math.sin(a))) for a in (2 * math.pi * i / 12 for i in range(12))]
    rigged(name, verts, [tuple(range(12))], [w] * 12, m)

for i, z in enumerate((1.40, 1.34, 1.28, 1.22)): disc(f"stud_{i}", 0.0, z, 0.0045, STUD, 0.006)
for i, z in enumerate((1.145, 1.06)): disc(f"button_{i}", 0.012, z, 0.012, BUTTON, 0.012)

# ---------- Remy's own materials, made light for the web ----------
for o in (body, obj["Eyes"], obj["Hair"], obj["Shoes"]):
    for m in o.data.materials:
        if m in (SUIT, SHIRT): continue
        nt = m.node_tree
        p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        for name, value in (("Roughness", 0.65), ("Specular IOR Level", 0.3), ("Metallic", 0.0)):
            for l in list(p.inputs[name].links): nt.links.remove(l)
            p.inputs[name].default_value = value
        for l in list(p.inputs["Alpha"].links):      # hair: cut out, not blended
            gate = nt.nodes.new("ShaderNodeMath"); gate.operation = "GREATER_THAN"; gate.inputs[1].default_value = 0.5
            nt.links.new(l.from_socket, gate.inputs[0]); nt.links.new(gate.outputs[0], p.inputs["Alpha"])
hair = obj["Hair"].data.materials[0].node_tree.nodes
hair = next(n.image for n in hair if n.type == "TEX_IMAGE" and "Hair_Diffuse" in n.image.name)
px = list(hair.pixels)
for i in range(0, len(px), 4):               # blond to black; the strand detail stays
    px[i:i + 3] = [(0.3 * px[i] + 0.6 * px[i + 1] + 0.1 * px[i + 2]) * f for f in (0.085, 0.078, 0.075)]
hair.pixels = px
for im in bpy.data.images:
    cap = 1024 if "Body" in im.name else 512     # only the face is seen close enough to need more
    if max(im.size) > cap: im.scale(cap, cap)

arm.data.pose_position = "POSE"
arm.rotation_euler.z = math.pi / 2           # Mixamo faces -y
walk, = bpy.data.actions
walk.name = "Walk"
s = bpy.context.scene
first, last = (int(f) for f in walk.frame_range)
s.frame_start, s.frame_end = first, last
s.frame_set(first)

n = tris()
print("TRIS", n)
assert n <= BUDGET["tris"], "over triangle budget"
# how far one cycle carries the walker: the planted toe's speed times the cycle, for STRIDE in vehicles.ts
toe = next(b for b in arm.pose.bones if b.name.endswith(":LeftToeBase"))
path = []
for f in range(first, last + 1):
    s.frame_set(f); p = arm.matrix_world @ toe.head; path.append((p.x, p.z))
low = min(z for _, z in path)
planted = [path[i][0] - path[i + 1][0] for i in range(len(path) - 1) if path[i][1] < low + 0.01 and path[i + 1][1] < low + 0.01]
print("STRIDE", round(sum(planted) / len(planted) * (last - first), 2))

s.frame_set(first)
actions = rider.clips(arm)                   # mounting and riding poses, beside Walk
export_glb(os.path.join(SITE, "public", "models", "walker.glb"), draco=True, export_image_format="JPEG", export_image_quality=85,
           export_animation_mode="NLA_TRACKS")
if "rider" in sys.argv:
    studio(os.path.join(SITE, "public", "models", "sky.hdr"))
    rider.check(arm, actions, os.path.join(SITE, "public", "models"), shoot)

if "stills" in sys.argv:
    studio(os.path.join(SITE, "public", "models", "sky.hdr"))
    t = (0, 0, 0.92)
    s.frame_set(first + 8)                   # mid-stride
    shoot("walker_side.png", 90, 3, 7.5, target=t)
    shoot("walker_34.png", 38, 8, 7.5, target=t)
    shoot("walker_front.png", 0, 4, 7.5, target=t)
    shoot("walker_chest.png", 20, 4, 3.0, target=(0, 0, 1.3))
    if "turntable" in sys.argv:
        for i in range(62):                  # two walk cycles in one turn
            s.frame_set(first + i % (last - first))
            shoot(f"walkturn/{i:02d}.png", i * 360 / 62, 8, 7.5, 960, 540, 24, target=t)
