#!/usr/bin/env python3
"""Build playable, authored examples without modifying accounts, jobs or stickman assets.
Requires macOS say, AppKit text helper, Pillow and ffmpeg. No external API calls.
"""
import json, math, os, shutil, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'web'/'showcase';OUT.mkdir(exist_ok=True)
WORK=Path(tempfile.mkdtemp(prefix='kang-showcase-'))
TEXT=Path('/tmp/kang-showcase-text')
if not TEXT.exists():subprocess.run(['swiftc','-module-cache-path','/tmp/kang-swift-cache',str(ROOT/'scripts/showcase-text.swift'),'-o',str(TEXT)],check=True)
plans=json.loads((ROOT/'scripts/showcase-plans.json').read_text())
W,H=720,1280
palettes=[('#15384b','#398b85'),('#33345c','#b07b9d'),('#213963','#7aa4c1'),('#3b5548','#bf9d6a'),('#182743','#635287')]
def run(args):subprocess.run([str(a) for a in args],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
def duration(file):return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(file)]))
def gradient(a,b):
 im=Image.new('RGB',(W,H));d=ImageDraw.Draw(im);a=tuple(bytes.fromhex(a[1:]));b=tuple(bytes.fromhex(b[1:]));
 for y in range(H):d.line((0,y,W,y),fill=tuple(int(a[k]+(b[k]-a[k])*y/H) for k in range(3)))
 return im
english_th=[['สวัสดี ฉันชื่อเมย์','ยินดีที่ได้รู้จัก','คุณชื่ออะไร'],['ขอกาแฟหนึ่งแก้วค่ะ','ขอเป็นแบบเย็นได้ไหม','ขอบคุณ ขอให้เป็นวันที่ดี'],['หนังสือเดินทาง','บัตรขึ้นเครื่อง','ประตูขึ้นเครื่อง'],['ฉันทำงานทุกวัน','เธอทำงานทุกวัน เติม s ที่ work','คุณทำงานวันอาทิตย์ไหม'],['ช่วยฉันเรื่องนี้หน่อยได้ไหม','นัดพบกันพรุ่งนี้สิบโมง','ขอบคุณสำหรับความช่วยเหลือ']]
def animal(d,x,y,kind,smile=True,scale=1):
 r=70*scale;fur=['#e8b276','#c5b1d9','#e5a36c'][kind%3]
 if kind==3:
  d.ellipse((x-r,y-r*.3,x+r,y+r*1.1),fill='#538f77',outline='#365d54',width=4);d.ellipse((x+r*.6,y-r*.5,x+r*1.4,y+r*.3),fill='#9fc77e');d.ellipse((x+r*1.13,y-r*.24,x+r*1.23,y-r*.1),fill='#23334b')
  for side in [-1,1]:d.ellipse((x+side*r*.6-r*.25,y+r*.7,x+side*r*.6+r*.25,y+r*1.3),fill='#9fc77e')
  d.line((x-r*.6,y+r*.1,x,y+r*.7,x+r*.6,y+r*.1),fill='#b1cc82',width=4);return
 if kind==4:
  d.ellipse((x-r*.8,y-r,x+r*.8,y+r*.8),fill='#80b8d0');d.ellipse((x-r*.5,y-r*.1,x+r*.4,y+r*.7),fill='#bddbe4');d.polygon([(x+r*.6,y-r*.2),(x+r*1.2,y),(x+r*.6,y+r*.2)],fill='#edb761');d.ellipse((x+r*.25,y-r*.4,x+r*.4,y-r*.23),fill='#23334b');d.line((x-r*.2,y+r*.7,x-r*.2,y+r*1.1),fill='#ab835e',width=5);d.line((x+r*.2,y+r*.7,x+r*.2,y+r*1.1),fill='#ab835e',width=5);return

 if kind%3==1:
  d.ellipse((x-r*.75,y-r*2,x-r*.2,y-r*.3),fill=fur);d.ellipse((x+r*.2,y-r*2,x+r*.75,y-r*.3),fill=fur)
 elif kind%3==2:
  d.polygon([(x-r,y),(x-r*.9,y-r*1.5),(x-r*.1,y-r*.7)],fill=fur);d.polygon([(x+r,y),(x+r*.9,y-r*1.5),(x+r*.1,y-r*.7)],fill=fur)
 else:
  for side in [-1,1]:d.ellipse((x+side*r*.8-r*.4,y-r*1.1-r*.4,x+side*r*.8+r*.4,y-r*1.1+r*.4),fill=fur)
 d.ellipse((x-r*.8,y+r*.5,x+r*.8,y+r*2.2),fill=fur);d.ellipse((x-r,y-r,x+r,y+r),fill=fur)
 for side in [-1,1]:d.ellipse((x+side*r*.35-5,y-12,x+side*r*.35+5,y+1),fill='#25314b')
 d.ellipse((x-8,y+12,x+8,y+22),fill='#25314b');d.arc((x-20,y+8,x+20,y+40),0,180,fill='#25314b',width=3)
 d.rounded_rectangle((x-r*.65,y+r,x+r*.65,y+r*1.7),radius=12,fill=['#739d98','#eb8e8b','#8d94c4'][kind%3])
