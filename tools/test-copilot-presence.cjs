const {JSDOM}=require('jsdom'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const delay=()=>new Promise(r=>setTimeout(r,10));
const run=(dom,source)=>vm.runInContext(source,dom.getInternalVMContext());
function dialogMocks(w){w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};w.HTMLElement.prototype.scrollIntoView=function(){}};
async function host(){
 const dom=new JSDOM(fs.readFileSync('PWA/index.html','utf8'),{url:'https://host.test/',runScripts:'outside-only'}),w=dom.window,$=id=>w.document.getElementById(id);
 dialogMocks(w);w.setInterval=()=>0;w.setTimeout=()=>0;w.QRCode=function(){};w.QRCode.CorrectLevel={H:1};w.S2ACopilotState=()=>({projectId:'test'});w.S2ACopilotTops={set(){}};
 w.localStorage.setItem('s2a-copilot-remote-enabled','true');
 const data={now:100,locked:false,remotePinConfigured:true,viewers:[{id:'active',name:'Marie',role:'technician',seen:99},{id:'closed',name:'Jean',role:'backstage',seen:0},{id:'stale',name:'Paul',role:'technician',seen:91},{id:'revoked',name:'Luc',role:'remote',seen:99,revoked:1}]},requests=[];
 w.fetch=async(url,options)=>{const action=new URL(url).searchParams.get('action');requests.push(action);if(action==='revoke')data.viewers.find(x=>x.id===JSON.parse(options.body).viewer).revoked=1;return new Response(JSON.stringify(data));};
 run(dom,fs.readFileSync('PWA/copilot-host.js','utf8').replace(/\}\)\(\);\s*$/,'window.qa={init,mount,refreshMembers};})();'));
 w.qa.init();assert.equal($('copilotRemoteEnabled').checked,false,'Previous stored opt-in does not enable remotes');
 const session={id:'test',host:'host',projectId:'test',url:'https://host.test/copilot/#s=test'};w.qa.mount(session);await w.qa.refreshMembers(session);
 assert.equal($('copilotMembers').children.length,1);assert.equal($('copilotMembers').textContent,'Marie · RégieRetirer');assert.equal($('copilotMembers').querySelector('[class*=Connected],[class*=Disconnected]'),null);
 $('copilotMembers').querySelector('button').click();await delay();assert.ok(requests.includes('revoke'));assert.equal($('copilotMembers').children.length,0,'Remove still revokes a present viewer');w.close();
 console.log('PASS Pilot connected-only list, no per-person status, remove button and remotes off by default');
}
async function viewer(){
 const dom=new JSDOM(fs.readFileSync('PWA/copilot/index.php','utf8').replace(/^<\?php[\s\S]*?\?>/,''),{url:'https://host.test/copilot/index.php#s=test&i=invite',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,$=id=>w.document.getElementById(id);
 dialogMocks(w);Object.assign(w,{TextEncoder,TextDecoder,matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}disconnect(){}}});w.setInterval=()=>0;w.setTimeout=()=>0;
 let roles=['technician','backstage'],beacons=[];w.navigator.sendBeacon=(url,body)=>{beacons.push({url,body});return true};
 w.fetch=async()=>new Response(JSON.stringify({roles}));
 run(dom,fs.readFileSync('PWA/copilot/viewer.js','utf8').replace(/\}\)\(\);\s*$/,'window.qa={refreshJoinInfo,setViewer:value=>{viewer=value},getClient:()=>clientId};})();'));
 await delay();const remote=$('join').querySelector('[value=remote]');assert.equal(remote.closest('label').hidden,true);assert.equal(remote.disabled,true);
 roles.push('remote');await w.qa.refreshJoinInfo();assert.equal(remote.closest('label').hidden,false);remote.checked=true;remote.dispatchEvent(new w.Event('change',{bubbles:true}));assert.equal($('joinPinField').hidden,false);
 roles=['technician','backstage'];await w.qa.refreshJoinInfo();assert.equal(remote.closest('label').hidden,true);assert.equal($('join').querySelector(':checked').value,'technician');assert.equal($('joinPinField').hidden,true);
 w.qa.setViewer({token:'viewer-token',role:'technician'});const client=w.qa.getClient();w.dispatchEvent(new w.Event('pagehide'));assert.equal(beacons.length,1);assert.equal(beacons[0].url,'api.php?action=leave');
 const reader=new w.FileReader();const body=await new Promise(resolve=>{reader.onload=()=>resolve(JSON.parse(reader.result));reader.readAsText(beacons[0].body)});assert.equal(body.clientId,client);assert.equal(body.token,'viewer-token');
 w.dispatchEvent(new w.Event('pagehide'));assert.equal(beacons.length,1,'One leave per page lifetime');w.close();
 console.log('PASS QR role choices follow host permission, PIN appears only for remote, page close sends authenticated leave');
}
async function bridge(){
 let html=fs.readFileSync('S2A-Copilot/Show/index.html','utf8');const dialog=fs.readFileSync('PWA/index.html','utf8').match(/<dialog id="copilotDialog"[\s\S]*?<\/dialog>/)[0];html=html.replace('<!-- COPILOT_DIALOG -->',dialog);
 const dom=new JSDOM(html,{url:'https://bridge.test',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;dialogMocks(w);
 run(dom,fs.readFileSync('S2A-Copilot/Show/shell.js','utf8'));
 w.S2ABridge.shareMembers({now:100,locked:false,viewers:[{id:'a',name:'Marie',role:'backstage',seen:99},{id:'b',name:'Paul',role:'technician',seen:80}]});
 const list=w.document.getElementById('copilotMembers');assert.equal(list.children.length,1);assert.equal(list.textContent,'Marie · BackstageRetirer');assert.equal(list.querySelector('[class*=Connected],[class*=Disconnected]'),null);
 const native=fs.readFileSync('S2A-Copilot/Sources/BridgeShowView.swift','utf8');assert.ok(native.includes('remoteEnabled = false; remoteInstance = UUID().uuidString; remoteGate = BridgeRemoteGate()'));
 w.close();console.log('PASS Bridge connected-only list and remotes off at session creation');
}
(async()=>{await host();await viewer();await bridge()})().catch(e=>{console.error(e);process.exit(1)});
