import re, json, pathlib

SRC = pathlib.Path("/home/algayalm/Työpöytä/Market-Entry/newContent/Tradelomacy-Website (5).html")
OUT_CSS = pathlib.Path("apps/web/src/features/marketing/marketing.css")
JSON_SRC = pathlib.Path("/home/algayalm/Työpöytä/Market-Entry/newContent/Tradelomacy-Website-Content.json")
OUT_JSON = pathlib.Path("apps/web/public/tradelomacy-content.json")

html = SRC.read_text(encoding="utf-8")
css = re.search(r"<style>(.*?)</style>", html, re.S).group(1)


def scope_selectors(sel):
    parts = [p.strip() for p in sel.split(",")]
    res = []
    for p in parts:
        if not p:
            continue
        if p in (":root", "html", "body"):
            res.append(p)
            continue
        comps = re.split(r"(\s*[>+~]\s*|\s+)", p)
        new = []
        for tok in comps:
            if tok.strip() == "" or re.match(r"^[>+~]?\s*$", tok):
                new.append(tok)
            else:
                new.append(".tl " + tok)
        res.append("".join(new))
    return ", ".join(res)


def parse(s):
    out = []
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if c == "@":
            j = s.find("{", i)
            at = s[i:j].strip()
            depth = 0
            k = j
            while k < n:
                if s[k] == "{":
                    depth += 1
                elif s[k] == "}":
                    depth -= 1
                    if depth == 0:
                        break
                k += 1
            body = s[j + 1:k]
            if at.startswith(("@media", "@supports")):
                out.append(at + " {\n" + parse(body) + "}\n")
            else:
                out.append(at + " {\n" + body + "}\n")
            i = k + 1
        elif c == "}":
            i += 1
        else:
            j = s.find("{", i)
            if j == -1:
                break
            sel = s[i:j].strip()
            depth = 0
            k = j
            while k < n:
                if s[k] == "{":
                    depth += 1
                elif s[k] == "}":
                    depth -= 1
                    if depth == 0:
                        break
                k += 1
            body = s[j + 1:k]
            out.append(scope_selectors(sel) + " { " + body.strip() + " }\n")
            i = k + 1
    return "".join(out)


scoped = parse(css)
OUT_CSS.write_text(scoped, encoding="utf-8")

data = json.loads(JSON_SRC.read_text(encoding="utf-8"))

# --- Externalise embedded assets -------------------------------------------
# The content JSON used to carry every image/video as a base64 data URI
# (~6.4 MB). Each asset is now written to apps/web/public/media/ and the JSON
# holds a URL instead. Raster photos are re-encoded as WebP (max width capped)
# so they download fast; SVG and video are written byte-for-byte.
import base64, io
from PIL import Image

MEDIA_DIR = pathlib.Path("apps/web/public/media")
PHOTO_MAX_WIDTH = 2000   # hero/vision photos; source vision photo is 5000px
WEBP_QUALITY = 80
MIME_EXT = {"image/svg+xml": "svg", "video/mp4": "mp4", "video/webm": "webm"}

MEDIA_DIR.mkdir(parents=True, exist_ok=True)
for stale in MEDIA_DIR.glob("*"):
    stale.unlink()  # regenerate from scratch so removed assets don't linger

# Assets the site no longer renders. Dropped here so they never reach the
# output, even though the source content JSON still carries them.
UNUSED_ASSETS = {"processVideo"}
for key in UNUSED_ASSETS:
    data.get("assets", {}).pop(key, None)

for key, value in list(data.get("assets", {}).items()):
    if not isinstance(value, str) or not value.startswith("data:"):
        continue
    header, b64 = value.split(",", 1)
    mime = header[5:].split(";")[0]
    raw = base64.b64decode(b64)
    if mime.startswith("image/") and mime not in MIME_EXT:
        im = Image.open(io.BytesIO(raw))
        if im.width > PHOTO_MAX_WIDTH:
            im = im.resize((PHOTO_MAX_WIDTH, round(im.height * PHOTO_MAX_WIDTH / im.width)), Image.LANCZOS)
        name = f"{key}.webp"
        im.convert("RGB").save(MEDIA_DIR / name, "WEBP", quality=WEBP_QUALITY, method=6)
    else:
        name = f"{key}.{MIME_EXT.get(mime, 'bin')}"
        (MEDIA_DIR / name).write_bytes(raw)
    data["assets"][key] = f"/media/{name}"

print("MEDIA:", {p.name: p.stat().st_size for p in sorted(MEDIA_DIR.glob("*"))})

OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
OUT_JSON.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")

print("CSS bytes:", OUT_CSS.stat().st_size, "scoped rules:", scoped.count("}"))
print("JSON bytes:", OUT_JSON.stat().st_size)

f = data["forms"]
print("\nSTART fields:")
for x in f["start"]["fields"]:
    print("  ", {k: x.get(k) for k in ("name", "label", "kind", "required", "placeholder")})
print("\nORG types:", f["organization"]["types"])
print("ORG support:", f["organization"]["support"])
print("\nPAGES:")
for pk, pv in data["pages"].items():
    print("  ", pk, "label=", pv.get("label"), "secs=", [s.get("type") for s in pv.get("sections", [])])
print("\nNAV:", json.dumps([{"label": n["label"], "href": n["href"], "children": [c["href"] for c in (n.get("children") or [])]} for n in data["global"]["nav"]], ensure_ascii=False))
