#!/usr/bin/env python3
# © 2026 Marlon Soares Sigales. Todos os direitos reservados (ver LICENSE).
"""Gera dados/ipc-pt.zip e dados/cpc/*.zip.
Uso: python3 ferramentas/gerar-classes.py ipc-2026.01-pt-inpi.tsv pasta-do-CPCTitleList
TSV da IPC: código<TAB>nível (s, c, u, m, 1–9)<TAB>título. CPC: os .txt do "CPC Title List" oficial."""
import collections, pathlib, re, sys, zipfile
RAIZ = pathlib.Path(__file__).resolve().parent.parent / 'dados'
COD = r'[A-HY]\d\d[A-Z]?\b'
def limpo(t):  # tira só os parênteses que remetem a outras classes
    ant = None
    while ant != t: ant, t = t, re.sub(r'\s*\((?=[^()]*' + COD + r')[^()]*\)', '', t)
    return re.sub(r'\s+', ' ', re.sub(r'\s*\[(?:\d{4}\.\d\d|\d)(?:\s*,\s*\d{4}\.\d\d)*\]', '', t)).strip()
def grava(cam, nome, linhas):
    i = zipfile.ZipInfo(nome, (2027, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED
    with zipfile.ZipFile(cam, 'w', compresslevel=9) as z: z.writestr(i, '\n'.join(linhas), compresslevel=9)
ordem = collections.defaultdict(list); topo = {}
for l in open(sys.argv[1], encoding='utf8'):
    if l[0] == '#' or not l.strip(): continue
    c, k, t = l.rstrip('\n').split('\t')
    if k in 'sc': topo[c] = [c, k, limpo(t)]
    else: ordem[c[:4]].append([c, k, limpo(t) or t])
saida = ['# IPC 2026.01 em português: INPI e OMPI, CC BY 4.0']
for c in sorted(topo):
    saida.append('\t'.join(topo[c]))
    if len(c) == 3:
        for s in sorted(x for x in ordem if x[:3] == c): saida += ['\t'.join(x) for x in sorted(ordem[s], key=lambda x: x[1] != 'u')]
grava(RAIZ / 'ipc-pt.zip', 'ipc-pt.txt', saida)
subs = collections.defaultdict(list)
for f in sorted(pathlib.Path(sys.argv[2]).glob('cpc-section-*.txt')):
    for l in open(f, encoding='utf8'):
        c, n, t = (l.rstrip('\r\n').split('\t') + ['', ''])[:3]
        m = re.match(r'^([A-HY]\d\d[A-Z])(\d+/\d+)$', c.strip())
        if m: subs[m[1]].append(f'{m[1]} {m[2]}\t{n or 0}\t{limpo(t) or t}')
for s, ls in subs.items(): grava(RAIZ / 'cpc' / f'{s}.zip', s + '.txt', ls)
print(len(saida) - 1, 'IPC;', sum(map(len, subs.values())), 'CPC em', len(subs), 'subclasses')
