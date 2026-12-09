import sys, json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import uharfbuzz as hb, io

D = sys.argv[1]
OPSZ = float(sys.argv[2])
EM = 28.0          # wm font-size in u (14 / .5)
XU = 14.0          # x-height in u
BASE, X0 = 27.0, 30.0

def inst(path, loc):
    f = TTFont(path)
    f = instantiateVariableFont(f, loc)
    buf = io.BytesIO(); f.save(buf); data = buf.getvalue()
    return TTFont(io.BytesIO(data)), data

def run(font, data, text, x, track_em, feats):
    upm = font['head'].unitsPerEm
    xh = font['OS/2'].sxHeight
    s = XU / xh                       # font-size-adjust: x-height -> 14 u
    face = hb.Face(data); hf = hb.Font(face)
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
    hb.shape(hf, b, feats)
    gs = font.getGlyphSet(); order = font.getGlyphOrder()
    pen = SVGPathPen(gs, ntos=lambda v: ('%.2f' % v).rstrip('0').rstrip('.'))
    bp = BoundsPen(gs)
    for info, pos in zip(b.glyph_infos, b.glyph_positions):
        name = order[info.codepoint]
        t = (s, 0, 0, -s, x + pos.x_offset * s, BASE - pos.y_offset * s)
        gs[name].draw(TransformPen(pen, t)); gs[name].draw(TransformPen(bp, t))
        x += pos.x_advance * s + track_em * EM
    return pen.getCommands(), x, bp.bounds, xh, upm

fr, frd = inst(f'{D}/Fraunces-Italic.ttf', {'wght': 500, 'opsz': OPSZ, 'SOFT': 100, 'WONK': 1})
jb, jbd = inst(f'{D}/JetBrainsMono.ttf', {'wght': 400})
p1, x, b1, xh1, u1 = run(fr, frd, 'font', X0, -0.01, {})
p2, x2, b2, xh2, u2 = run(jb, jbd, 'gauge', x + 0.04 * EM, 0, {'calt': False, 'liga': False})
print(json.dumps({'font': p1, 'gauge': p2, 'b1': b1, 'b2': b2, 'end': x2,
  'left': b1[0], 'right': b2[2],
  'xh': [xh1, u1, xh2, u2]}))
