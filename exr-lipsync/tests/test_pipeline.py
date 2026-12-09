import wave
from pathlib import Path

import numpy as np
import OpenImageIO as oiio
import pytest

from exrlipsync import colour, exrio
from exrlipsync.engines import CommandEngine, DemoEngine, IdentityEngine
from exrlipsync.pipeline import ShotJob, run_shot

W, H = 480, 320          # display window
DX, DY, DW, DH = 16, 8, 448, 300  # data window inset, as overscan-cropped plates have
NAMES = ["R", "G", "B", "A", "Z", "id", "spec.R", "spec.G", "spec.B"]
BOX = [170.0, 70.0, 140.0, 180.0]


def make_seq(tmp: Path, n=6, first=1001):
    rng = np.random.default_rng(1)
    src = tmp / "src"
    src.mkdir()
    yy, xx = np.mgrid[0:DH, 0:DW].astype(np.float32)
    for i in range(n):
        px = np.zeros((DH, DW, len(NAMES)), np.float64)
        face = np.exp(-(((xx + DX - 240) / 90) ** 2 + ((yy + DY - 160) / 110) ** 2))
        base = np.stack([0.05 + 0.5 * face, 0.04 + 0.33 * face, 0.03 + 0.25 * face], -1)
        base += rng.normal(0, 0.004, base.shape)            # grain
        base[10:20, 10:30] = 12.0                           # overbright highlight, far from face
        base[190:194, 215:221] = 6.0                        # specular on the lip, inside the matte
        px[..., 0:3] = base
        px[..., 3] = 1.0
        px[..., 4] = rng.random((DH, DW)) * 1000
        px[..., 5] = rng.integers(0, 2**32 - 1, (DH, DW))   # uint32 ID channel
        px[..., 6:9] = rng.random((DH, DW, 3)) * 3
        spec = oiio.ImageSpec(DW, DH, len(NAMES), oiio.HALF)
        spec.channelnames = tuple(NAMES)
        spec.channelformats = tuple([oiio.HALF] * 4 + [oiio.FLOAT, oiio.UINT32] + [oiio.HALF] * 3)
        spec.x, spec.y, spec.full_x, spec.full_y = DX, DY, 0, 0
        spec.full_width, spec.full_height = W, H
        spec.attribute("compression", "piz")
        spec.attribute("PixelAspectRatio", 2.0)
        spec.attribute("FramesPerSecond", oiio.TypeRational, (24000, 1001))
        spec.attribute("smpte:TimeCode", oiio.TypeTimeCode, (0x01000000 + i, 0))
        spec.attribute("camera", "ALEXA 35")
        out = oiio.ImageOutput.create(str(src / f"sh010.{first + i}.exr"))
        out.open(str(src / f"sh010.{first + i}.exr"), spec)
        out.write_image(px)
        out.close()
    return src


def read(path):
    f = exrio.read_exr(path)
    return f.parts[0]


def attrs(spec):
    skip = {"DateTime", "Software", "oiio:subimages"}
    return {p.name: p.value for p in spec.extra_attribs if p.name not in skip}


def make_wav(path, seconds=1.0, sr=48000):
    t = np.arange(int(seconds * sr)) / sr
    x = (np.sin(2 * np.pi * 220 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 3 * t)) * 20000).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(x.tobytes())


def test_identity_is_bit_exact(tmp_path):
    src = make_seq(tmp_path)
    job = ShotJob(str(src), str(tmp_path / "out"), {0: BOX})
    run_shot(job, IdentityEngine(), log=lambda *_: None)
    for f in sorted(src.glob("*.exr")):
        a, b = read(f), read(tmp_path / "out" / f.name)
        assert np.array_equal(a.pixels, b.pixels)
        assert a.spec.channelnames == b.spec.channelnames
        assert [str(x) for x in a.spec.channelformats] == [str(x) for x in b.spec.channelformats]
        assert (a.spec.x, a.spec.y, a.spec.full_width, a.spec.full_height) == \
               (b.spec.x, b.spec.y, b.spec.full_width, b.spec.full_height)
        assert attrs(a.spec) == attrs(b.spec)


