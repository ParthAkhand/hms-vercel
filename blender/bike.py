"""Unbadged classic-style motorbike, traced from reference/motorbike. Nose +x, z up, metres.
Run: blender -b -P blender/bike.py [-- stills]
Writes public/models/motorbike.glb. build() keeps the parts separate for blender/transform.py."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from common import *

SITE = os.path.dirname(ROOT)
S = 720.0                                  # pixels per metre in the 1600 px side view
def P(px, py, y=0.0): return Vector(((px - 828) / S, y, (997 - py) / S))

MATS = {}
def mat(name, rgb, metal=0.0, rough=0.5, coat=0.0, emit=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = 1.5
    MATS[name] = m
    return m

def materials():
    MATS.clear()
    return dict(
        navy=mat("bike_navy", (0.004, 0.012, 0.055), 0.65, 0.25, 1.0),
        chrome=mat("bike_chrome", (0.78, 0.79, 0.8), 1.0, 0.14),
        alu=mat("bike_alu", (0.35, 0.36, 0.37), 1.0, 0.38),
        black=mat("bike_black", (0.008, 0.008, 0.009), 0.3, 0.3, 0.6),
        satin=mat("bike_satin", (0.02, 0.02, 0.022), 0.4, 0.55),
        rubber=mat("bike_rubber", (0.012, 0.012, 0.012), 0.0, 0.85),
        leather=mat("bike_leather", (0.018, 0.015, 0.013), 0.0, 0.65),
        gold=mat("bike_gold", (0.55, 0.36, 0.07), 1.0, 0.3),
        lens=mat("bike_lens", (0.72, 0.74, 0.74), 0.85, 0.08, 1.0, (0.08, 0.075, 0.06)),
        amber=mat("bike_amber", (0.8, 0.25, 0.01), 0.0, 0.15, 1.0),
        red=mat("bike_red", (0.3, 0.004, 0.004), 0.0, 0.12, 1.0, (0.3, 0.0, 0.0)),
    )

def link(name, me, m=None):
    if m: me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return o

def mesh(name, verts, faces, m, sharp=40):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(sharp))
    return link(name, me, m)

def tube(pts, r, m):
    cu = bpy.data.curves.new("t", "CURVE"); cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = r, 3, True
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for p, co in zip(sp.points, pts): p.co = (*co, 1)
    cu.materials.append(m)
    o = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(o)
    return o

def smooth_path(pts, n=8):
    q = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(q) - 2):
        for s in range(n):
            t = s / n
            out.append(0.5 * (2*q[i] + (q[i+1] - q[i-1])*t + (2*q[i-1] - 5*q[i] + 4*q[i+1] - q[i+2])*t*t + (3*q[i] - q[i-1] - 3*q[i+1] + q[i+2])*t*t*t))
    return out + [pts[-1]]

def slab(px, hw, m, bevel=0.02, y=0.0):
    """A side-view outline given thickness, with rounded edges."""
    pts = [P(a, b) for a, b in px]; n = len(pts)
    verts = [(p.x, y + s * hw, p.z) for s in (-1, 1) for p in pts]
    faces = [tuple(range(n)), tuple(range(2*n - 1, n - 1, -1))] + [(i, i + n, (i+1) % n + n, (i+1) % n) for i in range(n)]
    o = mesh("slab", verts, faces, m)
    mod = o.modifiers.new("b", "BEVEL"); mod.width, mod.segments, mod.limit_method = bevel, 4, "ANGLE"
    return o

def revolve(profile, seg, m, at=Vector((0, 0, 0))):
    """profile: (radius, y) pairs spun about an axle along y through `at`."""
    n = len(profile)
    verts = [at + Vector((r * math.cos(a), y, r * math.sin(a))) for a in (2*math.pi*i/seg for i in range(seg)) for r, y in profile]
    faces = [(i*n + j, i*n + j + 1, ((i+1) % seg)*n + j + 1, ((i+1) % seg)*n + j) for i in range(seg) for j in range(n - 1)]
    return mesh("rev", verts, faces, m)

def blob(centre, scale, m, power=1.0):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=1)
    for v in bm.verts: v.co = Vector([math.copysign(abs(c) ** power, c) * s for c, s in zip(v.co, scale)])
    me = bpy.data.meshes.new("blob"); bm.to_mesh(me); bm.free(); me.shade_smooth()
    o = link("blob", me, m); o.location = centre
    return o

def join(objs, name, origin=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = name; o.data.name = name
    if origin is None:
        cs = [v.co for v in o.data.vertices]
        origin = Vector([(min(c[i] for c in cs) + max(c[i] for c in cs)) / 2 for i in range(3)])
    o.data.transform(__import__("mathutils").Matrix.Translation(-origin)); o.location = origin
    return o

def disc(at, r, half, m, seg=32):
    """A chamfered puck with its axis along y."""
    return revolve([(.001, -half), (r * .86, -half), (r, -half * .5), (r, half * .5), (r * .86, half), (.001, half)], seg, m, at)

def spring(a, b, r, m, turns=7, wire=.0045):
    axis = (b - a).normalized(); side = axis.orthogonal().normalized(); other = axis.cross(side)
    n = turns * 14
    return tube([a.lerp(b, t / n) + (side * math.cos(t * .449) + other * math.sin(t * .449)) * r for t in range(n + 1)], wire, m)

WR = 0.312
FRONT, REAR = P(1355, 772), P(300, 772)
FRONT.z = REAR.z = WR

def wheel(M, at, name):
    parts = [
        revolve([(.245, -.045), (.285, -.062), (.305, -.048), (.311, -.028), (.305, -.024), (.305, -.019), (.312, -.015), (.312, -.004), (.306, -.0025),
                 (.306, .0025), (.312, .004), (.312, .015), (.305, .019), (.305, .024), (.311, .028), (.305, .048), (.285, .062), (.245, .045)], 64, M["rubber"], at),
        revolve([(.247, -.04), (.252, -.028), (.232, -.02), (.232, .02), (.252, .028), (.247, .04)], 64, M["chrome"], at),
        revolve([(.001, -.07), (.04, -.068), (.045, -.05), (.03, -.04), (.03, .04), (.045, .05), (.04, .068), (.001, .07)], 24, M["alu"], at),
        revolve([(.085, -.052), (.125, -.052), (.125, -.046), (.085, -.046)], 48, M["alu"], at),
    ]
    for i in range(36):                      # laced spokes, alternating sides
        a = 2 * math.pi * i / 36; side = -1 if i % 2 else 1; b = a + (0.5 if (i // 2) % 2 else -0.5)
        parts.append(tube([at + Vector((.038*math.cos(b), side*.05, .038*math.sin(b))), at + Vector((.236*math.cos(a), side*.008, .236*math.sin(a)))], .0028, M["chrome"]))
    for i in range(18):                      # disc drillings
        a = 2 * math.pi * i / 18
        parts.append(disc(at + Vector((.111*math.cos(a), -.049, .111*math.sin(a))), .006, .0045, M["satin"], 10))
    for i in range(6):                       # disc carrier arms
        a = 2 * math.pi * i / 6
        parts.append(tube([at + Vector((.035*math.cos(a), -.049, .035*math.sin(a))), at + Vector((.09*math.cos(a + .35), -.049, .09*math.sin(a + .35)))], .0045, M["satin"]))
    parts.append(tube([at + Vector((0, -.012, -.236)), at + Vector((0, -.03, -.205))], .005, M["black"]))
    return join(parts, name, at.copy())

def fender(M, px, hw):
    path = smooth_path([P(a, b) for a, b in px])
    cross = [(-1.0, -.05), (-.8, -.014), (-.4, .004), (0, .01), (.4, .004), (.8, -.014), (1.0, -.05)]
    mid = P(1355, 772) if px[0][0] > 800 else P(300, 772)
    verts, n = [], len(cross)
    for p in path:
        out = Vector((p.x - mid.x, 0, p.z - mid.z)).normalized()
        verts += [p + out * dz + Vector((0, u * hw, 0)) for u, dz in cross]
    faces = [(i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j) for i in range(len(path) - 1) for j in range(n - 1)]
    o = mesh("fender", verts, faces, M["navy"], 60)
    mod = o.modifiers.new("s", "SOLIDIFY"); mod.thickness = 0.008
    edges = [tube([v for i, v in enumerate(verts) if i % n == k], .006, M["chrome"]) for k in (0, n - 1)]
    return [o] + edges

def tank(M):
    top = [(730, 436), (752, 400), (800, 368), (860, 335), (940, 310), (1010, 312), (1055, 340), (1076, 378)]
    bot = [(730, 442), (780, 462), (860, 470), (960, 470), (1030, 462), (1060, 440), (1072, 405), (1076, 382)]
    wid = [(730, .015), (770, .075), (850, .13), (940, .168), (1010, .155), (1055, .10), (1076, .02)]
    def at(k, px):
        if px <= k[0][0]: return k[0][1]
        for (a, va), (b, vb) in zip(k, k[1:]):
            if px <= b: return va + (vb - va) * (px - a) / (b - a)
        return k[-1][1]
    verts, seg, xs = [], 40, [730 + (1076 - 730) * i / 40 for i in range(41)]
    for px in xs:
        t, b, w = P(px, at(top, px)).z, P(px, at(bot, px)).z, at(wid, px)
        for i in range(seg):
            a = 2 * math.pi * i / seg; c, s = math.cos(a), math.sin(a)
            verts.append((P(px, 0).x, w * math.copysign(abs(c) ** 0.8, c), (t + b) / 2 + (t - b) / 2 * math.copysign(abs(s) ** 0.85, s)))
    faces = [(i*seg + j, i*seg + (j+1) % seg, (i+1)*seg + (j+1) % seg, (i+1)*seg + j) for i in range(40) for j in range(seg)]
    faces += [tuple(range(seg - 1, -1, -1)), tuple(range(40*seg, 41*seg))]
    body = mesh("tankshell", verts, faces, M["navy"], 60)
    bm = bmesh.new(); bm.from_mesh(body.data); tree = BVHTree.FromBMesh(bm); bm.free()
    parts = [body, revolve([(.001, 0), (.035, 0), (.04, -.012)], 24, M["chrome"])]
    parts[-1].rotation_euler = (math.radians(90), 0, 0); parts[-1].location = P(930, 308)
    for s in (1, -1):                        # gold pinstripe and the HMS shield
        def onto(px, py, off):
            p = P(px, py)
            hit, nrm, _, _ = tree.ray_cast(Vector((p.x, s * 1.0, p.z)), Vector((0, -s, 0)))
            if hit is None: hit, nrm, _, _ = tree.find_nearest(Vector((p.x, s * .2, p.z)))
            if nrm.y * s < 0: nrm = -nrm
            return hit + nrm * off
        stripe = smooth_path([Vector((a, b, 0)) for a, b in ((775, 432), (850, 424), (950, 440), (1040, 420))])
        parts.append(tube([onto(v.x, v.y, .002) for v in stripe], .0032, M["gold"]))
        parts.append(tube([onto(v.x, v.y + 7, .0018) for v in stripe], .0014, M["gold"]))
        parts += shield(M, onto, s)
    return parts

def shield(M, onto, s, width=0.085, centre=(940, 385), svg="icon-dark.svg"):
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=os.path.join(SITE, "public", "brand", svg))
    new = [o for o in bpy.data.objects if o not in before]
    dg = bpy.context.evaluated_depsgraph_get()
    flat = []
    for o in new:
        if not o.data.materials: continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.calc_loop_triangles()
        # the SVG importer's shader is lost on glTF export, so give the colour a standard material
        rgb = tuple(o.data.materials[0].diffuse_color)[:3]
        flat.append(([o.matrix_world @ v.co for v in me.vertices], [tuple(t.vertices) for t in me.loop_triangles], mat(f"logo_{rgb}", rgb, 0.0, 0.4)))
    for o in new: bpy.data.objects.remove(o)
    xs = [v.x for vs, _, _ in flat for v in vs]; ys = [v.y for vs, _, _ in flat for v in vs]
    k = width / (max(xs) - min(xs)); mx, my = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    out = []
    for i, (vs, ts, m) in enumerate(flat):
        bm = bmesh.new()
        bv = [bm.verts.new((v.x, v.y, 0)) for v in vs]
        for t in ts:
            try: bm.faces.new([bv[j] for j in t])
            except ValueError: pass
        for _ in range(3):
            bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() * k > 0.02], cuts=1)
            bmesh.ops.triangulate(bm, faces=bm.faces)
        for v in bm.verts:                   # s flips it so it reads correctly from either side
            v.co = onto(centre[0] - s * (v.co.x - mx) * k * S, centre[1] - (v.co.y - my) * k * S, .0025 + i * .00018)
        me = bpy.data.meshes.new("shield"); bm.to_mesh(me); bm.free()
        out.append(link("shield", me, m))
    return out

def build():
    """Returns {name: object}; every object's origin is at its own centre (wheels: the axle)."""
    M = materials()
    parts = {"wheel_0": wheel(M, FRONT, "wheel_0"), "wheel_1": wheel(M, REAR, "wheel_1")}

    forks = []
    for y in (-.095, .095):
        forks += [tube([P(1355, 772, y), P(1255, 560, y)], .023, M["alu"]), tube([P(1262, 575, y), P(1140, 310, y)], .033, M["black"]),
                  tube([P(1140, 310, y), P(1098, 245, y)], .02, M["chrome"])]
    forks += [tube([P(1150, 330, -.12), P(1150, 330, .12)], .022, M["black"]), tube([P(1355, 772, -.12), P(1355, 772, .12)], .016, M["chrome"])]
    forks += [slab([(1282, 728), (1318, 712), (1345, 762), (1310, 786)], .022, M["satin"], .012, -.078),
              disc(P(1308, 748, -.102), .009, .006, M["chrome"], 12), disc(P(1322, 770, -.102), .009, .006, M["chrome"], 12),
              tube(smooth_path([P(1140, 300, -.12), P(1215, 440, -.135), P(1270, 620, -.125), P(1298, 730, -.085)]), .006, M["satin"]),
              disc(P(1355, 772, -.128), .022, .008, M["chrome"]), disc(P(1355, 772, .128), .022, .008, M["chrome"])]
    parts["forks"] = join(forks, "forks")

    lamp = [blob(P(1175, 310), (.085, .105, .105), M["navy"]), revolve([(.001, 0), (.078, 0), (.09, -.008), (.102, -.02)], 40, M["chrome"])]
    lamp[-1].rotation_euler = (0, 0, math.radians(-90)); lamp[-1].location = P(1250, 312)
    lamp.append(blob(P(1242, 312), (.022, .078, .078), M["lens"]))
    for y in (-.13, .13):
        lamp += [blob(P(1180, 408, y), (.042, .028, .028), M["amber"]), tube([P(1175, 408, y * .5), P(1180, 408, y)], .008, M["chrome"])]
    parts["headlamp"] = join(lamp, "headlamp")

    bars = []
    for s in (-1, 1):
        path = smooth_path([P(1100, 250), P(1085, 235, s*.09), P(1035, 240, s*.2), P(990, 242, s*.3)])
        bars += [tube(path, .012, M["chrome"]), tube([P(1015, 240, s*.25), P(945, 240, s*.36)], .02, M["rubber"]),
                 tube([P(1050, 238, s*.2), P(1000, 150, s*.3), P(975, 100, s*.34)], .006, M["chrome"]),
                 blob(P(975, 95, s*.35), (.016, .052, .052), M["chrome"])]
    bars.append(blob(P(1075, 225), (.045, .05, .03), M["black"], 0.6))
    for s in (-1, 1):                        # levers and their cables
        bars += [tube([P(1022, 238, s*.24), P(1038, 244, s*.25)], .016, M["black"]),
                 tube(smooth_path([P(1038, 244, s*.25), P(1052, 258, s*.31), P(1012, 264, s*.37)]), .0055, M["chrome"]),
                 tube(smooth_path([P(1040, 246, s*.24), P(1140, 235, s*.13), P(1150, 340, s*.07), P(1115, 420, s*.035)]), .004, M["satin"])]
    face = mat("bike_dial", (0.75, 0.74, 0.68), 0.0, 0.3, 1.0)
    for r, h, m, dz in ((.036, .012, M["chrome"], 0), (.029, .004, face, .012)):
        d = disc(Vector((0, 0, 0)), r, h, m); d.rotation_euler = (math.radians(90), 0, 0); d.location = P(1085, 207) + Vector((0, 0, dz))
        bars.append(d)
    bars.append(tube([P(1085, 196), P(1072, 199, .016)], .0022, M["red"]))
    parts["bars"] = join(bars, "bars")

    parts["tank"] = join(tank(M), "tank")

    seat = slab([(462, 420), (492, 402), (560, 416), (640, 432), (718, 420), (724, 448), (680, 470), (600, 497), (520, 482), (470, 440)], .12, M["leather"], .05)
    springs = [spring(P(505, 472, y), P(505, 510, y), .022, M["chrome"], 4) for y in (-.075, .075)]
    loop = [P(a, b) for a, b in ((478, 428), (500, 412), (560, 424), (640, 440), (712, 429))]
    piping = [tube(smooth_path([p + Vector((0, s * .122, 0)) for p in loop]), .0035, M["satin"]) for s in (-1, 1)]
    parts["seat"] = join([seat, *springs, *piping, tube([P(470, 450, -.11), P(600, 500, -.11), P(718, 450, -.11)], .008, M["black"]),
                          tube([P(470, 450, .11), P(600, 500, .11), P(718, 450, .11)], .008, M["black"])], "seat")

    engine = [slab([(690, 700), (750, 650), (870, 645), (960, 690), (985, 750), (930, 820), (770, 825), (700, 780)], .11, M["alu"], .045),
              slab([(735, 535), (822, 518), (828, 650), (742, 658)], .085, M["black"], .035),
              disc(P(782, 590, -.09), .042, .008, M["chrome"]), disc(P(782, 590, .09), .042, .008, M["chrome"])]
    for s_ in (-1, 1):                       # domed covers with their screws, both sides
        engine.append(revolve([(.001, s_*.146), (.026, s_*.144), (.03, s_*.138), (.058, s_*.134), (.078, s_*.128), (.092, s_*.11)], 40, M["chrome"], P(815, 745)))
        engine.append(revolve([(.001, s_*.132), (.042, s_*.129), (.052, s_*.11)], 32, M["chrome"], P(912, 748)))
        engine += [disc(P(815, 745, s_*.131) + Vector((.07*math.cos(a), 0, .07*math.sin(a))), .0065, .005, M["satin"], 10)
                   for a in (math.pi/3*i + .3 for i in range(6))]
        engine += [disc(P(px, py, s_*.112), .007, .005, M["chrome"], 10) for px, py in ((712, 712), (762, 668), (950, 712), (945, 795), (765, 808))]
    engine += [tube([P(868, 668, -.122), P(893, 505, -.118)], .011, M["chrome"]), tube([P(900, 668, -.122), P(922, 508, -.118)], .011, M["chrome"]),
               blob(P(922, 482), (.075, .085, .032), M["chrome"], 0.7),
               blob(P(848, 588, -.092), (.038, .032, .042), M["alu"], 0.7), tube([P(825, 590, -.09), P(895, 572, -.07)], .018, M["satin"]),
               tube([P(955, 540, -.105), P(968, 535, -.14)], .012, M["chrome"]),
               tube(smooth_path([P(968, 535, -.14), P(1000, 500, -.11), P(985, 455, -.06), P(930, 448, -.02)]), .0065, M["black"]),
               disc(P(975, 590, -.095), .036, .012, M["alu"])]
    for i in range(11):                      # cylinder cooling fins
        px, py = 905 + i * 2.2, 640 - i * 13.5
        w = 80 - i * .8
        engine.append(slab([(px - w, py - 6), (px + w, py + 14), (px + w, py + 20), (px - w, py)], .115 - i * .002, M["alu"], .003))
    engine.append(slab([(850, 478), (960, 500), (955, 530), (850, 510)], .09, M["chrome"], .025))
    parts["engine"] = join(engine, "engine")

    pipe = smooth_path([P(975, 590, -.09), P(1060, 620, -.14), P(1085, 690, -.155), P(1040, 800, -.16), P(960, 865, -.16),
                        P(830, 868, -.16), P(650, 848, -.165), P(500, 800, -.17)])
    exhaust = [tube(pipe, .025, M["chrome"]), tube([P(500, 800, -.17), P(440, 795, -.175)], .038, M["chrome"]),
               tube([P(440, 795, -.175), P(120, 770, -.185)], .052, M["chrome"]), tube([P(120, 770, -.185), P(92, 768, -.186)], .044, M["satin"]),
               slab([(715, 855), (915, 850), (918, 878), (718, 878)], .012, M["chrome"], .006, -.19)]
    for px, py, y, r in ((410, 793, -.176, .057), (165, 773, -.184, .057)):
        exhaust.append(tube([P(px, py, y), P(px - 14, py - 1, y)], r, M["chrome"]))
    parts["exhaust"] = join(exhaust, "exhaust")

    frame = []
    for y in (-.07, .07):
        frame += [tube([P(1105, 300, 0), P(1000, 480, y), P(700, 500, y), P(330, 505, y * 1.6)], .017, M["black"]),
                  tube([P(1100, 330, 0), P(1040, 620, y), P(1000, 830, y), P(720, 840, y), P(600, 720, y), P(690, 505, y)], .019, M["black"]),
                  tube([P(600, 720, y * 1.3), P(300, 772, y * 1.5)], .02, M["black"]),
                  tube([P(720, 840, y), P(640, 960, y * 2.6)], .014, M["black"]),
                  tube([P(960, 850, 0), P(960, 850, y * 3)], .01, M["satin"])]
    frame += [tube([P(958, 822, -.26), P(958, 822, .26)], .009, M["chrome"]),
              tube([P(958, 822, -.2), P(958, 822, -.27)], .019, M["rubber"]), tube([P(958, 822, .2), P(958, 822, .27)], .019, M["rubber"]),
              tube([P(950, 830, -.215), P(1050, 815, -.215)], .009, M["chrome"]), disc(P(1055, 814, -.215), .02, .012, M["rubber"]),
              tube([P(812, 790, .15), P(900, 806, .17)], .009, M["chrome"]), tube([P(900, 806, .15), P(900, 806, .215)], .014, M["rubber"]),
              disc(P(300, 772, .082), .078, .005, M["alu"]),
              slab([(246, 752), (256, 712), (292, 690), (350, 692), (715, 726), (738, 744), (718, 758), (360, 740), (318, 738), (290, 748)], .018, M["navy"], .014, .112),
              tube([P(300, 706, .133), P(700, 737, .133)], .0028, M["gold"]),
              tube([P(292, 842, .082), P(520, 815, .09), P(765, 782, .1)], .006, M["satin"])]
    parts["frame"] = join(frame, "frame")

    shocks = []
    for y in (-.12, .12):
        a, b = P(340, 725, y), P(440, 540, y)
        shocks += [tube([a, a.lerp(b, .5)], .02, M["black"]), tube([a.lerp(b, .5), b], .013, M["chrome"]), tube([b, P(452, 518, y)], .022, M["black"])]
        axis = (b - a).normalized(); side = axis.orthogonal().normalized(); other = axis.cross(side)
        coil = [a.lerp(b, .15 + .75 * t / 140) + (side * math.cos(t * .45) + other * math.sin(t * .45)) * .03 for t in range(141)]
        shocks.append(tube(coil, .0055, M["chrome"]))
    parts["shocks"] = join(shocks, "shocks")

    box = []
    for s in (-1, 1):
        outline = [(505, 590), (560, 550), (690, 535), (712, 550), (665, 690), (600, 690), (520, 625)]
        box.append(slab(outline, .022, M["navy"], .018, s * .125))
        loop = [P(a, b, s * .149) for a, b in outline]
        box.append(tube(loop + loop[:1], .003, M["gold"]))
    parts["sidebox"] = join(box, "sidebox")

    front = fender(M, [(1118, 800), (1135, 690), (1190, 605), (1285, 545), (1385, 535), (1492, 578)], .085)
    for y in (-.088, .088):
        front.append(tube([P(1335, 735, y * 1.15), P(1460, 578, y)], .006, M["chrome"]))
    parts["fender_f"] = join(front, "fender_f")
    rear = fender(M, [(62, 615), (120, 532), (200, 478), (300, 453), (400, 465), (475, 515)], .105)
    rail = smooth_path([P(440, 505, -.118), P(330, 428, -.118), P(190, 438, -.112), P(105, 490, -.075), P(92, 500, 0),
                        P(105, 490, .075), P(190, 438, .112), P(330, 428, .118), P(440, 505, .118)])
    rear.append(tube(rail, .009, M["chrome"]))
    rear += [tube([P(205, 438, y), P(212, 482, y * .8)], .007, M["chrome"]) for y in (-.11, .11)]
    parts["fender_r"] = join(rear, "fender_r")

    tail = [blob(P(60, 540), (.04, .045, .032), M["red"], 0.7), slab([(50, 520), (150, 490), (160, 515), (70, 555)], .05, M["black"], .012),
            slab([(20, 600), (45, 590), (75, 665), (50, 675)], .085, M["satin"], .006)]
    for y in (-.13, .13):
        tail += [blob(P(48, 578, y), (.035, .026, .026), M["amber"]), tube([P(48, 578, 0), P(48, 578, y)], .007, M["chrome"])]
    parts["tail"] = join(tail, "tail")
    return parts

if __name__ == "__main__":
    reset()
    parts = build()
    body = join([o for n, o in parts.items() if not n.startswith("wheel_")], "body", Vector((0, 0, 0)))
    print("TRIS", tris())
    export_glb(os.path.join(SITE, "public", "models", "motorbike.glb"), draco=True)
    if "stills" in sys.argv:
        studio(os.path.join(SITE, "public", "models", "sky.hdr"))
        shoot("bike_side.png", -90, 4, 5.5, target=(0, 0, .55))
        shoot("bike_34.png", -50, 14, 5.5, target=(0, 0, .55))
        shoot("bike_left.png", 90, 8, 5.5, target=(0, 0, .55))
