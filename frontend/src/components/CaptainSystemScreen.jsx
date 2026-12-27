import {useEffect, useRef} from "react";
import {WifiOff, CloudOff, Wrench, Download, Clock3, ShieldCheck, ShieldAlert, CircleAlert, ArrowRight, RefreshCw} from "lucide-react";
import "./CaptainSystemScreen.css";

export const systemScreens = Object.freeze({
  offline: {icon:WifiOff, kicker:"Connection lost", title:"No internet connection", body:"Check your Wi-Fi or mobile data and try again. Your entered details will stay on this screen.", primary:"Try again", secondary:"Continue offline"},
  unavailable: {icon:CloudOff, kicker:"Connection issue", title:"Service temporarily unavailable", body:"We couldn't reach Asanrides right now. Please try again in a moment.", primary:"Try again", secondary:"Continue offline"},
  maintenance: {icon:Wrench, kicker:"Service update", title:"Under maintenance", body:"We're carrying out scheduled maintenance to improve your experience. Please check back shortly.", primary:"Check again"},
  update: {icon:Download, kicker:"New version available", title:"Update required", body:"A newer version of Asanrides Captain is available for your device. Update from Google Play to continue.", primary:"Update now", secondary:"Check again"},
  session: {icon:Clock3, kicker:"Secure access", title:"Session expired", body:"For your security, please sign in again to continue using your Captain account.", primary:"Sign in again"},
  permissions: {icon:ShieldCheck, kicker:"App access", title:"Permissions required", body:"Allow the permissions needed for your duties. You can manage them at any time in your device settings.", primary:"Continue"},
  restricted: {icon:ShieldAlert, kicker:"Account status", title:"Account restricted", body:"Your Captain account isn't available right now. Contact the Asanrides team for assistance.", primary:"Contact support", secondary:"Return to sign in"},
  error: {icon:CircleAlert, kicker:"Unexpected issue", title:"Something went wrong", body:"We couldn't load this screen. Please try again when it is safe to do so.", primary:"Try again", secondary:"Contact support"},
});

export default function CaptainSystemScreen({kind, onPrimary, onSecondary, busy=false, message="", children, overlay=false, primaryLabel, secondaryLabel}) {
  const screen = systemScreens[kind] || systemScreens.error;
  const Icon=screen.icon;
  const panel=useRef(null);
  const primary=useRef(null);
  useEffect(()=>{
    if (!overlay) return undefined;
    const previous=document.activeElement;
    primary.current?.focus({preventScroll:true});
    const trap=event=>{
      if(event.key!=="Tab") return;
      const focusable=[...panel.current?.querySelectorAll("button:not(:disabled),a[href]")||[]];
      if(!focusable.length){event.preventDefault();return;}
      const first=focusable[0],last=focusable.at(-1);
      if(event.shiftKey && (document.activeElement===first || !panel.current?.contains(document.activeElement))){event.preventDefault();last.focus();}
      else if(!event.shiftKey && (document.activeElement===last || !panel.current?.contains(document.activeElement))){event.preventDefault();first.focus();}
    };
    window.addEventListener("keydown",trap,true);
    return()=>{window.removeEventListener("keydown",trap,true);if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[overlay,kind]);
  return <section ref={panel} className={"captain-system-screen"+(overlay?" captain-system-screen--overlay":"")} role={overlay?"dialog":"main"} aria-modal={overlay?true:undefined} aria-label={screen.title}>
    <div className="captain-system-screen__shell">
      <header><img src="/onboarding/ASAN_Captain_Logo_Final.png" alt="Asanrides Captain" width="2169" height="725"/></header>
      <div className="captain-system-screen__content">
        <div className={"captain-system-screen__illustration captain-system-screen__illustration--"+kind} aria-hidden="true"><span/><Icon size={58} strokeWidth={1.65}/><i/><b/></div>
        <p className="captain-system-screen__kicker">{screen.kicker}</p>
        <h1>{screen.title}</h1><p className="captain-system-screen__description">{screen.body}</p>
        {children}
        {message && <p className="captain-system-screen__message" role="status">{message}</p>}
      </div>
      <footer className="captain-system-screen__actions">
        {onPrimary && <button ref={primary} className="captain-system-screen__primary" type="button" onClick={onPrimary} disabled={busy}>{busy?"Checking…":(primaryLabel||screen.primary)} {["offline","unavailable","maintenance","error"].includes(kind)?<RefreshCw size={19}/>:<ArrowRight size={19}/>}</button>}
        {onSecondary && (secondaryLabel||screen.secondary) && <button className="captain-system-screen__secondary" type="button" onClick={onSecondary} disabled={busy}>{secondaryLabel||screen.secondary}</button>}
      </footer>
    </div>
  </section>;
}
