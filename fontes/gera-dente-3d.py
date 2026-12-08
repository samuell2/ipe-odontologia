# Gera img/dente.glb: um molar inferior em 3D, feito só com formas matemáticas (SDF).
# Uso: pip install numpy scipy scikit-image trimesh fast-simplification && python3 gera-dente-3d.py
# Saída: dente.glb na pasta atual (copiar para img/). As cores de cada vértice já trazem:
#   - esmalte claro na coroa, raiz em marfim mais quente, transição suave no colo do dente;
#   - sombra nos sulcos e entre as raízes (oclusão ambiente calculada pelo próprio SDF).
import numpy as np, trimesh, fast_simplification
from skimage.measure import marching_cubes
from scipy.interpolate import RegularGridInterpolator

H = 0.011
# Grade deslocada em fração de passo: faces planas exatamente sobre a grade geram fragmentos
xs = np.arange(-1.35 + H * 0.37, 1.35, H)
ys = np.arange(-1.95 + H * 0.29, 1.45, H)
zs = np.arange(-1.2 + H * 0.43, 1.2, H)

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

def campo(X, Y, Z):
    def esfera(c, r, esc=(1, 1, 1)):
        return np.sqrt(((X - c[0]) / esc[0]) ** 2 + ((Y - c[1]) / esc[1]) ** 2 + ((Z - c[2]) / esc[2]) ** 2) * min(esc) - r
    def caixa(c, e, r):
        qx = np.abs(X - c[0]) - e[0]; qy = np.abs(Y - c[1]) - e[1]; qz = np.abs(Z - c[2]) - e[2]
        fora = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2)
        return fora + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - r
    def cone(a, b, ra, rb, zesc=1.0):
        a = np.array(a, np.float32); b = np.array(b, np.float32); ab = b - a
        px, py, pz = X - a[0], Y - a[1], (Z - a[2]) / zesc
        t = np.clip((px * ab[0] + py * ab[1] + pz * ab[2]) / (ab @ ab), 0, 1)
        dx, dy, dz = px - t * ab[0], py - t * ab[1], pz - t * ab[2]
        return (np.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t)) * zesc ** 0.5
    def capsula(a, b, r): return cone(a, b, r, r)

    # Coroa: corpo arredondado, mais largo no meio (bojo das faces) que no colo
    coroa = caixa((0, 0.42, 0), (0.40, 0.12, 0.28), 0.42)
    coroa = smin(coroa, esfera((0, 0.44, 0), 0.34, (0.86, 0.36, 0.70)), 0.16)   # elipsoide com os raios em esc
    # Cinco cúspides do molar inferior: 3 vestibulares (frente) e 2 linguais (atrás)
    cuspides = [((-0.42, 0.80, 0.30), 0.29), ((0.06, 0.82, 0.36), 0.27), ((0.50, 0.76, 0.24), 0.23),
                ((-0.36, 0.86, -0.30), 0.30), ((0.36, 0.84, -0.30), 0.29)]
    for c, r in cuspides:
        coroa = smin(coroa, esfera(c, r), 0.13)
    # Cristas nas bordas (unem as cúspides pela borda) e fossa central
    coroa = smin(coroa, capsula((-0.62, 0.70, -0.2), (-0.62, 0.70, 0.2), 0.16), 0.12)
    coroa = smin(coroa, capsula((0.66, 0.66, -0.18), (0.66, 0.66, 0.18), 0.14), 0.12)
    coroa = smax(coroa, -esfera((0, 1.0, 0.0), 0.17, (1.4, 1, 1)), 0.08)
    # Sulcos: um no sentido do comprimento e dois que descem entre as cúspides
    coroa = smax(coroa, -capsula((-0.45, 1.02, 0.0), (0.5, 0.98, 0.0), 0.05), 0.09)
    for x0, z0 in ((-0.18, 0.42), (0.30, 0.40), (0.0, -0.42)):
        coroa = smax(coroa, -capsula((x0 * 0.4, 1.0, 0.0), (x0, 0.92, z0 * 0.8), 0.045), 0.09)
    # Colo: estreitamento entre coroa e raízes
    colo = esfera((0, 0.0, 0), 0.2, (0.62, 0.2, 0.48))
    # Tronco das raízes e duas raízes curvas (inclinadas para trás), achatadas de frente
    tronco = caixa((0, -0.30, 0), (0.34, 0.12, 0.18), 0.26)
    raizes = None
    for sx in (-1, 1):
        r = smin(cone((sx * 0.36, -0.30, 0), (sx * 0.40, -0.95, 0.02), 0.27, 0.21, 1.35),
                 cone((sx * 0.40, -0.95, 0.02), (sx * 0.30 + 0.10, -1.62, 0.04), 0.21, 0.10, 1.35), 0.1)
        raizes = r if raizes is None else np.minimum(raizes, r)
    raiz = smin(tronco, raizes, 0.16)
    # Furca: separa as raízes logo abaixo do tronco
    raiz = smax(raiz, -cone((0, -0.62, 0), (0.06, -1.8, 0), 0.06, 0.2, 1.0), 0.08)
    return smin(smin(coroa, colo, 0.28), raiz, 0.26)

