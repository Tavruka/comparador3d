"""Converte os layouts das fichas Kia em tabelas de texto normalizadas.

Uso (na raiz do projeto, depois de `python scripts/kia_pdf_layout.py`):
    python scripts/kia_pdf_tables.py

Entrada:  .cache/kia-pdfs/layout/*.json
Saída:    .cache/kia-pdfs/table/<ficha>.txt

Formato da tabela:
    #TRIMS: TECH | GT-LINE
    ## Motor ICE
    Potência máxima (cv / rpm) || 115 / 6.000 || 115 / 6.000

As colunas são os trims; cabeçalhos compostos (estilo de carroçaria acima de
"Motor ...", sublabels) são resolvidos e prefixados. Células mescladas são
repetidas nas colunas cobertas (o parser TS volta a validar células iguais).
"""
import json, glob, os, re, unicodedata

LAYOUT_DIR = os.environ.get('KIA_PDF_LAYOUT_DIR', '.cache/kia-pdfs/layout')
OUT_DIR = os.environ.get('KIA_PDF_TABLE_DIR', '.cache/kia-pdfs/table')
os.makedirs(OUT_DIR, exist_ok=True)


def fold(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'\s+', ' ', s).strip().lower()


def center(c):
    return c['xc'] if 'xc' in c else (c['x0'] + c['x1']) / 2


def clean(s):
    return re.sub(r'\s+', ' ', str(s)).strip()


def value_cells(row, width):
    return [c for c in row['cells'] if center(c) >= width * 0.35]


def slot_indices(centers, spacing, cell, frac=0.15):
    n = len(centers)
    if n == 1:
        return [0] if clean(cell['text']) else []
    x0, x1 = cell['x0'], cell['x1']
    w = max(x1 - x0, 0.1)
    bounds = [centers[0] - spacing / 2]
    for i in range(n - 1):
        bounds.append((centers[i] + centers[i + 1]) / 2)
    bounds.append(centers[-1] + spacing / 2)
    out = []
    for i in range(n):
        overlap = min(x1, bounds[i + 1]) - max(x0, bounds[i])
        if overlap > 0 and overlap / w >= frac:
            out.append(i)
    if not out:
        out = [min(range(n), key=lambda i: abs(center(cell) - centers[i]))]
    return out


def resolve_columns(rows, width):
    """Devolve (names, centers, anchor_idx, engine_label, erro)."""
    anchor_idx = None
    for i, r in enumerate(rows):
        cs = r['cells']
        if not cs:
            continue
        if fold(cs[0]['text']).startswith('motor') and len(cs) >= 2:
            anchor_idx = i
            break
    if anchor_idx is None:
        return None, None, None, None, 'no header'
    arow = rows[anchor_idx]
    avals = [c for c in arow['cells'][1:] if clean(c['text'])]
    if not avals:
        # todas as células de valor podem estar à esquerda do limiar em PDFs estreitos
        avals = value_cells(arow, width)

    prev_rows = []
    for r in rows[:anchor_idx]:
        vc = value_cells(r, width)
        if not vc:
            continue
        txt = fold(' '.join(c['text'] for c in vc))
        if 'especifica' in txt and 'tecnic' in txt:
            continue
        prev_rows.append(vc)

    prefix_rows = []
    suffix_cells = []
    if len(avals) >= 2:
        base_cells = avals
        for vc in prev_rows:
            prefix_rows.append(vc)
    else:
        base_idx = None
        for idx in range(len(prev_rows) - 1, -1, -1):
            if len(prev_rows[idx]) >= 2:
                base_idx = idx
                break
        if base_idx is not None:
            base_cells = prev_rows[base_idx]
            prefix_rows = prev_rows[:base_idx]
            suffix_cells = avals
        elif prev_rows and avals:
            base_cells = avals
            prefix_rows = prev_rows
        elif prev_rows:
            base_cells = prev_rows[-1]
            prefix_rows = prev_rows[:-1]
        else:
            base_cells = avals

    order = sorted(range(len(base_cells)), key=lambda i: center(base_cells[i]))
    base_cells = [base_cells[i] for i in order]
    centers = [center(c) for c in base_cells]
    names = [clean(c['text']) for c in base_cells]
    n = len(centers)
    spacing = (max(centers) - min(centers)) / (n - 1) if n > 1 else 100

    for vc in prefix_rows:
        parts = {i: [] for i in range(n)}
        for c in vc:
            txt = clean(c['text'])
            if not txt:
                continue
            for i in slot_indices(centers, spacing, c):
                parts[i].append(txt)
        for i, txts in parts.items():
            if txts:
                names[i] = (' '.join(txts) + ' ' + names[i]).strip()
    for c in suffix_cells:
        txt = clean(c['text'])
        if not txt:
            continue
        for i in slot_indices(centers, spacing, c):
            names[i] = (names[i] + ' ' + txt).strip()

    engine_label = clean(arow['cells'][0]['text'])
    return names, centers, anchor_idx, engine_label, None


