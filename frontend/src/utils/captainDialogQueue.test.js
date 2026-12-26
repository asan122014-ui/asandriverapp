import test from "node:test";
import assert from "node:assert/strict";
import { createCaptainDialogQueue } from "./captainDialogQueue.js";
import { readFileSync } from "node:fs";

test("dialog queue preserves order and rejects a stale acknowledgement", async () => {
  const queue = createCaptainDialogQueue(() => {});
  const owner = Symbol();
  const notice = queue.enqueue(owner, { kind:"notice", title:"Duty ended", message:"Select another duty." });
  const confirm = queue.enqueue(owner, { kind:"confirm", title:"Allow location?", message:"Disclosure" });
  assert.equal(queue.current().title, "Duty ended");
  const first = queue.current().id;
  assert.equal(queue.settle(first, true), true);
  assert.equal(await notice, true);
  assert.equal(queue.current().kind, "confirm");
  assert.equal(queue.settle(first, true), false);
  assert.equal(queue.settle(queue.current().id, false), true);
  assert.equal(await confirm, false);
  assert.equal(queue.current(), null);
});
test("only explicit confirmation grants consent; unmount cancels pending notices", async () => {
  const queue = createCaptainDialogQueue(() => {});
  const a = Symbol(), b = Symbol();
  const consent = queue.enqueue(a, {kind:"confirm",title:"Allow location?",message:"Disclosure"});
  assert.equal(queue.enqueue(a,{kind:"confirm",title:"Allow location?",message:"Disclosure"}), consent);
  const next = queue.enqueue(b,{kind:"notice",title:"Later",message:"Message"});
  queue.cancelOwner(a);
  assert.equal(await consent,false);
  assert.equal(queue.current().title,"Later");
  queue.cancelAll();
  assert.equal(await next,false);
  const accepted = queue.enqueue(a,{kind:"confirm",title:"Allow location?",message:"Disclosure"});
  queue.settle(queue.current().id,true);
  assert.equal(await accepted,true);
});
test("dashboard, active trip and camera contain no native JS dialogs; location disclosure remains gated", () => {
  const files = ["../pages/DriverDashboard.jsx","../pages/ActiveTripScreen.jsx","../components/CameraCapture.jsx"];
  for (const file of files) {
    const source = readFileSync(new URL(file,import.meta.url),"utf8");
    assert.doesNotMatch(source, /(?:^|[^\w])(?:window\.)?(?:alert|confirm|prompt)\s*\(/m, file);
  }
  const trip = readFileSync(new URL(files[1],import.meta.url),"utf8");
  assert.match(trip,/!\(await confirmNotice\("Allow trip location\?"[\s\S]*?including while the app is in the background[\s\S]*?\)\)\) return false;\s*const permission = await Geolocation\.requestPermissions\(\)/);
});