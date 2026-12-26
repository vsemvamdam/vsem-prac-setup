import { Instance, Entities, Console } from "cs_script/point_script";
const now=()=>Instance.GetGameTime(), cmd=s=>Console.ServerCommand(s);
const player=()=>Instance.GetAllPlayerControllers().find(c=>c.IsValid()&&c.IsConnected()&&!c.IsBot());
const hud=()=>Entities.FindByName("setup_ui")[0], log=s=>Console.Log("[VSEM_SETUP] "+s);
let ru=false,menu=false,slot=0,page=0,gun="AK",ready=false,lastUse=false,nextHud=0,run,prev={},notice="",delay=0,joined=false;
const tr=(a,b)=>ru?b:a;
const labels=[
 [["Length","Длина"],["Gap","Зазор"],["Thickness","Толщина"],["Colour","Цвет"],["Dot","Точка"],["Outline","Контур"]],
 [["Field of view","Поле зрения"],["Horizontal","По горизонтали"],["Depth","Глубина"],["Vertical","По вертикали"]],
 [["Map zoom","Масштаб карты"],["Radar size","Размер радара"],["Center player","Игрок в центре"],["Rotate","Вращение"],["HUD colour","Цвет интерфейса"],["Icon size","Размер значков"]]
];
const limits=[[[0,34,1],[-8,30,1],[1,10,1],[0,5,1],[0,1,1],[0,1,1]],[[54,68,1],[-2,2.5,.5],[-2,2,.5],[-2,2,.5]],[[.25,1,.05],[.8,1.3,.05],[0,1,1],[0,1,1],[0,12,1],[.4,1,.1]]];
const vars=[["cl_crosshair_length","cl_crosshair_gap","cl_crosshair_thickness","","cl_crosshairdot","cl_crosshair_drawoutline"],["viewmodel_fov","viewmodel_offset_x","viewmodel_offset_y","viewmodel_offset_z"],["cl_radar_scale","cl_hud_radar_scale","cl_radar_always_centered","cl_radar_rotate","cl_hud_color","cl_radar_icon_scale_min"]];
const colours=[[95,255,105],[70,240,255],[255,241,81],[255,255,255],[255,86,121],[176,113,255]];
const presets=[[[10,5,2,0,0,1],[0,2,4,1,1,1],[17,8,2,2,0,0]],[[68,2.5,0,-1.5],[60,1,1,-1],[54,0,0,-2]],[[.35,1,0,1,0,.6],[.55,1.1,1,1,9,.7],[.8,1.2,1,0,5,.8]]];
const slots=[[],[]],scores=[null,null];
const names=[[["Compact","Компакт"],["Dot","Точка"],["Wide","Широкий"]],[["Classic","Классика"],["Desk","Настольный"],["Low","Низкий"]],[["Overview","Обзор"],["Balanced","Баланс"],["Close","Вблизи"]]];
function apply(p,a) {
 if(!a)return;
 if(p===0){cmd("cl_crosshairstyle 4");cmd("cl_crosshaircolor_a 255");const rgb=colours[a[3]];for(let i=0;i<3;i++)cmd("cl_crosshaircolor_"+"rgb"[i]+" "+rgb[i]);}
 for(let i=0;i<a.length;i++)if(vars[p][i])cmd(vars[p][i]+" "+a[i]);
 log("Apply "+slot+" "+p+" "+JSON.stringify(a));
}
function val(p,i,n){
 if(n===undefined)return "—";
 if(p===0&&i===3)return tr(["Green","Cyan","Yellow","White","Rose","Violet"],["Зелёный","Голубой","Жёлтый","Белый","Розовый","Сиреневый"])[n];
 
 if((p===0&&i>3)||(p===2&&(i===2||i===3)))return n?tr("On","Вкл"):tr("Off","Выкл");
 return String(n)
}
function fmt(s){return s?s.gun+" "+s.time+"s  "+s.acc+"%":"—"}
function score(){return "A   "+fmt(scores[0])+"       /       B   "+fmt(scores[1])}
function present(open){
 const h=hud(),c=player(); if(!h||!c)return;
 const id=c.GetPlayerSlot();menu=open;
 h.SetInputCaptureEnabled(id,open);
 function cls(k,v,t="Selected"){h.SetHasClassForPlayer(id,k,t,v)}
 cls("Menu",!open,"Hidden");cls("Bar",open,"Hidden");
 if(!open){nextHud=0;return}
 const a=slots[slot][page];
 const fields={lang:ru?"EN":"RU",slot:tr("PROFILE ","ПРОФИЛЬ ")+"AB"[slot]+(a?tr("   /   SENT","   /   ОТПРАВЛЕНО"):tr("   /   PICK A PRESET","   /   ВЫБЕРИТЕ НАБОР")),copy:tr("Copy ","Копия ")+"AB"[slot]+" → "+"BA"[slot],gun:tr("TEST WEAPON","ОРУЖИЕ"),result:score(),run:tr("12 TARGETS","12 МИШЕНЕЙ"),free:tr("FREE AIM","СВОБОДНЫЙ ТИР"),notice:notice||(page===1?tr("Save CS2 settings first. No automatic restore. Use your Switch Hands key.","Сохраните настройки CS2. Карта их не вернёт. Смена рук — своей клавишей."):tr("Presets change CS2 settings. Save your values first. No automatic restore.","Наборы меняют настройки CS2. Сохраните свои значения. Карта их не вернёт."))};
 for(let i=0;i<3;i++){const id=["Cross","Hands","Radar"][i];cls(id,page===i);fields["t"+i]=tr(["CROSSHAIR","HANDS","RADAR + HUD"],["ПРИЦЕЛ","РУКИ","РАДАР + HUD"])[i];fields["p"+i]=tr(...names[page][i])}
 for(let i=0;i<6;i++){const n=labels[page][i];cls("R"+i,!n,"Hidden");cls("R"+i,page===1,"Tall");if(n){fields["n"+i]=tr(...n);fields["v"+i]=val(page,i,a?.[i])}}
 for(const z of ["A","B"])cls(z,"AB"[slot]===z);
 for(const z of ["AK","M4","USP"])cls(z,gun===z);
 for(const [k,v] of Object.entries(fields))h.SetDialogVariableStringForPlayer(id,"Menu",k,v);
}
function equip(p){
 if(!p?.IsAlive())return;
 p.DestroyWeapons();p.GiveNamedItem("weapon_knife",false);
 p.GiveNamedItem("weapon_"+({AK:"ak47",M4:"m4a1_silencer",USP:"usp_silencer"}[gun]),true);
}
const order=[5,8,3,10,1,7,11,4,9,6,2,12];
function pulse(id,on){
 if(!id)return;
 const e=Entities.FindByName("pulse"+id)[0];if(e)e.FireInput({input:"SetMessage",value:on?"▼":" "});
}
function stop(){if(run)pulse(order[run.index],false);run=undefined}
function action(key){
 const c=player(),p=c?.GetPlayerPawn();if(!p?.IsAlive())return;
 notice="";
 if(key==="Open"){stop();present(true);return}
 if(key==="Close"||key==="Test"){stop();present(false);return}
 if(key==="Run"){
   stop();equip(p);
   p.Teleport({position:{x:0,y:-60,z:2},angles:{pitch:0,yaw:90,roll:0},velocity:{x:0,y:0,z:0}});p.SetEyeAngles({pitch:0,yaw:90,roll:0});
   run={index:0,shots:0,gun,start:now()+1.2};pulse(order[0],true);present(false);log("run");return
 }
 if(key==="Lang"){ru=!ru;if(run){nextHud=0;return}}
 if(["Cross","Hands","Radar"].includes(key))page=["Cross","Hands","Radar"].indexOf(key);
 if(key==="A"||key==="B"){const old=slot;slot="AB".indexOf(key);for(let i=0;i<3;i++)if(!slots[slot][i]&&slots[old][i]){slots[slot][i]=slots[old][i].slice();scores[slot]=null;}slots[slot].forEach((a,i)=>apply(i,a))}
 if(key==="Copy"){slots[1-slot]=slots[slot].map(a=>a?.slice());scores[1-slot]=null;notice=tr("Copied the selected settings to the other profile.","Выбранные настройки скопированы во второй профиль.")}
 if(["AK","M4","USP"].includes(key)){gun=key;equip(p)}
 if(/^P[123]$/.test(key)){slots[slot][page]=presets[page][Number(key[1])-1].slice();apply(page,slots[slot][page]);scores[slot]=null}
 if(/^[LH][0-5]$/.test(key)){
  const i=Number(key[1]),a=slots[slot][page];
  if(!a){notice=tr("Choose a preset above before editing its values.","Сначала выберите один из трёх наборов сверху.")}
  else if(i<a.length){
    const [min,max,step]=limits[page][i];
    let n=Math.round((a[i]+(key[0]==="H"?step:-step))*100)/100;
    a[i]=n<min?max:n>max?min:n;
    apply(page,a);scores[slot]=null;
  }
 }
 present(true)
}
function tick(){
 const t=now();Instance.SetNextThink(t+.03125);
 const c=player(),p=c?.GetPlayerPawn();
 if(!p?.IsAlive())return;
 if(!ready&&t>=delay){ready=true;if(!run){equip(p);present(true)}log("ready")}
 if(run?.finish!==undefined){
   if(t<=run.finish)return;
   scores[slot]={gun:run.gun,time:(run.finish-run.start).toFixed(2),acc:Math.round(1200/Math.max(12,run.shots))};
   log("finish "+score()+" shots="+run.shots);stop();present(true);
 }
 const use=p.IsInputPressed(1<<7);
 if(use&&!lastUse){stop();present(!menu)}lastUse=use;
 if(run){const v=p.GetAbsOrigin();if(Math.hypot(v.x,v.y+60)>36){stop();notice=tr("Stay at the firing line for a fair comparison.","Для сравнения профилей оставайтесь у линии огня.");present(true);return}}
 if(menu||t<nextHud)return;
 nextHud=t+.10;
 const h=hud();if(!h)return;
 let line="VSEM   /   "+"AB"[slot]+"     ·     "+tr("FREE AIM","СВОБОДНЫЙ ТИР"),sub=tr("[E] SETUP    /    !setup","[E] НАСТРОЙКИ    /    !setup");
 if(run){
  const n=order[run.index];line=t<run.start?tr("READY","СТАРТ"):tr("TARGET  ","МИШЕНЬ  ")+(n<10?"0":"")+n+"     /     "+run.index+"  "+tr("HITS","ПОПАДАНИЙ");
  sub=Math.max(t-run.start,0).toFixed(1)+" s     ·     "+run.shots+tr(" SHOTS     ·     [E] EXIT"," ВЫСТР.     ·     [E] ВЫХОД");
 }
 for(const [k,v] of Object.entries({line,sub}))h.SetDialogVariableStringForPlayer(c.GetPlayerSlot(),"Bar",k,v);
}
Instance.OnGunFire(({weapon})=>{if(run&&now()>=run.start&&weapon.GetOwner()===player()?.GetPlayerPawn())run.shots++});
Instance.OnBulletImpact(({weapon,position:q})=>{
 if(!run||run.finish!==undefined||now()<run.start||weapon.GetOwner()!==player()?.GetPlayerPawn())return;
 const index=order[run.index]-1,i=index%4,k=Math.floor(index/4),x=(k-1)*426+(i-1.5)*96,z=[82,131,97,65][(i+k)%4];
 if(q.y<742||q.y>766||Math.abs(q.x-x)>21||Math.abs(q.z-z)>24)return;
 pulse(index+1,false);run.index++;log("hit "+run.index);
 if(run.index<order.length)pulse(order[run.index],true);
 else run.finish=now();
});
Instance.OnCustomHudClicked(({buttonId})=>{if(menu)action(buttonId)});
Instance.OnPlayerChat(({text})=>{if(text==="!setup")action("Open");if(text==="!range")action("Run");if(text==="!ru"&&!ru)action("Lang");if(text==="!en"&&ru)action("Lang")});
Instance.OnActivate(()=>{
 for(const s of ["bot_quota 0","bot_kick","mp_freezetime 0","mp_respawn_on_death_t 1","mp_respawn_on_death_ct 1","mp_ignore_round_win_conditions 1","mp_limitteams 0","mp_autoteambalance 0","mp_warmup_end","mp_roundtime 60"])cmd(s);
 Instance.SetThink(tick);Instance.SetNextThink(now()+.12);log("boot 1.1.0")
});
Instance.OnPlayerReset(()=>{ready=false;delay=now()+.5;stop()});


