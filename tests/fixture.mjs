import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read = path => readFileSync(new URL("../source/" + path, import.meta.url), "utf8");
const scene = read("maps/vsem_setup.vmap");
const layout = read("panorama/layout/custom_game/vsem_setup.xml");
const script = read("scripts/vsem_setup.js");
const api = 'import { Instance, Entities, Console } from "cs_script/point_script";';
assert.ok(script.startsWith(api));
const boot = ["bot_quota 0","bot_kick","mp_freezetime 0","mp_respawn_on_death_t 1","mp_respawn_on_death_ct 1",
  "mp_ignore_round_win_conditions 1","mp_limitteams 0","mp_autoteambalance 0","mp_warmup_end","mp_roundtime 60"];

const startup = read("../game/cfg/vsem_setup.cfg");
assert.deepEqual(read("../game/cfg/maps/vsem_setup.cfg").split(/\r?\n/),startup.split(/\r?\n/));
for (const line of startup.trim().split(/\r?\n/)) {
  assert.ok(boot.includes(line) && /^(mp_|bot_)/.test(line),line);
}

// Independent inputs and expected P1/P1/P1. Every key differs.
export const original = {
  cl_crosshairstyle:7, cl_crosshaircolor_a:173, cl_crosshaircolor_r:13, cl_crosshaircolor_g:87,
  cl_crosshaircolor_b:201, cl_crosshair_length:40, cl_crosshair_gap:-13, cl_crosshair_thickness:12,
  cl_crosshairdot:true, cl_crosshair_drawoutline:2,
  viewmodel_fov:63, viewmodel_offset_x:-1.125, viewmodel_offset_y:-.8125, viewmodel_offset_z:.375,
  cl_radar_scale:.63, cl_hud_radar_scale:1.125, cl_radar_always_centered:true, cl_radar_rotate:false,
  cl_hud_color:12, cl_radar_icon_scale_min:1.15,
};
export const cross = {
  cl_crosshairstyle:4, cl_crosshaircolor_a:255, cl_crosshaircolor_r:95, cl_crosshaircolor_g:255,
  cl_crosshaircolor_b:105, cl_crosshair_length:10, cl_crosshair_gap:5, cl_crosshair_thickness:2,
  cl_crosshairdot:false, cl_crosshair_drawoutline:1,
};
export const hands = {viewmodel_fov:68,viewmodel_offset_x:2.5,viewmodel_offset_y:0,viewmodel_offset_z:-1.5};
export const radar = {
  cl_radar_scale:.35, cl_hud_radar_scale:1, cl_radar_always_centered:false,
  cl_radar_rotate:true, cl_hud_color:0, cl_radar_icon_scale_min:.6
};
export const all = {...cross,...hands,...radar};
const guard = {cl_crosshair_screen_height:1080,viewmodel_presetpos:1};
export function fixture(options={}) {
  const events={}, fields={}, hidden=new Set(), markers=new Set(), history=[], writes=[], saves=[];
  const client=options.client ?? {...original}, disk=options.disk ?? {raw:""};
  const state={capture:false,position:{x:0,y:-60,z:2},time:0,use:false,alive:true,connected:true,
    dedicated:false,guard:{...guard},writes,history,saves,fields,client,disk,events,hidden,markers};
  const pawn={
    IsAlive:()=>state.alive, IsInputPressed:mask=>state.use && mask===128, GetAbsOrigin:()=>state.position,
    Teleport:args=>{ state.position=args.position; }, SetEyeAngles(){}, DestroyWeapons(){}, GiveNamedItem(){}
  };
  const player={
    IsValid:()=>true,IsConnected:()=>state.connected,IsBot:()=>false,IsControllingBot:()=>false,
    GetPlayerSlot:()=>0,GetPlayerPawn:()=>pawn
  };
  state.people=[player];
  const hud={
    IsValid:()=>true,IsInputCaptureEnabled:()=>state.capture,
    SetInputCaptureEnabled:(id,v)=>{ assert.equal(id,0); state.capture=v; },
    ResetForPlayer:()=>{ state.capture=false; for(const k of Object.keys(fields)) delete fields[k]; },
    SetHasClassForPlayer:(id,panel,cls,v)=>{
      assert.equal(id,0);
      assert.ok(layout.includes('id="'+panel+'"'),panel);
      if(cls==="Hidden") v?hidden.add(panel):hidden.delete(panel);
    },
    SetDialogVariableStringForPlayer:(id,panel,key,value)=>{
      assert.equal(id,0);
      assert.ok(layout.includes("{s:"+key+"}"),key);
      assert.equal(typeof value,"string",key);
      fields[key]=value;
    }
  };
  const entities={FindByName(name){
    assert.ok(scene.includes('"targetname" "string" "'+name+'"'),name);
    if(name==="setup_ui") return [hud];
    return [{FireInput:({value})=>value.trim()?markers.add(name):markers.delete(name)}];
  }};
  const instance={
    GetGameTime:()=>state.time,GetAllPlayerControllers:()=>state.people,IsDedicatedServer:()=>state.dedicated,
    GetPlayerController:id=>state.people.find(c=>c.IsConnected() && c.GetPlayerSlot()===id),
    SetNextThink(){},SetThink:fn=>{ assert.ok(!events.tick); events.tick=fn; },
    GetSaveData(){ history.push(["get",disk.raw]); return disk.raw; },
    SetSaveData(raw){ history.push(["save",raw]); saves.push(raw); disk.raw=raw; }
  };
  for (const name of ["Activate","PlayerReset","CustomHudClicked","PlayerChat","GunFire","BulletImpact",
    "PlayerConnect","PlayerDisconnect","ScriptReload"]) instance["On"+name]=fn=>{ events[name]=fn; };
  const readValue=(k,type)=>{
    history.push(["read",k,type]);
    const value=client[k] ?? state.guard[k];
    return typeof value===type?value:undefined;
  };
  const con={
    Log(){}, ServerCommand:cmd=>history.push(["server",cmd]), ClientCommand:(...args)=>history.push(["client",...args]),
    GetConvarNumber:k=>readValue(k,"number"), GetConvarBoolean:k=>readValue(k,"boolean"),
    GetConvarString:k=>{history.push(["string",k]);return String(client[k]);},
    SetConvar(k,v){
      writes.push([k,v]); history.push(["set",k,v]);
      if(state.setter) return state.setter(k,v,writes.length);
      client[k]=v;
    }
  };
  instance.ServerCommand=con.ServerCommand;
  instance.ClientCommand=con.ClientCommand;
  instance.SetConvar=con.SetConvar;
  const grant={owner:player,local:true,privateStore:true,durable:true,sameDevice:true,
    read:[true,true,true],write:[true,true,true]};
  Object.assign(state,{player,pawn,hud,con,instance,grant});
  options.configure?.(state);
  // No production switch. The test closure replaces only the absent proof of
  // a verified context. The events, authorization, registry and adapter run intact.
  const source='"use strict";\n'+script.slice(api.length);
  const inject=options.production?"":"\nverifiedContext = () => grant;";
  new Function("Instance","Entities","Console","grant",source+inject)(instance,entities,con,grant);
  state.tick=(n=1)=>{ for(let i=0;i<n;i++){state.time+=.032;events.tick();} };
  state.useKey=()=>{ state.use=true;state.tick();state.use=false;state.tick(); };
  state.chat=text=>events.PlayerChat({player,text,team:0});
  state.click=(...ids)=>{
    for(const buttonId of ids){
      assert.ok(state.capture && layout.includes('id="'+buttonId+'"'),buttonId);
      events.CustomHudClicked({player,layout:hud,buttonId});
    }
  };
  state.check=expected=>{
    assert.deepEqual(client,expected);
    assert.deepEqual(history.filter(([op])=>op==="server"||op==="client"),boot.map(s=>["server",s]));
    for (const [k,v] of writes) {
      assert.ok(Object.hasOwn(original,k),k);
      assert.equal(typeof v,typeof original[k]);
    }
  };
  state.record=()=>JSON.parse(disk.raw).vsemSetup;
  state.apply=(...ids)=>{ state.click(...ids,"Apply","Confirm");state.tick(50); };
  state.restore=()=>{ state.click("Restore","Confirm");state.tick(50); };
  events.Activate();
  state.tick();
  return state;
}

export function play(s,miss) {
  const {pawn,events,markers}=s;
  const weapon={GetOwner:()=>pawn};
  s.click("Run");
  s.time+=1.3;
  assert.equal(s.capture,false);
  if(miss){
    events.GunFire({weapon});
    events.BulletImpact({weapon,position:{x:0,y:0,z:0}});
  }
  const targets=[
    [5,-144,131], [8,144,82], [3,-378,97], [10,378,65],
    [1,-570,82], [7,48,65], [11,474,82], [4,-282,65],
    [9,282,97], [6,-48,97], [2,-474,131], [12,570,131]
  ];
  for (const [id,x,z] of targets) {
    assert.deepEqual([...markers],["pulse"+id]);
    s.time+=.25;
    events.BulletImpact({weapon,position:{x,y:751,z}});
    events.GunFire({weapon}); // Last shot can register after impact.
    if(id===5) s.chat(miss?"!ru":"!en");
    events.tick();
    assert.equal(s.capture,false);
  }
  s.time+=.04;
  events.tick();
  assert.equal(markers.size,0);
  assert.ok(s.capture);
}
