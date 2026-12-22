# Олимпиаданың теориялық туының PDF-ін (шарттар немесе ресми шешімдер) есептерге бөліп, әр беттің бөлігін жеке PNG етіп сақтайды.
# Қолданылуы:
#   python3 tools/split-theory-pdf.py <файл.pdf> <шығатын бума> <q|s> <атау>=<басы regex>[,<соңы regex>] ...
# Мысалы:
#   python3 tools/split-theory-pdf.py q9.pdf public/img/olympiad/2026-respa-9-t q '1A=^Есеп 1A' '1B=^Есеп 1B' '2=^Есеп 2\.' 'end=^1-Қосымша'
# Әр атаудың бөлігі келесі атаудың басына дейін созылады («end» — тек шекара, сурет жасалмайды).
# «<басы>,<соңы>» түрінде соңын бөлек көрсетуге болады (соңы — сол жолдың астына дейін қосылады).
# Беттің жоғарғы колонтитулы («Республикалық олимпиада…») мен төменгі «Турдың уақыты» жолы қиылып тасталады.
# Шығатыны: <q|s><атау>-<i>.png суреттері және stdout-қа JSON: { атау: [[файл, ені, биіктігі], ...] }.
# Қажет: pdftoppm (poppler-utils), Python пакеттері pdfplumber және Pillow.
import json, os, re, subprocess, sys, tempfile
import pdfplumber
from PIL import Image

DPI = 150
S = DPI / 72.0
HEADER = re.compile(r'Республикалық олимпиада|ДАРЫН')
FOOTER = re.compile(r'^Турдың уақыты')


def trim(im, pad=12):
    g = im.convert('L').point(lambda v: 255 if v > 235 else 0)
    bbox = Image.eval(g, lambda v: 255 - v).getbbox()
    if not bbox:
        return None
    l, t, r, b = bbox
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))


def main(pdf_path, out_dir, prefix, specs):
    os.makedirs(out_dir, exist_ok=True)
    tmp = os.path.join(tempfile.mkdtemp(), 'p')
    subprocess.run(['pdftoppm', '-r', str(DPI), '-png', pdf_path, tmp], check=True)
    pdf = pdfplumber.open(pdf_path)
    n = len(pdf.pages)
    pages, lines, area = [], [], []
    for i, page in enumerate(pdf.pages):
        path = next(c for c in (f'{tmp}-{i + 1}.png', f'{tmp}-{i + 1:02d}.png') if os.path.exists(c))
        pages.append(Image.open(path).convert('RGB'))
        ls = [(l['top'], l['bottom'], l['text'].strip()) for l in page.extract_text_lines()]
        lines.append(ls)
        head = [b for (t, b, x) in ls if t < 90 and HEADER.search(x)]
        foot = [t for (t, b, x) in ls if FOOTER.search(x)]
        area.append((max(head) + 7 if head else 20, min(foot) - 3 if foot else page.height - 25))

    def find(rx, after):
        r = re.compile(rx)
        for p in range(n):
            for (t, b, x) in lines[p]:
                if (p, t) > after and r.search(x):
                    return (p, t, b)
        raise SystemExit(f'табылмады: {rx}')

    marks, pos = [], (-1, 0)
    for spec in specs:
        name, rx = spec.split('=', 1)
        start_rx, _, end_rx = rx.partition(',')
        p, t, b = find(start_rx, pos)
        end = None
        if end_rx:
            pe, te, be = find(end_rx, (p, t))
            end = (pe, be + 4)
        marks.append((name, p, t - 4, end))
        pos = (p, t)
    out = {}
    for i, (name, p0, y0, end) in enumerate(marks):
        if name == 'end':
            continue
        if end:
            p1, y1 = end
        elif i + 1 < len(marks):
            p1, y1 = marks[i + 1][1], marks[i + 1][2]
        else:
            p1, y1 = n - 1, area[n - 1][1]
        pieces = []
        for p in range(p0, p1 + 1):
            top = max(y0, area[p][0]) if p == p0 else area[p][0]
            bot = min(y1, area[p][1]) if p == p1 else area[p][1]
            if bot - top < 6:
                continue
            piece = trim(pages[p].crop((0, int(top * S), pages[p].width, int(bot * S))))
            if piece is None or piece.height < 30:
                continue
            if pieces and pieces[-1].height < 260:  # тек тақырып қалған бет бөлігін келесісімен біріктіру
                prev = pieces.pop()
                both = Image.new('RGB', (max(prev.width, piece.width), prev.height + piece.height + 10), 'white')
                both.paste(prev, (0, 0)); both.paste(piece, (0, prev.height + 10))
                piece = both
            pieces.append(piece)
        files = []
        for piece in pieces:
            fn = f'{prefix}{name}-{len(files) + 1}.png'
            piece.convert('P', palette=Image.ADAPTIVE, colors=48).save(os.path.join(out_dir, fn), optimize=True)
            files.append([fn, piece.width, piece.height])
        out[name] = files
    print(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:])
