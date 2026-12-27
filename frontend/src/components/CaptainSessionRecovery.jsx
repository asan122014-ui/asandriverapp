import {Navigate,useNavigate} from "react-router-dom";
import {useState} from "react";
import CaptainSystemScreen from "./CaptainSystemScreen";
import {SYSTEM_RECOVERY_KEY} from "../utils/captainSystemStatus";
export default function CaptainSessionRecovery(){
  const navigate=useNavigate();
  const [reason]=useState(()=>{try{return sessionStorage.getItem(SYSTEM_RECOVERY_KEY)==="restricted"?"restricted":"session";}catch{return "session";}});
  const signIn=()=>{try{sessionStorage.removeItem(SYSTEM_RECOVERY_KEY);}catch{}navigate("/DriverLogin",{replace:true});};
  if(localStorage.getItem("accessToken"))return <Navigate to="/" replace/>;
  return <CaptainSystemScreen kind={reason}
    onPrimary={reason==="restricted"?()=>{window.location.href="mailto:info.asanrides@gmail.com";}:signIn}
    onSecondary={reason==="restricted"?signIn:undefined}/>;
}
