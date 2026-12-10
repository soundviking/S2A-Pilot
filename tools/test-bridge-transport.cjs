const {JSDOM}=require('jsdom'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dom=new JSDOM(fs.readFileSync('S2A-Copilot/Show/show.html','utf8'),{url:'https://bridge.test',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,$=id=>w.document.getElementById(id),messages=[];w.parent.postMessage=message=>messages.push(message);w.requestAnimationFrame=()=>1;w.setInterval=()=>1;
vm.runInContext(fs.readFileSync('S2A-Copilot/Show/show.js','utf8').replace(/\}\)\(\);\s*$/,'window.qa={render};})();'),dom.getInternalVMContext());
const content={id:'quick-change',title:'Quick change',duration:120,generic:false,cues:[{id:'1',name:'Start',time:0},{id:'5',name:'Cue 5',time:55}]};
const state={language:'en',workspaceID:'workspace',currentID:'quick-change',elapsed:20,running:true,lost:false,transportEnabled:true,seekEnabled:true,labels:{},roots:[]};
const timeline=$('timeline');timeline.getBoundingClientRect=()=>({left:100,width:1000});
for(const running of [true,false]){
 w.qa.render({...state,running},content);messages.length=0;
 for(const type of ['pointerdown','pointermove','pointerup','click'])timeline.dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX:700,button:0}));
 for(const key of [' ','Enter','Home','End','ArrowLeft','ArrowRight'])timeline.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
 assert.equal(messages.length,0,'Timeline must never command QLab, playing or paused');
 assert.equal($('progress').style.width,(20/120*100)+'%');assert.equal($('clock').textContent,'00:20');
 assert.notEqual(timeline.getAttribute('role'),'slider');assert.equal(timeline.tabIndex,-1);
}
w.qa.render({...state,elapsed:65},null);assert.equal($('clock').textContent,'01:05','Timeline still follows QLab');assert.equal(w.document.querySelector('.isActive').dataset.id,'5');
assert.equal(w.document.querySelector('#bridgePlayPause,#bridgeRestart,.bridgeCuePreroll,.bridgeTransport'),null);
const shell=new JSDOM(require('./load-bridge-html.cjs')(),{url:'https://bridge.test/',runScripts:'outside-only'}),sw=shell.window,commands=[];
sw.webkit={messageHandlers:{bridgeShow:{postMessage:message=>commands.push(message)}}};sw.HTMLElement.prototype.scrollIntoView=function(){};
vm.runInContext(fs.readFileSync('S2A-Copilot/Show/shell.js','utf8'),shell.getInternalVMContext());
sw.S2ABridge.render({...state,roots:[]},content);
sw.dispatchEvent(new sw.MessageEvent('message',{source:sw.document.getElementById('show').contentWindow,data:{type:'s2a-show-transport',contentID:content.id,action:'seek',position:60}}));
assert.equal(commands.filter(x=>x.type==='transport').length,0,'Stale frame messages cannot command QLab');
assert.ok(!fs.readFileSync('S2A-Copilot/Sources/BridgeShowView.swift','utf8').includes('model?.controlBridgeTransport(request)'),'Native Show bridge no longer accepts local timeline commands');
w.close();sw.close();console.log('PASS Bridge read-only timeline, no local controls/shortcuts, no stale-message command route, ongoing QLab progress');
