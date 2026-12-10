import assert from 'node:assert/strict';
import test from 'node:test';
import endpoint from '../api/contact.mjs';

test('contact handler validates requests and routes only to hello with Reply-To', async () => {
  const realFetch=globalThis.fetch;
  let deliveries=[], fail=false, providerMessage="Unauthorized";
  globalThis.fetch=async (url,options)=>{
    deliveries.push({url,options,payload:JSON.parse(options.body)});
    return fail ? Response.json({message:providerMessage},{status:403}) : new Response(null,{status:201});
  };
  const keys=['BREVO_API_KEY','CONTACT_FROM_EMAIL'];
  const original=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  function call(data,opts={}) {
    const origin=opts.origin??'https://www.hccoelho.com';
    return endpoint.fetch(new Request('https://www.hccoelho.com/api/contact',{
      method:opts.method??'POST',
      headers:{'Content-Type':opts.type??'application/json',Origin:origin,...(opts.ip?{'x-vercel-forwarded-for':opts.ip}:{})},
      body:opts.method==='GET'?undefined:(opts.raw??JSON.stringify(data)),
    }));
  }
  const fields={name:'Preview Tester',email:'preview@example.com',message:'A test hello'};
  try {
    for(const key of keys) delete process.env[key];
    const config=await call(fields);
    assert.equal(config.status,503);
    assert.equal((await config.json()).code,'CONTACT_KEY_MISSING');
    assert.equal(deliveries.length,0);
    process.env.BREVO_API_KEY='test-only-key';
    process.env.CONTACT_FROM_EMAIL='contact@send.hccoelho.com';
    assert.equal((await call(fields,{method:'GET'})).status,405);
    assert.equal((await call(fields,{origin:'https://example.com'})).status,403);
    assert.equal((await call(fields,{type:'text/plain'})).status,415);
    assert.equal((await call(null,{raw:'not json'})).status,400);
    assert.equal((await call({...fields,message:'z'.repeat(13000)})).status,413);
    assert.equal((await call({...fields,message:'z'.repeat(1201)})).status,400);
    assert.equal((await call({...fields,message:'   '})).status,400);
    assert.equal((await call({...fields,email:'bad\r\naddress@example.com'})).status,400);
    assert.equal((await call({...fields,website:'bot'})).status,200);
    assert.equal(deliveries.length,0);
    assert.equal((await call({...fields,to:'untrusted@example.com'})).status,200);
    assert.deepEqual(deliveries[0].payload.to,[{email:'hello@hccoelho.com'}]);
    assert.equal(deliveries[0].payload.replyTo.email,'preview@example.com');
    assert.equal(deliveries[0].url,'https://api.brevo.com/v3/smtp/email');
    assert.equal(deliveries[0].options.headers['api-key'],'test-only-key');
    assert.deepEqual(deliveries[0].payload.sender,{name:'hccoelho.com',email:'contact@send.hccoelho.com'});
    assert.match(deliveries[0].payload.textContent,/A test hello$/);
    fail=true;
    const unauthorized=await call(fields);
    assert.equal(unauthorized.status,502);
    assert.equal((await unauthorized.json()).code,'BREVO_AUTH');
    providerMessage='Request from an unrecognized IP address';
    assert.equal((await (await call(fields)).json()).code,'BREVO_IP');
    fail=false;
    for(let i=0;i<5;i++) assert.equal((await call(fields,{ip:'192.0.2.1'})).status,200);
    assert.equal((await call(fields,{ip:'192.0.2.1'})).status,429);
  } finally {
    globalThis.fetch=realFetch;
    for(const key of keys) if(original[key]===undefined) delete process.env[key]; else process.env[key]=original[key];
  }
});
