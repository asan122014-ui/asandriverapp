import test from "node:test";
import assert from "node:assert/strict";
import { registrationErrors } from "./driverRegistrationValidation.js";

test("signup rejects reserved example and testing domains before email verification", () => {
  for (const email of ["captain@example.com", "driver@EXAMPLE.NET", "a@sub.example.org", "a@demo.test", "a@demo.invalid", "a@demo.localhost"]) {
    assert.match(registrationErrors({ email }).email, /real email address/);
  }
});
test("real email domains remain allowed without guessing mailbox existence", () => {
  for (const email of ["captain@gmail.com", "captain@asanrides.com", "captain+test@outlook.com", " captain@company.in "]) {
    assert.equal(registrationErrors({ email }).email, undefined);
  }
});
test("malformed email no longer suggests an unusable example address", () => {
  assert.equal(registrationErrors({ email: "captain" }).email, "Enter a valid email address that you can access.");
});
