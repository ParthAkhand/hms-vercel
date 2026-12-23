"""Splits the downloaded single-mesh models into body + wheel/rotor nodes, normalises them
(forward = +x, y up, standing on y = 0, scaled to metres) and writes GLBs to public/models/.
Run: python models-src/prep.py [name ...]   (needs trimesh numpy scipy pillow matplotlib)"""
import sys, pathlib
import numpy as np, trimesh
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "public" / "models"
OUT.mkdir(parents=True, exist_ok=True)

# fwd: source axis the nose points along. length: target length in world units.
CFG = {
    # bicycle.glb is modelled in blender/bicycle.py
    # motorbike.glb is modelled in blender/bike.py
    # car.glb is modelled in blender/car.py
    # bus.glb is modelled in blender/bus.py
    # helicopter.glb is modelled in blender/helicopter.py
    # plane.glb is modelled in blender/plane.py
}
ANGLE = {"+x": 0, "-x": np.pi, "+z": np.pi / 2, "-z": -np.pi / 2}

def roty(a):
    return trimesh.transformations.rotation_matrix(a, [0, 1, 0])

def labels(g, dec):
    v = np.round(g.vertices, dec)
    _, inv = np.unique(v, axis=0, return_inverse=True)
    f = inv[g.faces]
    n = inv.max() + 1
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]]])
    _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False)
    return lab[f[:, 0]]

def bbox(g, idx=None):
    v = g.vertices[np.unique(g.faces if idx is None else g.faces[idx])]
    return v.min(0), v.max(0)

def world_parts(scene):
    out = {}
    for node in scene.graph.nodes_geometry:
        T, gname = scene.graph[node]
        out[gname] = scene.geometry[gname].copy().apply_transform(T)
    return out

def split_wheels(g, dec):
    """g is normalised (forward +x, side z). Returns (body face mask, list of wheel face-index arrays)."""
    lab = labels(g, dec)
    L = g.bounds[1][0] - g.bounds[0][0]
    comps = []
    for i in np.unique(lab):
        idx = np.where(lab == i)[0]
        lo, hi = bbox(g, idx)
        comps.append((idx, (lo + hi) / 2, hi - lo))
    tyres = [c for c in comps if 0.06 * L < c[2][1] < 0.45 * L and abs(c[2][0] - c[2][1]) < 0.2 * c[2][1] and c[2][2] < 0.5 * c[2][1] and c[1][1] < 0.2 * L]
    big = max(c[2][1] for c in tyres)
    tyres = [c for c in tyres if c[2][1] > 0.6 * big]  # drops sprockets and brake discs
    groups = []
    for t in sorted(tyres, key=lambda c: -len(c[0])):
        d = t[2][1]
        # one wheel per (x, side): a hub inside the tyre's circle joins it, a second tyre on the same axle stays separate
        hit = [g_ for g_ in groups if abs(g_["c"][0] - t[1][0]) < 0.3 * d and abs(g_["c"][2] - t[1][2]) < 0.15 * d]
        if hit:
            hit[0]["idx"].append(t[0])
        else:
            groups.append(dict(c=t[1], d=d, idx=[t[0]]))
    # hubs, caps and brake discs: small parts centred on a wheel
    used = set(map(id, [c[0] for c in tyres]))
    for idx, c, e in comps:
        if id(idx) in used:
            continue
        for gr in groups:
            if np.hypot(c[0] - gr["c"][0], c[1] - gr["c"][1]) < 0.3 * gr["d"] and max(e[0], e[1]) < 0.75 * gr["d"] and abs(c[2] - gr["c"][2]) < 0.8 * gr["d"]:
                gr["idx"].append(idx)
                break
    wheel_idx = [np.concatenate(gr["idx"]) for gr in groups]
    mask = np.ones(len(g.faces), bool)
    for w in wheel_idx:
        mask[w] = False
    return mask, groups, wheel_idx

def sub(g, idx):
    return g.submesh([np.asarray(idx)], append=True)

def shrink(g, side=512):
    """Palette textures do not need 2k pixels; keeps the models inside the 5 MB budget."""
    m = getattr(g.visual, "material", None)
    for attr in ("baseColorTexture", "image"):
        img = getattr(m, attr, None)
        if img is not None and max(img.size) > side:
            setattr(m, attr, img.resize((side, side), 3))

def build(name, cfg):
    src = trimesh.load(HERE / f"{name}.glb")
    parts = world_parts(src)
    for p in parts.values():
        shrink(p)
    for d in cfg.get("drop", []):
        parts.pop(d, None)
    rot = roty(ANGLE[cfg["fwd"]])
    for p in parts.values():
        p.apply_transform(rot)
    all_b = np.array([p.bounds for p in parts.values()])
    lo, hi = all_b[:, 0].min(0), all_b[:, 1].max(0)
    s = cfg["length"] / (hi[0] - lo[0])
    shift = np.array([-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2])
    norm = np.eye(4)
    norm[:3, :3] *= s
    norm[:3, 3] = shift * s
    for p in parts.values():
        p.apply_transform(norm)

    out = trimesh.Scene()
    if cfg.get("wheels"):
        g = next(iter(parts.values()))
        mask, groups, widx = split_wheels(g, cfg["weld"])
        print(f"  {name}: {len(groups)} wheels", [np.round(gr["c"], 2).tolist() for gr in groups])
        out.add_geometry(sub(g, np.where(mask)[0]), node_name="body", geom_name="body")
        for k, (gr, idx) in enumerate(zip(groups, widx)):
            m = sub(g, idx)
            c = np.array([gr["c"][0], gr["c"][1], (m.bounds[0][2] + m.bounds[1][2]) / 2])
            m.apply_translation(-c)
            T = np.eye(4)
            T[:3, 3] = c
            out.add_geometry(m, node_name=f"wheel_{k}", geom_name=f"wheel_{k}", transform=T)
    elif cfg.get("rotor"):
        rotor = [n for n in cfg["rotor"]]
        hub = parts[rotor[-1]]
        pivot = np.array([(hub.bounds[0][0] + hub.bounds[1][0]) / 2, 0, (hub.bounds[0][2] + hub.bounds[1][2]) / 2])
        for n, p in parts.items():
            if n in rotor:
                p = p.copy()
                p.apply_translation(-pivot)
                T = np.eye(4)
                T[:3, 3] = pivot
                out.add_geometry(p, node_name=f"rotor_{n}", geom_name=f"rotor_{n}", transform=T)
            else:
                out.add_geometry(p, node_name=f"body_{n}", geom_name=f"body_{n}")
    else:
        for n, p in parts.items():
            out.add_geometry(p, node_name=f"body_{n}", geom_name=f"body_{n}")
    out.export(OUT / f"{name}.glb")
    print("  wrote", name, (OUT / f"{name}.glb").stat().st_size // 1024, "KB")

if __name__ == "__main__":
    for n in sys.argv[1:] or CFG:
        print(n)
        build(n, CFG[n])
