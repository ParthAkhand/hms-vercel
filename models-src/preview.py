"""Side-view preview PNGs of the built GLBs (wheel and rotor parts tinted), so the split can be checked by eye."""
import sys, pathlib, numpy as np, trimesh
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
OUT = pathlib.Path(__file__).parent.parent / "public" / "models"
names = sys.argv[1:] or ["bicycle", "motorbike", "car", "bus", "helicopter", "plane"]
fig, axs = plt.subplots(len(names), 2, figsize=(11, 3.2 * len(names)))
axs = np.atleast_2d(axs)
for r, n in enumerate(names):
    s = trimesh.load(OUT / f"{n}.glb")
    for c, (ax_a, ax_b, title) in enumerate([(0, 1, "side (x right, y up)"), (0, 2, "top (x right, z down)")]):
        polys, cols = [], []
        for node in s.graph.nodes_geometry:
            T, gn = s.graph[node]
            g = s.geometry[gn].copy().apply_transform(T)
            try: fc = g.visual.to_color().face_colors[:, :3] / 255.0
            except Exception: fc = np.full((len(g.faces), 3), 0.6)
            if node.startswith(("wheel", "rotor")): fc = fc * 0.3 + np.array([1, 0.2, 0.2]) * 0.7
            v = g.vertices[:, [ax_a, ax_b]]
            depth = g.vertices[g.faces][:, :, 2 if c == 0 else 1].mean(1)
            for i in np.argsort(depth if c == 0 else -depth):
                polys.append(v[g.faces[i]]); cols.append(fc[i])
        ax = axs[r, c]
        ax.add_collection(PolyCollection(polys, facecolors=cols, edgecolors="none"))
        ax.autoscale(); ax.set_aspect("equal")
        if c == 1: ax.invert_yaxis()
        ax.set_title(f"{n} {title}", fontsize=8)
plt.tight_layout(); plt.savefig(pathlib.Path(__file__).parent / "preview.png", dpi=70)