def build_table(d):
    rows = d['rows']
    width = d.get('width') or 595
    names, centers, hdr_idx, engine_label, err = resolve_columns(rows, width)
    if err:
        return None, err
    n = len(names)
    spacing = (max(centers) - min(centers)) / (n - 1) if n > 1 else 100
    if n == 1:
        boundary = centers[0] - min(150, centers[0] * 0.45)
    else:
        boundary = centers[0] - spacing * 0.45

    lines = [f"#TRIMS: {' | '.join(names)}", f"## {engine_label}"]
    for r in rows[hdr_idx + 1:]:
        cs = r['cells']
        if not cs:
            continue
        label_cells = [c for c in cs if center(c) < boundary]
        val_cells = [c for c in cs if center(c) >= boundary]
        label = clean(' '.join(c['text'] for c in sorted(label_cells, key=lambda c: c['x0'])))
        if not val_cells:
            if label:
                lines.append(f"## {label}")
            continue
        vals = [''] * n
        merged = []
        for c in val_cells:
            txt = clean(c['text'])
            if not txt:
                continue
            if n == 1:
                vals[0] = (vals[0] + ' ' + txt).strip() if vals[0] else txt
                continue
            nearest = min(range(n), key=lambda i: abs(center(c) - centers[i]))
            if abs(center(c) - centers[nearest]) <= spacing * 0.35:
                vals[nearest] = (vals[nearest] + ' ' + txt).strip() if vals[nearest] else txt
            else:
                # célula centrada entre colunas / abrangendo várias colunas
                covers = slot_indices(centers, spacing, c, frac=0.15)
                merged.append((txt, covers))
        if merged:
            if all(v == '' for v in vals):
                # linha só com célula(s) mesclada(s): se forem iguais aplica a todas
                texts = {t for t, _ in merged}
                if len(merged) == 1 or len(texts) == 1:
                    joined = ' '.join(t for t, _ in merged)
                    vals = [joined] * n
                else:
                    for txt, covers in merged:
                        for i in covers:
                            vals[i] = (vals[i] + ' ' + txt).strip() if vals[i] else txt
            else:
                for txt, covers in merged:
                    target = [i for i in covers if vals[i] == ''] or covers
                    for i in target:
                        vals[i] = (vals[i] + ' ' + txt).strip() if vals[i] else txt
        if label:
            lines.append(f"{label} || " + ' || '.join(vals))
    return '\n'.join(lines) + '\n', f'{n} cols: {", ".join(names)}'


for path in sorted(glob.glob(os.path.join(LAYOUT_DIR, '*.json'))):
    d = json.load(open(path, encoding='utf-8'))
    name = os.path.basename(path)[:-5]
    txt, note = build_table(d)
    if txt is None:
        print('SKIP', name, note)
        continue
    open(os.path.join(OUT_DIR, name + '.txt'), 'w', encoding='utf-8').write(txt)
    print('OK', f'{name:44s}', note)