X, Y, Z = np.meshgrid(xs, ys, zs, indexing="ij")
sdf = campo(X.astype(np.float32), Y.astype(np.float32), Z.astype(np.float32))
del X, Y, Z

v, f, _, _ = marching_cubes(sdf, 0.0, spacing=(H, H, H))
v += np.array([xs[0], ys[0], zs[0]])
m = trimesh.Trimesh(v, f[:, ::-1], process=True)
m = max(m.split(only_watertight=False), key=lambda c: len(c.faces))   # só a peça principal
trimesh.smoothing.filter_taubin(m, lamb=0.5, nu=-0.53, iterations=30)
vs, fs = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces, target_count=22000, agg=5)
m = trimesh.Trimesh(vs, fs, process=True)
if m.volume < 0: m.invert()

# ---- Cores por vértice (calculadas antes de centralizar, nas coordenadas do SDF) ----
amostra = RegularGridInterpolator((xs, ys, zs), sdf, bounds_error=False, fill_value=1.0)
P, N = m.vertices, m.vertex_normals
# Oclusão ambiente pelo SDF: quanto mais perto de outra superfície ao longo da normal, mais escuro
ao = np.zeros(len(P))
for i, d in enumerate((0.04, 0.08, 0.14, 0.22, 0.32)):
    ao += (d - amostra(P + N * d)) / (2 ** i)
ao = np.clip(1 - 4.5 * ao, 0.3, 1.0)
y = P[:, 1]
esmalte = np.array([0.965, 0.950, 0.925])
ponta = np.array([0.985, 0.985, 0.975])      # pontas das cúspides, mais claras
raiz = np.array([0.905, 0.815, 0.680])       # raiz: marfim quente
t_colo = np.clip((y - (-0.08)) / 0.22, 0, 1)[:, None]          # 0 na raiz, 1 na coroa
t_ponta = np.clip((y - 0.85) / 0.25, 0, 1)[:, None]
cor = raiz * (1 - t_colo) + esmalte * t_colo
cor = cor * (1 - t_ponta) + ponta * t_ponta
cor = cor * ao[:, None]
linear = np.where(cor <= 0.04045, cor / 12.92, ((cor + 0.055) / 1.055) ** 2.4)   # o glTF guarda cor linear
m.visual = trimesh.visual.ColorVisuals(m, vertex_colors=np.c_[np.round(linear * 255), np.full(len(P), 255)].astype(np.uint8))

m.apply_translation(-m.bounding_box.centroid)
m.apply_scale(2.0 / m.extents[1])
print("faces", len(m.faces), "estanque", m.is_watertight, "AO min", round(ao.min(), 2))
_ = m.vertex_normals
m.export("dente.glb", include_normals=True)
import os; print(os.path.getsize("dente.glb") // 1024, "KB")