def base_scene(kind,g,s,title,line):
 im=gradient(*palettes[g]);d=ImageDraw.Draw(im);texts=[]
 if kind=='kids':
  im=gradient(['#e8dab7','#b6d7df','#d4bce7','#bce1cd','#273556'][g],['#9fc7ad','#86b4bb','#f2c592','#79a99b','#515775'][g]);d=ImageDraw.Draw(im)
  d.ellipse((490,120,660,290),fill='#fff0bc');d.ellipse((-150,550,580,1100),fill='#7eae8e');d.ellipse((270,590,950,1100),fill='#629f89')
  for k in range(6):
   x=45+k*125;d.rounded_rectangle((x,380+(k%2)*45,x+18,680),radius=7,fill='#816c57');d.ellipse((x-45,330+(k%2)*45,x+75,475+(k%2)*45),fill=['#91bd89','#66a58f','#b3c48b'][k%3])
  animal(d,230+s*30,550,[1,0,4,1,2][g],scale=1.2);animal(d,515-s*30,640,[3,1,1,0,4][g],scale=.75)
  if g==0:
   for k in range(3+s):d.polygon([(315+k*24,745),(328+k*24,800),(344+k*24,742)],fill='#ed9558')
  if g==1:d.line((410,350,410,700),fill='#6b6362',width=5);d.line((550,350,550,700),fill='#6b6362',width=5);d.rounded_rectangle((390,690,570,710),radius=8,fill='#b88862')
  if g==2:
   for k in range(5):d.ellipse((70+k*130,790,105+k*130,825),fill=['#e78a85','#edc86d','#a3d5ba','#93b9df','#cf9ed9'][k])
  if g==3:d.polygon([(0,840),(720,750),(720,920),(0,1000)],fill='#a5d9dd');d.line((230,850,600,800),fill='#c39264',width=26)
  if g==4:
   for k in range(12):x=(k*71+s*23)%680+20;y=120+(k*47)%260;d.ellipse((x,y,x+5,y+5),fill='#fff5cf')
 elif kind=='chat':
  d.rounded_rectangle((30,190,690,980),radius=36,fill='#f2f4fa');texts.append({'text':['เพื่อนสนิท','คุยเรื่องมื้อเย็น','เลิกงานแล้ว','จดหมายจากวันพรุ่งนี้','ห้องออกกำลัง'][g],'x':65,'y':225,'w':590,'h':75,'size':30,'color':[.15,.2,.3]})
  for k in range(s+1):
   left=k%2==0;x=65 if left else 155;y=340+k*180;d.rounded_rectangle((x,y,x+490,y+150),radius=26,fill='#dde5f4' if left else '#ffe3a0');texts.append({'text':plans[kind][g][1][k],'x':x+24,'y':y+20,'w':442,'h':115,'size':28,'color':[.12,.17,.25]})
 elif kind=='english':
  d.rounded_rectangle((38,240,682,910),radius=34,fill='#fff9ec');d.ellipse((270,290,450,470),fill=['#f1c36c','#b4cdb9','#c5d8ed'][s])
  if g==1:d.rounded_rectangle((315,335,420,425),radius=12,fill='#7e665d');d.arc((390,345,450,405),260,100,fill='#7e665d',width=10)
  elif g==2:d.rounded_rectangle((325,320,405,435),radius=8,fill='#344b74');d.ellipse((345,350,385,390),outline='#ffe3a0',width=3)
  else:texts.append({'text':['Aa','Hello!','✓'][s],'x':290,'y':335,'w':140,'h':100,'size':50,'color':[.15,.2,.3],'center':True})
  texts.extend([{'text':line,'x':75,'y':525,'w':570,'h':180,'size':40,'color':[.13,.2,.3],'center':True},{'text':english_th[g][s],'x':75,'y':730,'w':570,'h':110,'size':30,'color':[.35,.42,.5],'center':True}])
 elif kind=='illustration':
  d.ellipse((70+s*155,130,240+s*155,300),fill='#ffe4ad')
  if g in [0,2,4]:
   d.polygon([(0,670),(150,380+s*20),(310,600),(510,300+s*55),(720,650),(720,1100),(0,1100)],fill='#284a61');d.polygon([(420,420+s*35),(510,300+s*55),(560,400+s*45)],fill='#dbe0d5');d.polygon([(0,900),(260,720),(500,880),(720,690),(720,1100),(0,1100)],fill='#7fafa5')
   d.polygon([(230,1280),(320,920),(290,780),(355,875),(390,1280)],fill='#c7ded1')
  else:
   d.rounded_rectangle((70,250,650,700),radius=22,fill='#d9e4df');d.rectangle((345,250,360,700),fill='#b3c0bf');d.rectangle((70,460,650,475),fill='#b3c0bf');d.rectangle((35,810,685,850),fill='#a68366');d.rounded_rectangle((110+s*70,710,245+s*70,810),radius=15,fill='#edc895');d.arc((210+s*70,725,290+s*70,790),270,90,fill='#edc895',width=10);d.polygon([(470,790),(530,790),(555,655),(445,655)],fill='#a7c9b5');d.line((500,670,500,500),fill='#5a8b78',width=12)
   for k in range(3):d.ellipse((455+(k%2)*40,510+k*45,510+(k%2)*40,545+k*45),fill='#719f85')
 elif kind=='music':
  for k in range(12):
   x=k*65-10;h=70+((k*37+g*53+s*29)%180);d.rounded_rectangle((x,790-h,x+25,790+h),radius=12,fill='#ffffff22' if im.mode=='RGBA' else '#617b92')
  if g==1:
   d.rounded_rectangle((70,360,650,680),radius=28,fill='#19243a')
   for k in range(10):d.rounded_rectangle((90+k*53,390,138+k*53,650),radius=5,fill='#fff3d9')
   for k in [0,1,3,4,5,7,8]:d.rounded_rectangle((124+k*53,390,154+k*53,540),radius=4,fill='#26334d')
  elif g==3:
   d.ellipse((190,520,530,880),fill='#c58c5b');d.ellipse((230,410,490,660),fill='#c58c5b');d.rectangle((335,220,385,620),fill='#654843');d.ellipse((300,570,420,690),fill='#28334b')
   for x in range(341,385,8):d.line((x,240,x,800),fill='#f3d2a0',width=2)
  else:
   d.ellipse((135,330,585,780),fill='#15223b');d.ellipse((160,355,560,755),outline='#6b7d98',width=3);d.ellipse((190,385,530,725),outline='#6b7d98',width=2);d.ellipse((280,475,440,635),fill=['#efc274','#dab3cb','#b4d1bb','#edba91','#9cbddd'][g]);d.ellipse((350,545,370,565),fill='#18273d');d.line((600,280,570,520,500,630),fill='#d7dfdc',width=10)
 # Dark caption panel and consistent readable native Thai typography.
 overlay=Image.new('RGBA',(W,H));od=ImageDraw.Draw(overlay);od.rounded_rectangle((24,1010,696,1248),radius=25,fill=(15,25,43,230));im=Image.alpha_composite(im.convert('RGBA'),overlay).convert('RGB')
 texts.insert(0,{'text':title,'x':38,'y':65,'w':644,'h':130,'size':38,'color':([.12,.2,.27] if kind=='kids' and g!=4 else [1,.95,.84])})
 texts.append({'text':line if kind!='english' else 'ลองพูดตาม แล้วนำไปใช้จริง','x':52,'y':1045,'w':616,'h':165,'size':31,'color':[1,1,1]})
 texts.append({'text':f'KANG ORIGINAL  •  {s+1:02} / 03','x':40,'y':200 if kind!='chat' else 140,'w':640,'h':45,'size':17,'color':[.9,.91,.94]})
 return im,texts
