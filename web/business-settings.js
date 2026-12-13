const input=document.getElementById('businessNameInput'),button=document.getElementById('saveBusinessName'),status=document.getElementById('businessNameStatus');let saved=null,busy=false;
async function api(body){const r=await fetch('/api/business/settings',{method:body?'PUT':'GET',headers:{'Content-Type':'application/json','x-kang-client':'business-settings'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||'บันทึกไม่สำเร็จ');return d;}
function dirty(){button.disabled=busy||!saved||input.value.trim()===saved.name||input.value.trim().length<2;}
input.addEventListener('input',dirty);
document.getElementById('businessNameForm').onsubmit=async e=>{e.preventDefault();if(button.disabled)return;busy=true;dirty();try{saved=await api({name:input.value.trim(),version:saved.version});status.textContent='บันทึกแล้ว กำลังโหลดชื่อใหม่ทั้งหน้า…';location.reload();}catch(error){status.textContent=error.message;}finally{busy=false;dirty();}};
try{saved=await api();input.value=saved.name;status.textContent='ชื่อปัจจุบัน: '+saved.name;dirty();}catch(e){status.textContent=e.message;input.disabled=true;}
