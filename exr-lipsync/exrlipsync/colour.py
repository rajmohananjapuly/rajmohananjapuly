"""Colour transforms between the plate's space and what a lip-sync model sees.

Models are trained on 8-bit display-referred footage. We never ask the model
to reproduce scene-linear values: the plate is converted to linear Rec.709,
exposed, sRGB-encoded and clipped for the model only. The model's *change* is
then carried back to the plate (see recomposite.py), so clipping here never
costs the plate any latitude.
"""

from __future__ import annotations

import numpy as np

# Bradford-adapted (D60 -> D65) matrices to linear Rec.709.
_TO_LIN709 = {
    "lin_rec709": np.eye(3),
    "acescg": np.array(
        [
            [1.70505099, -0.62179212, -0.08325887],
            [-0.13025642, 1.14080474, -0.01054832],
            [-0.02400336, -0.12896898, 1.15297233],
        ]
    ),
    "aces2065-1": np.array(
        [
            [2.52168619, -1.13413099, -0.38755520],
            [-0.27647991, 1.37271909, -0.09623917],
            [-0.01537806, -0.15297534, 1.16835340],
        ]
    ),
}
_ALIASES = {
    "linear": "lin_rec709", "lin_srgb": "lin_rec709", "linear rec.709 (srgb)": "lin_rec709",
    "aces": "aces2065-1", "ap0": "aces2065-1", "ap1": "acescg", "aces - acescg": "acescg",
}
OCIO_LIN709 = "Linear Rec.709 (sRGB)"


class PlateColour:
    """Converts plate RGB <-> linear Rec.709 (unclipped, invertible)."""

    def __init__(self, space: str = "acescg", ocio_config: str | None = None):
        key = _ALIASES.get(space.lower(), space.lower())
        self.space = space
        self._fwd = self._inv = None
        if key in _TO_LIN709 and ocio_config is None:
            self._m = _TO_LIN709[key].astype(np.float32)
            self._mi = np.linalg.inv(_TO_LIN709[key]).astype(np.float32)
            return
        try:
            import PyOpenColorIO as ocio
        except ImportError as e:
            raise RuntimeError(
                f"Colourspace '{space}' needs OpenColorIO: pip install opencolorio"
            ) from e
        if ocio_config:
            cfg = ocio.Config.CreateFromFile(ocio_config)
        else:
            cfg = ocio.Config.CreateFromBuiltinConfig("studio-config-latest")
        dst = OCIO_LIN709 if cfg.getColorSpace(OCIO_LIN709) else "lin_rec709"
        self._fwd = cfg.getProcessor(space, dst).getDefaultCPUProcessor()
        self._inv = cfg.getProcessor(dst, space).getDefaultCPUProcessor()

    def to_lin709(self, rgb: np.ndarray) -> np.ndarray:
        rgb = np.ascontiguousarray(rgb, dtype=np.float32)
        if self._fwd is None:
            return rgb @ self._m.T
        out = rgb.copy()
        self._fwd.applyRGB(out)
        return out

    def from_lin709(self, rgb: np.ndarray) -> np.ndarray:
        rgb = np.ascontiguousarray(rgb, dtype=np.float32)
        if self._inv is None:
            return rgb @ self._mi.T
        out = rgb.copy()
        self._inv.applyRGB(out)
        return out


def srgb_encode(lin: np.ndarray) -> np.ndarray:
    lin = np.clip(lin, 0.0, 1.0)
    return np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)


def srgb_decode(v: np.ndarray) -> np.ndarray:
    v = np.clip(v, 0.0, 1.0)
    return np.where(v <= 0.04045, v / 12.92, np.power((v + 0.055) / 1.055, 2.4))


def to_model_u8(lin709: np.ndarray, gain: float) -> np.ndarray:
    """Linear Rec.709 -> the 8-bit sRGB image handed to the model."""
    return np.round(srgb_encode(lin709 * gain) * 255.0).astype(np.uint8)


def from_model_u8(u8: np.ndarray, gain: float) -> np.ndarray:
    """8-bit sRGB from the model -> linear Rec.709 at plate exposure."""
    return (srgb_decode(u8.astype(np.float32) / 255.0) / gain).astype(np.float32)


def luminance(lin709: np.ndarray) -> np.ndarray:
    return lin709 @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
