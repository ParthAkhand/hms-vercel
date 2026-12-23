"""The walker's rider clips: getting on the bicycle, pedalling, moving to the motorbike and sitting down into the car.
Poses are in vehicle space (nose +x, z up, metres; the rider's left is +y) and solved with two-bone IK.
Called by walker.py before export; the clips are scrubbed by scroll in src/components/timeline/scene.ts."""
import bpy, math, os
from mathutils import Vector, Matrix, Quaternion

# where the walker stands when the mount starts, from the bicycle's origin (RIDE_FROM in scene.ts)
OFF = Vector((-.6, .38, 0))

def V(*a): return Vector(a)
def smooth(t): t = min(max(t, 0), 1); return t * t * (3 - 2 * t)

# ---------- contact points, from bicycle.py and bike.py ----------
BB, CRANK = V(-.094, 0, .25), V(.168, 0, .041)

def pedal(side, p):
    """Ankle over the pedal at crank turn p; side +1 is left."""
    a = -side * CRANK
    c, s = math.cos(2 * math.pi * p), math.sin(2 * math.pi * p)
    return BB + V(a.x * c + a.z * s, side * .115, a.z * c - a.x * s) + V(-.07, 0, .11)

def pose(hips, lean, lf, rf, lh, rh):
    return dict(hips=V(*hips), lean=V(lean, 0, 0), lf=V(*lf), rf=V(*rf), lh=V(*lh), rh=V(*rh))

GRIP = (.25, .24, 1.09)
def left(p): return p
def right(p): return (p[0], -p[1], p[2])

def cycling(p):
    return pose((-.29, 0, .99), 36, pedal(1, p), pedal(-1, p), GRIP, right(GRIP))

MOTO = pose((-.33, 0, .93), 20, (.12, .235, .34), (.12, -.235, .34), (.19, .30, 1.08), (.19, -.30, 1.08))

# t, pose. Frame 0 is blended from the walk, so the first key only has to be the second stance.
MOUNT = [
    (0.0, pose((-.34, .37, .97), 4, (-.30, .46, .09), (-.34, .28, .09), (.0, .40, .95), (-.2, .15, .95))),
    (.22, pose((-.27, .35, .97), 10, (-.22, .43, .09), (-.30, .27, .09), GRIP, (-.24, .06, .97))),
    (.44, pose((-.24, .25, 1.00), 48, (-.18, .33, .09), (-.82, .14, .88), GRIP, right(GRIP))),
    (.60, pose((-.24, .15, 1.02), 45, (-.18, .30, .09), (-.72, -.22, 1.02), GRIP, right(GRIP))),
    (.78, pose((-.27, .07, 1.00), 38, (-.17, .27, .09), pedal(-1, 0), GRIP, right(GRIP))),
    (1.0, cycling(0)),
]
SHIFT = [
    (0.0, cycling(0)),
    (.22, pose((-.30, 0, 1.22), 30, (-.12, .20, .48), (.05, -.20, .52), (.23, .26, 1.24), (.23, -.26, 1.24))),
    (.50, pose((-.32, 0, 1.40), 24, (-.14, .24, .70), (-.06, -.24, .68), (.20, .30, 1.45), (.20, -.30, 1.45))),
    (.76, pose((-.33, 0, 1.18), 24, (.04, .26, .52), (.04, -.26, .52), (.20, .30, 1.27), (.20, -.30, 1.27))),
    (.92, MOTO),
    (1.0, MOTO),
]
BOARD = [
    (0.0, MOTO),
    (.35, pose((-.25, 0, .84), 8, (.28, .18, .34), (.28, -.18, .34), (.24, .24, 1.02), (.24, -.24, 1.02))),
    (.70, pose((-.15, 0, .58), -8, (.55, .14, .30), (.55, -.14, .30), (.28, .20, .86), (.28, -.20, .86))),
    (1.0, pose((-.15, 0, .50), -8, (.55, .14, .26), (.55, -.14, .26), (.28, .18, .78), (.28, -.18, .78))),
]

