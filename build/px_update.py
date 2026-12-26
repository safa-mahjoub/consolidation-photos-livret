"""Historique quotidien des cours de l'or et de l'argent, intégré à la page (qui n'a pas le droit de lire un autre site).
Source : jeu de données public fawazahmed0/currency-api, un paquet npm par jour. Relancer ce script ajoute les jours manquants :
    python3 build/px_update.py && node build/build.js
Format de px_hist.json : cur = monnaies ; j = { 'AAAA-MM-JJ': [once d'or en USD, once d'argent en USD, unités de chaque monnaie pour 1 USD…] }"""
import io, json, os, re, sys, tarfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'px_hist.json')
CUR = ['EUR', 'GBP', 'CHF', 'CAD', 'MAD', 'DZD', 'TND', 'XOF', 'XAF', 'EGP', 'SAR', 'AED', 'QAR', 'KWD', 'BHD', 'OMR', 'JOD', 'TRY', 'MYR', 'IDR', 'PKR']
B = 'https://registry.npmjs.org/@fawazahmed0/currency-api'
def lire(u): return urllib.request.urlopen(u, timeout=60).read()
def sig(x, n): return float(f'{x:.{n}g}')
def jour(v):
    for essai in range(3):
        try:
            t = tarfile.open(fileobj=io.BytesIO(lire(f'{B}/-/currency-api-{v}.tgz')))
            g = lambda m: json.load(t.extractfile(f'package/v1/currencies/{m}.min.json'))
            au, ag = g('xau'), g('xag'); a, s = au['xau'], ag['xag']
            assert re.fullmatch(r'\d{4}-\d\d-\d\d', au['date']) and a['usd'] > 0 and s['usd'] > 0
            return au['date'], [sig(a['usd'], 10), sig(s['usd'], 9)] + [sig(a[c.lower()] / a['usd'], 9) if a.get(c.lower()) else 0 for c in CUR], v, [a.get('eur'), s.get('eur')]
        except Exception as e: err = e
    return None, repr(err), v, None
H = json.load(open(P)) if os.path.exists(P) else {'cur': CUR, 'j': {}}
assert H['cur'] == CUR
vs = [v for v in json.loads(lire(B))['versions'] if re.fullmatch(r'\d{4}\.\d+\.\d+', v)]
tag = lambda v: '-'.join(x.zfill(2) for x in v.split('.'))
todo = [v for v in vs if tag(v) not in H['j']]
ecart = 0
with ThreadPoolExecutor(8) as ex:
    for d, r, v, eur in ex.map(jour, todo):
        if d is None: print('illisible', v, r); continue
        if d != tag(v): print('date différente', v, d)
        H['j'][d] = r; ecart = max(ecart, abs(r[0] * r[2] / 31.1034768 - eur[0] / 31.1034768), abs(r[1] * r[2] / 31.1034768 - eur[1] / 31.1034768))
H['j'] = dict(sorted(H['j'].items()))
json.dump(H, open(P, 'w'), separators=(',', ':'))
print(len(todo), 'jours ajoutés,', len(H['j']), 'au total, du', min(H['j']), 'au', max(H['j']), '; écart maximal au gramme en euros :', ecart)
