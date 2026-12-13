import fs from 'node:fs';
import {StudioClient} from '../src/optimizer/client.js';
const args=process.argv.slice(2),option=name=>{const i=args.indexOf(name);return i<0?undefined:args[i+1];};
try{
 const client=new StudioClient({baseUrl:process.env.KANG_SERVER_URL||'http://localhost:8787'});
 if(args.includes('--stop'))console.log(JSON.stringify(await client.emergencyStop(),null,2));
 else if(args.includes('--status'))console.log(JSON.stringify(await client.status(),null,2));
 else if(args.includes('--configure')){const file=option('--configure');if(!file)throw Error('Provide a JSON config path');console.log(JSON.stringify(await client.configure(JSON.parse(fs.readFileSync(file,'utf8'))),null,2));}
 else {const health=await client.checkHealth();if(!health.ai)throw Error('AI is not ready; connect the owner account in /studio before running');const result=await client.run(!args.includes('--execute')||args.includes('--dry-run'));console.log(JSON.stringify(result,null,2));if(['blocked','needs_attention'].includes(result.state))process.exitCode=1;}
}catch(e){console.error(e.status===401?'401: เข้าสู่ระบบเจ้าของใหม่ก่อน ไม่ลองซ้ำอัตโนมัติ':e.message);process.exitCode=1;}
