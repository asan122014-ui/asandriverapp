/** Read-only display of Captain-owned payout installments from existing SQL ledger. */
const cursorPattern = /^[a-f0-9]{24}$/;
export async function readCaptainPayouts(getPage) {
  let before;
  const data = [];
  const seen = new Set();
  let locationAdjustments = [];
  let locationAdjustmentsHeld = false;
  for (let page = 0; page < 100; page++) {
    const result = await getPage({limit:100,...(before ? {before} : {})});
    if (result?.success !== true || !Array.isArray(result.data) ||
        result.data.length > 100 || !Object.hasOwn(result, 'nextCursor')) throw Error('Invalid payment page');
    for (const row of result.data) {
      if (!cursorPattern.test(row?._id) || seen.has(row._id) || (before && row._id >= before)) throw Error('Invalid payment record');
      seen.add(row._id);
      data.push(row);
    }
    if (page === 0) {
      locationAdjustments = Array.isArray(result.locationAdjustments) ? result.locationAdjustments : [];
      locationAdjustmentsHeld = result.locationAdjustmentsHeld === true;
    }
    if (result.nextCursor === null) return {data, locationAdjustments, locationAdjustmentsHeld};
    if (!cursorPattern.test(result.nextCursor) || result.nextCursor !== result.data.at(-1)?._id ||
        (before && result.nextCursor >= before)) throw Error('Invalid payment cursor');
    before = result.nextCursor;
  }
  throw Error('Payment history exceeds safe display limit');
}

export function summarizeCaptainEarnings(rows) {
  const result = {expectedPaise:0,paidPaise:0,pendingPaise:0,reviewCount:0,count:0};
  const seen = new Set();
  if (!Array.isArray(rows)) return null;
  for (const row of rows) {
    if (!row || typeof row._id !== 'string' || seen.has(row._id)) return null;
    seen.add(row._id);
    if (row.sourceStatus !== 'attested_snapshot' || !['Paid','Pending'].includes(row.status)) {
      result.reviewCount++;
      continue;
    }
    if (!Number.isSafeInteger(row.amountPaise) || row.amountPaise < 0) return null;
    result.expectedPaise += row.amountPaise;
    if (row.status === 'Paid') result.paidPaise += row.amountPaise;
    else result.pendingPaise += row.amountPaise;
    if (!Number.isSafeInteger(result.expectedPaise)) return null;
    result.count++;
  }
  return result;
}
export function formatEarningsPaise(paise) {
  if (!Number.isSafeInteger(paise) || paise < 0) return 'Not available';
  // Keep exact paise through formatting, including very large values.
  const rupees = new Intl.NumberFormat('en-IN').format(Math.floor(paise / 100));
  return '\u20b9' + rupees + '.' + String(paise % 100).padStart(2,'0');
}
export function parseManualWithdrawalAmount(value) {
  if(typeof value!=='string'||!/^\d{1,12}(?:\.\d{1,2})?$/.test(value.trim()))return null;
  const [r,p='']=value.trim().split('.');
  const amount=BigInt(r)*100n+BigInt(p.padEnd(2,'0'));
  return amount>0n&&amount<=BigInt(Number.MAX_SAFE_INTEGER)?Number(amount):null;
}
// Pending bank settlement is part of scheduled earnings, never additional money.
export function walletAvailability(summary,manual){
 if(!summary||!manual)return null;
 const received=manual.ledgerAvailable||manual.enabled?manual.receivedPaise:0;
 const processing=manual.ledgerAvailable||manual.enabled?manual.processingPaise:0;
 const awaiting=manual.cashfreeAwaitingSettlementPaise??0;
 if(![received,processing,awaiting,summary.pendingPaise].every(n=>Number.isSafeInteger(n)&&n>=0)||
    !Number.isSafeInteger(received+processing+awaiting)||received+processing+awaiting>summary.pendingPaise)return null;
 const available=manual.enabled&&!manual.reconciliationRequired&&Number.isSafeInteger(manual.availablePaise)&&manual.availablePaise>=0?
  Math.min(manual.availablePaise,summary.pendingPaise-received-processing-awaiting):0;
 return {received,processing,awaiting,available};
}
