"""Unbadged hardtail mountain bike, traced from a side view in reference/bicycle. Nose +x, z up, metres.
Run: blender -b -P blender/bicycle.py [-- stills turntable]
Writes public/models/bicycle.glb: body, wheel_0/1, crank (pedal_0/1 are its children and are kept level)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, math
from mathutils import Vector
from common import *
from bike import mat, mesh, tube, smooth_path, revolve, disc, join, shield, S as LOGO_S

SITE = os.path.dirname(ROOT)
S = 820.0                                  # pixels per metre in the 1600 px side view (nose right)
def P(px, py, y=0.0): return Vector(((px - 797) / S, y, (1245 - py) / S))
TAU = 2 * math.pi
def ring(at, r, a, y=0.0): return at + Vector((r * math.cos(a), y, r * math.sin(a)))

WR = 0.35
REAR, FRONT, BB = P(355, 960), P(1235, 955), P(720, 1040)
REAR.z = FRONT.z = WR
DRIVE = -0.048                             # chain line, on the right (-y)

def materials():
    return dict(
        navy=mat("mtb_navy", (0.004, 0.012, 0.055), 0.65, 0.25, 1.0),      # the car's navy
        gold=mat("mtb_gold", (0.58, 0.38, 0.07), 1.0, 0.3),                # brand #C9A54A
        chrome=mat("mtb_chrome", (0.78, 0.79, 0.8), 1.0, 0.14),
        alu=mat("mtb_alu", (0.35, 0.36, 0.37), 1.0, 0.38),
        black=mat("mtb_black", (0.008, 0.008, 0.009), 0.3, 0.3, 0.6),
        satin=mat("mtb_satin", (0.02, 0.02, 0.022), 0.4, 0.55),
        rubber=mat("mtb_rubber", (0.012, 0.012, 0.012), 0.0, 0.85),
        amber=mat("mtb_amber", (0.8, 0.25, 0.01), 0.0, 0.15, 1.0),
    )

def toothed(at, inner, outer, teeth, half, m):
    """A toothed ring in the x-z plane."""
    n = teeth * 4
    tip = [outer, outer, outer - .006, outer - .006]
    verts = [ring(at, r, TAU * i / n, y) for i in range(n) for r, y in ((inner, -half), (tip[i % 4], -half), (tip[i % 4], half), (inner, half))]
    faces = [(i*4 + j, i*4 + (j+1) % 4, ((i+1) % n)*4 + (j+1) % 4, ((i+1) % n)*4 + j) for i in range(n) for j in range(4)]
    return mesh("cog", verts, faces, m, 30)

def wheel(M, at, name):
    parts = [
        revolve([(.296, -.018), (.312, -.028), (.328, -.029), (.340, -.022), (.345, -.010), (.346, 0), (.345, .010), (.340, .022), (.328, .029), (.312, .028), (.296, .018)], 72, M["rubber"], at),
        revolve([(.272, -.012), (.298, -.019), (.300, -.012), (.288, 0), (.300, .012), (.298, .019), (.272, .012), (.266, 0), (.272, -.012)], 72, M["black"], at),
        revolve([(.001, -.052), (.014, -.05), (.018, -.036), (.032, -.032), (.016, -.02), (.016, .02), (.032, .032), (.018, .036), (.014, .05), (.001, .052)], 24, M["alu"], at),
    ]
    for i in range(32):                      # laced spokes, alternating sides
        a = TAU * i / 32; side = -1 if i % 2 else 1; b = a + (0.55 if (i // 2) % 2 else -0.55)
        parts.append(tube([ring(at, .03, b, side * .032), ring(at, .27, a, side * .004)], .0012, M["alu"]))
    for i in range(56):                      # knobs: a centre row and two shoulder rows
        a = TAU * i / 56
        for y, r, off in ((0, .3455, 0), (-.022, .3395, .5), (.022, .3395, .5)):
            b = a + off * TAU / 56
            parts.append(tube([ring(at, r, b - .016, y), ring(at, r, b + .016, y)], .0046, M["rubber"]))
    parts.append(revolve([(.052, .036), (.082, .036), (.082, .039), (.052, .039)], 48, M["alu"], at))   # brake rotor
    for i in range(6):
        a = TAU * i / 6
        parts.append(tube([ring(at, .02, a, .0375), ring(at, .054, a + .5, .0375)], .0035, M["satin"]))
    for i in range(2):                       # amber spoke reflectors, on both faces
        a = math.pi / 2 + math.pi * i
        parts.append(tube([ring(at, .2, a - .16), ring(at, .2, a + .16)], .009, M["amber"]))
    return join(parts, name, at.copy())

def saddle(M):
    cs = [(455, 535, 522, 556), (490, 522, 510, 560), (540, 524, 508, 562), (590, 521, 506, 548), (640, 515, 503, 533), (668, 516, 508, 526)]
    wid = [.035, .075, .068, .034, .022, .008]
    seg, verts = 20, []
    for (px, _, top, bot), w in zip(cs, wid):
        t, b = P(px, top).z, P(px, bot).z
        for i in range(seg):
            a = TAU * i / seg; c, s = math.cos(a), math.sin(a)
            verts.append((P(px, 0).x, w * math.copysign(abs(c) ** .7, c), (t + b) / 2 + (t - b) / 2 * math.copysign(abs(s) ** (.6 if s > 0 else 1), s)))
    faces = [(i*seg + j, i*seg + (j+1) % seg, (i+1)*seg + (j+1) % seg, (i+1)*seg + j) for i in range(len(cs) - 1) for j in range(seg)]
    faces += [tuple(range(seg - 1, -1, -1)), tuple(range((len(cs) - 1) * seg, len(cs) * seg))]
    return mesh("saddleshell", verts, faces, M["satin"], 60)

def frame(M):
    head_lo, head_hi = P(1074, 612), P(1018, 505)
    seat_top = P(598, 645)
    parts = [tube([head_lo, head_hi], .029, M["navy"]),
             tube([P(1040, 545), P(612, 672)], .019, M["navy"]),                                  # top tube
             tube([P(1062, 590), BB], .033, M["navy"]),                                           # down tube
             tube([BB, seat_top], .021, M["navy"]),                                               # seat tube
             tube([BB + Vector((0, -.04, 0)), BB + Vector((0, .04, 0))], .026, M["navy"]),        # bottom bracket shell
             tube([seat_top, P(602, 655)], .025, M["satin"]),                                     # seat clamp
             tube([P(606, 668), P(566, 548)], .0145, M["black"]),                                 # seat post
             saddle(M)]
    for s in (-1, 1):
        parts += [tube([BB + Vector((0, s * .03, 0)), REAR + Vector((0, s * .06, 0))], .012, M["navy"]),     # chain stay
                  tube([P(618, 690, s * .015), REAR + Vector((0, s * .06, 0))], .0095, M["navy"]),           # seat stay
                  disc(REAR + Vector((0, s * .062, 0)), .02, .007, M["satin"], 16),
                  tube([P(555, 552, s * .02), P(590, 552, s * .02)], .004, M["chrome"])]                    # saddle rails
    for a, b in ((head_hi, P(1022, 512)), (head_lo, P(1070, 604))):                               # headset rings
        parts.append(tube([a, b], .033, M["satin"]))

    # HMS logo wrapped round both sides of the down tube
    a, b = BB, P(1062, 590)
    d = (b - a).normalized(); up = Vector((-d.z, 0, d.x)); mid = a.lerp(b, .56)
    for s in (1, -1):
        def onto(px, py, off, s=s):
            th = -py / LOGO_S / .033
            return mid + d * (px / LOGO_S) + up * ((.033 + off) * math.sin(th)) + Vector((0, s * (.033 + off) * math.cos(th), 0))
        parts += shield(M, onto, s, width=.27, centre=(0, 0), svg="logo-horizontal-dark.svg")
        ring_ = [(t, .0335) for t in (.08, .115)]                                                 # gold bands either end
        parts += [tube([a.lerp(b, t - .006), a.lerp(b, t + .006)], r, M["gold"]) for t, r in ring_ if s > 0]
    return parts

def fork(M):
    crown, axle = P(1086, 630), FRONT
    parts = [tube([crown + Vector((0, -.07, 0)), crown + Vector((0, .07, 0))], .022, M["black"]),
             tube([P(1070, 604), crown], .02, M["black"])]
    for s in (-1, 1):
        top, end = crown + Vector((0, s * .062, 0)), axle + Vector((0, s * .062, 0))
        parts += [tube([top, top.lerp(end, .45)], .0165, M["chrome"]), tube([top.lerp(end, .4), end], .024, M["black"]),
                  tube([top.lerp(end, .39), top.lerp(end, .43)], .027, M["satin"]),
                  tube([top.lerp(end, .62), top.lerp(end, .7)], .0248, M["gold"]),
                  disc(end + Vector((0, s * .014, 0)), .016, .008, M["chrome"], 16)]
    arch = P(1125, 718)
    parts.append(tube([arch + Vector((0, -.062, 0)), arch + Vector((.025, 0, .012)), arch + Vector((0, .062, 0))], .009, M["black"]))
    parts.append(tube([P(1180, 900, .055), P(1200, 925, .05)], .016, M["satin"]))                 # caliper
    return parts

def cockpit(M):
    clamp = P(1032, 420)
    parts = [tube([P(1018, 505), P(1000, 438)], .017, M["black"]),                                # steerer and spacers
             tube([P(1001, 442), clamp], .019, M["black"]), tube([clamp + Vector((0, -.035, 0)), clamp + Vector((0, .035, 0))], .022, M["black"])]
    for s in (-1, 1):
        path = smooth_path([clamp, clamp + Vector((.004, s * .09, .008)), clamp + Vector((.022, s * .19, .048)), clamp + Vector((.018, s * .34, .052))])
        end = clamp + Vector((.018, s * .34, .052)); grip = clamp + Vector((.019, s * .235, .05))
        perch = clamp + Vector((.021, s * .2, .047))
        lever = smooth_path([perch, perch + Vector((.055, s * .015, -.008)), perch + Vector((.065, s * .07, -.022)), perch + Vector((.05, s * .115, -.03))])
        parts += [tube(path, .011, M["black"]), tube([grip, end], .0165, M["rubber"]), tube([end, end + Vector((0, s * .008, 0))], .018, M["chrome"]),
                  disc(perch, .019, .014, M["satin"], 16), tube(lever, .0055, M["black"])]
    for pts in ([(.02, -.18, .04), (.13, -.09, .02), (.12, -.02, -.09), (.04, -.03, -.19)],
                [(.02, .18, .04), (.15, .1, .02), (.15, .05, -.14), (.1, .05, -.3)]):             # cables to head tube and fork
        parts.append(tube(smooth_path([clamp + Vector(p) for p in pts]), .0028, M["satin"]))
    parts.append(tube(smooth_path([P(1118, 670, .05), P(1110, 760, .08), P(1150, 840, .085), P(1190, 905, .058)]), .0028, M["satin"]))
    return parts

def drivetrain(M):
    """Everything on the chain side that does not turn with the crank."""
    y = Vector((0, DRIVE, 0))
    parts = [toothed(REAR + y, .018, r, t, .0022, M["satin"]) for r, t in ((.066, 32),)]
    for i, (r, t) in enumerate(((.055, 26), (.045, 22), (.036, 18))):
        parts.append(toothed(REAR + y * (1 + .1 * (i + 1)), .018, r, t, .0022, M["alu"]))
    hanger = REAR + Vector((.008, DRIVE - .006, -.055))
    jockey = [hanger + Vector((.004, 0, -.008)), hanger + Vector((.026, 0, -.082))]
    parts += [tube([REAR + Vector((0, -.062, 0)), hanger], .009, M["black"])]
    for p in jockey:
        parts += [toothed(p, .006, .022, 11, .003, M["satin"]), disc(p, .007, .007, M["chrome"], 12)]
    for off in (-.008, .008):
        parts.append(tube([jockey[0] + Vector((0, off, 0)), jockey[1] + Vector((0, off, 0))], .0045, M["black"]))
    # chain: round the chainring, back along both runs, round the cog and jockey wheels
    a0 = lambda c, r, deg: c + Vector((r * math.cos(math.radians(deg)), 0, r * math.sin(math.radians(deg))))
    c, cog = BB + y, REAR + y
    path = [a0(c, .092, deg) for deg in range(96, -97, -24)]
    path += [a0(jockey[1] + Vector((0, .006, 0)), .024, deg) for deg in (-90, -150, -200)]
    path += [a0(jockey[0] + Vector((0, .006, 0)), .024, deg) for deg in (-20, 40)]
    path += [a0(cog, .052, deg) for deg in (-60, -100, -160, -220, -270)]
    path.append(path[0])
    links = []
    for p, q in zip(path, path[1:]):
        n = max(1, round((q - p).length / .0127))
        links += [p.lerp(q, i / n) for i in range(n)]
    parts.append(tube(links + links[:1], .0032, M["alu"]))
    parts += [disc(p, .0048, .0046, M["satin"], 8) for p in links]
    parts.append(tube(smooth_path([P(640, 1010, -.02), P(520, 978, -.075), P(400, 985, -.08), hanger]), .0028, M["satin"]))
    return parts

def pedal(M, at, name, s):
    y = Vector((0, s * .045, 0)); c = at + y
    w, l = .042, .048
    box = [c + Vector((x, yy, 0)) for x, yy in ((-l, -w * .9), (l, -w * .9), (l, w * .9), (-l, w * .9), (-l, -w * .9))]
    parts = [tube(box, .006, M["black"]), tube([at, at + y * 1.9], .0065, M["chrome"]),
             tube([c + Vector((0, -w * .9, 0)), c + Vector((0, w * .9, 0))], .011, M["satin"])]
    for x in (-.026, .026):
        parts.append(tube([c + Vector((x, -w * .9, 0)), c + Vector((x, w * .9, 0))], .004, M["black"]))
    parts += [tube([c + Vector((x, -.018, 0)), c + Vector((x, .018, 0))], .0065, M["amber"]) for x in (-l - .002, l + .002)]
    return join(parts, name, at.copy())

def crank(M):
    y = Vector((0, DRIVE, 0))
    parts = [toothed(BB + y, .072, .097, 42, .0022, M["black"]), toothed(BB + y * .82, .05, .072, 32, .002, M["alu"]),
             disc(BB + y * 1.12, .03, .006, M["black"], 24), tube([BB + Vector((0, -.072, 0)), BB + Vector((0, .072, 0))], .012, M["chrome"])]
    for i in range(5):
        a = TAU * i / 5 + .5
        parts.append(tube([ring(BB, .02, a, DRIVE * 1.05), ring(BB, .076, a, DRIVE * 1.05)], .0085, M["black"]))
    arm = Vector((.165, 0, .04)).normalized() * .172
    pedals = []
    for i, s in enumerate((-1, 1)):          # arms 180 degrees apart
        root = BB + Vector((0, s * .068, 0)); end = root - arm * s
        parts += [tube([root, end], .0135, M["black"]), disc(root, .022, .01, M["chrome"], 20), disc(end, .015, .01, M["black"], 16)]
        pedals.append(pedal(M, end, f"pedal_{i}", s))
    o = join(parts, "crank", BB.copy())
    bpy.context.view_layer.update()
    for p in pedals:
        p.parent = o; p.matrix_parent_inverse = o.matrix_world.inverted()
    return o

def build():
    """Returns {name: object}; wheels and crank have their origin on the axle."""
    M = materials()
    return {"wheel_0": wheel(M, FRONT, "wheel_0"), "wheel_1": wheel(M, REAR, "wheel_1"), "crank": crank(M),
            "frame": join(frame(M), "frame"), "fork": join(fork(M), "fork"),
            "cockpit": join(cockpit(M), "cockpit"), "drivetrain": join(drivetrain(M), "drivetrain")}

if __name__ == "__main__":
    reset()
    parts = build()
    join([parts[n] for n in ("frame", "fork", "cockpit", "drivetrain")], "body", Vector((0, 0, 0)))
    print("TRIS", tris())
    export_glb(os.path.join(SITE, "public", "models", "bicycle.glb"), draco=True)
    if "stills" in sys.argv:
        studio(os.path.join(SITE, "public", "models", "sky.hdr"))
        t = (0, 0, .55)
        shoot("bicycle_side.png", -90, 3, 4.4, target=t)
        shoot("bicycle_34.png", -50, 14, 4.4, target=t)
        shoot("bicycle_left.png", 125, 12, 4.4, target=t)
        shoot("bicycle_logo.png", -88, 6, 1.7, target=(.08, 0, .56))
        if "turntable" in sys.argv:
            for i in range(48):
                shoot(f"bicycleturn/{i:02d}.png", i * 7.5 - 90, 12, 4.6, 960, 540, 24, target=t)
