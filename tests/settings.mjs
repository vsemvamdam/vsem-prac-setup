import assert from "node:assert/strict";
import {fixture,play,original,cross,hands,radar,all} from "./fixture.mjs";

const full=["Cross","P1","Hands","P1","Radar","P1"];
const prefix=(v,n)=>Object.fromEntries(Object.entries(v).slice(0,n));
const changed=(target,n)=>({...original,...prefix(target,n)});
const cold=(s,configure)=>fixture({disk:s.disk,client:s.client,configure});
const test=(name,body)=>{ body();console.log(name,"PASS"); };
const assertNoWrites=(s,expected=original)=>{
  s.check(expected);
  assert.deepEqual(s.writes,[]);
  assert.deepEqual(s.saves,[]);
};
function journalFirst(s,expected) {
  const {history}=s;
  const first=history.findIndex(([op])=>op==="set");
  const save=history.findIndex(([op])=>op==="save");
  assert.ok(save>=0 && save<first);
  const raw=history[save][1];
  assert.ok(history.slice(save+1,first).some(([op,v])=>op==="get" && v===raw));
  const j=JSON.parse(raw).vsemSetup;
  assert.deepEqual(j.original,original);
  assert.equal(j.mask,7);
  assert.equal(j.generation,j.intent.generation);
  assert.deepEqual(j.intent.changes,Object.entries(expected).map(([key,target])=>({key,before:original[key],target})));
  assert.deepEqual(new Set(history.slice(0,save).filter(([op,k])=>op==="read" && k in original).map(x=>x[1])),
    new Set(Object.keys(original)));
}
test("A01",()=>{
  for(const production of [false,true]){
    const s=fixture({production});
    s.useKey(); s.useKey(); s.chat("!setup"); s.click("Lang","Hands","Radar","Cross","Copy","Close");
    s.chat("!setup"); s.click("Test"); s.chat("!range");
    s.useKey(); play(s,true);
    assert.doesNotMatch(s.fields.result,/%/);
    assert.match(s.fields.current,/92%/);
    s.chat("!restore"); s.click("Next","Prev","Cancel");
    if(production) {
      s.click("P1","Apply","Confirm");
      assert.ok(s.hidden.has("Confirm"));
      assert.equal(s.history.filter(([op])=>["get","read"].includes(op)).length,0);
      s.click("Cancel","Originals");
      assert.equal(s.fields.raw0,"cl_crosshairstyle");
    }
    assertNoWrites(s);
  }
});
test("A02",()=>{
  const s=fixture();
  s.click("B","H0","A");
  for(const tab of ["Cross","Hands","Radar"]){
    s.click(tab,"P1","P2","P3");
    if(tab==="Hands"){
      assert.equal(s.fields.v0,"60");
      s.click("L0");assert.equal(s.fields.v0,"68");s.click("H0");
    }
    for(let i=0;i<6;i++) s.click("L"+i,"H"+i);
  }
  s.click("B","A","Apply","Next","Prev","Cancel","Confirm");
  s.chat("!range"); s.useKey();
  assertNoWrites(s);
});
test("A03",()=>{
  for (const [steps,expected,n] of [[["P1"],cross,10],[["Hands","P1"],hands,4],
      [["Radar","P1"],radar,6],[full,all,20]]){
    const s=fixture();
    s.click(...steps,"Apply");
    assertNoWrites(s);
    s.click("Confirm");
    assert.equal(s.writes.length,0);
    assert.match(s.fields.state,/Backup saved/);
    s.tick(); assert.match(s.fields.state,/Sent/);
    s.tick(45);
    journalFirst(s,expected);
    assert.equal(s.writes.length,n);
    assert.deepEqual(s.writes,Object.entries(expected));
    assert.equal(s.saves.length,2);
    assert.deepEqual(s.record().confirmed,expected);
    assert.match(s.fields.state,/Verified.*20 of 20/);
    s.check({...original,...expected});
    s.restore(); s.check(original);
    assert.equal(s.saves.length,4);
    assert.equal(s.record().state,"restored");
    assert.equal(s.writes.length,n*2);
  }
});
test("A04",()=>{
  const base={...original,cl_crosshair_length:0,cl_crosshaircolor_r:0,cl_crosshairdot:false,
    cl_radar_scale:Math.fround(.63),viewmodel_offset_x:-1.12467289};
  const s=fixture({client:{...base}});
  s.apply(...full);
  s.check(all);
  assert.equal(s.writes.length,19);
  assert.deepEqual(s.record().original,base);
  s.apply(); assert.equal(s.saves.length,2); assert.equal(s.writes.length,19);
  s.apply("Cross","H0");
  assert.equal(s.writes.length,20);
  assert.deepEqual(s.record().original,base);
  s.restore(); s.check(base);
  const round=fixture({client:{...original,cl_radar_scale:Math.fround(.35)}});
  round.apply("Radar","P1");
  assert.equal(round.writes.length,5);
  round.check({...original,...radar,cl_radar_scale:Math.fround(.35)});
});
test("A05",()=>{
  for(const value of [undefined,"",false,"123",NaN,Infinity,1.5,256,Error("read")]){
    const s=fixture({configure:({con})=>{
      const read=con.GetConvarNumber;
      con.GetConvarNumber=k=>{
        if(k!=="cl_crosshaircolor_a")return read(k);
        if(value instanceof Error)throw value;
        return value;
      };
    }});
    s.click(...full,"Apply","Confirm");
    assert.ok(s.hidden.has("Confirm"));
    assertNoWrites(s);
  }
  for (const method of ["GetConvarBoolean","GetConvarNumber","SetConvar"]) {
    const s=fixture({configure:({con})=>{delete con[method];}});
    s.apply(...full); assertNoWrites(s);
  }
  const s=fixture({configure:({con})=>{
    const read=con.GetConvarBoolean;
    con.GetConvarBoolean=k=>k==="cl_radar_rotate"?1:read(k);
  }});
  s.apply("P1");
  assert.equal(s.record().mask,3); assert.match(s.fields.state,/14 of 20/);
  s.apply("Radar","P1"); assert.equal(s.writes.length,10);
  s.check({...original,...cross});
});
test("A06",()=>{
  for(const configure of [
    s=>{delete s.instance.SetSaveData;},s=>{delete s.instance.GetSaveData;},
    s=>{s.instance.GetSaveData=()=>undefined;},
    s=>{s.instance.GetSaveData=()=>{throw Error("no store");};},
    s=>{s.instance.SetSaveData=()=>{throw Error("full");};},
    s=>{s.instance.SetSaveData=()=>false;},
    s=>{s.instance.SetSaveData=()=>{s.disk.raw="{}";};},
    s=>{s.disk.raw=JSON.stringify({vsemRange:{a:"я".repeat(8000)}});},
    s=>{s.grant.durable=false;}
  ]){
    const s=fixture({configure});
    s.apply(...full);
    assert.equal(s.writes.length,0);
    assert.match(s.fields.notice,/save|Storage/);
    s.chat("!range");assert.equal(s.capture,false);
    s.check(original);
  }
  const s=fixture();
  s.click("P1","Apply"); s.disk.raw='{"vsemRange":{"new":true}}'; s.click("Confirm");s.tick(30);
  assertNoWrites(s);
});
test("A07",()=>{
  const seed=fixture();seed.click("P1","Apply","Confirm");
  const bad=fn=>{const obj=seed.record();fn(obj);return JSON.stringify({vsemSetup:obj});};
  const raw=seed.disk.raw;
  seed.check(original);
  for (const invalid of ["{"," ","[]",'{"other":1}',"x".repeat(16385),
    raw.replace('"schema":1','"schema":2,"schema":1'),
    raw.replace('"schema":1','"schema":2,"sch\\u0065ma":1'),
    bad(j=>j.schema=2),bad(j=>j.generation++),bad(j=>j.extra=true),bad(j=>j.state="closed"),
    bad(j=>j.intent.changes.push(j.intent.changes[0])),bad(j=>j.intent.changes[0].key="host_writeconfig"),
    bad(j=>j.intent.changes[0].target="7; quit"),bad(j=>j.intent.changes[0].before=2),
    bad(j=>j.intent.changes[0].target=700),bad(j=>j.intent.kind="restore"),
    bad(j=>delete j.original.cl_crosshair_gap),bad(j=>j.original.cl_crosshairdot=1),
    bad(j=>j.original.cl_hud_color=""),bad(j=>j.mask=1),bad(j=>j.confirmed.unexpected=1),
    bad(j=>j.guards[0]=0),bad(j=>j.intent.changes[0].cmd="quit")
  ]) {
    const s=fixture({disk:{raw:invalid}});
    s.apply("P1"); assertNoWrites(s); assert.equal(s.disk.raw,invalid);
    assert.match(s.fields.notice,/Cannot read/);
  }
  const other='"vsemRange": { "best" : [1,9007199254740993,"{}"] }';
  const s=fixture({disk:{raw:"{"+other+"}"}});
  s.apply("P1");s.restore();
  assert.ok(s.saves.every(raw=>raw.includes(other)));
  s.check(original);
});
test("A08",()=>{
  const ignore=fixture();ignore.setter=()=>{};
  ignore.apply("P1");ignore.tick(100);
  assert.equal(ignore.writes.length,1);assert.equal(ignore.saves.length,1);
  assert.match(ignore.fields.state,/Could not verify/);ignore.check(original);
  const clamp=fixture();
  clamp.setter=k=>{clamp.client[k]=65;};
  clamp.apply("Hands","P1");assert.equal(clamp.writes.length,1);
  clamp.restore();assert.equal(clamp.record().state,"review");
  clamp.check({...original,viewmodel_fov:65});
  const delayed=fixture();
  let pending;
  delayed.setter=(k,v)=>{pending=[k,v];};
  delayed.click("Hands","P1","Apply","Confirm");
  for(let i=0;i<4;i++){
    delayed.tick(4); assert.equal(delayed.writes.length,i+1);
    delayed.client[pending[0]]=pending[1];delayed.tick();
  }
  delayed.check({...original,...hands});
  assert.match(delayed.fields.state,/Verified/);
  const side=fixture();
  side.setter=(k,v)=>{side.client[k]=v;side.guard.viewmodel_presetpos=0;};
  side.apply("Hands","P1");assert.equal(side.writes.length,1);
  side.restore();assert.equal(side.writes.length,1);
  side.check({...original,viewmodel_fov:68});
  const scale=fixture();
  scale.apply("P1");scale.guard.cl_crosshair_screen_height=960;
  scale.restore();assert.equal(scale.writes.length,10);
  scale.check({...original,...cross});
});
test("A09",()=>{
  for(const fail of [1,10,20]) {
    const s=fixture();
    s.setter=(k,v,i)=>{if(i===fail) throw Error("refused");s.client[k]=v;};
    s.apply(...full); assert.equal(s.writes.length,fail); assert.equal(s.saves.length,1);
    s.check(changed(all,fail-1)); assert.equal(s.record().intent.kind,"apply");
    s.setter=undefined;
    s.click("Restore");
    assert.match(s.fields.summary,new RegExp("Change "+(fail-1)+" "));
    s.click("Confirm"); s.tick(45);
    s.check(original);assert.equal(s.record().state,"restored");
    assert.equal(s.writes.length,2*fail-1);
  }
  const partial=fixture();
  partial.apply("P1");
  partial.setter=(k,v,i)=>{if(i!==14)partial.client[k]=v;};
  partial.apply("P2");
  partial.setter=undefined;
  partial.click("Restore","Undo","Confirm");partial.tick(45);
  partial.check({...original,...cross});
  assert.equal(partial.record().state,"review");
  partial.click("Confirm");partial.tick(45);partial.check(original);
  const failed=fixture();
  failed.click(...full,"Apply","Confirm");
  failed.instance.SetSaveData=()=>{throw Error("full");};
  failed.tick(45); failed.check(all);
  assert.match(failed.fields.state,/Could not verify/);
  assert.ok(failed.record().intent);
  const recovery=cold(failed);
  recovery.click("Compare","Confirm");recovery.tick(42);recovery.check(original);
  const second=fixture();
  second.apply(...full);
  second.setter=(k,v,i)=>{if(i!==29)second.client[k]=v;};
  second.restore();assert.equal(second.writes.length,29);
  second.check({...all,...prefix(original,8)});
  second.setter=undefined;second.restore();
  assert.equal(second.writes.length,41);second.check(original);
});
test("A10",()=>{
  const s=fixture();
  s.click(...full);
  for(let i=0;i<50;i++)s.click(i%2?"A":"B");
  assertNoWrites(s);
  s.click("Apply","Apply","Confirm","Confirm","Restore","Keep","ConfirmKeep");
  s.chat("!range");s.chat("!restore");s.tick(45);
  assert.deepEqual(s.writes,Object.entries(all));
  assert.deepEqual(s.record().original,original);s.check(all);
  const reload=fixture();
  reload.click(...full,"Apply","Confirm");reload.tick(3);
  const old=reload.events.tick;
  reload.events.ScriptReload.before();
  for(let i=0;i<50;i++)old();
  assert.equal(reload.writes.length,2);reload.check(changed(all,2));
  const race=fixture();
  race.click("P1","Apply","Confirm");race.tick(2);
  race.client.cl_crosshaircolor_a=162;race.tick(45);
  assert.equal(race.writes.length,1);
  race.check({...original,cl_crosshairstyle:4,cl_crosshaircolor_a:162});
  const external=fixture();
  external.click("P1","Apply","Confirm");external.disk.raw='{"vsemRange":{}}';
  external.tick(25);external.check(original);
  assert.equal(external.saves.length,1);assert.equal(external.writes.length,0);
});
test("A11",()=>{
  const s=fixture();
  s.apply("P1"); s.apply("Copy","B","H0");
  s.client.cl_crosshaircolor_a=165;
  s.client.viewmodel_offset_y=.75;
  s.click("Restore");
  assert.match(s.fields.summary,/Conflicts 1/);
  assert.match(s.fields.key1,/cl_crosshaircolor_a.*!/);
  s.click("Confirm"); s.tick(40);
  const expected={...original,cl_crosshaircolor_a:165,viewmodel_offset_y:.75};
  s.check(expected);
  assert.deepEqual(s.record().confirmed,{cl_crosshaircolor_a:255});
  assert.equal(s.writes.length,20);
  s.click("Confirm");s.tick(10);
  assert.equal(s.writes.length,20);
  s.click("Pick0","Confirm");
  assert.equal(s.record().state,"mixed");assert.deepEqual(s.record().kept,{cl_crosshaircolor_a:165});
  s.restore();s.check(expected);assert.equal(s.writes.length,20);
  const conflict=fixture();
  conflict.apply("P1");conflict.client.cl_crosshaircolor_a=123;
  conflict.click("Restore","Pick1","Pick1");
  conflict.client.cl_crosshaircolor_a=121;
  conflict.click("Confirm");conflict.tick(20);
  assert.equal(conflict.writes.length,10);
  assert.equal(conflict.fields.pick1,"Skip");
  conflict.click("Pick1","Pick1","Confirm");conflict.tick(30);conflict.check(original);
});
test("A12",()=>{
  for(let n=0;n<=20;n++){
    const s=fixture();
    s.click(...full,"Apply","Confirm"); if(n)s.tick(2*n-1);
    s.check(changed(all,n));
    assert.equal(s.saves.length,1);assert.equal(s.writes.length,n);
    const r=cold(s);
    assertNoWrites(r,changed(all,n));assert.match(r.fields.found,/Unfinished/);
    r.click("Compare"); assertNoWrites(r,changed(all,n));
    if(n)assert.match(r.fields.diff0,/\?/);
    r.click("Confirm");r.tick(45);
    assert.equal(r.writes.length,n);
    assert.equal(r.record().state,"restored");
    assert.deepEqual(r.record().original,original);r.check(original);
  }
  for(let n=0;n<=20;n++){
    const s=fixture();
    s.apply(...full);s.click("Restore","Confirm");
    if(n)s.tick(2*n-1);
    assert.equal(s.record().intent.kind,"restore");
    const r=cold(s);
    assertNoWrites(r,{...all,...prefix(original,n)});
    r.chat("!restore");r.click("Confirm");r.tick(45);
    assert.equal(r.writes.length,20-n);
    assert.equal(r.record().state,"restored");r.check(original);
  }
  const again=fixture();
  again.apply("P1");again.click("H0","Apply","Confirm");
  const back=cold(again);back.click("Compare","Confirm");back.tick(30);
  assert.equal(back.writes.length,10);back.check(original);
  const other=fixture();other.apply("P1");
  const stale=cold(other,s=>{s.grant.sameDevice=false;});
  stale.click("Compare","Confirm","ReviewKeep","ConfirmKeep");stale.tick(35);
  assertNoWrites(stale,{...original,...cross});
});
test("A13",()=>{
  const stranger=s=>({...s.player,GetPlayerSlot:()=>1});
  for(const configure of [s=>s.dedicated=true,s=>s.people.push(stranger(s)),
    s=>s.grant.privateStore=false,s=>s.grant.owner=stranger(s),s=>s.grant.local=false]){
    const s=fixture({configure});
    if(s.capture)s.apply("P1");
    assert.equal(s.history.filter(([op])=>op==="get").length,0);
    assertNoWrites(s);
  }
  for(const invalidate of [
    s=>s.people.push(stranger(s)),s=>s.people=[{...s.player}],s=>s.dedicated=true,
    s=>s.events.CustomHudClicked({layout:{},player:s.player,buttonId:"Confirm"}),
    s=>s.events.CustomHudClicked({layout:s.hud,player:stranger(s),buttonId:"Confirm"}),
    s=>s.events.PlayerChat({text:"!restore",team:0}),
    s=>s.events.PlayerChat({text:"!setup",team:0,player:stranger(s)}),
    s=>{s.connected=false;s.events.PlayerDisconnect({playerSlot:0});},
    s=>s.events.PlayerConnect({player:stranger(s)}),
    s=>s.grant.local=false
  ]){
    const s=fixture();
    s.click(...full,"Apply","Confirm");s.tick(1);
    const count=s.history.length;
    invalidate(s);s.tick(60);
    assert.equal(s.history.length,count);
    assert.equal(s.saves.length,1);
    assert.equal(s.writes.length,1);s.check(changed(all,1));
  }
  const privacy=fixture();privacy.apply("P1");privacy.click("Originals");
  assert.match(privacy.fields.raw1,/173/);
  privacy.events.CustomHudClicked({player:stranger(privacy),layout:privacy.hud,buttonId:"Next"});
  assert.deepEqual(privacy.fields,{});
  privacy.check({...original,...cross});
  const closed=fixture();
  closed.click("P1","Apply","Close");
  closed.events.CustomHudClicked({player:closed.player,layout:closed.hud,buttonId:"Confirm"});
  closed.chat("!setup");closed.click("Confirm");closed.tick(30);
  assertNoWrites(closed);
});
test("A14",()=>{
  const s=fixture();
  s.apply("P1");
  const first=s.disk.raw;
  for(let i=0;i<3;i++){
    s.alive=false;s.tick();s.alive=true;
    s.events.PlayerReset({player:s.pawn});s.tick(18);
    assert.equal(s.disk.raw,first);
  }
  s.click("Test");s.useKey();s.click("Close");s.chat("!setup");
  play(s,true);assert.match(s.fields.result,/A +AK 3.10s +92%/);
  assert.equal(s.fields.lang,"EN");assert.equal(s.disk.raw,first);
  s.click("Copy","B","H0","USP");s.apply();
  play(s,false);assert.match(s.fields.result,/AK 3.10s +92%.*USP 3.10s +100%/);
  assert.equal(s.fields.lang,"RU");
  s.click("H0");assert.match(s.fields.result,/92%.*B +—/);
  s.chat("!range");s.position={x:37,y:-60,z:2};s.tick();
  assert.match(s.fields.notice,/firing line/);assert.equal(s.markers.size,0);
  assert.deepEqual(s.record().original,original);
  assert.equal(s.saves.length,4);
  s.check({...original,...cross,cl_crosshair_length:11});
});
test("A15",()=>{
  const s=fixture();
  s.apply("P1");
  const first=s.disk.raw;
  s.click("Keep","CancelKeep","ConfirmKeep");
  assert.equal(s.disk.raw,first);
  const later=cold(s);
  later.click("Later","P2","Apply","Confirm"); later.tick(35);
  assert.equal(later.disk.raw,first);
  assertNoWrites(later,{...original,...cross});
  later.chat("!range");assert.equal(later.capture,false);
  later.chat("!restore");later.click("ReviewKeep","ConfirmKeep");
  assert.equal(later.record().state,"kept");
  assert.equal(later.writes.length,0);
  later.click("Originals");assert.match(later.fields.raw1,/173/);
  later.click("Cancel","P2","Apply");assert.match(later.fields.warning,/replaces/);
  later.click("Cancel");assert.deepEqual(later.record().original,original);
  later.apply();assert.deepEqual(later.record().original,{...original,...cross});
  later.restore();later.check({...original,...cross});
});
test("A16",()=>{
  const s=fixture();s.apply("P1");
  s.client.cl_radar_scale=.77;
  s.apply("Radar","P1");
  assert.match(s.fields.state,/Conflict/);assert.equal(s.writes.length,10);
  s.check({...original,...cross,cl_radar_scale:.77});
  s.click("Cancel");s.restore();
  const newBase={...original,cl_radar_scale:.77};
  s.check(newBase);
  const r=cold(s);
  r.apply("Radar","P1");assert.deepEqual(r.record().original,newBase);
  r.check({...newBase,...radar});r.restore();r.check(newBase);
  assert.equal([...s.writes,...r.writes].filter(([k])=>k.startsWith("viewmodel")).length,0);
});
