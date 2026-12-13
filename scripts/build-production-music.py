#!/usr/bin/env python3
import importlib.util,json,math,shutil,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('renderer',ROOT/'scripts/build-showcase.py');r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
OUT=ROOT/'web'/'production';OUT.mkdir(exist_ok=True)
titles=['แสงเช้าริมหน้าต่าง','กาแฟแก้วแรก','ฝนบางบนหลังคา','ทางเดินในสวน','คืนเงียบใต้ดาว','ทะเลสีคราม','หนังสือหน้าใหม่','แสงไฟยามค่ำ','ลมหนาวผ่านเมือง','พักกลางวัน','ดอกไม้ริมระเบียง','ฟ้าหลังฝน','รถไฟขบวนสุดท้าย','ความทรงจำสีจาง','เช้าวันอาทิตย์','จดหมายถึงตัวเอง','เงาของต้นไม้','ปลายฤดูร้อน','คลื่นที่กลับมา','แสงจันทร์บนผิวน้ำ','มุมอ่านหนังสือ','เมืองก่อนรุ่งสาง','ระยะทางของใจ','วันฟ้าโปร่ง','สวนหลังบ้าน','สะพานเหนือคลอง','เสียงของความเงียบ','บ่ายที่ไม่เร่งรีบ','คืนก่อนเดินทาง','เริ่มต้นอีกครั้ง']
index=0
def music(g,output):
 bpm=62+(index*7)%55;beat=60/bpm;transpose=[0,2,4,5,7,9][index//5];progressions=[[0,9,5,7],[0,5,9,7],[9,5,0,7],[0,7,9,5],[5,0,7,9]];terms=[]
 for bar in range(math.ceil(20/(beat*4))):
  root=48+transpose+progressions[index%5][bar%4];third=3 if (root-48-transpose)%12==9 else 4;chord=[root,root+third,root+7];start=bar*beat*4;end=start+beat*4
  for n in chord:
   hz=440*2**((n-69)/12);terms.append(f'between(t,{start},{end})*sin(2*PI*{hz}*t)*0.06*sin(PI*(t-{start})/{beat*4})')
  for k in range(4):
   n=chord[(k*k+index+bar)%3]+12+(12 if (k+index)%7==0 else 0);hz=440*2**((n-69)/12);at=start+k*beat
   terms.append(f'between(t,{at},{at+beat})*(sin(2*PI*{hz}*t)+0.15*sin(2*PI*{hz*2}*t))*0.12*exp(-5*(t-{at}))')
 expression='+'.join(terms);r.run(['ffmpeg','-y','-v','error','-f','lavfi','-i',f"aevalsrc='{expression}':s=44100:d=20",'-af','aecho=0.8:0.5:180:0.3,lowpass=f=6500,afade=t=in:d=0.3,afade=t=out:st=18.5:d=1.5','-ac','2',output])
r.music=music
for index,title in enumerate(titles):
 target=OUT/f'music-{index+1:02}'
 if (target/'info.json').exists():continue
 oldwork=r.WORK;r.WORK=oldwork/f'music-{index}';r.WORK.mkdir();r.OUT=r.WORK/'output';r.OUT.mkdir()
 result=r.build('music',index%5,[title,[]]);source=r.OUT/result['id'];target.mkdir(exist_ok=True)
 for file in source.iterdir():shutil.copy2(file,target/file.name)
 result.update(id=target.name,group_index=0,example=False,cost={'api_tokens':0,'api_thb':0,'note':'Procedural composition and local rendering; excludes equipment and electricity'})
 for key,name in [('video','video.mp4'),('poster','poster.jpg'),('captions','captions.srt'),('script','script.txt')]:result[key]='/production/'+target.name+'/'+name
 (target/'info.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));shutil.rmtree(r.WORK);r.WORK=oldwork
 # Separate builders write disjoint records; final catalog is assembled after both finish.
 print('MUSIC',index+1,title,flush=True)
print('DONE',flush=True)
