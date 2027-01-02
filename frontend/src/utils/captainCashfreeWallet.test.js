import test from 'node:test';
import assert from 'node:assert/strict';
import {walletAvailability} from './captainEarningsWallet.js';
const summary={pendingPaise:10000};
const base={enabled:true,ledgerAvailable:true,receivedPaise:1000,processingPaise:2000,availablePaise:9000};
test('legacy summary remains compatible without Cashfree field',()=>assert.deepEqual(walletAvailability(summary,base),{received:1000,processing:2000,awaiting:0,available:7000}));
test('bank-settlement pending is already part of pending and never withdrawal eligible',()=>assert.deepEqual(walletAvailability(summary,{...base,cashfreeAwaitingSettlementPaise:4000}),{received:1000,processing:2000,awaiting:4000,available:3000}));
test('malformed/oversized held amounts are not displayed as spendable',()=>{for(const v of [-1,7001,1.5,'500'])assert.equal(walletAvailability(summary,{...base,cashfreeAwaitingSettlementPaise:v}),null);});
test('read-only/reconciliation keeps availability zero',()=>{for(const patch of [{enabled:false},{reconciliationRequired:true}])assert.equal(walletAvailability(summary,{...base,...patch,cashfreeAwaitingSettlementPaise:1500}).available,0);});
