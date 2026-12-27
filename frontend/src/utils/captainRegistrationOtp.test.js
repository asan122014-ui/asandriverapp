import test from "node:test";
import assert from "node:assert/strict";
import {registrationVerificationOptions, registrationUploadError, registrationChallenge, registrationFailureMessage} from "./captainRegistrationOtp.js";
test("multipart verification waits beyond the server's 90-second limit",()=>assert.equal(registrationVerificationOptions.timeout,100000));
test("eight images are rejected together before OTP issuance above 32 MB",()=>{
 const images=Object.fromEntries(Array.from({length:8},(_,i)=>[i,{size:4*1024*1024}]));
 assert.equal(registrationUploadError(images),""); images[0].size++;
 assert.match(registrationUploadError(images),/32 MB/);
});
test("only the confirmed current email challenge is retained, not a code",()=>{
 const challengeId="a".repeat(48);
 assert.deepEqual(registrationChallenge({success:true,challengeId}," Captain@ASANRIDES.COM "),{email:"captain@asanrides.com",challengeId});
 assert.equal(registrationChallenge({success:true},"captain@asanrides.com"),null);
 assert.equal(registrationChallenge({success:false,challengeId},"captain@asanrides.com"),null);
});
test("ambiguous timeout tells the captain to sign in before retrying",()=>{
 assert.match(registrationFailureMessage({code:"ECONNABORTED"}),/signing in/);
 assert.match(registrationFailureMessage({response:{status:400,data:{code:"OTP_INVALID"}}}),/Incorrect or expired/);
 assert.match(registrationFailureMessage({response:{status:413}}),/too large/);
 assert.match(registrationFailureMessage({response:{status:409,data:{code:"DRIVER_APPLICATION_EXISTS"}}}),/already exists/);
});