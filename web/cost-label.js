globalThis.KangCostLabel=function(cost){
 if(cost?.scope==='local_production')return '0 API tokens · ฿0 ค่าบริการ API · ผลิตในเครื่อง ไม่รวมอุปกรณ์ ไฟฟ้า และค่าสมาชิก';
 if(!cost)return 'Token / ต้นทุน: ไม่ได้บันทึก';
 const amount=cost.thb===null?'ยังคำนวณเงินบาทไม่ได้':`≈ ฿${cost.thb.toLocaleString('th-TH',{minimumFractionDigits:2,maximumFractionDigits:4})}`;
 const rates=[...new Set((cost.entries||[]).map(e=>e.usd_thb))].join(', ');
 return `${cost.known_token_calls===0?'ไม่ได้รับจำนวน token':cost.total_tokens.toLocaleString('th-TH')+' tokens'} · ${amount}${cost.unknown_calls?' · ข้อมูลบางส่วนไม่ครบ':''}${(cost.entries||[]).some(e=>e.basis==='subscription_api_equivalent')?' · มูลค่าเทียบ API ไม่ใช่ยอดบิลสมาชิก':''} · สะสมของโปรเจกต์ ณ สร้างคลิป${rates?` · อัตราวางแผน ${rates} บาท/USD`:''} · เฉพาะ AI บท/ภาพ/เนื้อเพลง ไม่รวมเสียง ดนตรี เรนเดอร์ ภาษี และค่าบริการรายเดือน`;
};
