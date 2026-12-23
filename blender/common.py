"""Shared setup for HMS vehicle scripts. Run: blender -b -P blender/<script>.py
Budgets per vehicle: ~60k tris, 2K textures, <2 MB GLB. Part names: body, wheel_*, rotor_*."""
import bpy, os
ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "out")
BUDGET = {"tris": 60000, "tex": 2048, "glb_mb": 2}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def tris():
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in bpy.context.scene.objects:
        if o.type == "MESH":
            m = o.evaluated_get(dg).to_mesh()
            m.calc_loop_triangles(); n += len(m.loop_triangles)
    return n

def render(path, w=1280, h=720, samples=32):
    s = bpy.context.scene
    s.render.engine = "BLENDER_EEVEE"
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = path
    s.eevee.taa_render_samples = samples
    bpy.ops.render.render(write_still=True)

def export_glb(path, draco=False, **options):
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True,
                              export_draco_mesh_compression_enable=draco, export_draco_mesh_compression_level=6, **options)
    mb = os.path.getsize(path) / 1e6
    print(f"GLB {path} {mb:.2f} MB (budget {BUDGET['glb_mb']})")

def studio(hdr):
    """Dark studio: HDRI, floor and soft lights, for review renders only."""
    from mathutils import Vector
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
    nt = sc.world.node_tree
    env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(hdr)
    nt.links.new(env.outputs["Color"], nt.nodes["Background"].inputs["Color"])
    nt.nodes["Background"].inputs["Strength"].default_value = 0.45
    floor = bpy.data.meshes.new("floor")
    floor.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)])
    fm = bpy.data.materials.new("floor"); fm.use_nodes = True
    b = fm.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.03, 0.035, 0.035, 1); b.inputs["Roughness"].default_value = 0.35
    floor.materials.append(fm)
    sc.collection.objects.link(bpy.data.objects.new("floor", floor))
    for loc, e, size in (((3, -4, 4), 260, 3), ((-4, 3, 3.5), 140, 4), ((0, 0, 4.5), 120, 6), ((5, 2, 1.5), 60, 2)):
        l = bpy.data.lights.new("a", "AREA"); l.energy, l.size = e, size
        o = bpy.data.objects.new("a", l); o.location = loc; sc.collection.objects.link(o)
        o.rotation_euler = (Vector((0, 0, 0.6)) - o.location).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.cameras.new("c"); cam.lens = 70
    co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co

def shoot(name, az, el, dist, w=1600, h=900, samples=32, target=(0, 0, 0.65)):
    import math
    from mathutils import Vector
    co = bpy.context.scene.camera; t = Vector(target)
    a, e = math.radians(az), math.radians(el)
    co.location = t + Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * dist
    co.rotation_euler = (t - co.location).to_track_quat("-Z", "Y").to_euler()
    render(os.path.join(OUT, name), w, h, samples)
