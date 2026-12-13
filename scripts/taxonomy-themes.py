# 1) Adds the "พัฒนาอาชีพ" category (channels per occupation people reskill/upskill into by watching videos).
# 2) Gives every channel a theme: a concrete look the skill can render (its real palette/look option), mood, voice,
#    hook formula, pacing and why audiences like it. Re-runnable.
import json
P = 'web/channel-taxonomy.json'
d = json.load(open(P))

CAREER = {"id": "career", "name": "พัฒนาอาชีพ / Upskill", "value": "สูง",
 "why": "คนไทยลงเรียนคอร์สออนไลน์เพื่อ upskill/reskill ด้านดิจิทัลเพิ่มขึ้น 50% (ไทยรัฐ) นายจ้างไทยมองหาทักษะ AI และไลฟ์สด (JobThai 2025) ทั่วโลกคอร์สยอดนิยมคือ AI, Excel, Project Management, Data Analysis, Python (LinkedIn Learning) และอาเซียนต้องการทักษะไซเบอร์มากที่สุด (WEF 2025) คลิปสอนอาชีพยังได้ CPM กลุ่มการศึกษาและธุรกิจ ($6–25)",
 "channels": [
  {"id": "ai-at-work", "name": "AI ช่วยงานทุกอาชีพ", "concept": "ใช้ AI กับงานจริงของแต่ละอาชีพ ทีละขั้น พร้อมข้อควรระวังเรื่องข้อมูล", "audience": "คนทำงานที่อยากทันยุค AI", "style": "sticker-explainer", "alt": ["presenter-explainer", "kinetic-cards"], "topics": ["ให้ AI สรุปรายงาน 20 หน้า", "เขียนพรอมต์ให้ได้งานตรงใจ", "ตรวจงานที่ AI ทำยังไง"]},
  {"id": "excel-pro", "name": "Excel ใช้เป็นงานเสร็จไว", "concept": "สูตรและเทคนิค Excel/Google Sheets ที่ใช้บ่อยในออฟฟิศ", "audience": "พนักงานออฟฟิศ บัญชี ธุรการ", "style": "chalkboard", "alt": ["lesson", "sticker-explainer"], "topics": ["XLOOKUP แทน VLOOKUP", "Pivot Table ใน 1 นาที", "ล้างข้อมูลซ้ำ"]},
  {"id": "data-analyst", "name": "เส้นทางนักวิเคราะห์ข้อมูล", "concept": "ทักษะ Data Analyst ตั้งแต่อ่านกราฟ SQL ถึงเล่าเรื่องด้วยข้อมูล", "audience": "คนอยากเปลี่ยนสายมาทำข้อมูล", "style": "line-graph", "alt": ["swiss-motion", "pen-plotter"], "topics": ["ค่าเฉลี่ยหลอกตาเมื่อไหร่", "SQL คำสั่งแรกที่ต้องรู้", "กราฟแบบไหนเหมาะกับข้อมูลไหน"]},
  {"id": "coding-start", "name": "เขียนโปรแกรมจากศูนย์", "concept": "พื้นฐาน Python และแนวคิดโปรแกรมมิ่งสำหรับคนเปลี่ยนสาย", "audience": "คนอยากเป็นโปรแกรมเมอร์", "style": "ascii-3d", "alt": ["pixelworld", "chalkboard"], "topics": ["ตัวแปรคืออะไร", "ลูปทำงานยังไง", "เขียนโปรแกรมคำนวณภาษี"]},
  {"id": "digital-marketing", "name": "การตลาดออนไลน์ทำเป็น", "concept": "ยิงแอด SEO คอนเทนต์ วัดผล ด้วยตัวเลขจริง", "audience": "เจ้าของร้านและนักการตลาด", "style": "swiss-motion", "alt": ["kinetic-cards", "cutout-explainer"], "topics": ["CTR คืออะไร", "งบแอดวันละ 100 บาทพอไหม", "เขียนแคปชันให้คนหยุดเลื่อน"]},
  {"id": "live-commerce", "name": "ไลฟ์ขายของให้ปัง", "concept": "ทักษะไลฟ์สดขายของ จัดไฟ สคริปต์ ปิดการขาย", "audience": "แม่ค้าออนไลน์และแอดมินไลฟ์", "style": "variety-captions", "alt": ["stickman-talk", "sticker-explainer"], "topics": ["10 วินาทีแรกของไลฟ์", "ตอบคอมเมนต์ยังไงให้ปิดการขาย", "จัดไฟไลฟ์ด้วยงบ 500"]},
  {"id": "content-creator", "name": "ครีเอเตอร์มืออาชีพ", "concept": "ถ่าย ตัดต่อ เขียนบท คลิปสั้น และการอ่านสถิติช่อง", "audience": "คนอยากทำช่องเป็นอาชีพ", "style": "kinetic-cards", "alt": ["variety-captions", "telestrator"], "topics": ["ฮุก 3 วินาทีแรก", "ตัดต่อจังหวะคลิปสั้น", "อ่าน Retention กราฟ"]},
  {"id": "design-ux", "name": "ดีไซน์และ UX/UI", "concept": "หลักออกแบบ สี ตัวอักษร และ UX สำหรับมือใหม่", "audience": "คนอยากเป็นนักออกแบบ", "style": "silkscreen-poster", "alt": ["swiss-motion", "art-deco"], "topics": ["กฎ 60-30-10 ของสี", "ฟอนต์ไทยอ่านง่าย", "ปุ่มแบบไหนคนกด"]},
  {"id": "cyber-career", "name": "สายงานไซเบอร์", "concept": "พื้นฐานความปลอดภัยไซเบอร์และเส้นทางอาชีพ", "audience": "ไอทีและคนอยากเข้าสายไซเบอร์", "style": "ascii-3d", "alt": ["telestrator", "field-story"], "topics": ["ฟิชชิงทำงานยังไง", "ใบเซอร์ไซเบอร์ใบแรก", "ไฟร์วอลล์คืออะไร"]},
  {"id": "project-manager", "name": "บริหารโปรเจกต์", "concept": "การวางแผน ทีม และเครื่องมือ Project Management", "audience": "หัวหน้าทีมมือใหม่", "style": "stickman2", "alt": ["sticker-explainer", "swiss-motion"], "topics": ["Gantt chart ง่ายๆ", "Agile กับ Waterfall", "ประชุม Kickoff ให้ดี"]},
  {"id": "accounting-ai", "name": "บัญชียุค AI", "concept": "งานบัญชีและภาษีที่เปลี่ยนไปเมื่อมีระบบอัตโนมัติ", "audience": "นักบัญชีและเจ้าของกิจการ", "style": "pen-plotter", "alt": ["line-graph", "lesson"], "topics": ["ใบกำกับภาษีอิเล็กทรอนิกส์", "งบกำไรขาดทุนอ่านยังไง", "งานบัญชีไหน AI ทำแทนได้"]},
  {"id": "solar-ev-tech", "name": "ช่างยุคพลังงานใหม่", "concept": "ทักษะช่างโซลาร์เซลล์ ช่างไฟ ช่างรถ EV ทีละขั้น เน้นความปลอดภัย", "audience": "ช่างและคนอยากเปลี่ยนอาชีพ", "style": "stop-motion", "alt": ["pen-plotter", "field-story"], "topics": ["โซลาร์เซลล์บนหลังคาทำงานยังไง", "อุปกรณ์ป้องกันไฟดูด", "แบตรถ EV ต่างจากแบตรถน้ำมัน"]},
  {"id": "caregiver", "name": "ผู้ดูแลผู้สูงอายุมืออาชีพ", "concept": "ทักษะดูแลผู้สูงอายุ อาชีพที่ต้องการสูงในสังคมสูงวัย", "audience": "ผู้ดูแลและคนอยากเข้าอาชีพนี้", "style": "field-story", "alt": ["sticker-explainer"], "topics": ["พลิกตัวป้องกันแผลกดทับ", "ช่วยผู้สูงอายุลุกจากเตียง", "สังเกตภาวะขาดน้ำ"]},
  {"id": "barista-chef", "name": "อาชีพในครัวและคาเฟ่", "concept": "ทักษะบาริสต้าและครัวมืออาชีพสำหรับเปิดร้านหรือหางาน", "audience": "คนอยากเปิดร้านหรือทำงานคาเฟ่", "style": "sticker-explainer", "alt": ["risograph", "art-deco"], "topics": ["สกัดช็อตเอสเปรสโซ", "คิดต้นทุนเมนู", "จัดครัวให้เร็ว"]},
  {"id": "job-hunting", "name": "หางานให้ได้งาน", "concept": "เรซูเม่ สัมภาษณ์ ต่อรองเงินเดือน และเปลี่ยนสายงาน", "audience": "คนหางานและคนอยากเปลี่ยนงาน", "style": "stickman-talk", "alt": ["podcast", "kinetic-cards"], "topics": ["เรซูเม่หน้าเดียวที่ HR อ่านจบ", "ตอบคำถามจุดอ่อนของคุณ", "ต่อรองเงินเดือนยังไง"]},
  {"id": "english-for-work", "name": "อังกฤษเพื่อการทำงาน", "concept": "ประโยคอังกฤษสำหรับอีเมล ประชุม สัมภาษณ์งาน", "audience": "คนทำงานบริษัทต่างชาติ", "style": "lesson", "alt": ["podcast"], "topics": ["อีเมลขอเลื่อนประชุม", "แนะนำตัวในการประชุม", "ตอบคำถามสัมภาษณ์ภาษาอังกฤษ"]}
 ]}
