import { Instance, Entities, Console } from "cs_script/point_script";
const now = () => Instance.GetGameTime();
const log = text => Console.Log("[VSEM_SETUP] " + text);
let ru=false,menu=false,slot=0,page=0,gun="AK",ready=false,lastUse=false,nextHud=0,run,notice="",delay=0;
const tr=(a,b)=>ru?b:a;
const labels=[
 [["Length","Длина"],["Gap","Зазор"],["Thickness","Толщина"],["Colour","Цвет"],["Dot","Точка"],["Outline","Контур"]],
 [["Field of view","Поле зрения"],["Horizontal","По горизонтали"],["Depth","Глубина"],["Vertical","По вертикали"]],
 [["Map zoom","Масштаб карты"],["Radar size","Размер радара"],["Center player","Игрок в центре"],["Rotate","Вращение"],["HUD colour","Цвет интерфейса"],["Icon size","Размер значков"]]
];
const limits=[[[0,34,1],[-8,30,1],[1,10,1],[0,5,1],[0,1,1],[0,1,1]],[[60,68,1],[-2,2.5,.5],[-2,2,.5],[-2,2,.5]],[[.25,1,.05],[.8,1.3,.05],[0,1,1],[0,1,1],[0,12,1],[.4,1,.1]]];
const colours=[[95,255,105],[70,240,255],[255,241,81],[255,255,255],[255,86,121],[176,113,255]];
const presets=[[[10,5,2,0,0,1],[0,2,4,1,1,1],[17,8,2,2,0,0]],[[68,2.5,0,-1.5],[60,1,1,-1],[60,0,0,-2]],[[.35,1,0,1,0,.6],[.55,1.1,1,1,9,.7],[.8,1.2,1,0,5,.8]]];
const slots=[[],[]],scores=[null,null];
const names=[[["Compact","Компакт"],["Dot","Точка"],["Wide","Широкий"]],[["Classic","Классика"],["Desk","Настольный"],["Low","Низкий"]],[["Overview","Обзор"],["Balanced","Баланс"],["Close","Вблизи"]]];
function val(p,i,n){
 if(n===undefined)return "—";
 if(p===0&&i===3)return tr(["Green","Cyan","Yellow","White","Rose","Violet"],["Зелёный","Голубой","Жёлтый","Белый","Розовый","Сиреневый"])[n];

 if((p===0&&i>3)||(p===2&&(i===2||i===3)))return n?tr("On","Вкл"):tr("Off","Выкл");
 return String(n)
}
function fmt(s){return s?s.gun+" "+s.time+"s  "+s.acc+"%":"—"}
function score(){return "A   "+fmt(scores[0])+"       /       B   "+fmt(scores[1])}

// The order is also the only candidate write order. Editor indices are independent
// of engine ranges. No editor conversion is ever applied to a captured value.
const groups = [
 [
  ["cl_crosshairstyle","int",0,9,()=>4],
  ["cl_crosshaircolor_a","int",0,255,()=>255],
  ["cl_crosshaircolor_r","int",0,255,a=>colours[a[3]][0]],
  ["cl_crosshaircolor_g","int",0,255,a=>colours[a[3]][1]],
  ["cl_crosshaircolor_b","int",0,255,a=>colours[a[3]][2]],
  ["cl_crosshair_length","int",0,255,a=>a[0]],
  ["cl_crosshair_gap","int",-3840,3840,a=>a[1]],
  ["cl_crosshair_thickness","int",0,32,a=>a[2]],
  ["cl_crosshairdot","bool",0,1,a=>!!a[4]],
  ["cl_crosshair_drawoutline","int",0,2,a=>a[5]]
 ],
 [
  ["viewmodel_fov","float",60,68,a=>a[0]],
  ["viewmodel_offset_x","float",-2,2.5,a=>a[1]],
  ["viewmodel_offset_y","float",-2,2,a=>a[2]],
  ["viewmodel_offset_z","float",-2,2,a=>a[3]]
 ],
 [
  ["cl_radar_scale","float",.25,1,a=>a[0]],
  ["cl_hud_radar_scale","float",.8,1.3,a=>a[1]],
  ["cl_radar_always_centered","bool",0,1,a=>!!a[2]],
  ["cl_radar_rotate","bool",0,1,a=>!!a[3]],
  ["cl_hud_color","int",0,12,a=>a[4]],
  ["cl_radar_icon_scale_min","float",.4,1.25,a=>a[5]]
 ]
].map((rows, group) => rows.map(([key,type,min,max,draft]) => ({key,type,min,max,draft,group})));
const registry = new Map(groups.flat().map(spec => [spec.key, spec]));
const dependencies = ["cl_crosshair_screen_height","viewmodel_presetpos"];
const keys = Object.keys;
const has = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);
const copy = obj => JSON.parse(JSON.stringify(obj));
const object = obj => !!obj && typeof obj === "object" && !Array.isArray(obj);
const active = data => data?.state === "open" || data?.state === "review";
const covered = (mask, group) => !!(mask & (1 << group));
function valid(key, value) {
 const spec = registry.get(key);
 if (!spec) return false;
 if (spec.type === "bool") return typeof value === "boolean";
 if (!Number.isFinite(value)) return false;
 if (spec.type === "int" && !Number.isInteger(value)) return false;
 return value >= spec.min && value <= spec.max;
}
function same(key, a, b) {
 if (!valid(key,a) || !valid(key,b)) return false;
 return registry.get(key).type === "float" ? Math.fround(a) === Math.fround(b) : a === b;
}
function draftValues(index) {
 const plan = {};
 for (const {key,group,draft} of registry.values()) {
  const a = slots[index][group];
  if (a) plan[key] = draft(a);
 }
 return plan;
}

