#!/usr/bin/env python3
"""Verify every production artifact before deployment; rebuild complete catalog."""
import collections,hashlib,json,subprocess,re
from pathlib import Path
root=Path(__file__).resolve().parent.parent;folder=root/'web/production'
records=[json.loads(f.read_text()) for f in sorted(folder.glob('*/info.json'))]
counts=collections.Counter(r['type'] for r in records)
assert counts==dict.fromkeys(['stickman','kids','chat','illustration','english','music'],30),counts
report=[];hashes=set()
for r in records:
 d=folder/r['id'];file=d/'video.mp4';digest=hashlib.sha256(file.read_bytes()).hexdigest();assert digest not in hashes,r['id'];hashes.add(digest)
 data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(file)]))
 video=next(s for s in data['streams'] if s['codec_type']=='video');audio=next(s for s in data['streams'] if s['codec_type']=='audio')
 assert (video['width'],video['height'],video['codec_name'],audio['codec_name'])==(720,1280,'h264','aac'),r['id']
 seconds=float(data['format']['duration']);assert seconds>5,r['id']
 result=subprocess.run(['ffmpeg','-v','info','-i',str(file),'-map','0:a','-af','volumedetect','-f','null','-'],capture_output=True,text=True,check=True)
 volume=float(re.search(r'max_volume: ([-\d.]+) dB',result.stderr)[1]);assert volume>-45,(r['id'],volume)
 for name in ['poster.jpg','captions.srt','script.txt']:assert (d/name).stat().st_size>0,(r['id'],name)
 report.append({'id':r['id'],'seconds':seconds,'max_db':volume,'sha256':digest,'bytes':file.stat().st_size})
 print('VERIFIED',r['id'],flush=True)
(folder/'catalog.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
(folder/'verification.json').write_text(json.dumps({'counts':counts,'files':report},ensure_ascii=False,indent=2))
print('PASS',dict(counts),'bytes',sum(x['bytes'] for x in report),flush=True)
