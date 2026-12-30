import { useEffect, useState } from 'react';
import axios from '../utils/axiosInstance';

export default function CaptainRenewalOffers(){
 const [offers,setOffers]=useState([]),[busy,setBusy]=useState(null),[confirm,setConfirm]=useState(null),[notice,setNotice]=useState('');
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  async function load(){
   if(document.visibilityState==='hidden')return;
   try{const res=await axios.get('/school-renewals/captain',{signal:controller.signal});if(active)setOffers(Array.isArray(res.data?.data)?res.data.data:[]);}
   catch(err){if(active&&[401,403,404,501].includes(err?.response?.status))setOffers([]);}
  }
  load();const timer=setInterval(load,30000);
  document.addEventListener('visibilitychange',load);
  return ()=>{active=false;controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',load);};
 },[]);
 async function respond(id,decision){
  if(busy)return;
  setBusy(id);setNotice('');
  try{
    await axios.post('/school-renewals/captain/'+encodeURIComponent(id),{decision});
    setOffers(old=>old.filter(item=>item.bookingId!==id));
    setNotice(decision==='accepted'?'Renewal accepted. The parent will be notified.':'Renewal declined. The parent will be notified to find another Captain.');
  }catch(err){setNotice(err?.response?.data?.message||'Could not send your response. Please try again.');}
  finally{setBusy(null);setConfirm(null);}
 }
 if(!offers.length&&!notice)return null;
 return <section aria-label="Monthly renewal offers" className="my-3 grid gap-3">
  {offers.map(offer=><article key={offer.bookingId} className="rounded-2xl border border-[#E9DFCE] bg-[#FFF8E8] p-4">
    <p className="text-xs font-bold uppercase tracking-wide text-[#8A6100]">Monthly renewal offer</p>
    <h3 className="mt-1 font-extrabold text-black">Continue next month?</h3>
    <p className="mt-1 text-sm">{offer.customers?.map(c=>[c.name,c.school].filter(Boolean).join(' · ')).join(', ')||'School ride'}</p>
    <p className="mt-1 text-xs text-zinc-600">Respond before {new Date(offer.expiresAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})} IST. Your current paid service is unchanged.</p>
    {confirm?.id===offer.bookingId ? <div className="mt-3 grid gap-2"><p className="text-sm">Confirm that you {confirm.decision==='accepted'?'will continue':'will not continue'} next month?</p><button type="button" disabled={!!busy} onClick={()=>respond(offer.bookingId,confirm.decision)} className="min-h-11 rounded-xl bg-[#FFD400] font-extrabold">{busy?'Saving…':'Confirm response'}</button><button type="button" disabled={!!busy} onClick={()=>setConfirm(null)} className="min-h-11 rounded-xl border bg-white font-bold">Go back</button></div>:<div className="mt-3 grid grid-cols-2 gap-2"><button type="button" disabled={!!busy} onClick={()=>setConfirm({id:offer.bookingId,decision:'declined'})} className="min-h-11 rounded-xl border bg-white font-bold">Decline</button><button type="button" disabled={!!busy} onClick={()=>setConfirm({id:offer.bookingId,decision:'accepted'})} className="min-h-11 rounded-xl bg-[#FFD400] font-extrabold">Accept renewal</button></div>}
  </article>)}
  {notice&&<p role="status" className="rounded-xl border bg-white p-3 text-sm">{notice}</p>}
 </section>;
}