// No production context has passed the per-mode client, device and storage
// checks. Neither a map name, a slot nor a successful getter proves locality.
// The offline harness supplies a verified context in its own function scope.
function verifiedContext(controller) { return undefined; }

let owner, ownerSlot, layout, context, hadAccess=false, epoch=0, revoked=false, retired=false;
let data, saved, fault="", blocked=false, transaction, interrupted;
let screen="edit", preview, sheet=0, choices={}, status="draft", verified, currentScore;
function player() {
 if (retired || revoked) return;
 try {
  const humans = Instance.GetAllPlayerControllers().filter(c => c.IsValid() && c.IsConnected() && !c.IsBot());
  if (Instance.IsDedicatedServer() !== false || humans.length > 1) return revoke();
  const c = humans[0];
  if (!c && !owner) return;
  if (!c || (owner && (c !== owner || c.GetPlayerSlot() !== ownerSlot)) ||
      c.IsControllingBot() || Instance.GetPlayerController(c.GetPlayerSlot()) !== c) return revoke();
  return c;
 } catch { return revoke(); }
}
function revoke(disconnected=false) {
 if (revoked) return;
 revoked=true;
 epoch++;
 transaction=interrupted=verified=preview=data=context=undefined;
 menu=false;
 stop();
 // Never issue a per-slot call to a disconnected or replacement controller.
 try {
  if (!disconnected && owner?.IsValid() && owner.IsConnected() && Instance.GetPlayerController(ownerSlot) === owner)
   layout?.ResetForPlayer(ownerSlot);
 } catch {}
}
function hud() {
 const list = Entities.FindByName("setup_ui");
 return list.length === 1 && list[0].IsValid() ? list[0] : undefined;
}
function privateContext() {
 return !!context && verifiedContext(owner)===context && context.local===true &&
  context.privateStore===true && context.owner===owner;
}
function authorized(open=true) {
 if (!owner || owner !== player() || layout !== hud() ||
     (open && (!menu || !layout.IsInputCaptureEnabled(ownerSlot)))) return false;
 return privateContext();
}
function writable(group) {
 return context?.durable === true && context.write?.[group] === true && typeof Console.SetConvar === "function";
}
function read(spec) {
 try {
  const value = spec.type === "bool" ? Console.GetConvarBoolean(spec.key) : Console.GetConvarNumber(spec.key);
  if (valid(spec.key,value)) return value;
 } catch {}
}
function dependency(i) {
 try {
  const value = Console.GetConvarNumber(dependencies[i]);
  if (Number.isSafeInteger(value) && value >= (i ? 0 : 240) && value <= 2147483647) return value;
 } catch {}
}
function observe(open=true) {
 const snapshot = {original:{},mask:0,guards:{}};
 if (!authorized(open)) return snapshot;
 groups.forEach((group,i) => {
  if (context.read?.[i]!==true) return;
  const values = group.map(read);
  const guard = i < 2 ? dependency(i) : undefined;
  if (values.includes(undefined) || (i < 2 && guard === undefined)) return;
  snapshot.mask |= 1 << i;
  if (i < 2) snapshot.guards[i] = guard;
  group.forEach(({key},j) => { snapshot.original[key] = values[j]; });
 });
 return snapshot;
}
function compatible(base, live, i) {
 return covered(base.mask,i) && covered(live.mask,i) && base.guards[i] === live.guards[i];
}
function unchanged(base, live) {
 return groups.every((group,i) => !covered(base.mask,i) || (compatible(base,live,i) &&
  group.every(({key}) => same(key,base.original[key],live.original[key]))));
}