if not any(c['id'] == 'career' for c in d['categories']):
    i = next(n for n, c in enumerate(d['categories']) if c['id'] == 'business') + 1
    d['categories'].insert(i, CAREER)
for s in [{"name": "Coursera: fastest-growing skills 2026 / learning trends 2025", "url": "https://blog.coursera.org/2026s-fastest-growing-skills-and-top-learning-trends-from-2025"},
          {"name": "LinkedIn Skills on the Rise 2025", "url": "https://www.socialmediatoday.com/news/linkedin-professional-skills-on-the-rise-2025/742999/"},
          {"name": "CU: top LinkedIn Learning courses 2025 (AI, Excel, PM, Data, Python)", "url": "https://www.cu.edu/blog/work-life/what-did-we-learn-explore-top-ten-linkedin-learning-courses-2025"},
          {"name": "JobThai 2025: นายจ้างต้องการทักษะ AI และไลฟ์สด", "url": "https://www.brandbuffet.in.th/2025/11/jobthai-indicates-2025-labor-market-require-ai-live-streaming-skills/"},
          {"name": "ไทยรัฐ: คนไทยลงเรียนเพิ่มทักษะดิจิทัล", "url": "https://www.thairath.co.th/money/business_marketing/trends/2835684"},
          {"name": "WEF Future of Jobs 2025: Southeast Asia", "url": "https://www.weforum.org/stories/2025/05/the-future-of-jobs-in-south-eastern-asia-upskilling-dominates-as-technology-and-geoeconomic-uncertainty-change-talent-landscape/"},
          {"name": "OpusClip: Shorts caption best practices (contrast, word highlight)", "url": "https://www.opus.pro/blog/youtube-shorts-caption-subtitle-best-practices"},
          {"name": "Fluxnote: faceless shorts retention (image change every 2–4 s)", "url": "https://fluxnote.io/guides/faceless-shorts-retention-tips-2026"}]:
    if s not in d['sources']:
        d['sources'].append(s)

