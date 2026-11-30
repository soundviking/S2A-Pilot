const {JSDOM}=require('jsdom'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const pilot=fs.readFileSync('PWA/index.html','utf8'),bridge=require('./load-bridge-html.cjs')();
const dialog=html=>html.match(/<dialog id="copilotDialog"[\s\S]*?<\/dialog>/)[0];assert.equal(dialog(pilot),dialog(bridge),'Both apps use one canonical dialog');
const make=html=>new JSDOM(html,{url:'https://host.test/',runScripts:'outside-only'});
(async()=>{
const host=make(pilot),w=host.window,$=id=>w.document.getElementById(id);
w.setTimeout=()=>0;w.setInterval=()=>0;w.QRCode=function(){};w.QRCode.CorrectLevel={H:1};w.S2ACopilotState=()=>({projectId:'test'});w.S2ACopilotTops={set(){}};
let reply;w.fetch=()=>new Promise(resolve=>reply=resolve);w.S2ACopilotUnlock=async()=>{};
vm.runInContext(fs.readFileSync('PWA/copilot-host.js','utf8').replace(/\}\)\(\);\s*$/,'window.qa={init,mount};})();'),host.getInternalVMContext());
w.qa.init();w.qa.mount({id:'test',host:'host',projectId:'test',url:'https://host.test/copilot/',remotePin:'0042'});
assert.equal($('copilotPinControls').hidden,true);assert.ok($('copilotPinControls').contains($('copilotPinStatus')));
$('copilotRemoteEnabled').checked=true;let pending=$('copilotRemoteEnabled').onchange();assert.equal($('copilotPinControls').hidden,false,'Enabling shows PIN immediately');
reply(new Response(JSON.stringify({error:'denied'}),{status:500}));await pending;assert.equal($('copilotRemoteEnabled').checked,false);assert.equal($('copilotPinControls').hidden,true,'Failed opt-in hides PIN again');
$('copilotRemoteEnabled').checked=false;pending=$('copilotRemoteEnabled').onchange();assert.equal($('copilotPinControls').hidden,true,'Turning off hides before relay response');reply(new Response('{}'));await pending;
assert.equal($('copilotRemotePin').value,'0042','Hiding does not erase PIN');
const b=make(bridge),bw=b.window,B=id=>bw.document.getElementById(id),messages=[];bw.webkit={messageHandlers:{bridgeShow:{postMessage:x=>messages.push(x)}}};
bw.HTMLDialogElement.prototype.showModal=function(){this.open=true};bw.HTMLDialogElement.prototype.close=function(){this.open=false};
vm.runInContext(fs.readFileSync('S2A-Copilot/Show/shell.js','utf8'),b.getInternalVMContext());
for(const enabled of [false,true,false]){bw.S2ABridge.shareStatus({message:'Partage actif',link:'',active:true,remotePin:'0042',remoteEnabled:enabled});assert.equal(B('copilotPinControls').hidden,!enabled);}
B('copilotRemoteEnabled').checked=true;B('copilotRemoteEnabled').onchange();assert.equal(B('copilotPinControls').hidden,false);assert.equal(messages.at(-1).enabled,true);
B('copilotRemoteEnabled').checked=false;B('copilotRemoteEnabled').onchange();assert.equal(B('copilotPinControls').hidden,true);assert.equal(messages.at(-1).enabled,false);
B('copilotClose').click();assert.equal(B('copilotDialog').open,false);
bw.S2ABridge.shareMembers({viewers:[{id:'a',name:'Alexandre',role:'technician',seen:100}],locked:false,now:100});B('copilotMembers').querySelector('button').click();assert.equal(messages.at(-1).type,'revokeShare');
for(const dom of [host,b]){const d=dom.window.document;assert.ok(d.querySelector('.copilotShareGrid').contains(d.getElementById('copilotMembers')));assert.equal(d.querySelectorAll('#copilotPinControls').length,1);dom.window.close();}
console.log('PASS shared Pilot/Bridge dialog markup, PIN initial/enable/disable/error states, preserved code, close and revoke callbacks');
})().catch(e=>{console.error(e);process.exit(1)});