// Journal. Keep foreign sections byte-for-byte, including their numeric precision.
// JSON.parse alone silently accepts repeated property names, even escaped ones.
function requireValid(condition) {
 if (!condition) throw Error("Invalid setup data");
}
function fields(obj, names) {
 requireValid(object(obj) && keys(obj).length === names.length && names.every(k=>has(obj,k)));
}
function bounded(raw) {
 requireValid(typeof raw === "string" && raw.length <= 16384);
 let size = 0;
 for (const ch of raw) {
  const n = ch.codePointAt(0);
  size += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
 }
 requireValid(size <= 16384);
}
function envelope(raw) {
 bounded(raw);
 if (raw === "") return {replace:json=>'{"vsemSetup":'+json+'}'};
 const root = JSON.parse(raw);
 requireValid(object(root));
 const stack = [];
 let start, end;
 for (const match of raw.matchAll(/"(?:\\.|[^"\\])*"\s*:?|[{}\[\]]/g)) {
  const token = match[0];
  if (token.endsWith(":")) {
   const name = JSON.parse(token.slice(0,-1));
   const names = stack[stack.length-1];
   requireValid(!names.has(name));
   names.add(name);
   if (stack.length === 1 && name === "vsemSetup") start = match.index + token.length;
  } else if (token === "{" || token === "[") stack.push(new Set());
  else if (token === "}" || token === "]") {
   stack.pop();
   if (stack.length === 1 && start !== undefined && end === undefined) end = match.index + 1;
  }
 }
 if (has(root,"vsemSetup")) {
  validate(root.vsemSetup);
  return {record:root.vsemSetup, replace:json=>raw.slice(0,start)+json+raw.slice(end)};
 }
 // Do not adopt an unrelated / legacy document as a new save.
 requireValid(keys(root).every(k=>k === "vsemRange" && object(root[k])));
 return {replace:json=>raw.slice(0,raw.lastIndexOf("}"))+(keys(root).length?",":"")+'"vsemSetup":'+json+'}'};
}
function validate(j) {
 fields(j,["schema","generation","state","mask","guards","original","confirmed","possible","kept","intent"]);
 requireValid(j.schema === 1 && Number.isSafeInteger(j.generation) && j.generation > 0 &&
  ["open","review","restored","kept","mixed"].includes(j.state) &&
  Number.isInteger(j.mask) && j.mask > 0 && j.mask <= 7);
 fields(j.original,groups.flat().filter(s=>covered(j.mask,s.group)).map(s=>s.key));
 fields(j.guards,["0","1"].filter(i=>covered(j.mask,i)));
 for (const [i,n] of Object.entries(j.guards))
  requireValid(Number.isInteger(n) && n >= (i==="0"?240:0) && n <= 2147483647);
 for (const part of [j.original,j.confirmed,j.possible,j.kept]) {
  requireValid(object(part));
  for (const [key,value] of Object.entries(part)) requireValid(has(j.original,key) && valid(key,value));
 }
 for (const key of keys(j.kept)) requireValid(!has(j.confirmed,key) && !has(j.possible,key));
 for (const key of keys(j.confirmed)) requireValid(!same(key,j.original[key],j.confirmed[key]));
 for (const key of keys(j.possible))
  requireValid(!same(key,j.possible[key],j.confirmed[key] ?? j.original[key]));
 if (!active(j)) requireValid(!keys(j.confirmed).length && !keys(j.possible).length && j.intent === null);
 if (j.state === "open") requireValid(!keys(j.possible).length && !keys(j.kept).length);
 if (j.state === "restored") requireValid(!keys(j.kept).length);
 if (j.state === "mixed") requireValid(keys(j.kept).length);
 const op = j.intent;
 if (op === null) return;
 fields(op,["kind","generation","changes"]);
 requireValid(["apply","restore","undo"].includes(op.kind) && op.generation === j.generation &&
  (op.kind === "apply" ? j.state === "open" : j.state === "review") &&
  Array.isArray(op.changes) && op.changes.length > 0 && op.changes.length <= 20);
 const order = [...registry.keys()];
 let previous=-1;
 for (const item of op.changes) {
  fields(item,["key","before","target"]);
  const {key,before,target} = item;
  requireValid(has(j.original,key) && !has(j.kept,key) &&
   valid(key,before) && valid(key,target) && !same(key,before,target));
  // Strict registry order also excludes duplicate keys.
  const index=order.indexOf(key);
  requireValid(index > previous);
  previous=index;
  if (op.kind === "restore")
   requireValid((has(j.confirmed,key) || has(j.possible,key)) && same(key,target,j.original[key]));
  else {
   requireValid(same(key,before,j.confirmed[key] ?? j.original[key]));
   if (op.kind === "undo") requireValid(!has(j.possible,key));
  }
 }
}
function loadJournal() {
 hadAccess=authorized(false);
 if (!hadAccess) { fault="mode"; return; }
 try {
  saved = Instance.GetSaveData();
  data = envelope(saved).record;
 } catch { fault="invalid"; return; }
 if (context.durable !== true || typeof Instance.SetSaveData !== "function") fault="store";
 if (data && context.sameDevice!==true) fault="device";
 if (active(data)) {
  blocked=true;
  screen="found";
  status="partial";
 }
}
function storageError() {
 fault="store";
 blocked=true;
 verified=undefined;
 status="unknown";
}
function intact() {
 try {
  return !fault && authorized() && context.durable === true && (!data || context.sameDevice===true) &&
   Instance.GetSaveData() === saved;
 } catch { return false; }
}
function persist(next) {
 try {
  validate(next);
  const raw = envelope(saved).replace(JSON.stringify(next));
  bounded(raw);
  requireValid(intact() && authorized());
  const result = Instance.SetSaveData(raw);
  requireValid(result === undefined && authorized() && Instance.GetSaveData() === raw);
  saved=raw;
  data=next;
  return true;
 } catch { storageError(); return false; }
}
function mark(record,key,value) {
 delete record.possible[key];
 if (same(key,value,record.original[key])) delete record.confirmed[key];
 else record.confirmed[key]=value;
}
// An intent proves neither execution nor authorship. On a cold load even the
// first step can be outstanding. Only a live, checked prefix is credited.
function pending() {
 const j = copy(data);
 if (j.intent && j.intent.kind !== "restore") {
  j.intent.changes.forEach(({key,target},i) => {
   if (interrupted && i < interrupted.done) mark(j,key,target);
   else if (!interrupted || i < interrupted.sent) j.possible[key]=target;
  });
 }
 j.intent=null;
 j.state="review";
 return j;
}
function newJournal(snapshot) {
 return {...snapshot,schema:1,generation:0,state:"open",confirmed:{},possible:{},kept:{},intent:null};
}