# ---------- themes ----------
# The skill's real options per mood (names from each SKILL.md).
LOOK = {
 'art-deco': {'trust': 'palette gold (ทองบนดำ)', 'dark': 'palette silver (ดำ-เงิน)', 'warm': 'palette rose (ม่วงพลัม-ทอง)', 'calm': 'palette emerald (เขียวมรกต-ทอง)'},
 'swiss-motion': {'trust': 'palette cobalt (น้ำเงิน ขาว เหลือง)', 'dark': 'palette ink (ดำ ขาว เขียวมะนาว)', 'warm': 'palette paper (ขาวอุ่น ดำ ส้ม)', 'calm': 'palette moss (เขียวเซจ)', 'bright': 'palette paper (ขาวอุ่น ดำ ส้ม)'},
 'cinematic-wall': {'trust': 'look casefile (แฟ้มมะนิลา)', 'dark': 'look night (กระดานกลางคืน)', 'warm': 'look wall (คอร์กบอร์ด)', 'calm': 'look paper', 'bright': 'look office (ผ้าสักหลาดเทาฟ้า)', 'vintage': 'look velvet (ผ้ากำมะหยี่แดงเลือดหมู)', 'data': 'look graphpaper (กระดาษกราฟ)'},
 'crayon-book': {'trust': 'palette classic', 'warm': 'palette classic', 'calm': 'palette bedtime', 'bright': 'palette pastel', 'vintage': 'palette autumn'},
 'ink-wash': {'calm': 'palette sumi + landscape peaks', 'warm': 'palette tea', 'trust': 'palette indigo', 'dark': 'palette sumi + landscape lake', 'bright': 'palette vermilion'},
 'risograph': {'trust': 'palette yellowteal บนกระดาษ white', 'dark': 'palette pinkblue บนกระดาษ white', 'bright': 'palette classic บนกระดาษ cream', 'warm': 'palette sunset บนกระดาษ kraft', 'calm': 'palette yellowteal บนกระดาษ mint', 'playful': 'palette pinkblue บนกระดาษ blush'},
 'silkscreen-poster': {'bright': 'ink set jungle (กลางวัน)', 'warm': 'ink set dusk', 'trust': 'ink set harbour', 'dark': 'ink set midnight (กลางคืน)'},
 'trading-explainer': {'trust': 'theme terminal-dark + palette green-up', 'calm': 'theme paper-light + palette cb-safe', 'data': 'theme ink-green'},
 'variety-captions': {'trust': 'colour set pop + energy push', 'data': 'colour set night + energy push', 'bright': 'colour set pop + energy punch', 'playful': 'colour set candy + energy whip', 'dark': 'colour set night + energy push', 'warm': 'colour set sunny + energy drift'},
 'woodcut': {'dark': 'palette night (น้ำเงินดำ แสงจันทร์)', 'warm': 'palette vermilion (แดง-หญ้าฝรั่น)', 'trust': 'palette prussian (น้ำเงิน-ดินเหลือง)', 'vintage': 'palette ink (ดำ-ทองแดง)'},
 'sticker-explainer': {'warm': 'sheet desk', 'bright': 'sheet desk', 'trust': 'sheet desk', 'dark': 'sheet desk', 'data': 'sheet desk', 'playful': 'sheet craft', 'calm': 'sheet fabric', 'vintage': 'sheet craft'},
 'sketchbook': {'trust': 'accent น้ำเงินหม่น', 'bright': 'accent terracotta', 'dark': 'accent สีเลือดหมู กระดาษเก่ามืด', 'warm': 'accent terracotta', 'calm': 'accent น้ำเงินหม่น', 'vintage': 'accent terracotta'},
 'diorama-3d': {'bright': 'look pixel (64 สี)', 'playful': 'look toon', 'warm': 'look pixel-toon'},
 'pen-plotter': {'bright': 'machine full (เห็นเครื่องวาด)', 'warm': 'machine pen (เห็นแค่ปากกา)', 'dark': 'machine none (เส้นปรากฏเอง)', 'vintage': 'machine pen (เห็นแค่ปากกา)', 'trust': 'machine full (เห็นเครื่องวาด)', 'calm': 'machine pen (เห็นแค่ปากกา)', 'data': 'machine none (เส้นปรากฏเอง)'},
}
LOOK_DEFAULT = {
 'map-route': 'ภาพดาวเทียม Sentinel-2 สีเน้นส้มทอง ป้ายครีม มีกรอบพื้นที่ รูปจริง และกราฟความสูงเมื่อเล่าเรื่องสถานที่',
 'route-3d': 'เมืองจำลองสีขาว ธีมกลางวัน (เปลี่ยนเป็นกลางคืนหรือพิมพ์เขียวตามอารมณ์)',
 'kinetic-cards': 'การ์ดดำ ครีม ส้ม สลับกัน คำยักษ์ขึ้นตรงคำพูด',
 'line-graph': 'ธีมมืดสำหรับข้อมูลจริงจัง ธีมกระดาษสำหรับเรื่องเบา เส้นเดียวกับตัวเลขใหญ่หนึ่งตัว',
 'stickman': 'พื้นสีเรียบ ชิปขาวคำสำคัญแดง ซับขาวขอบดำ',
 'stickman2': 'ปากกาวาดมือบนกระดาษขาว ตัวเลขเขียวนับขึ้น',
 'stickman-talk': 'ตัวการ์ตูนหัวกลมสองตัว พื้นสีเรียบ ซูมหาคนพูด',
 'stickman-ink': 'เส้นดำหนาบนพื้นเทาขอบมืด',
 'podcast': 'วงกลมโปรไฟล์สองคน สว่างตามคนพูด หัวข้อบนจอ',
 'presenter-explainer': 'พิธีกรครึ่งตัวคู่ไดอะแกรมและตัวเลขใหญ่',
 'chalkboard': 'กระดานดำกรอบไม้ ชอล์กขาวกับสีเน้นหนึ่งสี',
 'lesson': 'การ์ดติวบนกระดาษกราฟ คำศัพท์ตัวใหญ่',
 'pixelworld': 'พิกเซลอาร์ต 8-bit สีสด',
 'ascii-3d': 'ตัวอักษรเรืองแสงแบบจอ CRT สีตามวัตถุ',
 'cutout-explainer': 'ผ้าสักหลาดสีพาสเทล ป้ายแคปซูล',
 'stop-motion': 'กระดาษตัดบนโต๊ะไม้หรือแผ่นรองตัดเขียว',
 'shadow-puppet': 'จอผ้าแสงตะเกียง ตัวหนังสีน้ำตาลดำ',
 'rubberhose': 'การ์ตูนขาวดำยุค 1930 ฟิล์มเก่า',
 'telestrator': 'ภาพมุมบน ขีดวงลูกศรสีเหลือง ตราประทับปิดคดี',
 'twist-story': 'ฉากหนังสั้น แสงตามอารมณ์ ตอนจบหักมุม',
 'field-story': 'กระดาษตัดหลายชั้นใต้แสงอุ่น เช็กลิสต์ติ๊กตามเสียง',
 'hairline': 'มินิมอล เส้นบาง จุดเดียว พื้นเรียบ',
 'ukiyoe': 'ภาพพิมพ์ญี่ปุ่น คลื่น ภูเขา หมอก สีครามและแดง',
 'vox-collage': 'คอลลาจภาพตัดบนกระดาษ แถบสีเน้น',
 'brand-promo': 'มินิมอลแบบนิตยสาร สีแบรนด์สีเดียว',
 'free-style': 'กำหนดตามแบรนด์ของช่อง',
}
# Category defaults: mood, voice, hook formula, pacing and what audiences in that space respond to.
CAT = {
 'finance': ('trust', 'ชาย (Niwat) น้ำเสียงมั่นใจ', 'ตัวเลขจริงที่สะเทือนกระเป๋า ใน 1 วินาทีแรก', 'เปลี่ยนภาพทุก 2–3 วิ ตัวเลขนับขึ้น', 'คนดูชอบตัวเลขจริงที่เทียบกับชีวิตประจำวัน และคำตอบที่เอาไปใช้ได้ทันที'),
 'business': ('trust', 'ชาย (Niwat)', 'คำถาม "ทำไม…ถึง…" เกี่ยวกับแบรนด์ที่ทุกคนรู้จัก', 'เล่าแบบสารคดี มีจุดหักมุมกลางเรื่อง', 'เรื่องเบื้องหลังแบรนด์ที่คนรู้จัก และบทเรียนที่ใช้กับธุรกิจตัวเองได้'),
 'career': ('trust', 'หญิง (Premwadee) แบบโค้ช', 'ปัญหาที่เจอในงานจริง แล้วสัญญาว่าแก้ได้ใน 1 นาที', 'ขั้นตอนชัด ทุกขั้นมีภาพ', 'ทักษะที่ใช้ได้พรุ่งนี้ เห็นผลลัพธ์ก่อนแล้วค่อยสอน และรู้ว่าเรียนแล้วไปทางอาชีพไหน'),
 'technology': ('dark', 'ชาย (Niwat) จังหวะเร็ว', 'ของใหม่หรือภัยใกล้ตัวที่คนยังไม่รู้', 'เร็ว เปลี่ยนภาพทุก 2 วิ', 'ความเร็ว ความทันสมัย และวิธีใช้จริงที่ไม่ต้องรู้ศัพท์เทค'),
 'history': ('vintage', 'ชาย (Niwat) เล่าช้าลงเล็กน้อย', 'ภาพหรือปีที่ชวนสงสัย "เกิดอะไรขึ้นในวันนั้น"', 'สารคดี มีปี คน หลักฐาน', 'เรื่องจริงที่มีหลักฐาน มุมที่ไม่มีในหนังสือเรียน และสถานที่ที่ไปดูได้จริง'),
 'mystery': ('dark', 'ชาย (Niwat) เสียงต่ำ ช้า', 'ประโยคเปิดที่ทิ้งปมไว้ในวินาทีแรก', 'ช้า เว้นจังหวะ เพลงหม่น', 'บรรยากาศชวนขนลุกแต่ไม่สยองรุนแรง ปมที่เฉลยตอนท้าย และเล่าตอนกลางคืน'),
 'science': ('bright', 'หญิง (Premwadee) สดใส', 'คำถาม "ทำไม" หรือ "ถ้า…" ที่ทุกคนเคยสงสัย', 'ภาพอธิบายทุกประโยค', 'คำตอบที่ทำให้ร้องอ๋อ และภาพที่ทำให้สิ่งที่มองไม่เห็นกลายเป็นเห็น'),
 'education': ('bright', 'หญิง (Premwadee)', 'เรื่องใกล้ตัวที่คิดว่ารู้ แต่ไม่รู้', 'กระชับ จบใน 30–45 วิ', 'ความรู้สั้นที่เอาไปเล่าต่อได้ และแชร์ให้เพื่อนได้'),
 'language': ('bright', 'หญิง (Premwadee) ชัดเจน', 'คำหรือประโยคที่คนไทยใช้ผิดบ่อย', 'คำใหม่ 1 คำต่อ 1 จังหวะ ตัวใหญ่', 'สั้น ใช้ได้จริงวันนี้ ได้ยินเสียงอ่านชัด และเห็นตัวอย่างประโยค'),
 'kids': ('calm', 'หญิง (Premwadee) อ่อนโยน', 'ตัวละครน่ารักเจอปัญหาเล็กๆ', 'ช้า ประโยคสั้น ไม่มีภาพน่ากลัว', 'สีสดนุ่ม ตัวละครเดิมทุกตอน และข้อคิดที่พ่อแม่อยากให้ลูกได้'),
 'health': ('calm', 'หญิง (Premwadee) อบอุ่น', 'ความเชื่อหรืออาการใกล้ตัว แล้วเฉลยด้วยหลักฐาน', 'ชัด สงบ มีแหล่งอ้างอิงบนจอ', 'ความน่าเชื่อถือ อ้างหลักฐาน ไม่ขู่ และทำตามได้ทันที'),
 'travel': ('warm', 'หญิง (Premwadee) สดใส', 'ภาพที่ทำให้อยากไป + ระยะทางหรือราคาจริง', 'ตามเส้นทาง แวะทีละจุด', 'แผนที่จริง ราคาและเวลาจริง ที่เที่ยวที่ยังไม่ดัง และรูปจริง'),
 'food': ('warm', 'หญิง (Premwadee) เป็นกันเอง', 'ผลลัพธ์อาหารก่อน แล้วค่อยวิธีทำ', 'ขั้นตอนเร็ว มีจับเวลา', 'เห็นของกินก่อน ทำตามได้จริง ใช้วัตถุดิบหาง่าย'),
 'self-growth': ('calm', 'ชาย (Niwat) นุ่ม ช้า', 'ประโยคเดียวที่โดนใจ', 'ช้า มีพื้นที่ว่าง', 'ข้อความที่อยากเซฟเก็บ และเรื่องจริงที่ให้แรงใจ'),
 'entertainment': ('playful', 'ชาย (Niwat) ทะเล้น', 'สถานการณ์ที่ทุกคนเคยเจอ', 'เร็ว มุกลงตรงคำ', 'มุกที่คนดูรู้สึกว่า "นี่มันเราเลย" และตอนจบที่ไม่คาดคิด'),
 'news': ('trust', 'ชาย (Niwat) แบบผู้ประกาศ', 'ตัวเลขหรือผลกระทบต่อคนดูในประโยคแรก', 'เร็ว วันที่และแหล่งข่าวบนจอ', 'ความเร็ว ความเป็นกลาง และบอกชัดว่าเรื่องนี้กระทบเราอย่างไร'),
 'automotive': ('dark', 'ชาย (Niwat)', 'ตัวเลขค่าใช้จ่ายหรือความเร็วที่น่าแปลกใจ', 'กระชับ ภาพเทคนิคชัด', 'ตัวเลขเปรียบเทียบที่ใช้ตัดสินใจซื้อได้ และความปลอดภัย'),
 'sports': ('bright', 'ชาย (Niwat) ตื่นเต้น', 'ช็อตหรือสถิติที่เหลือเชื่อ', 'เร็ว ขีดเส้นตามจังหวะ', 'การวิเคราะห์ที่ทำให้ดูกีฬาสนุกขึ้น และความภูมิใจในนักกีฬาไทย'),
 'gaming': ('playful', 'ชาย (Niwat) เร็ว', 'ความลับหรือสถิติที่เกมเมอร์ไม่รู้', 'เร็วมาก เสียง 8-bit', 'ความรู้สึกย้อนวัย ข้อมูลวงใน และไม่ใช้ตัวละครลิขสิทธิ์'),
 'pets-nature': ('warm', 'หญิง (Premwadee) อ่อนโยน', 'พฤติกรรมน่ารักหรือแปลกของสัตว์', 'สบายๆ', 'ความน่ารัก ความรู้ที่ช่วยดูแลสัตว์ และธรรมชาติที่ช่วยพักใจ'),
 'music': ('calm', 'ชาย (Niwat) นุ่ม', 'เสียงหรือท่อนที่คุ้นหู', 'ตามจังหวะเพลง', 'อารมณ์และความทรงจำ และเรื่องเบื้องหลังเพลงที่รัก'),
}
MOOD_TH = {'trust': 'น่าเชื่อถือ', 'dark': 'เข้มลึกลับ', 'warm': 'อบอุ่น', 'calm': 'สงบ', 'bright': 'สดใส', 'playful': 'สนุกขี้เล่น', 'vintage': 'ย้อนยุค', 'data': 'ข้อมูลจริงจัง'}
# Channel-level moods where the channel differs from its category.
OVERRIDE = {'ghost-tales': 'dark', 'ghost-radio': 'dark', 'urban-legends': 'dark', 'true-crime': 'dark', 'haunted-places': 'dark', 'bedtime': 'calm', 'feelings': 'calm', 'counting': 'bright', 'kids-habits': 'bright',
 'invest-data': 'data', 'price-watch': 'data', 'chart-reading': 'trust', 'money-history': 'vintage', 'brand-history': 'vintage', 'logo-stories': 'bright', 'world-history': 'vintage', 'kings-reign': 'vintage', 'war-maps': 'dark',
 'daily-life-past': 'warm', 'history-numbers': 'data', 'climate-data': 'data', 'mind': 'calm', 'philosophy': 'vintage', 'quotes': 'calm', 'minimal-life': 'calm', 'festivals': 'warm', 'culture': 'calm', 'street-food': 'bright',
 'food-history': 'warm', 'drinks-cafe': 'vintage', 'car-history': 'vintage', 'muay-thai': 'warm', 'olympic': 'trust', 'game-history': 'vintage', 'nature-calm': 'calm', 'animal-facts': 'calm', 'music-history': 'vintage',
 'thai-instruments': 'warm', 'lofi-visual': 'calm', 'design-ux': 'bright', 'scam-alert': 'dark', 'cyber-career': 'dark', 'crime-forensic': 'dark', 'ancient-mystery': 'vintage', 'econ-news': 'data', 'policy-numbers': 'data', 'sport-stats': 'data'}

