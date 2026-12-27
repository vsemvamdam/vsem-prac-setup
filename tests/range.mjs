// Exercise the actual HUD, player and timing path, including neutral scoring.
import assert from "node:assert/strict";
import {fixture,play,original,cross} from "./fixture.mjs";

const s=fixture();
const {click,fields}=s;
s.apply("P1");
s.check({...original,...cross});
play(s,true);
assert.match(fields.result,/A +AK 3.10s +92%/);
click("Copy","B","H0","USP");
assert.equal(s.writes.length,10);
s.apply();
play(s,false);
assert.match(fields.result,/AK 3.10s +92%.*USP 3.10s +100%/);
click("A");
assert.equal(fields.v0,"10");
click("Copy");
assert.match(fields.result,/AK .*92%.*B +—/);
click("H0");
assert.doesNotMatch(fields.result,/%/);
assert.deepEqual(s.writes,[...Object.entries(cross),["cl_crosshair_length",11]]);
s.chat("!range");
s.position={x:100,y:-60,z:2};
s.tick();
assert.ok(s.capture && !s.markers.size);
assert.match(fields.notice,/firing line/);
s.check({...original,...cross,cl_crosshair_length:11});
s.restore();
s.check(original);

const locked=fixture({production:true});
locked.click("P1","Apply","Cancel");
play(locked,true);
assert.doesNotMatch(locked.fields.result,/%/);
assert.match(locked.fields.current,/AK 3.10s +92%/);
assert.equal(locked.writes.length+locked.saves.length,0);
locked.check(original);
console.log("OK: 12 targets, final shot, languages, profiles, weapons, score reset, firing line, current settings");
