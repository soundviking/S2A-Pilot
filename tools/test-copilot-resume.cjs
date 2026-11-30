const {JSDOM}=require('jsdom'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
async function restored(expired=false){
 const dom=new JSDOM(fs.readFileSync('PWA/index.html','utf8'),{url:'https://host.test/',runScripts:'outside-only'}),w=dom.window,$=id=>w.document.getElementById(id),requests=[];
 w.setTimeout=()=>0;w.setInterval=()=>0;w.QRCode=function(){};w.QRCode.CorrectLevel={H:1};w.S2ACopilotPersist=async()=>{};let project='act';w.S2ACopilotState=()=>({projectId:project,projectEpoch:1,show:true,playing:false,cues:[]});w.S2ACopilotTops={get:()=>[],set(){}};
 const saved={id:'same-link',host:'host',invite:'invite',url:'https://host.test/copilot/index.php#s=same-link&i=invite',projectId:'act',remotePin:'1234',remotePinRevision:1,expires:Date.now()/1000+(expired?-5:10000)};
 w.localStorage.setItem('s2a-copilot-shares:/copilot/api.php',JSON.stringify({act:saved,...(!expired?{second:{...saved,id:'second-link',url:'https://host.test/copilot/index.php#s=second-link',projectId:'second'}}:{})}));
 w.fetch=async(url,options)=>{const action=new URL(url).searchParams.get('action');requests.push({action,body:JSON.parse(options.body)});return new Response(JSON.stringify(action==='create'?{id:'new-link',host:'new-host',invite:'new-invite',expires:Date.now()/1000+1209600,remotePinRevision:1}:action==='members'?{viewers:[],tops:[],now:Date.now()/1000,remotePinConfigured:true}:{remotePinRevision:1,commands:[],expires:Date.now()/1000+1209600}));};
 vm.runInContext(fs.readFileSync('PWA/copilot-host.js','utf8').replace(/\}\)\(\);\s*$/,'window.qa={init,tick};})();'),dom.getInternalVMContext());w.qa.init();
 await new Promise(r=>setTimeout(r,30));
 assert.equal($('copilotDialog').open,false,'Automatic restart does not open a modal');assert.equal($('copilotRemoteEnabled').checked,false);
 assert.ok($('copilotLink').value.includes(expired?'s=new-link':'s=same-link'));
 assert.equal(requests.filter(x=>x.action==='create').length,expired?1:0);
 if(!expired)assert.ok(requests.filter(x=>x.action==='publish').every(x=>x.body.id==='same-link'),'Restart reuses the tablet session');
 w.dispatchEvent(new w.Event('pagehide'));const remembered=JSON.parse(w.localStorage.getItem('s2a-copilot-shares:/copilot/api.php')).act;assert.ok(remembered.expires>Date.now()/1000+1209500,'Renewed server expiry is remembered');
 if(!expired){project='second';await w.qa.tick();await new Promise(r=>setTimeout(r,30));assert.ok($('copilotLink').value.includes('s=second-link'),'Opening another saved project restores that project’s own link');}
 await $('copilotStop').onclick();assert.equal(JSON.parse(w.localStorage.getItem('s2a-copilot-shares:/copilot/api.php'))[project],undefined,'Explicit stop prevents future auto-resume');
 w.close();
}
(async()=>{await restored(false);await restored(true);const native=fs.readFileSync('S2A-Copilot/Sources/BridgeShowView.swift','utf8');const closing=native.match(/func endShare\(\) \{[^\n]+/)[0];assert.ok(!closing.includes('stopShare()'),'Closing Bridge must not revoke tablet tokens');assert.ok(native.includes('resumeShareIfNeeded()'));console.log('PASS Pilot automatic saved-link recovery, renewed expiry persistence, expired-link replacement, stop cleanup and Bridge close-vs-stop separation')})().catch(e=>{console.error(e);process.exit(1)});