// Build a reviewable operation without touching storage or the client.
function prepare(kind) {
 sheet=0;
 choices={};
 const live = observe();
 const rows = [];
 const applying = kind === "apply";
 const fresh = applying && !active(data);
 const base = fresh ? newJournal(live) : applying ? copy(data) : pending();
 let error = fault;
 if (applying && (blocked || data?.intent)) error ||= "unfinished";
 const plan = applying ? draftValues(slot) : {};
 const rollback = kind === "undo" ? data.intent.changes.slice(0,interrupted.done) : [];
 for (const {key,group} of registry.values()) {
  const back = rollback.find(x=>x.key===key);
  if (applying ? !has(plan,key) : kind === "undo" ? !back :
      !has(base.confirmed,key) && !has(base.possible,key)) continue;
  const original=base.original[key], before=live.original[key];
  const target=applying ? plan[key] : back ? back.before : original;
  const last=base.confirmed[key] ?? original;
  const possible=base.possible[key];
  let type="change";
  if (!compatible(base,live,group) || !writable(group) || !valid(key,target)) type="unavailable";
  else if (applying && !same(key,before,last)) type="conflict";
  else if (same(key,before,target)) type="equal";
  else if (back && !same(key,before,back.target)) type="unavailable";
  else if (!applying && !back) {
   if (same(key,before,possible)) type="possible";
   else if (!same(key,before,last)) type="conflict";
  }
  if (applying && (type==="conflict" || type==="unavailable")) error ||= type;
  rows.push({key,before,target,type,last,possible});
 }
 if (applying && !rows.length) error ||= "empty";
 preview={kind,base,live,rows,error,fresh};
 screen=kind;
 if (error) status=error === "conflict" ? "conflict" : "unknown";
 else if (rows.some(row=>row.type==="conflict")) status="conflict";
}
function canUndo() {
 return !fault && data?.intent?.kind === "apply" && interrupted?.done > 0;
}
function accept() {
 if (!preview || preview.error || fault || !authorized()) return;
 const {kind,base,live,rows}=preview;
 if (!unchanged(live,observe())) {
  prepare(kind);
  notice=tr("Values changed. Review the new comparison.","Значения изменились. Проверьте новое сравнение.");
  status="conflict";
  return;
 }
 const next=copy(base), changes=[];
 for (const {key,before,target,type} of rows) {
  if (type==="unavailable") continue;
  if (type==="equal") {
   if (kind==="restore") mark(next,key,target);
   continue;
  }
  if (type==="conflict") {
   if (kind!=="restore" || !choices[key]) continue;
   if (choices[key]==="keep") {
    delete next.possible[key];
    delete next.confirmed[key];
    next.kept[key]=before;
    continue;
   }
  }
  changes.push({key,before,target});
 }
 if (!changes.length && kind==="apply") {
  verified={slot,values:draftValues(slot),live};
  status="verified";
  screen="edit";
  preview=undefined;
  return;
 }
 if (!changes.length && kind==="undo") { prepare("restore"); return; }
 next.generation=(data?.generation ?? 0)+1;
 if (changes.length) next.intent={kind,generation:next.generation,changes};
 if (!changes.length) {
  if (kind==="restore" && !data.intent && keys(next.confirmed).length === keys(data.confirmed).length &&
      keys(next.possible).length === keys(data.possible).length && rows.length) {
   status=rows.some(r=>r.type==="conflict")?"conflict":"partial";
   return;
  }
  return finish(next,kind,live);
 }
 verified=undefined;
 if (!persist(next)) { screen="edit"; return; }
 interrupted=undefined;
 transaction={epoch,expected:live,done:0,sent:0,deadline:0,checks:0};
 screen="busy";
 status="saved";
}
function finish(next,kind,live) {
 next.intent=null;
 const left=keys(next.confirmed).length+keys(next.possible).length;
 if (kind==="restore" && !left) next.state=keys(next.kept).length?"mixed":"restored";
 if (kind==="keep") {
  next.state="kept";
  next.possible={};
  next.confirmed={};
 }
 if (!persist(next)) { abort("unknown"); return; }
 transaction=interrupted=preview=undefined;
 verified=kind==="apply" ? {slot,values:draftValues(slot),live} : undefined;
 blocked=next.state==="review";
 screen="edit";
 status=blocked?"partial":kind==="apply"?"verified":next.state;
 if (blocked) prepare("restore");
}
function abort(reason) {
 if (transaction) {
  interrupted={done:transaction.done,sent:transaction.sent};
  transaction=undefined;
 }
 verified=preview=undefined;
 blocked=true;
 status=reason;
 screen="edit";
}
function advance(t) {
 const tx=transaction;
 if (!tx || tx.epoch!==epoch) return;
 if (!authorized() || !owner.GetPlayerPawn()?.IsAlive() || screen!=="busy") return abort("partial");
 if (context.durable!==true) { storageError(); return abort("unknown"); }
 const {kind,changes}=data.intent;
 const {key,before,target}=changes[tx.done];
 const spec=registry.get(key);
 const waiting=tx.sent > tx.done;
 if (waiting && t>tx.deadline) return abort("unknown");
 const actual=observe();
 if (waiting && same(key,actual.original[key],target)) {
  tx.expected.original[key]=actual.original[key];
  if (!unchanged(tx.expected,actual)) return abort("conflict");
  tx.done++;
  if (tx.done===changes.length) {
   const next=copy(data);
   for (const step of changes) mark(next,step.key,actual.original[step.key]);
   finish(next,kind,actual);
  }
  return;
 }
 if (!unchanged(tx.expected,actual)) return abort(waiting?"unknown":"conflict");
 if (waiting) {
  if (t >= tx.deadline || ++tx.checks >= 16) abort("unknown");
  return;
 }
 if (!intact()) { storageError(); return abort("unknown"); }
 if (!writable(spec.group) || !compatible(data,actual,spec.group) ||
     (spec.group<2 && dependency(spec.group)!==data.guards[spec.group]) ||
     !same(key,read(spec),before)) return abort("conflict");
 if (!authorized() || transaction!==tx || tx.epoch!==epoch) return abort("partial");
 tx.sent++;
 tx.checks=0;
 tx.deadline=t+.5;
 status="sent";
 try { Console.SetConvar(key,target); }
 catch { abort("unknown"); }
}
function matchesProfile(open) {
 if (!verified || verified.slot !== slot || blocked || fault || !authorized(open)) return false;
 const plan=draftValues(slot);
 return keys(plan).length===keys(verified.values).length &&
  keys(plan).every(k=>same(k,verified.values[k],plan[k])) && unchanged(verified.live,observe(open));
}

