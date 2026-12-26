import { test } from "node:test";
import assert from "node:assert/strict";
import { identityUploadAllowed, nextIdentitySelection } from "./identityUploadSelection.js";
test("identity upload is disabled before a supported type is chosen", () => {
  assert.equal(identityUploadAllowed(""), false);
  assert.equal(identityUploadAllowed("Other"), false);
  for (const kind of ["Aadhaar", "Voter", "Passport"]) assert.equal(identityUploadAllowed(kind), true);
});
test("a switch clears old uploads; reselecting same type retains them", () => {
  assert.deepEqual(nextIdentitySelection("Aadhaar","Passport"), {type:"Passport",clearUploads:true});
  assert.deepEqual(nextIdentitySelection("Voter","Voter"), {type:"Voter",clearUploads:false});
  assert.deepEqual(nextIdentitySelection("Voter","Other"), {type:"Voter",clearUploads:false});
});
