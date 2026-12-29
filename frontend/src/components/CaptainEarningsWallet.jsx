import {useEffect,useRef,useState,useCallback} from 'react';
import {Wallet, RefreshCw, Clock, CheckCircle2, Info} from 'lucide-react';
import axios from '../utils/axiosInstance';
import {summarizeCaptainEarnings,formatEarningsPaise,parseManualWithdrawalAmount} from '../utils/captainEarningsWallet';
import './CaptainEarningsWallet.css';
const endpoint='/invoices/driver/manual-wallet';
const owner=()=>{try{return JSON.parse(localStorage.getItem('driver')||'null')?.driverId;}catch{return null;}};
const stateLabel={requested:'Requested',processing:'Transfer in progress',done:'Marked paid',declined:'Declined'};
export default function CaptainEarningsWallet({payouts,loading,error,refresh,adjustmentsHeld}) {
  const [manual,setManual]=useState(null),[failed,setFailed]=useState(false),[amount,setAmount]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const pending=useRef(null),guard=useRef(false),load=useRef(0);
  const reload=useCallback(async()=>{
    const stamp=++load.current,id=owner();
    if(!id)return;
    try{const r=await axios.get(endpoint);if(load.current===stamp&&owner()===id){setManual(r.data?.data??null);setFailed(false);}}
    catch{if(load.current===stamp&&owner()===id){setManual(null);setFailed(true);}}
  },[]);
  useEffect(()=>{reload();const timer=setInterval(()=>{if(document.visibilityState==='visible'&&!guard.current)reload();},20000);return()=>{clearInterval(timer);load.current++;};},[reload]);
  const summary=loading||error?null:summarizeCaptainEarnings(payouts);
  const received=manual?.ledgerAvailable||manual?.enabled?manual.receivedPaise:0;
  const processing=manual?.ledgerAvailable||manual?.enabled?manual.processingPaise:0;
  const complete=summary&&manual!==null&&Number.isSafeInteger(received)&&received>=0&&Number.isSafeInteger(processing)&&processing>=0&&received+processing<=summary.pendingPaise;
  const available=manual?.enabled&&complete&&!manual.reconciliationRequired&&Number.isSafeInteger(manual.availablePaise)&&manual.availablePaise>=0?Math.min(manual.availablePaise,summary.pendingPaise-received-processing):0;
  const paise=parseManualWithdrawalAmount(amount);
  async function submit(e){
    e.preventDefault();
    if(guard.current||!manual?.enabled||processing>0||!paise||paise>available)return;
    if(!globalThis.crypto?.randomUUID){setMessage('Secure requests are unavailable on this device.');return;}
    if(pending.current&&pending.current.amountPaise!==paise){setMessage('Resolve the previous request before changing the amount. Refresh your request history.');return;}
    const request=pending.current??{amountPaise:paise,requestKey:crypto.randomUUID()};
    pending.current=request;guard.current=true;setBusy(true);setMessage('');
    try{
      await axios.post(endpoint+'/requests',request);
      pending.current=null;setAmount('');setMessage('Withdrawal request sent. ASAN will review and transfer your payment manually.');await reload();
    }catch(e){
      if(e.response&&e.response.status>=400&&e.response.status<500){pending.current=null;setMessage(e.response.data?.message||'Unable to request withdrawal.');}
      else setMessage('Request confirmation unavailable. Refresh and retry the same amount; do not start a second request.');
      await reload();
    }finally{guard.current=false;setBusy(false);}
  }
  return (
    <section className="captain-earnings-wallet" aria-label="Captain earnings wallet">
      <div className="captain-earnings-wallet__header">
        <span className="captain-earnings-wallet__icon"><Wallet size={21} aria-hidden="true"/></span>
        <div><h2>Captain Wallet</h2><p>Track your scheduled earnings</p></div>
        <button type="button" onClick={()=>{refresh();reload();}} disabled={loading||busy} aria-label="Refresh earnings"><RefreshCw size={18}/></button>
      </div>
      {loading ? <p className="captain-earnings-wallet__notice" role="status">Loading your earnings...</p> :
        !complete ? <p className="captain-earnings-wallet__notice" role="alert">Earnings are temporarily unavailable or under review. Refresh to try again.</p> :
        <>
          <div className="captain-earnings-wallet__balance">
            <span>Total expected earnings</span><strong>{formatEarningsPaise(summary.expectedPaise)}</strong>
            <small>Recorded scheduled transport installments</small>
          </div>
          <div className="captain-earnings-wallet__grid">
            <div><CheckCircle2 size={17} aria-hidden="true"/><span>Recorded as paid</span><strong>{formatEarningsPaise(summary.paidPaise+received)}</strong></div>
            <div><Clock size={17} aria-hidden="true"/><span>Pending payments</span><strong>{formatEarningsPaise(summary.pendingPaise-received)}</strong></div>
            {(manual?.ledgerAvailable||manual?.enabled)&&<><div><Wallet size={17}/><span>Available to request</span><strong>{formatEarningsPaise(available)}</strong></div><div><Clock size={17}/><span>Withdrawal requested</span><strong>{formatEarningsPaise(processing)}</strong></div></>}
          </div>
          <p className="captain-earnings-wallet__detail">Amounts reflect scheduled installments, not a verified bank balance. Platform fees are excluded.</p>
          {summary.count===0&&summary.reviewCount===0&&<p className="captain-earnings-wallet__detail">No recorded earnings yet.</p>}
          {summary.reviewCount>0&&<p className="captain-earnings-wallet__notice">{summary.reviewCount} installment(s) under review, excluded from totals.</p>}
          {adjustmentsHeld&&<p className="captain-earnings-wallet__detail">Route adjustment amounts are not included until reconciled.</p>}
          {(manual?.ledgerAvailable||manual?.enabled)&&<>
            {manual.reconciliationRequired&&<p className="captain-earnings-wallet__notice">Earnings are being reconciled. Withdrawal requests are on hold.</p>}
            {manual.enabled&&<form className="captain-earnings-wallet__form" onSubmit={submit}>
              <label htmlFor="manualAmount">Request withdrawal</label>
              <div className="captain-earnings-wallet__amount"><input id="manualAmount" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} disabled={busy||processing>0||available===0} placeholder="Amount in INR"/><button type="button" onClick={()=>setAmount((available/100).toFixed(2))} disabled={busy||processing>0||available===0}>All</button></div>
              <p className="captain-earnings-wallet__detail">ASAN reviews and transfers to your verified beneficiary manually. The app does not transfer money.</p>
              <button type="submit" className="captain-earnings-wallet__submit" disabled={busy||processing>0||!paise||paise>available}>{busy?'Submitting...':processing>0?'Request pending':'Request withdrawal'}</button>
            </form>}
            <h3>Withdrawal history</h3>
            {manual.requests?.length?manual.requests.map(r=><div key={r.id} className="captain-earnings-wallet__transaction"><div><strong>{stateLabel[r.status]??'Under review'}</strong><small>{r.bankReference?'Reference '+r.bankReference:new Date(r.createdAt).toLocaleDateString('en-IN')}</small></div><strong>{formatEarningsPaise(r.amountPaise)}</strong></div>):<p>No withdrawals requested yet.</p>}
            <p className="captain-earnings-wallet__detail">Original scheduled installments are shown below; the wallet totals include completed manual withdrawals.</p>
          </>}
        </>}
      {!manual?.enabled&&<div className="captain-earnings-wallet__notice"><Info size={17}/><span>{failed?'Withdrawal status temporarily unavailable.':'Withdrawal requests are not available yet.'} Your scheduled payment history appears below.</span></div>}
      {message&&<p role="status" className="captain-earnings-wallet__notice">{message}</p>}
    </section>
  );
}