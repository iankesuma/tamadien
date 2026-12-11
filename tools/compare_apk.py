import zipfile, hashlib, glob, os
apk_path = r'C:\Users\lenovo\Projects\tamadien\out\Tamadien-1.0.0-release.apk'
base = r'C:\Users\lenovo\Projects\tamadien\client\dist'
apk = zipfile.ZipFile(apk_path)
names = apk.namelist()

def h(b):
    return hashlib.sha256(b).hexdigest()

files = [os.path.join(base, 'index.html')] + glob.glob(os.path.join(base, 'assets', '*'))
all_same = True
for local in files:
    rel = 'assets/public/' + local.replace(base + os.sep, '').replace('\\', '/')
    if rel not in names:
        print('MISSING', rel)
        all_same = False
        continue
    same = h(open(local, 'rb').read()) == h(apk.read(rel))
    all_same = all_same and same
    print(('SAME ' if same else 'DIFF '), rel)
print('ALL_SAME', all_same)
raw = open(apk_path, 'rb').read()
print('v2 signed:', b'APK Sig Block 42' in raw, '| v1 cert:', any(n.endswith('.RSA') for n in names))
