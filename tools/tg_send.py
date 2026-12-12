import json, urllib.request, os, re

env = {}
for path in [r'C:\Users\lenovo\.hermes\.env', r'C:\Users\lenovo\AppData\Local\hermes\.env']:
    if os.path.exists(path):
        for line in open(path, encoding='utf-8'):
            m = re.match(r'^([A-Za-z0-9_]+)=(.*)$', line.strip())
            if m and m.group(1) not in env:
                env[m.group(1)] = m.group(2).strip().strip('"').strip("'")
tok = env['TELEGRAM_BOT_TOKEN']
chat = '1086744374'

caption = ("<b>Tamadien v1.0.0</b> — Telurnya Iman\n"
           "APK rilis 3,51 MB · signed v1+v2\n"
           "sha256: 4587f742…416e1149\n"
           "Repo: github.com/iankesuma/tamadien")

def api(method, payload):
    req = urllib.request.Request(
        f'https://api.telegram.org/bot{tok}/{method}',
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return json.loads(e.read().decode('utf-8'))

res = api('editMessageCaption', {'chat_id': chat, 'message_id': 1060, 'parse_mode': 'HTML', 'caption': caption})
print('edit ok:', res.get('ok'), res.get('description', ''))
doc = res.get('result', {}).get('document', {})
print('message 1060 ->', doc.get('file_name'), doc.get('file_size'), 'bytes |', doc.get('mime_type'))
print('caption:', (res.get('result', {}).get('caption') or '').replace('\n', ' / '))
