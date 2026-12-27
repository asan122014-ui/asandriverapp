import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {classifyHealth,initialHealth,systemReason,dutyProtected,requiresPlayUpdate,recoveryReason,permissionReviewNeeded} from "./captainSystemStatus.js";
test("No internet is distinguished from a service outage",()=>{
 assert.equal(systemReason({online:false,health:{kind:"healthy"}}),"offline");
 assert.equal(systemReason({online:true,health:{kind:"unavailable"}}),"unavailable");
 assert.equal(classifyHealth(initialHealth,{status:503}).kind,"unavailable");
 const first=classifyHealth(initialHealth,{ok:false});
 assert.deepEqual(first,{kind:"unknown",failures:1});
 assert.equal(classifyHealth(first,{ok:false}).kind,"unavailable");
});
test("Only verified healthy backend can announce maintenance and recovery clears it",()=>{
 const result={ok:true,status:200,body:{success:true,database:"connected",captainMaintenance:true}};
 assert.equal(classifyHealth(initialHealth,result).kind,"maintenance");
 assert.equal(classifyHealth({kind:"maintenance",failures:0},{...result,body:{...result.body,captainMaintenance:false}}).kind,"healthy");
 assert.equal(classifyHealth(initialHealth,{ok:true,status:200,body:{captainMaintenance:true}}).kind,"unknown");
 assert.equal(systemReason({online:false,health:{kind:"maintenance"},updateRequired:true}),"offline");
 assert.equal(systemReason({online:true,health:{kind:"maintenance"},updateRequired:true}),"maintenance");
});
test("Play update requires a real eligible higher version",()=>{
 const eligible={installedByPlay:true,available:true,currentVersion:11,availableVersion:12};
 assert.equal(requiresPlayUpdate(eligible),true);
 for(const x of [{...eligible,installedByPlay:false},{...eligible,available:false},{...eligible,availableVersion:11},{...eligible,availableVersion:10},{...eligible,availableVersion:"12"},{}])assert.equal(requiresPlayUpdate(x),false);
 assert.equal(systemReason({online:true,health:{kind:"healthy"},updateRequired:true}),"update");
});
test("Never cover a currently active duty or a live native location service",()=>{
 for(const path of ["/activetrip","/activetrip/route","/trip-success","/ACTIVETRIP"])assert.equal(dutyProtected(path,false),true);
 assert.equal(dutyProtected("/dashboard",true),true);
 assert.equal(dutyProtected("/dashboard",false),false);
 const monitor=readFileSync(new URL("../components/CaptainSystemMonitor.jsx",import.meta.url),"utf8");
 assert.match(monitor,/if\(protectedDuty \|\| dismissed===reason\)/);
 assert.doesNotMatch(monitor,/session\.logout|localStorage\.clear|location\.reload|stopTracking\(/);
});
test("Only definitive account-unavailable result displays restricted; other confirmed invalid session stays expiry",()=>{
 assert.equal(recoveryReason({response:{status:403,data:{code:"SESSION_ACCOUNT_UNAVAILABLE"}}}),"restricted");
 assert.equal(recoveryReason({response:{status:401,data:{code:"SESSION_INVALID"}}}),"session");
 assert.equal(recoveryReason({response:{status:403,data:{code:"UNRELATED"}}}),"session");
});
test("Permission review allows existing location, camera and notification permissions; denied outcomes may show review",()=>{
 assert.equal(permissionReviewNeeded({location:{location:"granted"},camera:{camera:"granted"},notifications:{receive:"granted"}}),false);
 assert.equal(permissionReviewNeeded({location:{coarseLocation:"granted",location:"denied"},camera:{camera:"granted"}}),false);
 assert.equal(permissionReviewNeeded({location:{location:"denied"}}),true);
 assert.equal(permissionReviewNeeded({camera:{camera:"denied"}}),true);
 assert.equal(permissionReviewNeeded({notifications:{receive:"denied"}}),true);
 assert.equal(permissionReviewNeeded({}),false);
});
test("Recovery routes, error boundary and profile permission entry are integrated",()=>{
 const app=readFileSync(new URL("../App.jsx",import.meta.url),"utf8");
 const main=readFileSync(new URL("../main.jsx",import.meta.url),"utf8");
 const profile=readFileSync(new URL("../pages/Profile.jsx",import.meta.url),"utf8");
 const session=readFileSync(new URL("../session/session.js",import.meta.url),"utf8");
 assert.match(app,/<CaptainSystemMonitor \/>/);
 assert.match(app,/path="\/permissions" element={<CaptainPermissionReview/);
 assert.match(app,/path="\/system\/session" element={<CaptainSessionRecovery/);
 assert.match(main,/<CaptainErrorBoundary>/);
 assert.match(profile,/label: "App permissions"/);
 assert.match(session,/onInvalid:\(error\)=>.*recoveryReason\(error\).*location\.assign\('\/system\/session'\)/);
});
