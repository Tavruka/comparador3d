"""Extrai o layout (palavras com coordenadas) da página 2 das fichas Kia.

Pré-requisitos:
    pip install pymupdf rapidocr-onnxruntime

Uso (na raiz do projeto):
    python scripts/kia_pdf_layout.py

Entrada:  .cache/kia-pdfs/*.pdf (fichas pequenas, <= 5 MB, deduplicadas por hash)
Saída:    .cache/kia-pdfs/layout/<ficha>.json

PDFs com camada de texto usam `page.get_text('words')`; os restantes são
renderizados a 200 DPI e lidos com RapidOCR. Layouts já existentes com
`source: "ocr"` são preservados (não se repete o OCR).
"""
import pymupdf, os, glob, json, hashlib
from rapidocr_onnxruntime import RapidOCR

PDF_DIR = os.environ.get('KIA_PDF_DIR', '.cache/kia-pdfs')
MAX_PDF_BYTES = int(os.environ.get('KIA_PDF_MAX_BYTES', '5000000'))
OUT_DIR = os.path.join(PDF_DIR, 'layout')
os.makedirs(OUT_DIR, exist_ok=True)
engine = RapidOCR()


def get_page_tokens(pdf_path):
    doc = pymupdf.open(pdf_path)
    page = doc[1]
    text = page.get_text('text')
    W, H = page.rect.width, page.rect.height
    if len(text.strip()) > 300:
        words = page.get_text('words')
        toks = []
        for w in words:
            txt = w[4].strip()
            if not txt: continue
            toks.append({'text': txt, 'x0': w[0], 'x1': w[2], 'yc': (w[1]+w[3])/2})
        return toks, W, H, 'text'
    # render + OCR
    pix = page.get_pixmap(dpi=200)
    img_path = os.path.join(PDF_DIR, f'_tmp_{hashlib.md5(pdf_path.encode()).hexdigest()[:8]}.png')
    pix.save(img_path)
    result, _ = engine(img_path)
    os.remove(img_path)
    toks = []
    if result:
        for box, txt, score in result:
            xs=[p[0] for p in box]; ys=[p[1] for p in box]
            toks.append({'text': str(txt).strip(), 'x0': min(xs), 'x1': max(xs), 'yc': (min(ys)+max(ys))/2, 'score': float(score)})
    return toks, float(pix.width), float(pix.height), 'ocr'


def group_rows(toks, tol):
    toks = sorted(toks, key=lambda t: (t['yc'], t['x0']))
    rows=[]
    for t in toks:
        placed=False
        for r in rows:
            if abs(t['yc'] - r['yc']) <= tol:
                r['tokens'].append(t)
                r['yc'] = sum(x['yc'] for x in r['tokens'])/len(r['tokens'])
                placed=True
                break
        if not placed:
            rows.append({'yc': t['yc'], 'tokens': [t]})
    rows.sort(key=lambda r: r['yc'])
    return rows


def cells_from_row(row, gap):
    ts = sorted(row['tokens'], key=lambda t: t['x0'])
    cells=[]
    for t in ts:
        if cells and t['x0'] - cells[-1]['x1'] <= gap:
            c = cells[-1]
            c['text'] = (c['text'] + ' ' + t['text']).strip()
            c['x1'] = max(c['x1'], t['x1'])
        else:
            cells.append({'text': t['text'], 'x0': t['x0'], 'x1': t['x1']})
    for c in cells:
        c['xc'] = (c['x0']+c['x1'])/2
    return cells


small = []
seen_hash = set()
for path in sorted(glob.glob(os.path.join(PDF_DIR, '*.pdf'))):
    if os.path.getsize(path) > MAX_PDF_BYTES: continue
    h = hashlib.sha256(open(path,'rb').read()).hexdigest()[:12]
    if h in seen_hash: continue
    seen_hash.add(h)
    small.append(path)

print('unique sheets', len(small))
for path in small:
    name = os.path.basename(path)[:-4]
    out_path = os.path.join(OUT_DIR, name + '.json')
    if os.path.exists(out_path):
        try:
            prev = json.load(open(out_path, encoding='utf-8'))
            if prev.get('source') == 'ocr':
                print('KEEP OCR', name)
                continue
        except Exception:
            pass
    toks, W, H, source = get_page_tokens(path)
    tol = H * 0.006
    rows = group_rows(toks, tol)
    motor_y = None
    if source == 'text':
        for r in rows:
            joined = ' '.join(t['text'] for t in r['tokens']).lower()
            if 'motor' in joined and r['tokens'] and r['tokens'][0]['text'].lower().startswith('motor'):
                motor_y = r['yc']
                break
    out_rows = []
    for r in rows:
        if source == 'text':
            # Cabeçalhos (até à linha "Motor ...") juntam-se com mais folga;
            # linhas de valores usam folga menor para não colar colunas adjacentes.
            gap = W * (0.02 if motor_y is not None and r['yc'] <= motor_y + tol else 0.011)
        else:
            gap = W * 0.02
        cells = cells_from_row(r, gap)
        out_rows.append({'yc': round(r['yc'],1), 'cells': cells})
    data = {'name': name, 'source': source, 'width': W, 'height': H, 'rows': out_rows}
    with open(os.path.join(OUT_DIR, name + '.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print('OK', name, source, 'rows', len(out_rows))
