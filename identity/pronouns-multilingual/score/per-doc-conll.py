#!/usr/bin/env python3
"""per-doc-conll.py <scorer.py> <out-json> <armA-dir> <armB-dir> [...]   PREREG-ROUND33
For each arm directory (key.conllu, sys.conllu written by predict-corefud.mjs): the official scorer's CoNLL score for the whole file and for
each document on its own (head match, singletons ignored: the scorer's defaults), then for each PAIR named on the command line as A:B after
the directories, the per-document paired bootstrap of the mean difference B - A (10,000 resamples of the documents, seed 33): the 2.5 and
97.5 percentiles. Nothing is tuned; a document on which the scorer gives no score is listed, not dropped silently."""
import sys, os, re, subprocess, json, random, tempfile
scorer, out = sys.argv[1], sys.argv[2]; arms = [a for a in sys.argv[3:] if ':' not in a]; pairs = [a.split(':') for a in sys.argv[3:] if ':' in a]
def split(f):
    docs, cur = [], None
    for ln in open(f, encoding='utf8'):
        if ln.startswith('# newdoc'): cur = []; docs.append(cur)
        if cur is not None: cur.append(ln)
    return docs
def conll(key, sysf):
    r = subprocess.run([sys.executable, scorer, key, sysf, '-m', 'muc', 'bcub', 'ceafe'], capture_output=True, text=True)
    m = re.search(r'CoNLL score: ([0-9.]+)', r.stdout); return float(m.group(1)) if m else None
res = {}
for d in arms:
    name = os.path.basename(d.rstrip('/')); K, S = split(os.path.join(d, 'key.conllu')), split(os.path.join(d, 'sys.conllu')); assert len(K) == len(S)
    per = []
    with tempfile.TemporaryDirectory() as t:
        for i, (k, s) in enumerate(zip(K, S)):
            kf, sf = os.path.join(t, 'k.conllu'), os.path.join(t, 's.conllu'); open(kf, 'w', encoding='utf8').write(''.join(k)); open(sf, 'w', encoding='utf8').write(''.join(s)); per.append(conll(kf, sf))
    res[name] = {'whole': conll(os.path.join(d, 'key.conllu'), os.path.join(d, 'sys.conllu')), 'documents': per, 'unscored': [i for i, x in enumerate(per) if x is None]}
boot = {}
for a, b in pairs:
    A, B = res[a]['documents'], res[b]['documents']; ds = [y - x for x, y in zip(A, B) if x is not None and y is not None]
    rnd = random.Random(33); means = sorted(sum(rnd.choice(ds) for _ in ds) / len(ds) for _ in range(10000))
    boot[f'{b} - {a}'] = {'documents': len(ds), 'mean': sum(ds) / len(ds), 'lo': means[249], 'hi': means[9749], 'higher': sum(1 for d in ds if d > 0), 'lower': sum(1 for d in ds if d < 0), 'equal': sum(1 for d in ds if d == 0)}
json.dump({'arms': res, 'paired': boot}, open(out, 'w'), indent=1)
for n, r in res.items(): print(f"{n}: whole-file CoNLL {r['whole']}  mean of documents {sum(x for x in r['documents'] if x is not None) / max(1, len([x for x in r['documents'] if x is not None])):.2f}  unscored {len(r['unscored'])}")
for k, v in boot.items(): print(f"{k}: mean {v['mean']:+.2f}  95% [{v['lo']:+.2f}, {v['hi']:+.2f}]  higher {v['higher']} lower {v['lower']} equal {v['equal']} of {v['documents']}")