def sample(keys, t):
    """Catmull-Rom through the keys, so limbs sweep in curves and do not stop at each one."""
    i = max(j for j in range(len(keys) - 1) if keys[j][0] <= t)
    (t0, a), (t1, b) = keys[i], keys[i + 1]
    u = (t - t0) / (t1 - t0)
    before, after = keys[max(i - 1, 0)][1], keys[min(i + 2, len(keys) - 1)][1]
    out = {}
    for k in a:
        p0, p1, p2, p3 = before[k], a[k], b[k], after[k]
        m1 = Vector() if i == 0 or p1 == p2 else (p2 - p0) * .5 * (t1 - t0) / (t1 - keys[i - 1][0])
        m2 = Vector() if i + 2 > len(keys) - 1 or p1 == p2 else (p3 - p1) * .5 * (t1 - t0) / (keys[i + 2][0] - t0)
        u2, u3 = u * u, u * u * u
        out[k] = p1 * (2*u3 - 3*u2 + 1) + m1 * (u3 - 2*u2 + u) + p2 * (-2*u3 + 3*u2) + m2 * (u3 - u2)
        for axis in (2,):                    # never sink a foot through the road
            if k in ("lf", "rf"): out[k][axis] = max(out[k][axis], .09)
    return out

# ---------- solving ----------
def solve(arm, B, p):
    inv = arm.matrix_world.inverted()
    point = lambda v: inv @ v
    direction = lambda v: (inv.to_3x3() @ v).normalized()
    def update(): bpy.context.view_layer.update()
    def turn(pb, q, to=None):
        """Rotate pb about its head, optionally moving the head to `to` (armature space)."""
        head = pb.head.copy()
        pb.matrix = Matrix.Translation(to if to is not None else head) @ q.to_matrix().to_4x4() @ Matrix.Translation(-head) @ pb.matrix
        update()
    def aim(pb, child, want): turn(pb, (child.head - pb.head).rotation_difference(want - pb.head))
    def limb(a, b, c, target, pole):
        update()
        A, C = a.head.copy(), point(target)
        l1, l2 = (b.head - A).length, (c.head - b.head).length
        u = (C - A).normalized()
        d = min(max((C - A).length, abs(l1 - l2) * 1.01), (l1 + l2) * .999)
        n = direction(pole); n = (n - u * n.dot(u)).normalized()
        x = (l1*l1 - l2*l2 + d*d) / (2 * d)
        aim(a, b, A + u * x + n * math.sqrt(max(l1*l1 - x*x, 0)))
        aim(b, c, A + u * d)

    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    update()
    side_axis = direction(V(0, 1, 0))
    lean = math.radians(p["lean"].x)
    pitch = lambda a: Quaternion(side_axis, a)       # positive tips the top forward
    turn(B["Hips"], pitch(lean * .4), to=point(p["hips"]))
    for n in ("Spine", "Spine1", "Spine2"): turn(B[n], pitch(lean * .2))
    for n in ("Neck", "Head"): turn(B[n], pitch(-lean * .38))     # eyes stay on the road
    for s, side, f, h in ((1, "Left", "lf", "lh"), (-1, "Right", "rf", "rh")):
        limb(B[side + "UpLeg"], B[side + "Leg"], B[side + "Foot"], p[f], V(1, s * .12, .1))
        foot = B[side + "Foot"]
        foot.matrix = Matrix.LocRotScale(foot.head.copy(), foot.bone.matrix_local.to_quaternion(), None)
        update()
        limb(B[side + "Arm"], B[side + "ForeArm"], B[side + "Hand"], p[h], V(-.5, s, -.6))
    down = direction(V(0, 0, -1))                # palms face down in the rest pose: curl the fingers round the grip
    for name, pb in B.items():
        if "Hand" in name and name[-1] in "123" and "Thumb" not in name:
            rest = pb.bone.matrix_local
            axis = rest.to_3x3().inverted() @ (rest.to_3x3() @ V(0, 1, 0)).cross(down)
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = Quaternion(axis.normalized(), math.radians(48))