def speech(text,voice,output,rate=170):
 aiff=output.with_suffix('.aiff');run(['say','-v',voice,'-r',rate,'-o',aiff,text]);run(['ffmpeg','-y','-v','error','-i',aiff,'-af','apad=pad_dur=0.35','-ar','44100','-ac','1',output])
def music(g,output):
 bpm=[84,70,112,88,76][g];beat=60/bpm;chords=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]];terms=[]
 for bar in range(8):
  chord=chords[(bar+g)%4];start=bar*beat*4;end=(bar+1)*beat*4
  for n in chord:
   hz=440*2**((n-69)/12);terms.append(f'between(t,{start},{end})*sin(2*PI*{hz}*t)*0.045*sin(PI*(t-{start})/{beat*4})')
  for k in range(4):
   hz=440*2**((chord[(k+g)%3]+12-69)/12);at=start+k*beat;terms.append(f'between(t,{at},{at+beat})*(sin(2*PI*{hz}*t)+0.2*sin(2*PI*{hz*2}*t))*0.12*exp(-{4 if g==1 else 7}*(t-{at}))')
 if g in [0,2,4]:terms.append(f'0.10*sin(2*PI*65*t)*exp(-25*mod(t,{beat}))')
 expression='+'.join(terms);run(['ffmpeg','-y','-v','error','-f','lavfi','-i',f"aevalsrc='{expression}':s=44100:d=20",'-af','aecho=0.8:0.5:130:0.22,lowpass=f=7000,afade=t=out:st=18.7:d=1.3','-ac','2',output])
