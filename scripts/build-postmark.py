# /// script
# dependencies = ["fonttools[woff]==4.69.1"]
# ///
"""Rebuild the name and initials with `uv run scripts/build-postmark.py`.

The shared font keeps the animated letters and the selectable heading
on identical baselines. Nothing needs to run at build or browsing time.
"""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path

# Each letter is drawn in a 100-unit em. The baseline is y=90, down is positive.
# Advances already include the optical spacing for this single word.
letters = {
    'T': (51, """
        M 7 32 C 3 32 2 26 8 24 C 21 19 64 13 84 14 Q 97 15 94 18
        C 93 20 78 19 55 23 Q 27 27 7 32 Z
        M 48 21 C 53 18 57 21 54 26 Q 36 51 25 84
        C 23 91 28 95 22 95 C 10 94 35 39 48 21 Z"""),
    'e': (41, """
        M 8 76 C 19 75 39 60 31 57 C 23 54 0 88 15 87
        C 24 87 39 76 49 66 Q 55 62 51 69
        C 44 78 26 93 13 93 C -8 93 9 56 27 52
        C 47 47 44 68 12 79 Q 5 81 8 76 Z"""),
    'j': (24, """
        M 15 58 Q 20 50 23 54 Q 25 56 21 63
        C 12 85 -3 127 -29 130 C -47 132 -41 106 15 82
        L 28 77 Q 31 77 29 80
        C -4 96 -36 114 -32 123 C -28 131 -9 109 -3 98 Q 6 82 15 58 Z
        M 26 39 C 21 39 22 31 29 29 C 37 28 32 38 26 39 Z"""),
    'a': (46, """
        M34 59 C33 45 12 71 8 83 C6 91 27 72 36 57
        Q40 50 44 54 C47 57 29 81 35 84 Q39 86 54 71
        Q59 67 56 73 C50 83 37 94 31 90 Q25 87 29 76
        C18 87 11 94 4 91 C-9 85 21 43 35 50
        Q41 53 37 61 Q34 65 34 59 Z"""),
    's': (35, """
        M31 56 C28 47 10 62 16 69 C26 78 36 85 13 92
        C-3 97 -6 88 4 86 Q7 85 7 88 Q23 87 17 80
        C11 74 4 70 11 61 C20 50 34 44 36 52 Q37 58 32 59 Z"""),
    't': (34, """
        M35 18 C40 11 46 14 43 21 C27 46 9 83 15 84
        Q18 85 38 65 C43 60 44 64 40 69
        C25 86 18 93 10 91 C-3 88 14 54 35 18 Z
        M4 46 C-1 43 4 38 10 38 Q41 34 52 36 Q59 38 49 40
        Q16 44 4 46 Z"""),
    'k': (46, """
        M1 89 C-3 83 27 22 34 13 C38 8 45 10 42 16 Q25 46 19 62
        C38 41 54 43 49 55 C45 63 27 68 25 69
        C19 72 33 88 41 86 Q48 86 44 90 C34 100 12 79 15 69
        C16 65 35 62 39 54 C31 54 15 70 9 86 Q6 95 1 89 Z"""),
    '.': (16, """
        M5 90 C-2 89 3 79 10 79 C17 79 12 92 5 90 Z"""),
}

def build(dest):
    font = FontBuilder(1000, isTTF=True)
    outlines, metrics, mapping = {}, {}, {}
    for letter, (advance, outline) in {'': (50, ''), **letters}.items():
        name = {'.': 'period', '': '.notdef'}.get(letter, letter)
        pen = TTGlyphPen(None)
        target = TransformPen(Cu2QuPen(pen, 0.7, reverse_direction=True), (10, 0, 0, -10, 0, 900))
        parse_path(outline, target)
        glyph = pen.glyph()
        glyph.recalcBounds(None)
        outlines[name] = glyph
        metrics[name] = (advance * 10, glyph.xMin)
        if letter:
            mapping[ord(letter)] = name
    font.setupGlyphOrder(list(outlines))
    font.setupCharacterMap(mapping)
    font.setupGlyf(outlines)
    font.setupHorizontalMetrics(metrics)
    font.setupHorizontalHeader(ascent=850, descent=-400, lineGap=0)
    font.setupOS2(sTypoAscender=850, sTypoDescender=-400, usWinAscent=850,
                  usWinDescent=400, sxHeight=400, sCapHeight=750)
    font.setupNameTable({'familyName': 'Tejass Postmark', 'styleName': 'Regular',
                         'uniqueFontIdentifier': 'TejassPostmark-Regular-1.0',
                         'fullName': 'Tejass Postmark', 'psName': 'TejassPostmark-Regular'})
    font.setupPost()
    font.setupMaxp()
    font.font['head'].created = font.font['head'].modified = 3888086400
    font.font.recalcTimestamp = False
    font.font.flavor = 'woff2'
    font.save(dest)

if __name__ == '__main__':
    build(Path(__file__).resolve().parents[1] / 'client/public/fonts/Postmark.woff2')
