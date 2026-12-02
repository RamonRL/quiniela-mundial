"""
Genera las variantes de los logos de QuiniFut a partir de los originales con
fondo negro (favicon/QuiniFut/{hlogo,logo}.png):

  <name>-trim.png   recortado al último píxel del logo (fondo negro)
  <name>-alpha.png  recortado, fondo transparente, bordes suaves
  <name>-light.png  como -alpha pero para modo claro (neutros invertidos:
                    blanco -> negro; el rojo se mantiene)

  python scripts/v2/process-logos.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

DIR = Path("favicon/QuiniFut")
BG_MAX = 24  # un píxel es "fondo" si su canal más alto es < BG_MAX…
EDGE_PX = 3  # …y está conectado con el borde; la franja suave mide EDGE_PX
SOLID = 220.0  # intensidad a partir de la cual el borde se considera opaco


def process(name: str) -> None:
    rgb = np.asarray(Image.open(DIR / f"{name}.png").convert("RGB")).astype(np.float32)
    mx = rgb.max(axis=2)

    # Fondo = zonas oscuras conectadas con el borde (los negros interiores,
    # como los continentes del globo, se quedan).
    dark = mx < BG_MAX
    labels, _ = ndimage.label(dark)
    border_labels = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    bg = np.isin(labels, border_labels[border_labels > 0])
    # Huecos cerrados de letras (p. ej. el ojo de la "Q"): zonas oscuras
    # rodeadas de COLOR también son fondo. Las rodeadas de blanco/gris (detalles
    # del globo) se quedan opacas.
    sat = np.where(mx > 0, (mx - rgb.min(axis=2)) / np.maximum(mx, 1), 0)
    for i in np.setdiff1d(np.unique(labels[dark]), border_labels):
        comp = labels == i
        ring = ndimage.binary_dilation(comp, iterations=3) & ~comp & (mx > 60)
        if ring.any() and sat[ring].mean() > 0.5:
            bg |= comp

    # Alfa: 0 en el fondo, suave en la franja que lo rodea, 1 dentro.
    band = ndimage.binary_dilation(bg, iterations=EDGE_PX) & ~bg
    alpha = np.ones_like(mx)
    alpha[bg] = 0.0
    alpha[band] = np.clip(mx[band] / SOLID, 0.0, 1.0)

    # Des-premultiplica sobre negro para que el borde no deje halo oscuro.
    color = np.where(alpha[..., None] > 0, np.clip(rgb / np.maximum(alpha[..., None], 1e-3), 0, 255), 0)

    # Recorte al último píxel visible.
    ys, xs = np.nonzero(alpha > 0.02)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1

    Image.fromarray(rgb[y0:y1, x0:x1].astype(np.uint8), "RGB").save(DIR / f"{name}-trim.png", optimize=True)
    rgba = np.dstack([color, alpha * 255])[y0:y1, x0:x1]
    Image.fromarray(rgba.round().astype(np.uint8), "RGBA").save(DIR / f"{name}-alpha.png", optimize=True)

    # Modo claro: invierte los neutros (saturación baja); el rojo se queda.
    c = rgba[..., :3]
    cmax, cmin = c.max(axis=2), c.min(axis=2)
    sat = np.where(cmax > 0, (cmax - cmin) / np.maximum(cmax, 1), 0)
    w = np.clip(1 - sat * 3, 0, 1)[..., None]  # 1 = gris/blanco/negro, 0 = color
    light = c * (1 - w) + (255 - c) * w
    out = np.dstack([light, rgba[..., 3]])
    Image.fromarray(out.round().astype(np.uint8), "RGBA").save(DIR / f"{name}-light.png", optimize=True)
    print(f"{name}: {rgb.shape[1]}x{rgb.shape[0]} -> {x1 - x0}x{y1 - y0}")


for n in ("hlogo", "logo"):
    process(n)
