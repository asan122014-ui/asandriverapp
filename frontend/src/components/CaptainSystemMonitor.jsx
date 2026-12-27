import {useCallback,useEffect,useRef,useState} from "react";
import {useLocation} from "react-router-dom";
import CaptainSystemScreen from "./CaptainSystemScreen";
import {classifyHealth, dutyProtected, HEALTH_URL, initialHealth, systemReason} from "../utils/captainSystemStatus";
import {checkNativeSystem,isNativeCaptain,openCaptainPlay} from "../utils/captainNativeSystem";
const CHECK_INTERVAL=5*60*1000;
const bannerText={offline:"You're offline. Keep this screen open and reconnect when it is safe.", unavailable:"Service connection unavailable. Your current screen is still open.", maintenance:"Maintenance is scheduled. Finish your current duty safely.",update:"A Captain update is available after your current duty."};
export default function CaptainSystemMonitor(){
  const {pathname}=useLocation();
  const [online,setOnline]=useState(()=>navigator.onLine!==false);
  const [health,setHealth]=useState(initialHealth);
  const [native,setNative]=useState(()=>({required:false,trackingActive:isNativeCaptain()}));
  const [dismissed,setDismissed]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[playProblem,setPlayProblem]=useState(false);
  const hRef=useRef(initialHealth),abort=useRef(null),retryTimer=useRef(null),epoch=useRef(0),nativeEpoch=useRef(0),mounted=useRef(false);
  const checkHealth=useCallback(async()=>{
    if(navigator.onLine===false || !mounted.current)return;
    clearTimeout(retryTimer.current);
    const current=++epoch.current;
    abort.current?.abort();
    const controller=new AbortController();abort.current=controller;
    const timer=setTimeout(()=>controller.abort(),7000);
    let result={ok:false};
    try{
      const response=await fetch(HEALTH_URL,{signal:controller.signal,cache:"no-store",credentials:"omit",headers:{Accept:"application/json"}});
      const body=await response.json().catch(()=>null);
      result={status:response.status,ok:response.ok,body};
    }catch{/* A fetch failure is not a confirmed device disconnect. */}
    finally{clearTimeout(timer);}
    if(!mounted.current || current!==epoch.current || navigator.onLine===false)return;
    const next=classifyHealth(hRef.current,result);
    hRef.current=next;setHealth(next);
    if(next.kind==="unknown" && next.failures===1){
      retryTimer.current=setTimeout(()=>{void checkHealth();},1800);
    }
  },[]);
  const checkNative=useCallback(async()=>{
    const current=++nativeEpoch.current;
    const result=await checkNativeSystem();
    if(mounted.current && current===nativeEpoch.current){setNative(result);if(result.required)setPlayProblem(false);}
  },[]);
  useEffect(()=>{
    mounted.current=true;
    const connected=()=>{
      const value=navigator.onLine!==false;
      setOnline(value);
      if(value){hRef.current=initialHealth;setHealth(initialHealth);void checkHealth();void checkNative();}
      else{++epoch.current;abort.current?.abort();clearTimeout(retryTimer.current);}
    };
    const resume=()=>{if(document.visibilityState!=="hidden"){void checkHealth();void checkNative();}};
    window.addEventListener("online",connected);window.addEventListener("offline",connected);
    window.addEventListener("focus",resume);document.addEventListener("visibilitychange",resume);
    const interval=setInterval(resume,CHECK_INTERVAL);
    if(navigator.onLine!==false)void checkHealth();
    return()=>{mounted.current=false;++epoch.current;++nativeEpoch.current;abort.current?.abort();clearTimeout(retryTimer.current);clearInterval(interval);window.removeEventListener("online",connected);window.removeEventListener("offline",connected);window.removeEventListener("focus",resume);document.removeEventListener("visibilitychange",resume);};
  },[checkHealth,checkNative]);
  useEffect(()=>{if(isNativeCaptain())setNative(previous=>({...previous,trackingActive:true}));void checkNative();},[pathname,checkNative]);
  const reason=systemReason({online,health,updateRequired:native.required});
  const protectedDuty=dutyProtected(pathname,native.trackingActive);
  useEffect(()=>{setDismissed(null);setMessage("");},[reason]);
  const retry=async()=>{
    setBusy(true);setMessage("");
    try{await checkHealth();await checkNative();if(navigator.onLine===false)setMessage("You're still offline. Check your connection and try again.");}
    finally{setBusy(false);}
  };
  const update=async()=>{
    setBusy(true);setMessage("");
    try{await openCaptainPlay();}
    catch{setNative(prev=>({...prev,required:false}));setPlayProblem(true);}
    finally{setBusy(false);}
  };
  if(!reason)return playProblem?<aside className="captain-system-banner" role="status">Google Play is unavailable. Please try updating later. <button type="button" onClick={()=>void retry()}>Check again</button></aside>:null;
  if(protectedDuty || dismissed===reason)return <aside className="captain-system-banner" role="status">{bannerText[reason]}{!protectedDuty && <button type="button" onClick={()=>{setDismissed(null);void retry();}}>Retry</button>}</aside>;
  return <CaptainSystemScreen kind={reason} overlay busy={busy} message={message}
    onPrimary={reason==="update"?update:retry}
    onSecondary={reason==="update"?retry:["offline","unavailable"].includes(reason)?()=>setDismissed(reason):undefined}/>;
}
