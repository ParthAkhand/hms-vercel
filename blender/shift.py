"""Timing, parts and export shared by the transformations (transform.py, transforms.py).
The choreography is the CTO-approved one in timeline-realism.md."""
import bpy, bmesh, math, os
from mathutils import Vector

FRAMES, SWAP = 96, .66
tracks = []                       # (object, f(t) -> (location, euler, scale))

clamp = lambda v: min(max(v, 0.0), 1.0)
def span(t, a, b): return clamp((t - a) / (b - a))
def ease(u): return u * u * u * (u * (u * 6 - 15) + 10)
def snap(u): return 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2     # arrives a touch past, then locks
def rad(deg): return Vector([math.radians(d) for d in deg])
def hop(t, s=1):                  # the whole machine leaves the ground, then drops onto its springs
    return Vector((0, 0, (.22 * math.sin(math.pi * span(t, .08, .9)) ** 2 - .035 * math.sin(math.pi * span(t, .9, 1))) * s))

def rod(r, m):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=r, radius2=r, depth=1)
    me = bpy.data.meshes.new("rod"); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new("rod", me); bpy.context.collection.objects.link(o)
    return o

def twin(o, name):
    c = o.copy(); c.name = name; bpy.context.collection.objects.link(c)
    return c

def folding(o, burst, tilt, goal, turn, gone, stretch=(1, 1, 1), s=1):
    """An old part: burst open, fold into the chassis, then shrink away once the panels cover it."""
    home = o.location.copy()
    def f(t):
        u, v = ease(span(t, .04, .22)), ease(span(t, .24, gone))
        loc = (home + Vector(burst) * u).lerp(Vector(goal), v)
        rot = (rad(tilt) * u).lerp(rad(turn), v)
        k = 1 - ease(span(t, gone, gone + .14))
        sc = Vector((1, 1, 1)).lerp(Vector(stretch), v) * k
        return loc + hop(t, s), rot, sc
    tracks.append((o, f))

def bake(path):
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end, sc.render.fps = 0, FRAMES, 24
    for o, _ in tracks: o.rotation_mode = "XYZ"
    for f in range(FRAMES + 1):
        for o, pose in tracks:
            o.location, o.rotation_euler, o.scale = pose(f / FRAMES)
            for p in ("location", "rotation_euler", "scale"): o.keyframe_insert(p, frame=f)
    for o in list(sc.collection.all_objects):          # importer leftovers
        if o.type == "EMPTY" and not o.children: bpy.data.objects.remove(o)
    sc.frame_set(0)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_animation_mode="SCENE",
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
    print(f"GLB {path} {os.path.getsize(path) / 1e6:.2f} MB, {len(tracks)} moving parts")
