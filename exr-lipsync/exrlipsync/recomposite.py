"""Carry the model's change back onto the scene-linear plate.

The model saw an 8-bit sRGB crop and returned an 8-bit sRGB crop. We do not
paste that back. Instead:

  ratio  = model_out / model_in          (linear, per channel, in crop space)
  detail = plate * ratio                 keeps the plate's grain, sharpness and
                                         overbright values where little changed
  direct = model_out                     used where the model changed a lot
                                         (teeth appearing, mouth opening), since
                                         a ratio there would ghost the old mouth
  result = lerp(detail, direct, change)  then blended by the mouth matte

Pixels the model did not change, and every pixel outside the matte, are left
exactly as they were in the source file.
"""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

from . import colour
from .tracking import warp_to_plate

EPS = 0.004  # linear, at model exposure; keeps the ratio stable in shadows


@dataclass
class CompSettings:
    change_lo: float = 0.10  # |log ratio| below this: pure detail-preserving path
    change_hi: float = 0.45  # above this: pure model content
    regrain: float = 1.0     # 0 disables grain on model-content pixels


def _smoothstep(x, lo, hi):
    t = np.clip((x - lo) / max(hi - lo, 1e-6), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _grain_sigma(plate709: np.ndarray, region: np.ndarray) -> np.ndarray:
    """Robust per-channel estimate of the plate's grain inside the face area."""
    hp = plate709 - cv2.GaussianBlur(plate709, (0, 0), 1.2)
    sel = hp[region]
    if sel.size == 0:
        return np.zeros(3, np.float32)
    mad = np.median(np.abs(sel - np.median(sel, axis=0)), axis=0)
    return (1.4826 * mad).astype(np.float32)


def composite(plate_rgb: np.ndarray, in_u8: np.ndarray, out_u8: np.ndarray, matte_crop: np.ndarray,
              affine: np.ndarray, pc: colour.PlateColour, gain: float, settings: CompSettings,
              seed: int = 0):
    """Return (new plate RGB, alpha actually applied, model patch in plate space).

    plate_rgb is float32 (H, W, 3) in the plate's own colourspace. `affine`
    maps plate pixel coordinates of this array into the crop.
    """
    h, w = plate_rgb.shape[:2]
    size = in_u8.shape[0]
    a = colour.from_model_u8(in_u8, gain)
    b = colour.from_model_u8(out_u8, gain)
    eps = EPS / gain
    log_ratio = np.log((b + eps) / (a + eps)).astype(np.float32)
    changed = (in_u8 != out_u8).any(axis=2).astype(np.float32)

    # Region of the plate the crop covers; work only there.
    corners = np.array([[0, 0, 1], [size, 0, 1], [size, size, 1], [0, size, 1]], np.float64)
    inv = cv2.invertAffineTransform(affine)
    pts = corners @ inv.T
    x0, y0 = np.floor(pts.min(0)).astype(int) - 2
    x1, y1 = np.ceil(pts.max(0)).astype(int) + 2
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, w), min(y1, h)
    alpha_full = np.zeros((h, w), np.float32)
    patch_full = np.zeros((h, w, 3), np.float32)
    if x1 <= x0 or y1 <= y0:
        return plate_rgb, alpha_full, patch_full
    rw, rh = x1 - x0, y1 - y0
    aff = affine.copy()
    aff[:, 2] += affine[:, :2] @ np.array([x0, y0], np.float64)

    touched = cv2.GaussianBlur(cv2.dilate(changed, np.ones((5, 5), np.uint8)), (0, 0), 2.0)
    change = _smoothstep(cv2.GaussianBlur(np.abs(log_ratio).max(axis=2), (0, 0), 2.0),
                         settings.change_lo, settings.change_hi)

    lr_p = warp_to_plate(log_ratio, aff, rw, rh)
    b_p = warp_to_plate(b, aff, rw, rh)
    ch_p = np.clip(warp_to_plate(change, aff, rw, rh), 0, 1)[..., None]
    alpha = np.clip(warp_to_plate(matte_crop * np.clip(touched * 4.0, 0, 1), aff, rw, rh), 0, 1)
    alpha[alpha < 1e-4] = 0.0

    src = plate_rgb[y0:y1, x0:x1]
    p709 = pc.to_lin709(src)
    detail = p709 * np.exp(lr_p)
    direct = np.maximum(b_p, 0.0)
    if settings.regrain > 0:
        sigma = _grain_sigma(p709, np.ones((rh, rw), bool))
        rng = np.random.default_rng(seed)
        noise = rng.standard_normal((rh, rw, 3)).astype(np.float32)
        level = np.sqrt(np.clip(direct / np.maximum(p709.mean(axis=(0, 1)), 1e-4), 0.05, 4.0))
        direct = direct + noise * sigma * level * settings.regrain
    result709 = detail * (1 - ch_p) + direct * ch_p
    result = pc.from_lin709(result709)
    out = plate_rgb.copy()
    a3 = alpha[..., None]
    blended = src * (1 - a3) + result * a3
    mask = alpha > 0
    region = out[y0:y1, x0:x1]
    region[mask] = blended[mask]
    alpha_full[y0:y1, x0:x1] = alpha
    patch_full[y0:y1, x0:x1] = pc.from_lin709(direct) * (alpha > 0)[..., None]
    return out, alpha_full, patch_full
