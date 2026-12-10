const inbox = 'hello@hccoelho.com';
const emailPattern = /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/u;
const bodyLimit = 12 * 1024;
const rateWindow = 10 * 60 * 1000;
const attempts = new Map();

function answer(code, payload, headers={}) {
  return Response.json(payload,{status:code,headers:{'Cache-Control':'no-store',...headers}});
}
function validAddress(address) {
  return typeof address==='string' && address.length<=254 && emailPattern.test(address);
}
function allowedRate(req,now) {
  // A small per-instance brake, not a global limiter. The fixed recipient also
  // prevents this endpoint from being used as a general outbound mail relay.
  const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  if(!ip) return true;
  for (const [key,entry] of attempts) if (entry.expires<=now) attempts.delete(key);
  const entry=attempts.get(ip);
  if(entry) {
    if(entry.count>=5) return false;
    entry.count++;
    return true;
  }
  if(attempts.size>=1024) attempts.delete(attempts.keys().next().value);
  attempts.set(ip,{count:1,expires:now+rateWindow});
  return true;
}
async function jsonBody(req) {
  const length=Number(req.headers.get('content-length'));
  if(length>bodyLimit||!req.body) throw new RangeError('Body too large or missing');
  const reader=req.body.getReader(), decoder=new TextDecoder();
  let size=0,text='';
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.byteLength;
      if(size>bodyLimit) {
        await reader.cancel();
        throw new RangeError('Body too large');
      }
      text+=decoder.decode(value,{stream:true});
    }
  } finally {reader.releaseLock();}
  return JSON.parse(text+decoder.decode());
}
export default {
  async fetch(req) {
    if(req.method!=='POST') return answer(405,{error:'Method not allowed'},{Allow:'POST'});
    const origin=req.headers.get('origin');
    // Same-origin only, including Vercel preview deployments.
    if(!origin||origin!==new URL(req.url).origin || req.headers.get('sec-fetch-site')==='cross-site')
      return answer(403,{error:'Request not allowed',code:'CONTACT_ORIGIN'});
    if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))
      return answer(415,{error:'Expected JSON'});
    let data;
    try { data=await jsonBody(req); }
    catch(error) { return answer(error instanceof RangeError?413:400,{error:'Invalid request body'}); }
    if(!data||typeof data!=='object'||Array.isArray(data)) return answer(400,{error:'Invalid request body'});
    if(data.website) return answer(200,{ok:true});
    const {name='',email,message}=data;
    if(typeof name!=='string'||name.length>100||!validAddress(email)||typeof message!=='string'||!message.trim()||message.length>1200)
      return answer(400,{error:'Check the name, email and message fields'});
    const apiKey=process.env.BREVO_API_KEY;
    const from=process.env.CONTACT_FROM_EMAIL;
    if(!apiKey||!validAddress(from)) return answer(503,{error:'Contact email is not configured',code:!apiKey?'CONTACT_KEY_MISSING':'CONTACT_SENDER_MISSING'});
    if(!allowedRate(req,Date.now())) return answer(429,{error:'Please try again later',code:'CONTACT_RATE'},{'Retry-After':'600'});

    try {
      const delivery=await fetch('https://api.brevo.com/v3/smtp/email',{
        method:'POST',signal:AbortSignal.timeout(8000),
        headers:{'api-key':apiKey,'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({
          sender:{name:"hccoelho.com",email:from},to:[{email:inbox}],replyTo:{email},
          subject:'A hello from hccoelho.com',
          textContent:`${name.trim()||'A website visitor'}\n${email}\n\n${message.trim()}`,
        }),
      });
      if(!delivery.ok) {
        const data=await delivery.json().catch(()=>null);
        const detail=typeof data?.message==='string'?data.message:'';
        const code=/unrecognized ip|unauthorized ip|ip address.*(?:not|block)/i.test(detail)?'BREVO_IP':
          delivery.status===401||delivery.status===403?'BREVO_AUTH':
          delivery.status===429?'BREVO_RATE':
          delivery.status>=500?'BREVO_UNAVAILABLE':'BREVO_REJECTED';
        console.warn('Contact provider request failed',{code,status:delivery.status});
        return answer(502,{error:'Email delivery unavailable',code});
      }
      return answer(200,{ok:true});
    } catch {
      console.warn('Contact provider request failed',{code:'BREVO_NETWORK'});
      return answer(502,{error:'Email delivery unavailable',code:'BREVO_NETWORK'});
    }
  },
};