// HUD. Dialog strings belong to one controller and one layout only.
const messages={
 draft:["Draft","Черновик"],saved:["Backup saved","Копия сохранена"],sent:["Sent","Отправлено"],
 verified:["Verified","Проверено"],partial:["Partial","Частично"],conflict:["Conflict","Конфликт"],
 unknown:["Could not verify","Не удалось проверить"],restored:["Restored","Восстановлено"],
 kept:["Changes kept","Изменения оставлены"],mixed:["Resolved with exceptions","Возврат с исключениями"],
 mode:["Client access unverified. Edit drafts or shoot with current settings.",
       "Доступ к клиенту не проверен. Доступны черновики и тир с текущими настройками."],
 invalid:["Cannot read the save safely. Check your own records manually.",
          "Не удалось прочитать сохранение. Сверьте значения вручную по своим записям."],
 store:["Storage not verified. Settings locked. Check the original values manually.",
        "Хранилище не проверено. Запись закрыта. Сверьте исходные значения вручную."],
 device:["Profile or device uncertain. Compare manually only.","Профиль или устройство не подтверждены. Только ручная сверка."],
 unavailable:["Group unavailable or scale changed. No changes sent.","Группа недоступна или изменился масштаб. Запись отменена."],
 unfinished:["Use Restore before starting another cycle.","Перед новым циклом откройте возврат настроек."],
 empty:["Choose a preset first.","Сначала выберите набор."],
 review:["Review before leaving. Type !restore to compare.","До выхода проверьте настройки через !restore."],
 warning:["Save your crosshair code and all 20 console values outside CS2. Changes can persist after exit.",
          "Сохраните код прицела и все 20 значений вне CS2. Изменения могут остаться после выхода."],
 manual:["Query each name without a value. To restore, enter your saved number for that name in the main menu, then query again.",
         "Запросите имена без чисел. В главном меню верните по одному свои записанные числа и повторите запрос."],
};
const message = name => tr(...messages[name]);
const numberText = v => v===undefined?"—":typeof v==="boolean"?String(Number(v)):String(v);
const groupName = i => tr(["CROSSHAIR","HANDS","RADAR + HUD"],["ПРИЦЕЛ","РУКИ","РАДАР + HUD"])[i];
function reviewFields(f,cls) {
 const {rows,kind,error,fresh}=preview;
 const restore=kind==="restore",apply=kind==="apply";
 const count=t=>rows.filter(r=>r.type===t).length;
 const pages=Math.max(1,Math.ceil(rows.length/5));
 const changed=count("change")+count("possible");
 f.heading=apply?tr("Apply profile ","Применить профиль ")+"AB"[slot]:restore?
  tr("Restore my settings","Вернуть мои настройки"):tr("Undo verified steps","Отменить проверенные шаги");
 f.summary=tr("Change ","Изменить ")+changed+tr("    Match ","    Совпадают ")+count("equal")+
  tr("    Conflicts ","    Конфликты ")+count("conflict")+tr("    Locked ","    Закрыто ")+count("unavailable");
 f.columns=tr("Name     •     baseline or last confirmed  (? possible)     /     current     →     target",
              "Имя     •     исходное или проверенное  (? возможно)     /     сейчас     →     цель");
 f.counter=(sheet+1)+" / "+pages;
 for (let i=0;i<5;i++) {
  const r=rows[5*sheet+i];
  const pick=restore && r?.type==="conflict" && !error;
  cls("Pick"+i,!pick,"Hidden");
  f["pick"+i]=!pick?"":choices[r.key]==="keep"?tr("Keep","Оставить"):
   choices[r.key]==="restore"?tr("Restore","Вернуть"):tr("Skip","Пропуск");
  f["key"+i]=r?r.key+"   "+({conflict:"!",equal:"=",unavailable:"×",possible:"?",change:""})[r.type]:"";
  f["diff"+i]=r?numberText(r.last)+(r.possible!==undefined?"  (? "+numberText(r.possible)+")":"")+
    "    /    "+numberText(r.before)+"    →    "+numberText(r.target):"";
 }
 f.advice=error ? message(error) : apply?message("warning"):restore?
  tr("? may have been applied. Check the device. Click Skip to choose Keep or Restore for a conflict. × requires manual review.",
     "? — возможное изменение. Проверьте устройство. Нажмите «Пропуск» для выбора. × — ручная сверка."):
  tr("Return only verified steps still at their target to the previous values.",
     "Вернуть прежние значения только для проверенных шагов без новых правок.");
 f.warning=apply && fresh && data?tr("This replaces your last backup.","Новая копия заменит предыдущую."):
  restore?tr("Skipped conflicts stay open. The target is the original.","Пропущенные конфликты останутся. Цель — исходное значение."):
  apply?message("warning"):"";
 if (f.advice===f.warning) f.warning="";
 f.confirm=apply?(fresh&&changed?tr("Back up and apply","Создать копию и применить"):tr("Apply","Применить")):
  restore?tr("Confirm restore","Подтвердить возврат"):tr("Undo steps","Отменить шаги");
 cls("Confirm",!!error,"Hidden");
 cls("Undo",!restore || !canUndo(),"Hidden");
 cls("ReviewKeep",!restore || !!error,"Hidden");
 f.undo=tr("Undo steps","Отменить шаги");
 f.keep=tr("Keep changes","Оставить изменения");
}
function present(open) {
 const c=player();
 if (!c || c!==owner || layout!==hud()) return;
 if (hadAccess && !privateContext()) return revoke();
 menu=open;
 const id=ownerSlot;
 layout.SetInputCaptureEnabled(id,open);
 function cls(k,v,t="Selected") { layout.SetHasClassForPlayer(id,k,t,v); }
 cls("Menu",!open,"Hidden");
 cls("Bar",open,"Hidden");
 if (!open) { nextHud=0; return; }
 const review=["restore","apply","undo"].includes(screen);
 const show={Details:review || screen==="manual",Editor:screen==="edit",Review:review,Manual:screen==="manual",Found:screen==="found",
  KeepPrompt:screen==="keep",Progress:screen==="busy"};
 for (const [panel,visible] of Object.entries(show)) cls(panel,!visible,"Hidden");
 const a=slots[slot][page];
 const matched=matchesProfile(true);
 if (status==="verified" && !matched) status="draft";
 const f={
  lang:ru?"EN":"RU",slot:tr("PROFILE ","ПРОФИЛЬ ")+"AB"[slot]+"   /   "+message(status),
  copy:tr("Copy ","Копия ")+"AB"[slot]+" → "+"BA"[slot],gun:tr("TEST WEAPON","ОРУЖИЕ"),
  result:score(),current:tr("Current settings   ","Текущие настройки   ")+fmt(currentScore),
  run:matched?tr("12 TARGETS  /  ","12 МИШЕНЕЙ  /  ")+"AB"[slot]:
    tr("Shoot with current settings","Стрелять с текущими"),
  free:tr("FREE AIM","СВОБОДНЫЙ ТИР"),apply:tr("Apply","Применить"),
  restore:tr("Restore my settings","Вернуть мои настройки"),backup:tr("Originals","Исходные"),
  cancel:tr("Cancel","Отмена"),keep:tr("Keep changes","Оставить изменения"),
  state:message(status)+"    ·    "+tr("Backup  ","Копия  ")+(data?keys(data.original).length:0)+tr(" of 20"," из 20"),
  notice:notice || (fault?message(fault):blocked?message("unfinished"):active(data)?message("review"):message("warning"))
 };
 cls("Keep",!active(data) || !!fault,"Hidden");
 for(let i=0;i<3;i++){
  cls(["Cross","Hands","Radar"][i],page===i);
  f["t"+i]=groupName(i);
  f["p"+i]=tr(...names[page][i]);
 }
 for(let i=0;i<6;i++){
  const n=labels[page][i];
  cls("R"+i,!n,"Hidden"); cls("R"+i,page===1,"Tall");
  if(n){f["n"+i]=tr(...n);f["v"+i]=val(page,i,a?.[i]);}
 }
 for(const z of ["A","B"]) cls(z,"AB"[slot]===z);
 for(const z of ["AK","M4","USP"]) cls(z,gun===z);
 if (review) {
  reviewFields(f,cls);
  if (preview.fresh) f.state=message(status)+"    ·    "+tr("Can back up  ","Доступно для копии  ")+
   keys(preview.live.original).length+tr(" of 20"," из 20");
 }
 if (screen==="manual") {
  const values=data?.original ?? observe().original;
  f.manualTitle=(data?tr("Originals","Исходные"):tr("Before you start","Перед началом"))+"   /   "+groupName(sheet);
  f.counter=(sheet+1)+" / 3";
  f.advice=message("manual");
  f.warning=message("warning");
  for (let i=0;i<10;i++) {
   const key=groups[sheet][i]?.key;
   f["raw"+i]=key?key+(has(values,key)?"   "+numberText(values[key]):""):"";
  }
 }
 if (screen==="found") {
  f.found=tr("Unfinished training found","Найдена незавершённая тренировка");
  f.compare=tr("Compare and restore","Сравнить и вернуть");
  f.later=tr("Later","Позже");
  f.keep=tr("Keep current","Оставить текущее");
  cls("FoundKeep",!!fault,"Hidden");
 }
 if (screen==="keep") {
  f.question=tr("Keep current settings and close this cycle? Unresolved changes will remain.",
   "Оставить текущие значения и завершить цикл? Нерешённые изменения сохранятся.");
  f.yes=tr("Yes, keep changes","Да, оставить изменения");
 }
 if (transaction) f.progress=message(status)+"   "+transaction.done+" / "+data.intent.changes.length;
 for(const [k,v] of Object.entries(f)) layout.SetDialogVariableStringForPlayer(id,"Menu",k,v);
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

function edit() {
 screen="edit";
 preview=undefined;
 sheet=0;
 choices={};
}
function manual() {
 edit(); screen="manual"; sheet=page;
}
function compare() {
 if (active(data)) prepare("restore");
 else manual();
}
function changeDraft(key) {
 const tabs=["Cross","Hands","Radar"];
 if (tabs.includes(key)) page=tabs.indexOf(key);
 if (key==="A" || key==="B") {
  const old=slot;
  slot="AB".indexOf(key);
  for(let i=0;i<3;i++) if (!slots[slot][i] && slots[old][i]) {
   slots[slot][i]=slots[old][i].slice();
   scores[slot]=null;
  }
  status=matchesProfile(true)?"verified":"draft";
 }
 if (key==="Copy") {
  slots[1-slot]=slots[slot].map(a=>a?.slice());
  scores[1-slot]=null;
  notice=tr("Draft copied to the other profile.","Черновик скопирован во второй профиль.");
 }
 if (["AK","M4","USP"].includes(key)) { gun=key; equip(owner.GetPlayerPawn()); }
 if (/^P[123]$/.test(key)) slots[slot][page]=presets[page][Number(key[1])-1].slice();
 else if (/^[LH][0-5]$/.test(key)) {
  const i=Number(key[1]),a=slots[slot][page];
  if (!a) { notice=message("empty"); return; }
  if (i>=a.length) return;
  const [min,max,step]=limits[page][i];
  const n=Math.round((a[i]+(key[0]==="H"?step:-step))*100)/100;
  a[i]=n<min?max:n>max?min:n;
 } else return;
 scores[slot]=null;
 status="draft";
 if (verified?.slot===slot) verified=undefined;
}
function startRun() {
 const p=owner.GetPlayerPawn();
 const profile=matchesProfile(menu) ? slot : -1;
 stop(); edit(); equip(p);
 p.Teleport({position:{x:0,y:-60,z:2},angles:{pitch:0,yaw:90,roll:0},velocity:{x:0,y:0,z:0}});
 p.SetEyeAngles({pitch:0,yaw:90,roll:0});
 run={index:0,shots:0,gun,start:now()+1.2,profile};
 pulse(order[0],true);
 present(false);
}
function hide() {
 stop();
 if (transaction) abort("partial");
 edit(); present(false);
}
function action(key,chat=false) {
 if (hadAccess && !privateContext()) return revoke();
 if (!owner?.GetPlayerPawn()?.IsAlive() || typeof key!=="string") return;
 notice="";
 if (key==="Lang") {
  ru=!ru;
  if (menu) present(true);
  else nextHud=0;
  return;
 }
 if (key==="Close") { hide(); return; }
 if (transaction) return;
 if (chat) {
  if (key==="Run") return startRun();
  stop(); edit();
  if (key==="Restore") compare();
 } else if (screen==="edit") {
  if (key==="Run") return startRun();
  if (key==="Test") return hide();
  if (key==="Apply") prepare("apply");
  else if (key==="Restore") compare();
  else if (key==="Originals") manual();
  else if (key==="Keep" && active(data) && !fault) screen="keep";
  else changeDraft(key);
 } else if (screen==="found") {
  if (key==="Compare") compare();
  if (key==="FoundKeep" && !fault) screen="keep";
  if (key==="Later") edit();
 } else if (screen==="keep") {
  if (key==="CancelKeep") edit();
  if (key==="ConfirmKeep" && active(data) && !fault && authorized()) {
   const next=pending();
   next.generation++;
   finish(next,"keep");
  }
 } else {
  const review=screen!=="manual";
  const pages=review?Math.max(1,Math.ceil(preview.rows.length/5)):3;
  if (key==="Prev" || key==="Next") sheet=(sheet+(key==="Next"?1:pages-1))%pages;
  if (key==="Cancel") edit();
  if (review && key==="Confirm") accept();
  if (screen==="restore" && !fault) {
   if (key==="Undo" && canUndo()) prepare("undo");
   if (key==="ReviewKeep") screen="keep";
   if (/^Pick[0-4]$/.test(key)) {
    const r=preview.rows[5*sheet+Number(key[4])];
    if (r?.type==="conflict") choices[r.key]=({keep:"restore",restore:""})[choices[r.key]] ?? "keep";
   }
  }
 }
 present(true);
}
function tick() {
 if (retired || revoked) return;
 const t=now();
 Instance.SetNextThink(t+.03125);
 const c=player();
 if (!c) return;
 if (!owner) {
  layout=hud();
  if (!layout) return;
  owner=c; ownerSlot=c.GetPlayerSlot();
  context=verifiedContext(c);
  loadJournal();
 }
 if (layout!==hud() || (hadAccess && !privateContext())) return revoke();
 if (hadAccess && data && context.sameDevice!==true && fault!=="device") return revoke();
 const p=c.GetPlayerPawn();
 if (!p?.IsAlive()) {
  if (transaction) abort("partial");
  return;
 }
 if (!ready && t>=delay) { ready=true; if(!run){ equip(p); present(true); } }
 const use=p.IsInputPressed(1<<7);
 if (use && !lastUse) {
  if (menu) hide();
  else { stop(); edit(); present(true); }
 }
 lastUse=use;
 if (transaction) {
  const old=status, n=transaction.done;
  advance(t);
  if (menu && (!transaction || status!==old || transaction.done!==n)) present(true);
  return;
 }
 if (run?.finish!==undefined) {
  if (t<=run.finish) return;
  const result={gun:run.gun,time:(run.finish-run.start).toFixed(2),acc:Math.round(1200/Math.max(12,run.shots))};
  if (run.profile===slot && matchesProfile(false)) scores[slot]=result;
  else currentScore=result;
  stop(); present(true);
 }
 if (run) {
  const v=p.GetAbsOrigin();
  if(Math.hypot(v.x,v.y+60)>36) {
   stop(); notice=tr("Stay at the firing line for a fair comparison.","Для сравнения профилей оставайтесь у линии огня.");
   present(true); return;
  }
 }
 if (menu || t<nextHud) return;
 nextHud=t+.10;
 let line="VSEM   /   "+tr("FREE AIM","СВОБОДНЫЙ ТИР"),sub=active(data)?message("review"):tr("[E] SETUP    /    !setup","[E] НАСТРОЙКИ    /    !setup");
 if(run){
  const n=order[run.index];line=t<run.start?tr("READY","СТАРТ"):tr("TARGET  ","МИШЕНЬ  ")+(n<10?"0":"")+n+"     /     "+run.index+"  "+tr("HITS","ПОПАДАНИЙ");
  sub=Math.max(t-run.start,0).toFixed(1)+" s     ·     "+run.shots+tr(" SHOTS     ·     [E] EXIT"," ВЫСТР.     ·     [E] ВЫХОД");
 }
 for(const [k,v] of Object.entries({line,sub}))layout.SetDialogVariableStringForPlayer(c.GetPlayerSlot(),"Bar",k,v);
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

Instance.OnCustomHudClicked(({player:author,layout:source,buttonId})=>{
 if (!owner || retired || revoked) return;
 if (!author || author!==owner || player()!==owner || !source || source!==layout || source!==hud()) return revoke();
 if (menu && layout.IsInputCaptureEnabled(ownerSlot)) action(buttonId);
});
Instance.OnPlayerChat(({player:author,text})=>{
 if (!owner || retired || revoked || !["!setup","!restore","!range","!ru","!en"].includes(text)) return;
 if (!author || author!==owner || player()!==owner) return revoke();
 if (text==="!setup") action("Open",true);
 if (text==="!restore") action("Restore",true);
 if (text==="!range") action("Run",true);
 if ((text==="!ru" && !ru) || (text==="!en" && ru)) action("Lang",true);
});
function schedule() {
 const start=++epoch;
 Instance.SetThink(()=>{ if (start===epoch) tick(); });
 Instance.SetNextThink(now()+.12);
}
Instance.OnActivate(()=>{
 for(const s of ["bot_quota 0","bot_kick","mp_freezetime 0","mp_respawn_on_death_t 1","mp_respawn_on_death_ct 1","mp_ignore_round_win_conditions 1","mp_limitteams 0","mp_autoteambalance 0","mp_warmup_end","mp_roundtime 60"])Console.ServerCommand(s);

 schedule();
 log("boot");
});
Instance.OnPlayerReset(({player:p})=>{
 if (retired || revoked || (owner && (owner!==player() || p!==owner.GetPlayerPawn()))) return;
 if (transaction) abort("partial");
 ready=false; delay=now()+.5; stop();
});
Instance.OnPlayerConnect(({player:c})=>{ if (owner && c!==owner && !c.IsBot()) revoke(); });
Instance.OnPlayerDisconnect(({playerSlot})=>{ if (owner && playerSlot===ownerSlot) revoke(true); });
Instance.OnScriptReload({before:()=>{ retired=true; revoke(); },after:schedule});
