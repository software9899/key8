#!/bin/zsh
set -eu
cd "$(dirname "$0")/.."
H=68.183.179.98
scp -o BatchMode=yes deploy/social-upload.nginx $H:/opt/kang-video/social-upload.nginx
ssh -o BatchMode=yes $H 'python3 -' <<'PY'
from pathlib import Path
import re, subprocess, time
p=Path('/etc/nginx/sites-available/key8.orgpert.com')
if not p.exists():
    raise SystemExit('Missing key8 nginx config; include /opt/kang-video/social-upload.nginx inside its server block before using uploads')
original=p.read_text()
line='    include /opt/kang-video/social-upload.nginx;\n'
if line.strip() not in original:
    if not re.search(r'server_name\s+key8\.orgpert\.com\s*;',original):
        raise SystemExit('Unexpected server name; nginx unchanged')
    updated,count=re.subn(r'(?m)^(\s*)location\s+/\s*\{',lambda m:line+m.group(0),original)
    if not count: raise SystemExit('No root location found; nginx unchanged')
    Path(str(p)+'.before-social-'+str(int(time.time()))).write_text(original)
    p.write_text(updated)
    result=subprocess.run(['nginx','-t'])
    if result.returncode:
        p.write_text(original)
        raise SystemExit('nginx validation failed; restored original config')
else:
    subprocess.run(['nginx','-t'],check=True)
subprocess.run(['systemctl','reload','nginx'],check=True)
print('Social upload proxy ready (200 MB)')
PY