def subtitle_time(t):
 ms=round(t*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
def build(kind,g,plan):
 title,lines=plan;identifier=f'{kind}-{g}';folder=WORK/identifier;folder.mkdir();target=OUT/identifier;target.mkdir(exist_ok=True)
 if kind=='music':music(g,folder/'music.wav');lines=['ดนตรีบรรเลงต้นฉบับ · ไม่มีเสียงร้อง','ทำนอง จังหวะ และเสียงประสานที่สร้างขึ้นใหม่','หยุดพักสักครู่ แล้วปล่อยให้เสียงเพลงเล่าเรื่อง']
 segments=[];total=0;srt=[];render_lines=[]
 for s,line in enumerate(lines):
  audio=folder/f'{s}.wav'
  if kind=='music':run(['ffmpeg','-y','-v','error','-ss',s*6.4,'-i',folder/'music.wav','-t','6.4',audio])
  elif kind=='english':
   en=folder/f'{s}-en.wav';th=folder/f'{s}-th.wav';speech(line,'Samantha',en,140);speech(english_th[g][s],'Kanya',th,175);run(['ffmpeg','-y','-v','error','-i',en,'-i',th,'-filter_complex','[0:a][1:a]concat=n=2:v=0:a=1[a]','-map','[a]',audio])
  else:speech(line,'Kanya',audio,165 if kind=='kids' else 180)
  seconds=duration(audio);raw,texts=base_scene(kind,g,s,title,line);base=folder/f'{s}-base.png';frame=folder/f'{s}.png';raw.save(base);spec=folder/f'{s}.json';spec.write_text(json.dumps({'source':str(base),'output':str(frame),'width':W,'height':H,'texts':texts},ensure_ascii=False));run([TEXT,spec])
  if s==0:Image.open(frame).convert('RGB').save(target/'poster.jpg',quality=90)
  video=folder/f'{s}.mp4';vf="zoompan=z='min(1.055,1+on*0.00010)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=720x1280:fps=24,fade=t=in:st=0:d=0.18,format=yuv420p"
  run(['ffmpeg','-y','-v','error','-loop','1','-framerate','24','-i',frame,'-i',audio,'-vf',vf,'-t',f'{seconds:.3f}','-c:v','libx264','-preset','veryfast','-crf','23','-threads','2','-c:a','aac','-b:a','128k','-ar','44100','-ac','2','-movflags','+faststart',video]);segments.append(video)
  srt.append(f'{s+1}\n{subtitle_time(total)} --> {subtitle_time(total+seconds)}\n{line}\n');total+=seconds;render_lines.append(line)
 listing=folder/'segments.txt';listing.write_text(''.join("file '"+str(p)+"'\n" for p in segments));run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',listing,'-c','copy','-movflags','+faststart',target/'video.mp4'])
 (target/'captions.srt').write_text('\n'.join(srt));(target/'script.txt').write_text(title+'\n\n'+'\n\n'.join(render_lines));seconds=duration(target/'video.mp4');base='/showcase/'+identifier
 result={'id':identifier,'type':kind,'group_index':g,'title':title,'duration_s':seconds,'video':base+'/video.mp4','poster':base+'/poster.jpg','captions':base+'/captions.srt','script':base+'/script.txt','playable':True,'published':False,'example':True,'production':'original procedural music' if kind=='music' else 'authored scenes and macOS speech','has_vocals':False if kind=='music' else None}
 (target/'info.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(f'BUILT {identifier}: {seconds:.1f}s, {(target/"video.mp4").stat().st_size//1024}KB',flush=True);return result
if __name__ == '__main__':
 catalog=[]
 for kind,items in plans.items():
  for g,item in enumerate(items):
   info=OUT/f'{kind}-{g}'/'info.json'
   if info.exists() and ('--force' not in sys.argv or ('--only=kids' in sys.argv and kind!='kids')):result=json.loads(info.read_text());print('CACHED '+result['id'],flush=True)
   else:
    try:result=build(kind,g,item)
    except subprocess.CalledProcessError as e:print((e.stderr or b'').decode(errors='replace')[-2000:],file=sys.stderr);raise
   catalog.append(result)
 (OUT/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2));(ROOT/'web'/'showcase-catalog.js').write_text('export const SHOWCASE = '+json.dumps(catalog,ensure_ascii=False,indent=2)+';\n')
 print(f'DONE {len(catalog)} real playable examples. Work files: {WORK}',flush=True)
