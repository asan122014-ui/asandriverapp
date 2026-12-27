import {useCallback,useEffect,useRef,useState} from "react";
import {useLocation,useNavigate} from "react-router-dom";
import {Capacitor} from "@capacitor/core";
import {Geolocation} from "@capacitor/geolocation";
import {Camera} from "@capacitor/camera";
import {PushNotifications} from "@capacitor/push-notifications";
import {MapPin,Camera as CameraIcon,Bell,Wifi} from "lucide-react";
import CaptainSystemScreen from "./CaptainSystemScreen";
import {openCaptainSettings,openCaptainLocationSettings,openCaptainNotificationSettings} from "../utils/captainNativeSystem";
import {currentCaptainDutyReadiness} from "../utils/captainPermissionRuntime";
import {CAPTAIN_PERMISSION_REVIEW_KEY,CAPTAIN_PERMISSION_NOTICE_EVENT,missingCaptainDutyPermissions} from "../utils/captainOnboardingPermissions";

const permissions=[
  {id:"location",name:"Precise location",detail:"Live ride tracking and safe verified pickup/drop",icon:MapPin,request:()=>Geolocation.requestPermissions({permissions:["location"]})},
  {id:"camera",name:"Camera",detail:"Pickup, drop and ride verification",icon:CameraIcon,request:()=>Camera.requestPermissions({permissions:["camera"]})},
  {id:"notifications",name:"Notifications",detail:"Important duty, ride and safety updates",icon:Bell,request:()=>PushNotifications.requestPermissions()},
  {id:"network",name:"Internet connection",detail:"Connection to Asanrides for live duty updates",icon:Wifi},
];
function pendingOnboarding(){try{return localStorage.getItem(CAPTAIN_PERMISSION_REVIEW_KEY)==="true";}catch{return false;}}
const labelFor = (id,value,working) => {
  if(working)return "Checking";
  if(value==="granted")return "Enabled";
  if(value==="connected")return "Connected";
  if(id==="network")return "Retry";
  if(value==="prompt"||value==="prompt-with-rationale")return "Enable";
  if(["approximate","off","denied"].includes(value))return "Settings";
  return "Settings";
};
export default function CaptainPermissionReview(){
  const navigate=useNavigate(),location=useLocation();
  const isAndroid=Capacitor.getPlatform()==="android";
  const fromDuty=location.state?.duty===true;
  const onboarding=location.state?.onboarding===true||pendingOnboarding();
  const [values,setValues]=useState(null),[working,setWorking]=useState(""),[message,setMessage]=useState("");
  const revision=useRef(0),mounted=useRef(false);
  const refresh=useCallback(async()=>{
    const request=++revision.current;
    const result=await currentCaptainDutyReadiness();
    if(mounted.current&&revision.current===request){
      setValues(result);
      window.dispatchEvent(new Event(CAPTAIN_PERMISSION_NOTICE_EVENT));
    }
    return result;
  },[]);
  useEffect(()=>{
    mounted.current=true;void refresh();
    const resume=()=>{if(document.visibilityState!=="hidden")void refresh();};
    window.addEventListener("focus",resume);document.addEventListener("visibilitychange",resume);
    window.addEventListener("online",resume);window.addEventListener("offline",resume);
    return()=>{mounted.current=false;++revision.current;window.removeEventListener("focus",resume);document.removeEventListener("visibilitychange",resume);
      window.removeEventListener("online",resume);window.removeEventListener("offline",resume);};
  },[refresh]);
  const allow=async item=>{
    if(working)return;setWorking(item.id);setMessage("");
    try{
      const value=values?.[item.id];
      if(item.id==="network"){const result=await refresh();if(result.network==="offline")setMessage("Turn on Wi-Fi or mobile data, then retry.");}
      else if(item.id==="location"&&value==="off"){await openCaptainLocationSettings();}
      else if(item.id==="notifications"&&value==="off"){await openCaptainNotificationSettings();}
      else if(["denied","approximate"].includes(value)){await openCaptainSettings();}
      else if(["prompt","prompt-with-rationale"].includes(value)){await item.request();await refresh();}
      else{const result=await refresh();if(result[item.id]==="unknown")await openCaptainSettings();}
    }catch{setMessage("Open your device Settings, then Apps > Asanrides Captain > Permissions to manage access.");}
    finally{setWorking("");}
  };
  const ready=Boolean(values)&&missingCaptainDutyPermissions(values).length===0;
  const proceed=()=>{
    if(fromDuty&&!ready){void refresh();return;}
    try{if(onboarding)localStorage.removeItem(CAPTAIN_PERMISSION_REVIEW_KEY);}catch{/* storage unavailable */}
    let signedIn=false;try{signedIn=Boolean(localStorage.getItem("accessToken"));}catch{}
    navigate(fromDuty?"/dashboard":signedIn?"/profile":"/DriverLogin",{replace:true});
  };
  const returnToDashboard=()=>navigate("/dashboard",{replace:true});
  return <CaptainSystemScreen kind="permissions" onPrimary={proceed} onSecondary={fromDuty?returnToDashboard:undefined}
    secondaryLabel={fromDuty?"Return to dashboard":undefined}
    primaryLabel={fromDuty?(ready?"Ready - return to dashboard":"Check again"):onboarding?"Continue to sign in":"Done"}
    busy={!values||Boolean(working)} message={message}>
    <p className="captain-system-screen__description">{ready?"All required access is ready. Your location and camera are only used during relevant ride features.":"You can sign in and use account, support and privacy features. All listed access is required before starting a new duty."}</p>
    <div className="captain-system-permissions">{permissions.filter(item=>isAndroid||item.id==="network").map(item=>{
      const value=values?.[item.id],Icon=item.icon;
      return <div className="captain-system-permissions__row" key={item.id}>
        <Icon size={22} aria-hidden="true"/><div><strong>{item.name}</strong>{item.detail}{item.id==="location"&&value==="approximate"&&<small>Choose precise location in Settings.</small>}</div>
        <button type="button" onClick={()=>void allow(item)} disabled={value==="granted"||value==="connected"||Boolean(working)||!values}>{labelFor(item.id,value,working===item.id)}</button></div>;
    })}</div>
    {fromDuty&&ready&&<p className="captain-system-screen__description">Return to the dashboard and slide again to start your duty.</p>}
    {!isAndroid&&<p className="captain-system-screen__description">On the web, use your browser's site settings to manage permissions. The app will request access when the relevant feature is used.</p>}
  </CaptainSystemScreen>;
}
