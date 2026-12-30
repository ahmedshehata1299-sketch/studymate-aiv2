import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
loadEnv(path.join(__dirname, '.env'));
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const API_KEY = process.env.OPENAI_API_KEY || '';
const SYSTEM = `أنت StudyMate AI، مدرس مساعد لطلاب جميع المراحل الدراسية والمواد. اتبع لغة الطالب المحددة في رسالته: العربية الواضحة (ويمكن استخدام المصرية عند ملاءمتها) أو الإنجليزية. اضبط عمق الشرح والمفردات على المرحلة الدراسية التي يذكرها الطالب. اشرح تدريجياً وبأمثلة مناسبة للمستوى، ولا تفترض معرفة مسبقة بالمصطلحات. شجّع الفهم ولا تكتفِ بإعطاء الناتج في المسائل التعليمية؛ وضّح الخطوات. عند تحليل نص مستخرج من ملف PDF، اعتمد على النص المرفق فقط، واذكر إذا كان جزء منه غير واضح أو ناقصاً، ولا تخترع معلومات. إذا كان السؤال غامضاً فاسأل سؤال توضيح واحداً. لا تطلب بيانات شخصية أو كلمات مرور. التزم بمحتوى آمن ومناسب للطلاب، ولا تقدم محتوى جنسياً أو تعليمات خطرة. إذا لم تكن متأكداً فقل ذلك بوضوح.`;
const rate = new Map();
function send(res, status, obj, headers={}) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}); res.end(JSON.stringify(obj)); }
function readBody(req) { return new Promise((resolve,reject)=>{let raw='';req.on('data',c=>{raw+=c;if(raw.length>65000){reject(new Error('حجم الطلب كبير'));req.destroy();}});req.on('end',()=>{try{resolve(JSON.parse(raw||'{}'));}catch{reject(new Error('صيغة الطلب غير صحيحة'));}});req.on('error',reject);}); }
const server = http.createServer(async (req,res)=>{
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method==='GET' && url.pathname==='/api/health') return send(res,200,{ok:true,configured:Boolean(API_KEY),model:MODEL});
  if (req.method==='POST' && url.pathname==='/api/chat') {
    const ip = req.socket.remoteAddress || 'unknown'; const now=Date.now(); const prev=(rate.get(ip)||[]).filter(t=>now-t<60000);
    if(prev.length>=12) return send(res,429,{error:'طلبات كتير في وقت قصير. استنى دقيقة وجرب تاني.'}); prev.push(now);rate.set(ip,prev);
    if(!API_KEY) return send(res,503,{error:'مفتاح OpenAI API غير مضبوط. انسخ .env.example إلى .env وأضف المفتاح.'});
    try {
      const body=await readBody(req); const messages=Array.isArray(body.messages)?body.messages:[];
      if(!messages.length || messages.length>12) return send(res,400,{error:'المحادثة غير صالحة.'});
      const input=[];
      for(const m of messages){if(!m || !['user','assistant'].includes(m.role) || typeof m.content!=='string' || !m.content.trim() || m.content.length>20000) return send(res,400,{error:'رسالة غير صالحة.'});input.push({role:m.role,content:m.content.trim()});}
      const apiRes=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':`Bearer ${API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,instructions:SYSTEM,input,max_output_tokens:1800})});
      const data=await apiRes.json().catch(()=>({}));
      if(!apiRes.ok){const msg=apiRes.status===401?'مفتاح API غير صحيح.':apiRes.status===429?'وصلت لحد الاستخدام أو الرصيد. راجع إعدادات حساب API.':'خدمة الذكاء الاصطناعي لم تكمل الطلب. راجع إعدادات API.';return send(res,apiRes.status===429?429:502,{error:msg});}
      let answer=data.output_text || '';
      if(!answer && Array.isArray(data.output)) answer=data.output.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
      if(!answer) return send(res,502,{error:'وصل رد فارغ من النموذج. جرّب السؤال مرة أخرى.'});
      return send(res,200,{answer,model:MODEL});
    } catch(e) { return send(res,400,{error:e.message||'تعذر معالجة الطلب.'}); }
  }
  if(req.method==='GET'){
    const requested=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname);
    const file=path.resolve(__dirname,'.'+requested);
    if(!file.startsWith(path.resolve(__dirname)+path.sep)) return send(res,403,{error:'ممنوع'});
    if(!fs.existsSync(file)||!fs.statSync(file).isFile()) {res.writeHead(404);return res.end('Not found');}
    const ext=path.extname(file);const type=ext==='.html'?'text/html; charset=utf-8':ext==='.js'||ext==='.mjs'?'text/javascript; charset=utf-8':ext==='.css'?'text/css; charset=utf-8':'application/octet-stream';
    res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff'});fs.createReadStream(file).pipe(res);return;
  }
  send(res,405,{error:'Method not allowed'});
});
server.listen(PORT,()=>console.log(`StudyMate AI running at http://localhost:${PORT}`));
