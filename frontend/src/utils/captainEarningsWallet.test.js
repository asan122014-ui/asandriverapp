import test from 'node:test';
import assert from 'node:assert/strict';
import {readCaptainPayouts,summarizeCaptainEarnings,formatEarningsPaise} from './captainEarningsWallet.js';
const oid=n=>n.toString(16).padStart(24,'0');
const row=(id,amountPaise,status='Pending',sourceStatus='attested_snapshot')=>({_id:oid(id),amountPaise,status,sourceStatus});
test('exact paid and pending amounts sum to scheduled earnings',()=>{
  assert.deepEqual(summarizeCaptainEarnings([row(1,50001,'Paid'),row(2,50000)]), {expectedPaise:100001,paidPaise:50001,pendingPaise:50000,reviewCount:0,count:2});
});
test('empty ledger means zero but no false bank balance',()=>assert.deepEqual(summarizeCaptainEarnings([]),{expectedPaise:0,paidPaise:0,pendingPaise:0,reviewCount:0,count:0}));
test('unattested and unexpected status rows stay out of totals',()=>{
  assert.deepEqual(summarizeCaptainEarnings([row(1,123,'Paid','needs_review'),row(2,300,'Reversed'),row(3,100)]),{expectedPaise:100,paidPaise:0,pendingPaise:100,reviewCount:2,count:1});
});
test('duplicates and invalid exact amounts fail closed',()=>{
 for(const input of [[row(1,100),row(1,200)],[row(1,-1)],[row(1,1.1)],[row(1,Number.MAX_SAFE_INTEGER),row(2,1)],[row(1,'100')],null]) assert.equal(summarizeCaptainEarnings(input),null);
});
test('format exact INR paise and Indian grouping',()=>{assert.equal(formatEarningsPaise(123456789),'\u20b91,234,567.89'.replace('1,234,567','12,34,567'));assert.equal(formatEarningsPaise(1),'\u20b90.01');assert.equal(formatEarningsPaise(null),'Not available');});
test('every ledger page counted exactly once even above 50 records',async()=>{
  const first=Array.from({length:100},(_,i)=>row(200-i,100));
  let calls=0;
  const result=await readCaptainPayouts(async params=>{
    calls++;
    if(calls===1){assert.deepEqual(params,{limit:100});return {success:true,data:first,nextCursor:oid(101),locationAdjustmentsHeld:true};}
    assert.deepEqual(params,{limit:100,before:oid(101)});
    return {success:true,data:[row(100,300,'Paid')],nextCursor:null};
  });
  assert.equal(result.data.length,101);assert.equal(result.locationAdjustmentsHeld,true);
  assert.equal(summarizeCaptainEarnings(result.data).expectedPaise,10300);
});
test('failed or incomplete next page does not produce a partial balance',async()=>{
  let n=0; await assert.rejects(readCaptainPayouts(async()=>++n===1?{success:true,data:[row(2,100)],nextCursor:oid(2)}:Promise.reject(Error('offline'))));
  await assert.rejects(readCaptainPayouts(async()=>({success:true,data:[]})));
});
test('repeated cursor or row rejected',async()=>{
  await assert.rejects(readCaptainPayouts(async()=>({success:true,data:[row(2,100)],nextCursor:oid(2)})));
});
test('Phase 1 component requests manual withdrawals, never initiates banking',async()=>{
  const {readFile}=await import('node:fs/promises');
  const component=await readFile(new URL('../components/CaptainEarningsWallet.jsx',import.meta.url),'utf8');
  const page=await readFile(new URL('../pages/Trips.jsx',import.meta.url),'utf8');
  assert.match(component,/Recorded as paid/);
  assert.match(component,/not a verified bank balance/);
  assert.match(component,/manual-wallet/);assert.doesNotMatch(component,/CaptainWalletBankSetup|Withdraw to bank|razorpay|fundAccount|accountNumber|ifsc/i);
  assert.match(page,/row\?\.driverId !== driver\.driverId/);
  assert.match(page,/paymentsOnly && <CaptainEarningsWallet/);
  assert.doesNotMatch(page,/import CaptainWallet from/);
});
test('withdrawal amount accepts exact positive paise only',async()=>{
  const {parseManualWithdrawalAmount}=await import('./captainEarningsWallet.js');
  assert.equal(parseManualWithdrawalAmount('1000.01'),100001);
  for(const value of ['0','-1','4.001','1e4','1,000','',null])assert.equal(parseManualWithdrawalAmount(value),null);
});