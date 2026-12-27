import test from "node:test";
import assert from "node:assert/strict";
import {createCaptainNoticeTracker,pushNoticeId} from "./captainForegroundNotices.js";
const row = n => ({_id:n.repeat(24), title:"Fictional test"});
test("existing notices do not flood foreground on opening",()=>{
 const t=createCaptainNoticeTracker(); assert.deepEqual(t.receive([row("a")]),[]);
 assert.deepEqual(t.receive([row("b"),row("a")]),[row("b")]);assert.deepEqual(t.receive([row("b"),row("a")]),[]);
});
test("push at first load shows only authenticated matching record",()=>{
 const t=createCaptainNoticeTracker();t.request({data:{notificationId:row("b")._id}});
 assert.deepEqual(t.receive([row("b"),row("a")]),[row("b")]);t.request({data:{notificationId:row("b")._id}});assert.deepEqual(t.receive([row("b")]),[]);
});
test("all newly authenticated events enter FIFO in chronological order",()=>{
 const t=createCaptainNoticeTracker();t.receive([]);assert.deepEqual(t.receive([row("c"),row("b"),row("a")]),[row("a"),row("b"),row("c")]);
 assert.equal(pushNoticeId({data:{notificationId:"fake"}}),null);
});