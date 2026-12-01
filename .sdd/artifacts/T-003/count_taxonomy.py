#!/usr/bin/env python3
"""T-003: read-only counts for the proposed Library category tree.

Reads google-fonts/ (tags CSV, METADATA.pb, font file headers),
google-fonts-db.json and an extended-tags dump (see dump-extended-tags.ts).
It writes nothing; it prints Markdown tables to stdout.

Usage (from the repo root):
  npx tsx .sdd/artifacts/T-003/dump-extended-tags.ts > "$SCRATCH/ext.json"
  python3 -I .sdd/artifacts/T-003/count_taxonomy.py "$SCRATCH/ext.json"
"""
import csv
import glob
import json
import os
import re
import struct
import sys
from collections import Counter, defaultdict

ROOT = os.getcwd()
GF = os.path.join(ROOT, "google-fonts")
TAG_THRESHOLD = 50  # proposed minimum score for a Google tag path
COLOR_TABLES = ("COLR", "CPAL", "SVG ", "sbix", "CBDT")

# node id -> (ATypI name, UI label, tag paths, METADATA rule, extended-tag rule)
NODES = [
    ("serif", "Serif (Vox: Classicals + Moderns)", "Serif", ["/Serif/"], "stroke=SERIF|SLAB_SERIF or category=SERIF", "category=serif"),
    ("serif/humanist", "Humanist (Venetian)", "Humanist", ["/Serif/Humanist Venetian"], None, None),
    ("serif/garalde", "Garalde", "Garalde", ["/Serif/Old Style Garalde"], None, None),
    ("serif/transitional", "Réale (Transitional)", "Transitional", ["/Serif/Transitional", "/Serif/Scotch"], None, None),
    ("serif/didone", "Didone (+ Fat Face)", "Didone", ["/Serif/Didone", "/Serif/Modern", "/Serif/Fat Face"], None, None),
    ("serif/slab", "Mécane (Slab)", "Slab", ["/Slab/"], "stroke=SLAB_SERIF", "slab=true"),
    ("serif/slab/clarendon", "Mécane: Clarendon", "Clarendon", ["/Slab/Clarendon"], None, None),
    ("serif/slab/geometric", "Mécane: Geometric", "Geometric slab", ["/Slab/Geometric"], None, None),
    ("serif/slab/humanist", "Mécane: Humanist", "Humanist slab", ["/Slab/Humanist"], None, None),
    ("sans", "Linéale (Sans serif)", "Sans", ["/Sans/Grotesque", "/Sans/Neo Grotesque", "/Sans/Geometric", "/Sans/Humanist", "/Sans/Rounded", "/Sans/Superellipse"], "stroke=SANS_SERIF or category=SANS_SERIF", "category=sans-serif"),
    ("sans/grotesque", "Linéale: Grotesque", "Grotesque", ["/Sans/Grotesque"], None, None),
    ("sans/neo-grotesque", "Linéale: Neo-grotesque", "Neo-grotesque", ["/Sans/Neo Grotesque"], None, None),
    ("sans/geometric", "Linéale: Geometric", "Geometric", ["/Sans/Geometric", "/Sans/Superellipse"], None, None),
    ("sans/humanist", "Linéale: Humanist", "Humanist", ["/Sans/Humanist"], None, None),
    ("sans/rounded", "(not Vox) Rounded", "Rounded", ["/Sans/Rounded"], None, None),
    ("glyphic", "Incise / Glyphic", "Glyphic", ["/Sans/Glyphic"], None, None),
    ("script", "Scripte + Manuaire (Calligraphics)", "Script", ["/Script/"], "category=HANDWRITING or classifications=HANDWRITING", "category=script"),
    ("script/formal", "Scripte (Formal)", "Formal", ["/Script/Formal"], None, None),
    ("script/informal", "Manuaire / Handwritten", "Informal / Handwritten", ["/Script/Informal", "/Script/Handwritten"], None, None),
    ("script/upright", "(not Vox) Upright script", "Upright", ["/Script/Upright Script"], None, None),
    ("blackletter", "Fraktur / Gaelic (Gothic)", "Blackletter", ["/Theme/Blackletter"], None, None),
    ("display", "Display (Graphic / Decorative)", "Display", ["/Theme/Stencil", "/Theme/Inline", "/Theme/Shaded", "/Theme/Pixel", "/Theme/Woodtype", "/Theme/Tuscan", "/Theme/Brush"], "category=DISPLAY or classifications=DISPLAY", "category=display"),
    ("display/stencil", "Graphic: Stencil", "Stencil", ["/Theme/Stencil"], None, None),
    ("display/inline-shaded", "Graphic: Inline / Shaded", "Inline / Shaded", ["/Theme/Inline", "/Theme/Shaded"], None, None),
    ("display/pixel", "Graphic: Pixel", "Pixel", ["/Theme/Pixel"], None, None),
    ("display/woodtype", "Graphic: Woodtype (+ Tuscan)", "Woodtype", ["/Theme/Woodtype", "/Theme/Tuscan"], None, None),
    ("display/brush", "Graphic: Brush", "Brush", ["/Theme/Brush"], None, None),
    ("monospace", "(not Vox) Monospace", "Monospace", ["/Monospace/Monospace"], "category=MONOSPACE or classifications=MONOSPACE", "category=monospace"),
]

