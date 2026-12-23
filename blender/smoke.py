import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from common import *
reset()
bpy.ops.mesh.primitive_cube_add(); bpy.context.object.name = "body"
bpy.ops.object.light_add(type="SUN", location=(3, -3, 5))
bpy.ops.object.camera_add(location=(4, -4, 3), rotation=(1.1, 0, 0.8)); bpy.context.scene.camera = bpy.context.object
render(os.path.join(OUT, "smoke.png"), 640, 360, 8)
export_glb(os.path.join(OUT, "smoke.glb"))
print("TRIS", tris(), "BLENDER", bpy.app.version_string)