def test_demo_changes_only_mouth(tmp_path):
    src = make_seq(tmp_path)
    make_wav(tmp_path / "a.wav")
    job = ShotJob(str(src), str(tmp_path / "out"), {0: BOX}, audio=str(tmp_path / "a.wav"),
                  fps=24.0, aovs=True, workdir=str(tmp_path / "work"))
    rep = run_shot(job, DemoEngine(), log=lambda *_: None)
    assert rep["changed_pixels"] > 0
    any_change = False
    for f in sorted(src.glob("*.exr")):
        a, b = read(f), read(tmp_path / "out" / f.name)
        names = list(b.spec.channelnames)
        assert set(names) == set(NAMES) | {"lipsync.R", "lipsync.G", "lipsync.B", "lipsync.A"}
        col = lambda part, n: part.pixels[..., list(part.spec.channelnames).index(n)]
        alpha = col(b, "lipsync.A")
        for n in NAMES[3:]:                                  # non-RGB channels untouched everywhere
            assert np.array_equal(col(a, n), col(b, n))
        ar, br = (np.stack([col(p, c) for c in "RGB"], -1) for p in (a, b))
        diff = (ar != br).any(-1)
        assert not diff[alpha == 0].any()                    # bit-identical outside the matte
        assert np.array_equal(br[10:20, 10:30], ar[10:20, 10:30])
        assert br.max() >= 11.9               # overbrights survive
        any_change |= bool(diff.any())
        ys, xs = np.nonzero(diff)
        if len(ys):  # changes stay around the mouth (display y ~190, x ~240)
            assert ys.min() + DY > 140 and ys.max() + DY < 250
            assert xs.min() + DX > 170 and xs.max() + DX < 310
    assert any_change


def test_unchanged_specular_inside_matte_keeps_overbright(tmp_path):
    src = make_seq(tmp_path, n=2)

    class Nudge(IdentityEngine):
        def run(self, in_dir, out_dir, audio, fps, audio_offset=0.0):
            import cv2
            for f in sorted(in_dir.glob("*.png")):
                img = cv2.imread(str(f)).astype(np.int16)
                img[330:360, 200:320] -= 6       # slight darkening near (not on) the specular
                cv2.imwrite(str(out_dir / f.name), np.clip(img, 0, 255).astype(np.uint8))

    job = ShotJob(str(src), str(tmp_path / "out"), {0: BOX})
    run_shot(job, Nudge(), log=lambda *_: None)
    f = sorted(src.glob("*.exr"))[0]
    a, b = read(f), read(tmp_path / "out" / f.name)
    assert (a.pixels[..., :3] != b.pixels[..., :3]).any()
    spec_a, spec_b = a.pixels[190:194, 215:221, :3], b.pixels[190:194, 215:221, :3]
    assert spec_b.min() > 0.8 * spec_a.min() and spec_b.max() > 5.0   # still far above 1.0


def test_command_engine_video_roundtrip(tmp_path):
    src = make_seq(tmp_path, n=5)
    job = ShotJob(str(src), str(tmp_path / "out"), {0: BOX}, fps=23.976, workdir=str(tmp_path / "w"))
    rep = run_shot(job, CommandEngine("cp {in_video} {out_video}"), log=lambda *_: None)
    assert rep["frames"] == 5
    a, b = read(sorted(src.glob("*.exr"))[0]), read(sorted((tmp_path / "out").glob("*.exr"))[0])
    assert np.array_equal(a.pixels[..., 3:], b.pixels[..., 3:])


def test_matrices_match_ocio():
    ocio = pytest.importorskip("PyOpenColorIO")
    cfg = ocio.Config.CreateFromBuiltinConfig("studio-config-latest")
    rgb = np.random.default_rng(0).random((64, 3)).astype(np.float32) * 4
    for name, ocio_name in (("acescg", "ACEScg"), ("aces2065-1", "ACES2065-1")):
        ref = rgb.copy()
        cfg.getProcessor(ocio_name, colour.OCIO_LIN709).getDefaultCPUProcessor().applyRGB(ref)
        pc = colour.PlateColour(name)
        assert np.allclose(pc.to_lin709(rgb), ref, atol=2e-3)
        assert np.allclose(pc.from_lin709(pc.to_lin709(rgb)), rgb, atol=1e-4)
    logc = colour.PlateColour("ARRI LogC4")
    v = np.random.default_rng(2).random((16, 3)).astype(np.float32) * 0.8 + 0.1
    assert np.allclose(logc.from_lin709(logc.to_lin709(v)), v, atol=1e-4)


def test_find_sequence(tmp_path):
    src = make_seq(tmp_path, n=3)
    assert [n for n, _ in exrio.find_sequence(src)] == [1001, 1002, 1003]
    assert [n for n, _ in exrio.find_sequence(src / "sh010.####.exr", first=1002)] == [1002, 1003]
    assert [n for n, _ in exrio.find_sequence(src / "sh010.%04d.exr", last=1001)] == [1001]
