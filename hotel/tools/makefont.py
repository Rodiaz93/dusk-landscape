"""Builds css/font.css from glyphs.txt: one pixel is 100 units, a 13-pixel line, 10 pixels to the em."""
import base64, io, pathlib, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

here = pathlib.Path(__file__).parent
PX, EM = 100, 1000
NAMES = {
    '.': 'period', ',': 'comma', ':': 'colon', ';': 'semicolon', '!': 'exclam', '?': 'question',
    "'": 'quotesingle', '"': 'quotedbl', '-': 'hyphen', '(': 'parenleft', ')': 'parenright', '/': 'slash',
    '&': 'ampersand', '+': 'plus', '=': 'equal', '*': 'asterisk', '%': 'percent', '#': 'numbersign', '$': 'dollar',
}
CODES = {
    'exclamdown': 0xA1, 'questiondown': 0xBF, 'quoteleft': 0x2018, 'quoteright': 0x2019, 'quotedblleft': 0x201C,
    'quotedblright': 0x201D, 'guillemotleft': 0xAB, 'guillemotright': 0xBB, 'guilsinglright': 0x203A,
    'endash': 0x2013, 'emdash': 0x2014, 'ellipsis': 0x2026, 'periodcentered': 0xB7, 'numero': 0x2116,
    'degree': 0xB0, 'multiply': 0xD7, 'arrowup': 0x2191, 'arrowdown': 0x2193, 'arrowleft': 0x2190,
    'arrowright': 0x2192, 'music': 0x266A, 'heart': 0x2665, 'bullet': 0x2022, 'key': 0x26BF, 'moon': 0x263E,
    'sun': 0x2600, 'dotlessi': 0x131,
}
DIGITS = 'zero one two three four five six seven eight nine'.split()
MARKS = {  # rows count up from the gap above the letter
    'acute': ['.#', '#.'], 'grave': ['#.', '.#'], 'circ': ['.#.', '#.#'], 'tilde': ['.#.#', '#.#.'],
    'dier': ['#.#'], 'ring': ['.#.', '#.#', '.#.'],
}
ACCENTED = {
    'acute': 'aeiouyAEIOUY', 'grave': 'aA', 'circ': 'aeoAEO', 'tilde': 'anoANO', 'dier': 'uUoO',
}
COMBINED = {
    'acute': dict(zip('aeiouyAEIOUY', 'áéíóúýÁÉÍÓÚÝ')), 'grave': dict(zip('aA', 'àÀ')),
    'circ': dict(zip('aeoAEO', 'âêôÂÊÔ')), 'tilde': dict(zip('anoANO', 'ãñõÃÑÕ')), 'dier': dict(zip('uUoO', 'üÜöÖ')),
}


def read():
    glyphs, name = {}, None
    for line in (here / 'glyphs.txt').read_text().splitlines():
        if line.startswith('= '):
            name = line[2:]
            glyphs[name] = []
        elif name is not None and not line.startswith('# C'):
            glyphs[name].append(line)
    return {k: {(x, 6 - y) for y, row in enumerate(v) for x, c in enumerate(row) if c == '#'} for k, v in glyphs.items()}


def main():
    raw = read()
    cells = {}
    cmap = {}
    for key, px in raw.items():
        if len(key) == 1 and key in NAMES:
            name, code = NAMES[key], ord(key)
        elif key.isdigit():
            name, code = DIGITS[int(key)], ord(key)
        elif len(key) == 1:
            name, code = key, ord(key)
        else:
            name, code = key, CODES[key]
        cells[name] = px
        cmap[code] = name

    for mark, table in COMBINED.items():
        for base, char in table.items():
            body = raw['dotlessi'] if base == 'i' else raw[base]
            width = max(x for x, _ in body) + 1
            rows = MARKS[mark]
            top = 7 if base.isupper() else 5
            mw = max(len(r) for r in rows)
            left = (width - mw + 1) // 2
            px = set(body)
            for i, row in enumerate(reversed(rows)):
                for x, c in enumerate(row):
                    if c == '#':
                        px.add((left + x, top + 1 + i))
            shift = -min(0, min(x for x, _ in px))
            name = f'uni{ord(char):04X}'
            cells[name] = {(x + shift, y) for x, y in px}
            cmap[ord(char)] = name
    for base, char in (('c', 'ç'), ('C', 'Ç')):
        mid = 2 if base == 'c' else 3
        name = f'uni{ord(char):04X}'
        cells[name] = set(raw[base]) | {(mid, -1), (mid - 1, -2)}
        cmap[ord(char)] = name
    for char, base in (('ª', 'a'), ('º', 'o')):
        name = f'uni{ord(char):04X}'
        cells[name] = {(x, y + 3) for x, y in ({(0, 0), (1, 0), (2, 0), (0, 2), (2, 2), (0, 1), (2, 1), (1, 3)} if base == 'o'
                                              else {(0, 0), (1, 0), (2, 0), (2, 1), (0, 1), (1, 2), (2, 2), (0, 3), (1, 3)})}
        cmap[ord(char)] = name

    def draw(px):
        pen = TTGlyphPen(None)
        # one rectangle a horizontal run keeps the outline small and never overlaps
        for y in sorted({y for _, y in px}):
            xs = sorted(x for x, yy in px if yy == y)
            start = prev = xs[0]
            for x in xs[1:] + [None]:
                if x is not None and x == prev + 1:
                    prev = x
                    continue
                x0, x1, y0, y1 = start * PX, (prev + 1) * PX, y * PX, (y + 1) * PX
                pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()
                start = prev = x
        return pen.glyph()

    glyf, metrics = {'.notdef': draw({(0, 0), (1, 0), (2, 0), (0, 6), (1, 6), (2, 6)}), 'space': TTGlyphPen(None).glyph()}, {}
    metrics['.notdef'], metrics['space'] = (400, 0), (300, 0)
    cmap[0x20] = cmap[0xA0] = 'space'
    for name, px in cells.items():
        glyf[name] = draw(px)
        metrics[name] = ((max(x for x, _ in px) + 2) * PX, min(x for x, _ in px) * PX)
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(['.notdef', 'space', *cells])
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyf)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=1000, descent=-300)
    fb.setupNameTable({'familyName': 'Crepusculo', 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=1000, sTypoDescender=-300, sTypoLineGap=0, usWinAscent=1100, usWinDescent=300, sxHeight=500, sCapHeight=700)
    fb.setupPost()
    fb.font.flavor = 'woff2'
    out = io.BytesIO()
    fb.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    (here.parent / 'css' / 'font.css').write_text(
        '/* Crepúsculo, drawn for this hotel. Built by tools/makefont.py from tools/glyphs.txt. */\n'
        "@font-face{font-family:Crepusculo;font-display:block;src:url(data:font/woff2;base64," + data + ") format('woff2')}\n")
    print(len(cells), 'glyphs,', len(out.getvalue()), 'bytes')


main()
