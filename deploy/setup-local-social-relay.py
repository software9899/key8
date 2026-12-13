"""Prepare a reviewable remote installer; run its output over SSH, then restart the Mac helper.
The local secret stays in ignored data/. Remote access uses expiring nginx secure links.
"""
from pathlib import Path
import json,secrets
root=Path(__file__).resolve().parents[1]
f=root/'data/local-social-relay.json'
if f.exists():
    config=json.loads(f.read_text())
else:
    config={'host':'68.183.179.98','directory':'/mnt/key8/kang-video/local-social','origin':'https://key8.orgpert.com','secret':secrets.token_hex(32)}
    f.write_text(json.dumps(config,indent=2));f.chmod(0o600)
assert len(config['secret'])==64 and all(c in '0123456789abcdef' for c in config['secret'])
nginx='''location ^~ /local-social/ {
    alias /mnt/key8/kang-video/local-social/;
    secure_link $arg_md5,$arg_expires;
    secure_link_md5 "$secure_link_expires$uri SECRET";
    if ($secure_link = "") { return 403; }
    if ($secure_link = "0") { return 410; }
    limit_except GET HEAD { deny all; }
    autoindex off;
    default_type video/mp4;
    add_header Cache-Control "private, no-store" always;
    add_header X-Robots-Tag "noindex" always;
    access_log off;
}
'''.replace('SECRET',config['secret'])
script='''from pathlib import Path
import subprocess,time
site=Path('/etc/nginx/sites-available/key8.orgpert.com')
original=site.read_text()
include='    include /opt/kang-video/local-social.nginx;'
anchor='    include /opt/kang-video/social-upload.nginx;'
if anchor not in original:raise SystemExit('Unexpected nginx configuration')
subprocess.run(['mountpoint','-q','/mnt/key8'],check=True)
d=Path('/mnt/key8/kang-video/local-social');d.mkdir(exist_ok=True);d.chmod(0o755)
snippet=Path('/opt/kang-video/local-social.nginx')
previous=snippet.read_text() if snippet.exists() else None
snippet.write_text(NGINX);snippet.chmod(0o600)
Path(str(site)+'.before-local-relay-'+str(int(time.time()))).write_text(original)
if include not in original:site.write_text(original.replace(anchor,anchor+'\\n'+include,1))
try:
    subprocess.run(['nginx','-t'],check=True)
    subprocess.run(['systemctl','reload','nginx'],check=True)
except Exception:
    site.write_text(original)
    if previous is not None:snippet.write_text(previous)
    else:snippet.unlink(missing_ok=True)
    raise
cron=Path('/etc/cron.d/key8-local-social-cleanup')
cron.write_text('17 * * * * root find /mnt/key8/kang-video/local-social -maxdepth 1 -type f -mmin +1440 -delete\\n')
cron.chmod(0o644)
print('Local Instagram media relay installed; signed links expire in 6 hours; staging files removed after 24 hours.')
'''
out=Path('/tmp/key8-install-local-social-relay.py');out.write_text('NGINX='+repr(nginx)+'\n'+script);out.chmod(0o600)
print('Installer prepared at',out)
