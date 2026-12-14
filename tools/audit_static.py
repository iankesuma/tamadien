import subprocess, os, re, json, glob

ROOT = r'C:\Users\lenovo\Projects\tamadien'
os.chdir(ROOT)

def sh(cmd, timeout=300):
    p = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=timeout, encoding='utf-8', errors='replace')
    return p.returncode, (p.stdout or '') + (p.stderr or '')

print('== 1. TYPECHECK ==')
for ts in ['client/tsconfig.json', 'server/tsconfig.json', 'shared/tsconfig.json']:
    if os.path.exists(ts):
        rc, out = sh(f'npx tsc -p {ts} --noEmit')
        errs = [l for l in out.splitlines() if 'error TS' in l]
        print(f'  {ts}: {len(errs)} error' + ('' if not errs else ' -> ' + errs[0][:120]))

print('== 2. TEST MESIN ==')
rc, out = sh('npx tsx tests/run.ts')
m = re.findall(r'(\d+) PASS, (\d+) FAIL', out)
print('  ', m[-1] if m else out[-200:])

print('== 3. TODO / FIXME / XXX / HACK ==')
hits = []
for f in glob.glob('**/*.ts', recursive=True) + glob.glob('**/*.tsx', recursive=True):
    if 'node_modules' in f or '/dist/' in f or 'android' in f: continue
    for i, line in enumerate(open(f, encoding='utf-8', errors='replace'), 1):
        if re.search(r'\b(TODO|FIXME|XXX|HACK)\b', line):
            hits.append(f'{f}:{i}: {line.strip()[:80]}')
print(f'  {len(hits)} temuan')
for h in hits[:12]: print('   ', h)

print('== 4. `any` TERBANYAK ==')
counts = []
for f in glob.glob('client/src/**/*.ts*', recursive=True) + glob.glob('server/src/**/*.ts', recursive=True) + glob.glob('shared/src/**/*.ts', recursive=True):
    s = open(f, encoding='utf-8', errors='replace').read()
    n = len(re.findall(r':\s*any\b|<any>|as any', s))
    if n: counts.append((n, f))
counts.sort(reverse=True)
print('   total', sum(c for c, _ in counts), '| top:', ', '.join(f'{f.replace(chr(92),"/")}={c}' for c, f in counts[:5]))

print('== 5. console.* di client ==')
c = 0; where = []
for f in glob.glob('client/src/**/*.ts*', recursive=True):
    n = len(re.findall(r'console\.(log|warn|error)', open(f, encoding='utf-8', errors='replace').read()))
    if n: c += n; where.append(f'{os.path.basename(f)}={n}')
print('  ', c, '|', ', '.join(where[:6]))

print('== 6. ERROR BOUNDARY / try-catch di titik rawan ==')
s = open('client/src/main.tsx', encoding='utf-8').read()
print('   ErrorBoundary di main.tsx:', 'ErrorBoundary' in s or 'componentDidCatch' in s)
loc = open('client/src/local.ts', encoding='utf-8').read()
print('   local.ts: try=', loc.count('try {'), 'catch=', loc.count('catch'), '| quota handling:', 'QuotaExceeded' in loc)
api = open('client/src/api.ts', encoding='utf-8').read()
print('   api.ts: try=', api.count('try {'), 'catch=', api.count('catch'), '| timeout:', 'AbortController' in api or 'timeout' in api.lower())

print('== 7. A11Y KASAR (tombol tanpa teks & input tanpa label) ==')
btn_icon = 0; total_btn = 0
for f in glob.glob('client/src/**/*.tsx', recursive=True):
    src = open(f, encoding='utf-8', errors='replace').read()
    for m in re.finditer(r'<button[^>]*>(.*?)</button>', src, re.S):
        total_btn += 1
        inner = re.sub(r'<[^>]+>', '', m.group(1)).strip()
        tag = m.group(0)
        if not inner and 'aria-label' not in tag:
            btn_icon += 1
print(f'   {btn_icon} dari {total_btn} tombol tanpa teks & tanpa aria-label')
print('   aria-label total:', sum(open(f, encoding="utf-8", errors="replace").read().count("aria-label") for f in glob.glob("client/src/**/*.tsx", recursive=True)))

print('== 8. SERVER: validasi, limit, auth ==')
srv = open('server/src/index.ts', encoding='utf-8').read()
for key, label in [('express.json({ limit', 'body limit'), ('rate', 'rate limit'), ('helmet', 'helmet'),
                   ('serial(', 'serialisasi aksi'), ('cors', 'cors'), ('Bearer', 'auth token'), ('api/action', 'endpoint aksi')]:
    print(f'   {label}: {"ADA" if key in srv else "tidak"}')

print('== 9. DB: index / pragma ==')
db = open('server/src/db.ts', encoding='utf-8').read()
print('   CREATE INDEX:', db.count('CREATE INDEX'))
print('   foreign_keys:', 'foreign_keys' in db, '| journal_mode WAL:', 'journal_mode' in db, '| busy_timeout:', 'busy_timeout' in db)

print('== 10. DEPENDENSI ==')
rc, out = sh('npm audit --omit=dev --json', timeout=240)
try:
    a = json.loads(out[out.index('{'):])
    print('   audit prod: ', a.get('metadata', {}).get('vulnerabilities', {}))
except Exception:
    print('   audit: gagal dibaca', out[:120])

print('== 11. UKURAN BUNDEL ==')
dist = glob.glob('client/dist/assets/*.js')
print('  ', ', '.join(f'{os.path.basename(f)}={os.path.getsize(f)//1024}KB' for f in sorted(dist, key=os.path.getsize, reverse=True)[:4]))