# "Text" usage tag thresholds (on the regular style; contrast = thin/thick, 1 = monoline)
TEXT = {
    "contrast_min": 0.25,      # thick/thin <= 4
    "xheight_min": 0.40, "xheight_max": 0.58,  # x-height / em
    "weight_min": 0.25, "weight_max": 0.48,    # fill ratio of "o" at the regular style
    "styles_min": 4,
}
NOT_TEXT_TAGS = ("/Script/", "/Theme/", "/Special use/")


def read_tags():
    """family -> {tag path: max score over all axis rows}."""
    tags = defaultdict(dict)
    with open(os.path.join(GF, "tags/all/families.csv"), newline="", encoding="utf-8") as fh:
        for row in csv.reader(fh):
            if len(row) < 4:
                continue
            fam, _axes, path, score = row[:4]
            try:
                s = float(score)
            except ValueError:
                continue
            tags[fam][path] = max(s, tags[fam].get(path, 0))
    return tags


def read_metadata():
    """directory (e.g. ofl/lora) -> parsed METADATA fields."""
    meta = {}
    for p in glob.glob(os.path.join(GF, "*/*/METADATA.pb")):
        txt = open(p, encoding="utf-8").read()
        d = os.path.relpath(os.path.dirname(p), GF)
        fonts = re.findall(r'fonts \{\s*name: "[^"]*"\s*style: "(\w+)"\s*weight: (\d+)', txt)
        axes = re.findall(r'axes \{\s*tag: "(\w+)"\s*min_value: ([\d.]+)\s*max_value: ([\d.]+)', txt)
        meta[d] = {
            "name": re.search(r'^name: "([^"]*)"', txt, re.M).group(1),
            "category": re.findall(r'^category: "(\w+)"', txt, re.M),
            "stroke": (re.findall(r'^stroke: "(\w+)"', txt, re.M) or [None])[0],
            "classifications": re.findall(r'^classifications: "(\w+)"', txt, re.M),
            "styles": {s for s, _ in fonts},
            "weights": {int(w) for _, w in fonts},
            "axes": {t: (float(a), float(b)) for t, a, b in axes},
        }
    return meta


def style_count(m):
    weights = set(m["weights"])
    if "wght" in m["axes"]:
        lo, hi = m["axes"]["wght"]
        weights |= {w for w in range(100, 1000, 100) if lo <= w <= hi}
    return len(weights) * max(1, len(m["styles"]))


def sfnt_info(path):
    """Table tags and OS/2 PANOSE of the first face of a font file."""
    with open(path, "rb") as fh:
        head = fh.read(12)
        if head[:4] == b"ttcf":
            fh.seek(12)
            off = struct.unpack(">I", fh.read(4))[0]
            fh.seek(off)
            head = fh.read(12)
        num = struct.unpack(">H", head[4:6])[0]
        recs = fh.read(16 * num)
        tables = {}
        for i in range(num):
            tag, _cs, off, ln = struct.unpack(">4sIII", recs[16 * i:16 * i + 16])
            tables[tag.decode("latin-1")] = off
        panose = None
        if "OS/2" in tables:
            fh.seek(tables["OS/2"] + 32)
            panose = list(fh.read(10))
    return set(tables), panose


def scan_files():
    files = {}
    for ext in ("ttf", "otf", "ttc"):
        for p in glob.glob(os.path.join(GF, f"*/*/*.{ext}")):
            files[os.path.relpath(p, GF)] = sfnt_info(p)
    return files


def has_tag(ftags, prefixes, threshold):
    return any(s >= threshold for t, s in ftags.items() for pre in prefixes if t.startswith(pre))