def read(arm):
    return {pb.name: (pb.matrix_basis.to_translation(), pb.matrix_basis.to_quaternion()) for pb in arm.pose.bones}

def write(arm, state, frame, last):
    for pb in arm.pose.bones:
        loc, q = state[pb.name]
        if pb.name in last: q.make_compatible(last[pb.name])
        last[pb.name] = q.copy()
        pb.rotation_mode = "QUATERNION"
        pb.location, pb.rotation_quaternion, pb.scale = loc, q, (1, 1, 1)
        pb.keyframe_insert("location", frame=frame); pb.keyframe_insert("rotation_quaternion", frame=frame)

def clips(arm):
    """Adds Mount, Pedal, Shift and Board beside Walk, each on its own NLA track so it exports as its own clip."""
    B = {pb.name.split(":")[-1]: pb for pb in arm.pose.bones}
    walk = arm.animation_data.action
    s = bpy.context.scene
    s.frame_set(int(walk.frame_range[0]))
    start = read(arm)
    hips = B["Hips"].name
    # the walk's first frame, moved to where the walker stands
    m = B["Hips"].matrix.copy()
    B["Hips"].matrix = Matrix.Translation(arm.matrix_world.to_3x3().inverted() @ OFF) @ m
    bpy.context.view_layer.update()
    start[hips] = read(arm)[hips]

    def make(name, frames, at):
        action = bpy.data.actions.new(name)
        arm.animation_data.action = action
        states, last = [], {}
        for f in range(frames + 1):          # solve every frame first: keyframes would fight the solver
            arm.animation_data.action = None
            states.append(at(f / frames))
        arm.animation_data.action = action
        for f, state in enumerate(states): write(arm, state, f, last)
        return action

    def solved(keys):
        def at(t):
            solve(arm, B, sample(keys, t)); return read(arm)
        return at

    def mount(t):
        to = solved(MOUNT)(t)
        w = smooth(t / .2)
        if w >= 1: return to
        return {k: (start[k][0].lerp(to[k][0], w), start[k][1].slerp(to[k][1], w)) for k in to}

    def pedalling(t):
        solve(arm, B, cycling(t)); return read(arm)

    made = [walk, make("Mount", 60, mount), make("Pedal", 32, pedalling), make("Shift", 48, solved(SHIFT)), make("Board", 24, solved(BOARD))]
    arm.animation_data.action = None
    for a in made:
        track = arm.animation_data.nla_tracks.new(); track.name = a.name
        track.strips.new(a.name, int(a.frame_range[0]), a)
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    return {a.name: a for a in made}

# ---------- review renders ----------
def check(arm, actions, models, shoot):
    """Frames of each clip with its vehicle, for looking over by eye."""
    for t in arm.animation_data.nla_tracks: t.mute = True
    def vehicle(name):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(models, name + ".glb"))
        return [o for o in bpy.data.objects if o not in before]
    bike, moto = vehicle("bicycle"), vehicle("motorbike")
    def show(objs, on):
        for o in objs: o.hide_render = not on
    s = bpy.context.scene
    for name, frames, on_moto in (("Mount", (0, 12, 26, 36, 47, 60), lambda f: False), ("Pedal", (0, 8, 16, 24), lambda f: False),
                                  ("Shift", (0, 12, 24, 36, 44, 48), lambda f: f > 30), ("Board", (0, 8, 17, 24), lambda f: True)):
        arm.animation_data.action = actions[name]
        for f in frames:
            s.frame_set(f)
            show(bike, not on_moto(f)); show(moto, on_moto(f))
            for az, tag in ((-90, "side"), (-42, "34")):
                shoot(f"rider/{name}_{f:02d}_{tag}.png", az, 8, 7.2, 560, 500, 12, target=(-.1, 0, .9))
