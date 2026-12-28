import {useCallback,useEffect,useRef,useState} from 'react';
import {MapPin,Radio} from 'lucide-react';
import {getAvailability,enableAvailability,disableAvailability} from '../utils/captainAvailability';
import './CaptainAvailabilityToggle.css';

export default function CaptainAvailabilityToggle({onChanged}){
 const [status,setStatus]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const pending=useRef(false),mounted=useRef(true);
 const refresh=useCallback(async()=>{
  if(pending.current)return;
  try{const state=await getAvailability();if(mounted.current){setStatus(state.onDuty===true);setError('');}}
  catch(e){if(mounted.current){setStatus(null);if(e?.response?.status!==501)setError('Availability could not be checked. Try again.');}}
 },[]);
 useEffect(()=>{mounted.current=true;void refresh();const resume=()=>{if(document.visibilityState!=='hidden')void refresh();};
  const timer=setInterval(resume,30000);window.addEventListener('focus',resume);document.addEventListener('visibilitychange',resume);
  return()=>{mounted.current=false;clearInterval(timer);window.removeEventListener('focus',resume);document.removeEventListener('visibilitychange',resume);};
 },[refresh]);
 const change=async()=>{
  if(pending.current||status===null)return;
  pending.current=true;setBusy(true);setError('');
  try{const state=status?await disableAvailability():await enableAvailability();if(mounted.current)setStatus(state.onDuty);onChanged?.();}
  catch(e){if(mounted.current){if(status){setStatus(null);setError('Location sharing stopped on this device. Off-duty status could not be confirmed. Reconnect and retry.');}else setError(e?.message?.includes('GPS')||e?.message?.includes('location')?e.message:'Could not go on duty. Check your location and connection.');}}
  finally{pending.current=false;if(mounted.current)setBusy(false);}
 };
 if(status===null&&!error)return null;
 return <section className="captain-availability" aria-label="Nearby ride availability">
  <p id="captain-availability-disclosure" className="captain-availability__disclosure">While on duty, ASAN receives your latest location about every 5 minutes, even when the app is minimized, to match nearby requests. Switching off stops this sharing. Active trip tracking is separate.</p>
  <div className="captain-availability__row">
   <span className={'captain-availability__icon '+(status?'is-on':'')} aria-hidden="true">{status?<Radio size={21}/>:<MapPin size={21}/>}</span>
   <div className="captain-availability__copy"><h2>{status===true?'On duty':status===false?'Off duty':'Availability'}</h2><p>{status?'Available for nearby ride requests':'Go on duty to receive nearby ride requests.'}</p></div>
   {status!==null&&<button type="button" role="switch" aria-describedby="captain-availability-disclosure" aria-checked={status} aria-label={status?'Go off duty':'Go on duty'} disabled={busy} onClick={change} className={'captain-availability__switch '+(status?'is-on':'')}><span/></button>}
  </div>
  {status===true&&<p className="captain-availability__hint">You can switch off anytime.</p>}
  {status===false&&<p className="captain-availability__hint">You can still receive requests sent directly to your ASAN ID.</p>}
  {error&&<p className="captain-availability__error" role="status">{error} {status===null&&<button type="button" onClick={refresh}>Retry</button>}</p>}
 </section>;
}