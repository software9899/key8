#!/usr/bin/env python3
"""Render a resumable local production batch. No external API calls."""
import importlib.util,json,sys,shutil,hashlib
from pathlib import Path
from PIL import ImageDraw
ROOT=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('renderer',ROOT/'scripts/build-showcase.py');r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
spec=importlib.util.spec_from_file_location('plans',ROOT/'scripts/production-plans.py');p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
OUT=ROOT/'web'/'production';OUT.mkdir(exist_ok=True)
original_scene=r.base_scene
current={}
def scene(kind,g,s,title,line):
 if kind=='kids':
  im=r.gradient('#f6e9ce','#a6c9b1');d=ImageDraw.Draw(im)
  indoors=any(word in title+line for word in ['ห้อง','บ้าน','หนังสือ','เก็บของ','กล่อง','กระจก','สี','บล็อก','ขนม','วาด'])
  if indoors:
   d.rectangle((0,760,720,1010),fill='#ba9b79');d.rounded_rectangle((60,230,310,500),radius=20,fill='#9fcbd6',outline='#795e50',width=12);d.line((185,230,185,500),fill='#795e50',width=8);d.line((60,365,310,365),fill='#795e50',width=8)
  else:
   d.ellipse((500,220,640,360),fill='#ffe29a');d.ellipse((-180,620,520,1200),fill='#8eb896');d.ellipse((200,600,1000,1100),fill='#75a58e')
  animal=next((k for name,k in [('กระต่าย',1),('เต่า',3),('นก',4),('แมว',2),('หมี',0)] if name in title),0)
  r.animal(d,260+s*18,570,animal,scale=1.2);r.animal(d,540-s*12,680,(animal+1)%5,scale=.65)
  # Story props occupy the foreground, changing arrangement with the scene.
  if 'หนังสือ' in title or 'นิทาน' in line:
   d.polygon([(90,805),(230,825),(370,805),(370,920),(230,940),(90,920)],fill='#fff2d3',outline='#7b685a');d.line((230,825,230,940),fill='#7b685a',width=4)
  elif 'ร่ม' in title:
   d.pieslice((340,250,650,560),180,360,fill='#d98f89');d.line((495,400,495,650),fill='#776151',width=7)
  elif 'แครอท' in title:
   for k in range(3):d.polygon([(100+k*50,840),(120+k*50,940),(145+k*50,840)],fill='#e99b51')
  elif 'เมล็ด' in title:
   d.polygon([(70,840),(170,840),(155,930),(85,930)],fill='#ad775e');d.line((120,840,120,790-s*35),fill='#4b8461',width=8);d.ellipse((120,780-s*35,175,810-s*35),fill='#6c9d69')
  else:
   for k in range(3):d.rounded_rectangle((80+k*65,850-(k+s)%3*25,135+k*65,915-(k+s)%3*25),radius=8,fill=['#dc968b','#e4c36e','#8faed1'][(k+current['index'])%3])
  d.rounded_rectangle((24,1010,696,1248),radius=25,fill='#19293d')
  texts=[{'text':title,'x':38,'y':55,'w':644,'h':140,'size':38,'color':[.12,.2,.27]},{'text':line,'x':52,'y':1045,'w':616,'h':165,'size':31,'color':[1,1,1]}]
 elif kind=='stickman':
  im=r.gradient('#f8ebd3','#d0e4df');d=ImageDraw.Draw(im)
  x=260+s*70;y=470
  d.rounded_rectangle((65,280,650,960),radius=30,outline='#658c90',width=4)
  d.ellipse((x-45,y-90,x+45,y),outline='#273a51',width=8);d.line((x,y,x,y+200),fill='#273a51',width=10)
  d.line((x,y+55,x-95,y+120-s*35),fill='#273a51',width=8);d.line((x,y+55,x+105,y+40+s*30),fill='#273a51',width=8)
  d.line((x,y+200,x-80,y+330),fill='#273a51',width=9);d.line((x,y+200,x+90,y+330),fill='#273a51',width=9)
  d.ellipse((x-20,y-58,x-12,y-50),fill='#273a51');d.ellipse((x+12,y-58,x+20,y-50),fill='#273a51')
  d.arc((x-22,y-50,x+22,y-14),0,180,fill='#273a51',width=4)
  # Each story has a different prop label, color, geometry and arrangement.
  color=['#e7b057','#7eb7aa','#a9a0ce','#e59d9a','#91b3d1'][g]
  d.rounded_rectangle((420,650,625,835),radius=15+current['index']%30,fill=color)
  texts=[{'text':title,'x':38,'y':55,'w':644,'h':140,'size':38,'color':[.12,.2,.27]}, {'text':str(current['index']+1).zfill(2),'x':465,'y':690,'w':130,'h':100,'size':55,'color':[.15,.2,.3],'center':True}]
  d.rounded_rectangle((24,1010,696,1248),radius=25,fill='#19293d');texts.append({'text':line,'x':52,'y':1045,'w':616,'h':165,'size':31,'color':[1,1,1]})
 else:im,texts=original_scene(kind,g,s,title,line)
 # A scene-specific accent gives every episode a distinct visual rhythm.
 d=ImageDraw.Draw(im);d.rectangle((30,980,30+int(660*(s+1)/3),990),fill=['#f1bf64','#92d6bd','#c6a9e5'][s])
 return im,texts
r.base_scene=scene
selected=[a.split('=',1)[1] for a in sys.argv if a.startswith('--type=')]
for kind,items in p.plans.items():
 if selected and kind not in selected:continue
 for i,item in enumerate(items):
  target=OUT/f'{kind}-{i+1:02}';info=target/'info.json'
  signature=hashlib.sha256((json.dumps(item,ensure_ascii=False)+('kids-art-v2' if kind=='kids' else '')).encode()).hexdigest()
  if info.exists() and json.loads(info.read_text()).get('script_hash')==signature:
   print('CACHED',target.name,flush=True);continue
  current.update(index=i);g=i%5
  if kind=='english':r.english_th[g]=item[2]
  if kind=='chat':r.plans[kind][g]=item[:2]
  # Isolated output directory avoids touching previous showcase examples.
  r.OUT=r.WORK/f'output-{kind}-{i}';r.OUT.mkdir(exist_ok=True)
  oldwork=r.WORK;r.WORK=oldwork/f'work-{kind}-{i}';r.WORK.mkdir(exist_ok=True)
  try:result=r.build(kind,g,item[:2])
  except Exception as e:
   print(getattr(e,'stderr',b''),file=sys.stderr);raise
  source=r.OUT/result['id'];target.mkdir(exist_ok=True)
  for file in source.iterdir():shutil.copy2(file,target/file.name)
  result.update(id=target.name,group_index=0,example=False,script_hash=signature,cost={'api_tokens':0,'api_thb':0,'note':'Local rendering and macOS speech; excludes electricity and equipment'})
  for key,filename in [('video','video.mp4'),('poster','poster.jpg'),('captions','captions.srt'),('script','script.txt')]:result[key]='/production/'+target.name+'/'+filename
  info.write_text(json.dumps(result,ensure_ascii=False,indent=2));shutil.rmtree(r.WORK);shutil.rmtree(r.OUT);r.WORK=oldwork
  catalog=[json.loads(f.read_text()) for f in sorted(OUT.glob('*/info.json'))]
  (OUT/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2))
  print('PRODUCTION',len(catalog),target.name,flush=True)
print('DONE',flush=True)
