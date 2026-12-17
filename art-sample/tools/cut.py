"""Cut ink elements out of public-domain museum paintings.

For every entry in cuts.json: crop the source, estimate the local paper/silk
colour, and turn paper transparent: alpha = ink density, colour = the ink with
the paper divided out, so the stroke can be laid on any other ground.

usage: python3 -I cut.py <source-dir> <out-dir> [ids...]
"""
import json, os, sys
import numpy as np, cv2
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))


def paper_estimate(img, k):
    """Local paper colour: the brightest smooth surface around each pixel."""
    h, w = img.shape[:2]
    f = max(1, int(round(k / 24)))
    small = cv2.resize(img, (max(2, w // f), max(2, h // f)), interpolation=cv2.INTER_AREA)
    L = small.mean(axis=2)
    r = max(3, int(k / f) | 1)
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))
    Lmax = cv2.dilate(L, ker)
    Lmax = cv2.GaussianBlur(Lmax, (0, 0), r / 2)
    near = (L > Lmax - 0.06).astype(np.float32)
    wsum = cv2.GaussianBlur(near, (0, 0), r / 2) + 1e-4
    col = np.stack([cv2.GaussianBlur(small[..., c] * near, (0, 0), r / 2) / wsum for c in range(3)], -1)
    # scale paper colour so its luminance matches the bright envelope
    col *= (Lmax / (col.mean(axis=2) + 1e-4))[..., None]
    return cv2.resize(col, (w, h), interpolation=cv2.INTER_CUBIC)


def cut(spec, src_dir):
    im = np.asarray(Image.open(os.path.join(src_dir, f"{spec['src']}.jpg")).convert("RGB")).astype(np.float32) / 255
    x0, y0, x1, y1 = spec["box"]
    H, W = im.shape[:2]
    m = int(max(x1 - x0, y1 - y0) * 0.15)
    X0, Y0, X1, Y1 = max(0, x0 - m), max(0, y0 - m), min(W, x1 + m), min(H, y1 + m)
    big = im[Y0:Y1, X0:X1]
    P = paper_estimate(big, spec.get("k", max(x1 - x0, y1 - y0) / 6))
    img = big[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0]
    P = P[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0]
    L, PL = img.mean(axis=2), np.maximum(P.mean(axis=2), 0.05)
    raw = np.clip(1 - L / PL, 0, 1)
    raw = cv2.GaussianBlur(raw, (0, 0), spec.get("soft", 0.8))
    # ink colour with the paper divided out
    ar = np.maximum(raw, 0.02)[..., None]
    ink = np.clip((img - P * (1 - ar)) / ar, 0, 1)
    dark = np.array(spec.get("inkcol", [0.10, 0.09, 0.10]), np.float32)
    wgt = np.clip((raw - 0.03) / 0.25, 0, 1)[..., None]
    ink = ink * wgt + dark * (1 - wgt)
    t0, gain, gam = spec.get("t0", 0.05), spec.get("gain", 1.0), spec.get("gamma", 0.9)
    a = np.clip((raw - t0) / (1 - t0), 0, 1) ** gam * gain
    a = np.clip(a, 0, 1)
    # ink-presence mask: keep strokes and the wash right around them, drop the
    # faint silk weave and stains that would otherwise show as a grey box
    th = spec.get("t_hi", t0 + 0.14)
    sig = spec.get("reach", 0.012) * max(a.shape)
    pres = cv2.GaussianBlur((raw > th).astype(np.float32), (0, 0), sig)
    pres = np.clip((pres - 0.015) / 0.12, 0, 1)
    a *= pres * pres * (3 - 2 * pres)
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # erase boxes (seals, inscriptions) in source coordinates
    if spec.get("erase"):
        er = np.ones_like(a)
        for ex0, ey0, ex1, ey1 in spec["erase"]:
            er[max(0, ey0 - y0):max(0, ey1 - y0), max(0, ex0 - x0):max(0, ex1 - x0)] = 0
        er = cv2.GaussianBlur(er, (0, 0), 0.015 * max(a.shape))
        a *= np.clip((er - 0.5) * 2.2 + 0.5, 0, 1)
    # keep polygon (source coordinates), feathered
    if "keep" in spec:
        mk = np.zeros((h, w), np.uint8)
        pts = np.array([[px - x0, py - y0] for px, py in spec["keep"]], np.int32)
        cv2.fillPoly(mk, [pts], 255)
        fe = spec.get("feather", 0.02) * max(w, h)
        a *= cv2.GaussianBlur(mk.astype(np.float32) / 255, (0, 0), fe)
    # soft edges so cut-off strokes fade instead of ending on a straight line
    ef = spec.get("edge", 0.04)
    fl, fr, ft, fb = spec.get("fade", [ef, ef, ef, ef])
    def ramp(v, n):
        return np.clip(v / max(1.0, n), 0, 1) ** 1.5 if n > 0 else 1
    a *= ramp(xx, fl * w) * ramp(w - 1 - xx, fr * w) * ramp(yy, ft * h) * ramp(h - 1 - yy, fb * h)
    if spec.get("desat", 0):
        g = ink.mean(axis=2, keepdims=True); d = spec["desat"]
        ink = ink * (1 - d) + g * d
    out = np.dstack([ink, a])
    # trim empty margins
    ys, xs = np.where(a > 0.02)
    if len(xs):
        pad = 4
        out = out[max(0, ys.min() - pad):ys.max() + pad, max(0, xs.min() - pad):xs.max() + pad]
    pil = Image.fromarray((out * 255 + 0.5).astype(np.uint8), "RGBA")
    if "w" in spec or "h" in spec:
        s = spec["w"] / pil.size[0] if "w" in spec else spec["h"] / pil.size[1]
        pil = pil.resize((max(1, int(pil.size[0] * s)), max(1, int(pil.size[1] * s))), Image.LANCZOS)
    return pil


def ground(spec, src_dir):
    im = Image.open(os.path.join(src_dir, f"{spec['src']}.jpg")).convert("RGB")
    g = im.crop(tuple(spec["box"]))
    return g.resize(tuple(spec["size"]), Image.LANCZOS)


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    only = set(sys.argv[3:])
    specs = json.load(open(os.path.join(HERE, "cuts.json")))
    os.makedirs(out, exist_ok=True)
    for s in specs:
        if only and s["id"] not in only:
            continue
        if s.get("kind") == "ground":
            ground(s, src).save(os.path.join(out, s["id"] + ".jpg"), quality=88)
        else:
            p = cut(s, src); p.save(os.path.join(out, s["id"] + ".png"), optimize=True)
        print(s["id"], flush=True)
