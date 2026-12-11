import json, subprocess, time, os, urllib.request, sys

BASE = 'http://127.0.0.1:8788'
DB = r'C:\Users\lenovo\Projects\tamadien\server\data\http-test.db'
for suf in ('', '-wal', '-shm'):
    try: os.remove(DB + suf)
    except FileNotFoundError: pass

env = dict(os.environ, TAMADIEN_DB=DB, PORT='8788')
proc = subprocess.Popen(['npx', 'tsx', 'src/index.ts'], cwd=r'C:\Users\lenovo\Projects\tamadien\server',
                        env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, shell=True)
time.sleep(7)

def call(action, payload=None, token=None):
    body = json.dumps({'action': action, 'payload': payload or {}, 'token': token or ''}).encode()
    req = urllib.request.Request(BASE + '/api/action', data=body, headers={'content-type': 'application/json'})
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read())

fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)

try:
    st = call('getstate')
    ok(st['ok'] and st['state']['pet'] is None, 'new db has no pet')

    r = call('createpet', {'childName': 'Uji', 'petName': 'Uju', 'characterId': 'g1'})
    ok(r['ok'] and r['state']['pet']['points'] == 50, 'createpet 50 poin')
    pid = r['state']['pet']['id']

    r = call('addtask', {'title': 'X', 'category': 'ibadah', 'points': 20})
    ok(not r['ok'], 'addtask tanpa sesi ditolak')

    r = call('setuppin', {'pin': '4321'})
    ok(r['ok'] and r.get('token'), 'setuppin mengembalikan token')
    tok = r['token']

    r = call('addtask', {'title': 'Tugas uji', 'category': 'ibadah', 'points': 25}, tok)
    ok(r['ok'], 'addtask dengan sesi ok')

    r = call('getstate')
    ibadah = [t for t in r['state']['tasks'] if t['category'] == 'ibadah']
    ok(len(ibadah) == 14, '32 seed + 1 tugas baru (ibadah 14)')

    r = call('completetask', {'taskId': ibadah[0]['id']})
    ok(r['ok'] and r.get('pending'), 'ibadah pending')

    r = call('completetask', {'taskId': ibadah[0]['id']})
    ok(not r['ok'], 'double-tap completetask ditolak')

    r = call('approvetask', {'taskId': ibadah[0]['id']}, 'token-palsu')
    ok(not r['ok'], 'token palsu ditolak')

    r = call('approvetask', {'taskId': ibadah[0]['id']}, tok)
    ok(r['ok'], 'approve dengan sesi')

    r = call('getstate')
    ok(r['state']['pet']['points'] == 50 + ibadah[0]['points'], 'poin cair setelah approve: %s' % r['state']['pet']['points'])
    ok(r['state']['counts']['pending'] == 0, 'antrean kosong')

    r = call('getverificationhistory', {}, tok)
    ok(r['ok'] and len(r['history']) == 1, 'riwayat 1 keputusan')

    r = call('endparentsession', {}, tok)
    ok(r['ok'], 'endparentsession')
    r = call('getparentdashboard', {}, tok)
    ok(not r['ok'], 'sesi berakhir ditolak')

    # lockout after 5 wrong PINs
    msgs = []
    for i in range(5):
        msgs.append(call('verifypin', {'pin': '0000'})['error'])
    ok('Terkunci' in msgs[-1], 'lockout setelah 5 percobaan: %s' % msgs[-1])

    # restart server, verify persistence
    proc.terminate(); time.sleep(1)
    proc = subprocess.Popen(['npx', 'tsx', 'src/index.ts'], cwd=r'C:\Users\lenovo\Projects\tamadien\server',
                            env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, shell=True)
    time.sleep(7)
    r = call('getstate')
    ok(r['state']['pet']['points'] == 50 + 20, 'data bertahan setelah restart (%s poin)' % r['state']['pet']['points'])
    ok(r['state']['pet']['child_name'] == 'Uji', 'profil bertahan')
finally:
    proc.terminate()
    time.sleep(0.5)

print('\n%d FAIL' % len(fails))
sys.exit(1 if fails else 0)
