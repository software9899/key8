from pathlib import Path
import os,subprocess,time,urllib.request,urllib.error
root=Path(__file__).resolve().parents[1]
token=root/'data/helper.token'
def ready():
 if not token.exists():return False
 try:
  req=urllib.request.Request('http://127.0.0.1:8788/health',headers={'x-helper-token':token.read_text().strip()})
  with urllib.request.urlopen(req,timeout=2) as response:return response.status==200
 except urllib.error.HTTPError as e:raise RuntimeError('Existing Mac helper authentication failed') from e
 except (urllib.error.URLError,TimeoutError):return False
if not ready():
 env=dict(os.environ,NODE_EXTRA_CA_CERTS=str(root/'certs/zscaler-root.crt'))
 with (root/'data/helper.log').open('ab') as log:
  p=subprocess.Popen(['node','mac/helper.js'],cwd=root,env=env,stdin=subprocess.DEVNULL,stdout=log,stderr=log,start_new_session=True)
 (root/'data/helper.pid').write_text(str(p.pid))
 for _ in range(20):
  if ready():break
  if p.poll() is not None:raise RuntimeError('Mac helper stopped; see data/helper.log')
  time.sleep(.25)
 else:raise RuntimeError('Mac helper did not become ready')
print('Mac helper ready')
