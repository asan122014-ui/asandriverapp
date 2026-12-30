import test from "node:test";
import assert from "node:assert/strict";
import { notificationDestination } from "./notificationDestination.js";
test("Captain payment and payout notifications open the standalone Payments page", () => { for (const type of ["payment_successful", "invoice_created", "driver_payout_paid", "booking_payment_required"]) assert.equal(notificationDestination({ type, meta: { requestId: "fixture" } }, "driver"), "/payments"); });
test("Captain trip and request notifications retain their original destinations", () => { assert.equal(notificationDestination({type:"trip_completed"}, "driver"), "/trips"); assert.equal(notificationDestination({type:"driver_request"}, "driver"), "/dashboard"); assert.equal(notificationDestination({type:"pickup_confirmed"}, "driver"), "/activetrip"); });
test("event-specific Captain notifications open relevant protected screens",()=>{
 assert.equal(notificationDestination({notificationKey:"CAPTAIN_NEW_RIDE_REQUEST"},"driver"),"/dashboard");
 assert.equal(notificationDestination({notificationKey:"CAPTAIN_ROUTE_ASSIGNED"},"driver"),"/trips");
 assert.equal(notificationDestination({notificationKey:"CAPTAIN_CUSTOMER_ADDED"},"driver"),"/trips?view=customers");
 assert.equal(notificationDestination({notificationKey:"CAPTAIN_PAYOUT_SCHEDULED"},"driver"),"/payments");
 assert.equal(notificationDestination({notificationKey:"CAPTAIN_URGENT_SAFETY_ALERT"},"driver"),"/notifications");
});
test('Captain attendance or availability notices open the protected attendance page',()=>{for(const notificationKey of ['CAPTAIN_AVAILABILITY_CONFIRM','CAPTAIN_CUSTOMER_COMING','CAPTAIN_CUSTOMER_NOT_COMING'])assert.equal(notificationDestination({notificationKey},"driver"),"/daily-attendance");});

test('renewal offer notification opens Captain dashboard',()=>assert.equal(notificationDestination({notificationKey:'CAPTAIN_RENEWAL_OFFER'},'driver'),'/dashboard'));
