import zipfile, hashlib, glob, os

aab = glob.glob(r'C:\Users\lenovo\Projects\tamadien\out\*.aab')[0]
base = r'C:\Users\lenovo\Projects\tamadien\client\dist'
z = zipfile.ZipFile(aab)
names = z.namelist()

def h(b):
    return hashlib.sha256(b).hexdigest()

files = [os.path.join(base, 'index.html')] + glob.glob(os.path.join(base, 'assets', '*'))
ok = True
for local in files:
    rel = 'base/assets/public/' + local.replace(base + os.sep, '').replace('\\', '/')
    if rel not in names:
        print('MISSING', rel)
        ok = False
        continue
    same = h(open(local, 'rb').read()) == h(z.read(rel))
    ok = ok and same
    print(('SAME ' if same else 'DIFF '), rel)

print('BUNDEL IDENTIK:', ok)
print('ukuran AAB', os.path.getsize(aab), 'sha256', h(open(aab, 'rb').read()))