def meta_rule(node_id, m):
    cat, cls, st = m["category"], m["classifications"], m["stroke"]
    rules = {
        "serif": st in ("SERIF", "SLAB_SERIF") or "SERIF" in cat,
        "serif/slab": st == "SLAB_SERIF",
        "sans": st == "SANS_SERIF" or "SANS_SERIF" in cat,
        "script": "HANDWRITING" in cat or "HANDWRITING" in cls,
        "display": "DISPLAY" in cat or "DISPLAY" in cls,
        "monospace": "MONOSPACE" in cat or "MONOSPACE" in cls,
    }
    return rules.get(node_id, False)


def ext_rule(node_id, ext):
    if not ext:
        return False
    cat, slab = ext.get("category"), ext.get("slab")
    rules = {"serif": cat == "serif", "serif/slab": slab, "sans": cat == "sans-serif",
             "script": cat == "script", "display": cat == "display", "monospace": cat == "monospace"}
    return bool(rules.get(node_id, False))


def regular_font(fonts):
    return min(fonts, key=lambda f: (f.get("style") != "normal", abs(f.get("weight", 400) - 400), f["filePath"]))


def build_families(db, meta, ext_dump):
    fams = defaultdict(list)
    for f in db["fonts"]:
        fams[os.path.dirname(f["filePath"])].append(f)
    out = {}
    for d, fonts in fams.items():
        if d not in meta:
            continue
        reg = regular_font(fonts)
        out[d] = {"meta": meta[d], "reg": reg, "ext": ext_dump.get(reg["filePath"]), "files": [f["filePath"] for f in fonts]}
    return out


def text_check(fam, ftags):
    m, reg = fam["meta"], fam["reg"]
    met = reg.get("metrics") or {}
    c, x, w = met.get("contrast"), met.get("xHeight"), met.get("weight")
    reasons = {
        "category": bool(set(m["category"]) & {"SERIF", "SANS_SERIF"}) and not ({"DISPLAY", "HANDWRITING", "SYMBOLS"} & set(m["classifications"])),
        "no_theme_script": not has_tag(ftags, NOT_TEXT_TAGS, TAG_THRESHOLD),
        "contrast": c is not None and c >= TEXT["contrast_min"],
        "xheight": x is not None and TEXT["xheight_min"] <= x <= TEXT["xheight_max"],
        "weight": w is not None and TEXT["weight_min"] <= w <= TEXT["weight_max"],
        "styles": style_count(m) >= TEXT["styles_min"],
        "italic": "italic" in m["styles"] or "ital" in m["axes"] or "slnt" in m["axes"],
    }
    return all(reasons.values()), reasons


