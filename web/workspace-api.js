// Same authenticated browser request contract for every workspace write.
export async function mutate(method,url,body){
 const r=await fetch(url,{method,headers:{'Content-Type':'application/json','x-kang-client':'studio'},body:JSON.stringify(body??{}),signal:AbortSignal.timeout(60000)});
 const data=await r.json().catch(()=>null);
 if(!r.ok)throw Error(data?.error||`บันทึกไม่สำเร็จ (HTTP ${r.status})`);
 if(data===null)throw Error('เซิร์ฟเวอร์ส่งข้อมูลกลับไม่ถูกต้อง');
 return data;
}
