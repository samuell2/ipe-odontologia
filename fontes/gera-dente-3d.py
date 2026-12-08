# Gera img/dente.glb (molar 3D) a partir de formas matemáticas. Uso: pip install numpy scikit-image trimesh fast-simplification && python3 gera-dente-3d.py

import numpy as np, trimesh, fast_simplification
from skimage.measure import marching_cubes

h = 0.012
xs = np.arange(-1.3 + h*0.37, 1.3, h); ys = np.arange(-1.85 + h*0.29, 1.4, h); zs = np.arange(-1.15 + h*0.43, 1.15, h)  # grade deslocada: faces planas não caem em cima dela
X, Y, Z = np.meshgrid(xs, ys, zs, indexing="ij")
X = X.astype(np.float32); Y = Y.astype(np.float32); Z = Z.astype(np.float32)

def smin(a, b, k):
    hh = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - hh) + a * hh - k * hh * (1 - hh)
def smax(a, b, k): return -smin(-a, -b, k)
def esfera(c, r): return np.sqrt((X-c[0])**2 + (Y-c[1])**2 + (Z-c[2])**2) - r
def caixa_red(c, e, r):
    qx = np.abs(X-c[0]) - e[0]; qy = np.abs(Y-c[1]) - e[1]; qz = np.abs(Z-c[2]) - e[2]
    fora = np.sqrt(np.maximum(qx,0)**2 + np.maximum(qy,0)**2 + np.maximum(qz,0)**2)
    dentro = np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0)
    return fora + dentro - r
def cone(a, b, ra, rb, zesc=1.0):
    a = np.array(a, np.float32); b = np.array(b, np.float32); ab = b - a
    px, py, pz = X - a[0], Y - a[1], (Z - a[2]) / zesc
    t = np.clip((px*ab[0] + py*ab[1] + pz*ab[2]) / (ab @ ab), 0, 1)
    dx, dy, dz = px - t*ab[0], py - t*ab[1], pz - t*ab[2]
    return (np.sqrt(dx*dx + dy*dy + dz*dz) - (ra + (rb - ra) * t)) * zesc**0.5

# coroa: corpo arredondado + 4 cúspides
coroa = caixa_red((0, 0.42, 0), (0.5, 0.2, 0.38), 0.36)
for sx in (-1, 1):
    for sz in (-1, 1):
        coroa = smin(coroa, esfera((sx*0.41, 0.80, sz*0.33), 0.33), 0.2)
# sulco central (fossa) entre as cúspides
coroa = smax(coroa, -esfera((0, 1.12, 0), 0.30), 0.12)
coroa = smax(coroa, -caixa_red((0, 1.08, 0), (0.36, 0.04, 0.012), 0.06), 0.1)
coroa = smax(coroa, -caixa_red((0, 1.08, 0), (0.012, 0.04, 0.28), 0.06), 0.1)
# colo (estreitamento entre coroa e raízes)
colo = caixa_red((0, 0.0, 0), (0.42, 0.12, 0.34), 0.22)
# duas raízes levemente curvas, achatadas de frente
raizes = None
for sx in (-1, 1):
    r = smin(cone((sx*0.36, 0.0, 0), (sx*0.38, -0.85, 0), 0.31, 0.23, 1.3),
             cone((sx*0.38, -0.85, 0), (sx*0.24, -1.6, 0), 0.23, 0.12, 1.3), 0.1)
    raizes = r if raizes is None else np.minimum(raizes, r)
sdf = smin(smin(coroa, colo, 0.22), raizes, 0.22)

v, f, n, _ = marching_cubes(sdf, 0.0, spacing=(h, h, h))
v += np.array([xs[0], ys[0], zs[0]])
m = trimesh.Trimesh(v, f[:, ::-1], process=True)
m = max(m.split(only_watertight=False), key=lambda c: len(c.faces))  # só a peça principal
print('estanque antes', m.is_watertight)
trimesh.smoothing.filter_taubin(m, lamb=0.5, nu=-0.53, iterations=40)
print("bruto", len(m.faces))
vs, fs = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces, target_count=16000)
m = trimesh.Trimesh(vs, fs, process=True)
if m.volume < 0: m.invert()
m.apply_translation(-m.bounding_box.centroid)
m.apply_scale(2.0 / m.extents[1])
print("final", len(m.faces), m.extents, "watertight", m.is_watertight, "vol", round(m.volume, 3))
_ = m.vertex_normals
m.export("dente.glb", include_normals=True)
import os; print(os.path.getsize("dente.glb")//1024, "KB")
