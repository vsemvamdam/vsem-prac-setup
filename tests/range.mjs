// Exercise the shipped script with an in-memory player, HUD and game clock.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../source/" + path, import.meta.url), "utf8");
const scene = read("maps/vsem_setup.vmap");
const layout = read("panorama/layout/custom_game/vsem_setup.xml");
const script = read("scripts/vsem_setup.js");
const api = 'import { Instance, Entities, Console } from "cs_script/point_script";';
assert.ok(script.startsWith(api));

const events = {}, fields = {}, markers = new Set();
let clock = 0, capture = false, position;
const pawn = {
  IsAlive: () => true, IsInputPressed: () => false, GetAbsOrigin: () => position,
  Teleport: args => { position = args.position; },
  SetEyeAngles() {}, DestroyWeapons() {}, GiveNamedItem() {}
};
const player = {
  IsValid: () => true, IsConnected: () => true, IsBot: () => false,
  GetPlayerSlot: () => 0, GetPlayerPawn: () => pawn
};
const hud = {
  SetInputCaptureEnabled: (_, enabled) => { capture = enabled; },
  SetHasClassForPlayer: (_, id) => assert.ok(layout.includes('id="' + id + '"'), id),
  SetDialogVariableStringForPlayer: (_, panel, id, value) => {
    assert.ok(layout.includes("{s:" + id + "}"), id);
    fields[id] = value;
  }
};
const entities = {
  FindByName(name) {
    assert.ok(scene.includes('"targetname" "string" "' + name + '"'), name);
    if (name === "setup_ui") return [hud];
    return [{ FireInput: ({value}) => value.trim() ? markers.add(name) : markers.delete(name) }];
  }
};
const instance = {
  GetGameTime: () => clock, GetAllPlayerControllers: () => [player],
  SetNextThink() {}, SetThink: fn => { events.tick = fn; }
};
for (const name of ["Activate", "PlayerReset", "CustomHudClicked", "PlayerChat", "GunFire", "BulletImpact"]) {
  instance["On" + name] = fn => { events[name] = fn; };
}
const commands = [];
new Function("Instance", "Entities", "Console", '"use strict";\n' + script.slice(api.length))(
  instance, entities, { ServerCommand: cmd => commands.push(cmd), Log() {} }
);
function click(buttonId) {
  assert.ok(capture && layout.includes('id="' + buttonId + '"'), buttonId);
  events.CustomHudClicked({buttonId});
}
function play(miss) {
  const weapon = {GetOwner: () => pawn};
  click("Run");
  clock += 1.3;
  assert.equal(capture, false);
  if (miss) {
    events.GunFire({weapon});
    events.BulletImpact({weapon, position: {x: 0, y: 0, z: 0}});
  }
  const targets = [
    [5,-144,131], [8,144,82], [3,-378,97], [10,378,65],
    [1,-570,82], [7,48,65], [11,474,82], [4,-282,65],
    [9,282,97], [6,-48,97], [2,-474,131], [12,570,131]
  ];
  for (const [id, x, z] of targets) {
    assert.deepEqual([...markers], ["pulse" + id]);
    clock += 0.25;
    events.BulletImpact({weapon, position: {x, y: 751, z}});
    events.GunFire({weapon}); // The last shot can register after its impact.
    if (id === 5) events.PlayerChat({text: miss ? "!ru" : "!en"});
    events.tick();
    assert.equal(capture, false);
  }
  clock += 0.04;
  events.tick();
  assert.equal(markers.size, 0);
  assert.ok(capture);
}
events.Activate();
events.tick();
click("P1");
play(true);
assert.match(fields.result, /A +AK 3.10s +92%/);
click("Copy");
click("B");
click("H0");
click("USP");
play(false);
assert.match(fields.result, /AK 3.10s +92%.*USP 3.10s +100%/);
click("A");
assert.equal(fields.v0, "10");
click("Copy");
assert.match(fields.result, /AK .*92%.*B +—/);
click("H0");
assert.doesNotMatch(fields.result, /%/);
assert.ok(commands.includes("cl_crosshair_length 11"));
events.PlayerChat({text: "!range"});
position = {x: 100, y: -60, z: 2};
events.tick();
assert.ok(capture && !markers.size);
assert.match(fields.notice, /firing line/);
console.log("OK: 12 targets, final shot, languages, profiles, weapons, score reset, firing line");