def theme(cat, ch):
    mood, voice, hook, pace, why = CAT[cat['id']]
    mood = OVERRIDE.get(ch['id'], mood)
    st = ch['style']
    opts = LOOK.get(st)
    if opts:
        look = opts.get(mood) or opts.get({'data': 'trust', 'vintage': 'warm', 'playful': 'bright'}.get(mood, '')) or next(iter(opts.values()))
    else:
        look = LOOK_DEFAULT.get(st, 'ตามค่าเริ่มต้นของสไตล์')
    if st == 'sticker-explainer' and cat['id'] == 'food' or ch['id'] in ('barista-chef',):
        look = 'sheet kitchen'
    if cat['id'] == 'kids' or ch['id'] in ('bedtime', 'feelings', 'english-stories'):
        voice = 'หญิง (Premwadee) อ่อนโยน'
    return {'mood': MOOD_TH[mood], 'look': look, 'voice': voice, 'hook': hook, 'pace': pace, 'why': why}

for cat in d['categories']:
    for ch in cat['channels']:
        if ch['style'].startswith('legacy:'):
            ch['theme'] = {'mood': 'สงบ', 'look': 'ภาพประกอบเคลื่อนไหวช้ากับดนตรีบรรเลงต้นฉบับ', 'voice': 'ไม่มีเสียงพูด', 'hook': 'ท่อนเปิดที่จำได้', 'pace': 'ตามจังหวะเพลง', 'why': CAT['music'][4]}
        else:
            ch['theme'] = theme(cat, ch)
json.dump(d, open(P, 'w'), ensure_ascii=False, indent=1)
print(len(d['categories']), 'categories', sum(len(c['channels']) for c in d['categories']), 'channels; career', len(CAREER['channels']))