def main():
    ext_dump = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else {}
    db = json.load(open(os.path.join(ROOT, "google-fonts-db.json"), encoding="utf-8"))
    tags = read_tags()
    meta = read_metadata()
    fams = build_families(db, meta, ext_dump)
    n = len(fams)
    print(f"DB fonts: {len(db['fonts'])}; DB families (directories with METADATA.pb): {n}")
    print(f"Families with any tag row in families.csv: {sum(1 for f in fams.values() if f['meta']['name'] in tags)}\n")

    print(f"## Node counts (Google DB families; tag score >= {TAG_THRESHOLD} unless noted)\n")
    print("| Node | Tag >=1 | Tag >=50 | METADATA | Extended | Union (tag>=50 or METADATA or ext) |")
    print("|---|---:|---:|---:|---:|---:|")
    for nid, _atypi, _label, prefixes, mrule, erule in NODES:
        t1 = t50 = mc = ec = un = 0
        for fam in fams.values():
            ft = tags.get(fam["meta"]["name"], {})
            a, b = has_tag(ft, prefixes, 1), has_tag(ft, prefixes, TAG_THRESHOLD)
            mm = meta_rule(nid, fam["meta"]) if mrule else False
            ee = ext_rule(nid, fam["ext"]) if erule else False
            t1 += a; t50 += b; mc += mm; ec += ee; un += (b or mm or ee)
        print(f"| {nid} | {t1} | {t50} | {mc if mrule else '-'} | {ec if erule else '-'} | {un} |")

    # Families with no node at all (score >= threshold, or METADATA, or ext for top level)
    top = [x for x in NODES if "/" not in x[0]]
    orphan = 0
    for fam in fams.values():
        ft = tags.get(fam["meta"]["name"], {})
        if not any(has_tag(ft, p, TAG_THRESHOLD) or (mr and meta_rule(i, fam["meta"])) for i, _, _, p, mr, _ in top):
            orphan += 1
    print(f"\nFamilies in no top-level node: {orphan}")
    leaf_less = Counter()
    for nid, _a, _l, prefixes, _m, _e in NODES:
        if nid in ("serif", "sans", "script", "display"):
            for fam in fams.values():
                ft = tags.get(fam["meta"]["name"], {})
                if meta_rule(nid, fam["meta"]) and not has_tag(ft, prefixes, TAG_THRESHOLD):
                    leaf_less[nid] += 1
    print("Families in a top node by METADATA but with no leaf tag >= threshold: " + ", ".join(f"{k} {v}" for k, v in leaf_less.items()))

    # Purpose / Easy Reading
    easy = [f["meta"]["name"] for f in fams.values() if tags.get(f["meta"]["name"], {}).get("/Purpose/Easy Reading", 0) >= 1]
    print(f"\n## Text\n\n/Purpose/Easy Reading (any score): {len(easy)}: {', '.join(sorted(easy))}")
    passed, fails = [], Counter()
    for fam in fams.values():
        ok, why = text_check(fam, tags.get(fam["meta"]["name"], {}))
        if ok:
            passed.append(fam["meta"]["name"])
        for k, v in why.items():
            fails[k] += (not v)
    print(f"Text thresholds: {TEXT}")
    print(f"Text (all rules): {len(passed)} families; Text or Easy Reading: {len(set(passed) | set(easy))}")
    print("Families that fail each rule: " + ", ".join(f"{k} {v}" for k, v in fails.items()))
    print("Text examples: " + ", ".join(sorted(passed)[:: max(1, len(passed) // 40)]))
    for probe in ("Roboto", "Open Sans", "Inter", "Lora", "Merriweather", "Source Serif 4", "EB Garamond", "Noto Serif", "PT Serif", "Literata", "Atkinson Hyperlegible", "Abril Fatface", "Lobster", "Bodoni Moda", "Playfair Display", "Roboto Mono"):
        fam = next((f for f in fams.values() if f["meta"]["name"] == probe), None)
        if fam:
            ok, why = text_check(fam, tags.get(probe, {}))
            met = fam["reg"].get("metrics") or {}
            fail = [k for k, v in why.items() if not v]
            print(f"- {probe}: {'TEXT' if ok else 'no'} (contrast {met.get('contrast')!s:.5}, x {met.get('xHeight')!s:.5}, wt {met.get('weight')!s:.5}, styles {style_count(fam['meta'])}) {'fails: ' + ', '.join(fail) if fail else ''}")

    # Color fonts and PANOSE (file scan)
    files = scan_files()
    color = {p: t & set(COLOR_TABLES) for p, (t, _) in files.items() if t & set(COLOR_TABLES)}
    print(f"\n## Color fonts\n\nFont files scanned: {len(files)}; with a color table: {len(color)}")
    for t in COLOR_TABLES:
        print(f"- `{t.strip()}`: {sum(1 for s in color.values() if t in s)}")
    cfam = sorted({os.path.dirname(p) for p in color})
    print(f"Color families (directories): {len(cfam)}; in the DB: {sum(1 for d in cfam if d in fams)}")
    print("Color files: " + ", ".join(sorted(os.path.basename(p) + ' [' + '+'.join(sorted(s)).replace(' ', '') + ']' for p, s in color.items())))

    print("\n## PANOSE agreement (regular file of each DB family)\n")
    pan_set = 0
    agree = defaultdict(Counter)
    for d, fam in fams.items():
        info = files.get(fam["reg"]["filePath"])
        if not info or not info[1] or not any(info[1]):
            continue
        pan_set += 1
        kind, serif = info[1][0], info[1][1]
        ft = tags.get(fam["meta"]["name"], {})
        for nid, _a, _l, prefixes, mrule, _e in NODES:
            if has_tag(ft, prefixes, TAG_THRESHOLD) or (mrule and meta_rule(nid, fam["meta"])):
                agree[nid][f"{kind}/{serif}"] += 1
    print(f"DB families whose regular file has a non-zero PANOSE: {pan_set} of {n}")
    print("Most common PANOSE (familyType/serifStyle) per node:")
    for nid, cnt in agree.items():
        print(f"- {nid}: " + ", ".join(f"{k}×{v}" for k, v in cnt.most_common(4)) + f" (n={sum(cnt.values())})")


if __name__ == "__main__":
    main()
