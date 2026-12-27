import {useCallback,useEffect,useRef,useState} from "react";
import {useLocation,useNavigate} from "react-router-dom";
import {Capacitor} from "@capacitor/core";
import {Geolocation} from "@capacitor/geolocation";
import {Camera} from "@capacitor/camera";
import {PushNotifications} from "@capacitor/push-notifications";
import {MapPin,Camera as CameraIcon,Bell} from "lucide-react";
import CaptainSystemScreen from "./CaptainSystemScreen";
import {openCaptainSettings} from "../utils/captainNativeSystem";

const permissions=[
  {id:"location",name:"Location",detail:"Live ride tracking",icon:MapPin,check:async()=>{const p=await Geolocation.checkPermissions();return p.location==="granted"||p.coarseLocation==="granted"?"granted":p.location;},request:()=>Geolocation.requestPermissions({permissions:["location"]})},
  {id:"camera",name:"Camera",detail:"Pickup and drop verification",icon:CameraIcon,check:async()=>(await Camera.checkPermissions()).camera,request:()=>Camera.requestPermissions({permissions:["camera"]})},
  {id:"notifications",name:"Notifications",detail:"Duty and ride updates",icon:Bell,check:async()=>(await PushNotifications.checkPermissions()).receive,request:()=>PushNotifications.requestPermissions()},
];
export default function CaptainPermissionReview(){
  const navigate=useNavigate(),location=useLocation();
  const isAndroid=Capacitor.getPlatform()==="android";
  const [values,setValues]=useState({}),[working,setWorking]=useState(""),[message,setMessage]=useState("");
  const revision=useRef(0),mounted=useRef(false);
  const refresh=useCallback(async()=>{
    if(!isAndroid)return;
    const request=++revision.current;
    const results=await Promise.all(permissions.map(async p=>{try{return [p.id,await p.check()];}catch{return [p.id,"unknown"]}}));
    if(mounted.current&&revision.current===request)setValues(Object.fromEntries(results));
  },[isAndroid]);
  useEffect(()=>{
    mounted.current=true;void refresh();
    const resume=()=>{if(document.visibilityState!=="hidden")void refresh();};
    window.addEventListener("focus",resume);document.addEventListener("visibilitychange",resume);
    return()=>{mounted.current=false;++revision.current;window.removeEventListener("focus",resume);document.removeEventListener("visibilitychange",resume);};
  },[refresh]);
  const allow=async item=>{
    if(working)return;setWorking(item.id);setMessage("");
    try{
      if(values[item.id]==="denied"){await openCaptainSettings();}
      else if(["prompt","prompt-with-rationale"].includes(values[item.id])){await item.request();await refresh();}
      else{await refresh();}
    }catch{setMessage("Open your device Settings → Apps → Asanrides Captain → Permissions to manage access.");}
    finally{setWorking("");}
  };
  const proceed=()=>{const signedIn=Boolean(localStorage.getItem("accessToken"));navigate(location.state?.onboarding?"/DriverLogin":signedIn?"/profile":"/DriverLogin",{replace:true});};
  return <CaptainSystemScreen kind="permissions" onPrimary={proceed} primaryLabel={location.state?.onboarding?"Continue to sign in":"Done"} message={message}>
    {isAndroid?<div className="captain-system-permissions">{permissions.map(item=>{
      const value=values[item.id],Icon=item.icon;
      return <div className="captain-system-permissions__row" key={item.id}>
        <Icon size={22} aria-hidden="true"/><div><strong>{item.name}</strong>{item.detail}</div>
        <button type="button" onClick={()=>void allow(item)} disabled={value==="granted"||Boolean(working)}>{value==="granted"?"Enabled":working===item.id?"Checking":value==="denied"?"Open settings":value==="prompt"||value==="prompt-with-rationale"?"Enable":"Check"}</button></div>;
    })}</div>:<p className="captain-system-screen__description">On the web, use your browser's site settings to manage permissions. The app will request access only when the relevant feature is used.</p>}
  </CaptainSystemScreen>;
}
