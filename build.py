#!/usr/bin/env python3
"""Turns a folder of Markdown notes or saved chats into site/data.json for the 3D brain.

    python3 build.py ~/my-notes [topics.json]

Only dates, sizes, topics and links between notes are written: no titles, file names or text.
The date comes from the file name (2026-01-31) if there is one, otherwise from when the file last changed.
Needs nothing but Python 3.12 or later."""
import collections, json, math, os, pathlib, random, re, sys, time
if len(sys.argv) < 2: sys.exit(__doc__)
HERE = pathlib.Path(__file__).resolve().parent; OUT = str(HERE / 'site' / 'data.json')
files = sorted(pathlib.Path(sys.argv[1]).expanduser().rglob('*.md'))
TOPICS = json.loads(pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else HERE / 'topics.json').read_text())
RX = [re.compile(t['words'], re.I) for t in TOPICS]
STOP = set("the and for that this with you your from have has was are not but can what its all it's one out get just now then when will would there they been his her him she had who how why any some more like about into also only over than them these those here want need yes okay file files".split())

def parse(p):
    txt = re.sub(r'```.*?```', ' ', p.read_text(errors='replace')[:400000], flags=re.S); low = txt[:40000].lower()
    m = re.search(r'20\d\d-[01]\d-[0-3]\d', p.name); date = m.group(0) if m else time.strftime('%Y-%m-%d', time.localtime(p.stat().st_mtime))
    name = p.stem.lower().replace('-', ' ').replace('_', ' '); wl = max(60, len(low.split()))
    s = [14 * len(r.findall(name)) + 1000 * len(r.findall(low)) / wl for r in RX]
    best = max(s); k = s.index(best) if best > 1.5 else len(s) - 1        # nothing matched: last topic
    also = [i for i in sorted(range(len(s)), key=lambda i: -s[i]) if i != k and s[i] > max(4, best * .35)][:3]
    tf = collections.Counter(w for w in re.findall(r"[a-z][a-z0-9.']{2,}", (name + ' ') * 4 + low) if w not in STOP)
    return dict(d=date, g=k, a=also, w=len(txt.split()), tf=dict(tf.most_common(120)))

docs = [x for x in map(parse, files) if x]
assert len(docs) > 30, f'only {len(docs)} dated notes found, need more than 30'
N = len(docs)
# related chats: TF-IDF on each chat's 25 strongest words
df = collections.Counter(w for x in docs for w in x['tf'])
inv = collections.defaultdict(list)
for i, x in enumerate(docs):
    v = sorted(((1 + math.log(c)) * math.log(N / df[w]), w) for w, c in x['tf'].items() if 1 < df[w] < N * .25)[-25:]
    n = math.sqrt(sum(a * a for a, _ in v)) or 1
    x['v'] = [(w, a / n) for a, w in v]
    for w, a in x['v']: inv[w].append((i, a))
for i, x in enumerate(docs):
    sc = collections.Counter()
    for w, a in x['v']:
        for j, c in inv[w]:
            if j != i: sc[j] += a * c
    x['r'] = [j for j, c in sc.most_common(6) if c > .12]
# place every chat inside a brain shape, next to its topic
rnd = random.Random(82)
def inside(x, y, z):
    ax = abs(x)
    if ax < .035 and y > -.1: return False                                     # gap between the halves
    cer = ((x / .62) ** 2 + ((y + .46) / .30) ** 2 + ((z + .62) / .42) ** 2) < 1   # cerebellum
    r = ((ax - .30) / .50) ** 2 + ((y - .16) / (.66 if y > .16 else .50)) ** 2 + (z / 1.06) ** 2
    return r < 1 or cer
pts = []
while len(pts) < N * 1.0:
    p = (rnd.uniform(-.85, .85), rnd.uniform(-.85, .85), rnd.uniform(-1.1, 1.1))
    if inside(*p) and (rnd.random() < .35 or not inside(*[c * 1.22 for c in p])): pts.append(p)   # mostly near the surface
G = len(TOPICS); want = [sum(x['g'] == g for x in docs) for g in range(G)]; W = [0.0] * G
D = [[sum((a - b) ** 2 for a, b in zip(p, t['at'])) for t in TOPICS] for p in pts]
def near(row): return min(range(G), key=lambda g: row[g] - W[g])
for it in range(120):                                                         # grow/shrink lobes until they fit
    c = collections.Counter(near(r) for r in D); s = .25 / (1 + it / 15)
    for g in range(G): W[g] += s * (want[g] - c[g]) / N
free = [[] for _ in range(G)]; spare = []
for i, r in enumerate(D): free[near(r)].append(i)
for g in range(G):
    free[g].sort(key=lambda i: D[i][g]); spare += free[g][want[g]:]; free[g] = free[g][:want[g]]
for g in range(G):
    while len(free[g]) < want[g]:
        j = min(range(len(spare)), key=lambda q: D[spare[q]][g]); free[g].append(spare.pop(j))
    rnd.shuffle(free[g])
for x in docs: x['p'] = [round(c, 3) for c in pts[free[x['g']].pop()]]
months = sorted(x['d'] for x in docs)
json.dump(dict(topics=[dict(n=t['name'], c=t['colour'], p=t['at'], w=round(W[g], 4), q=want[g]) for g, t in enumerate(TOPICS)],
    docs=[{k: x[k] for k in ('d', 'g', 'a', 'w', 'r', 'p')} for x in docs], first=months[0], last=months[-1]),
    open(OUT + '.tmp', 'w'), separators=(',', ':'))
os.replace(OUT + '.tmp', OUT)
print(N, 'lights;', ', '.join(f'{t['name']} {want[g]}' for g, t in enumerate(TOPICS)))
