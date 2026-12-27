import { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "../utils/axiosInstance";
import { createCaptainNoticeTracker } from "../utils/captainForegroundNotices";
import { notificationDestination } from "../utils/notificationDestination";
import {mayOpenAttendance} from "../utils/attendanceDutyNavigation";
import "./CaptainForegroundNotices.css";

const fetchOwnedNotices=()=>axios.get("/notifications");
export default function CaptainForegroundNotices({ accountId, approved, loadNotices=fetchOwnedNotices }) {
  const [queue, setQueue] = useState([]);
  const tracker = useRef(createCaptainNoticeTracker());
  const navigate = useNavigate();
  const current = queue[0];
  useEffect(() => {
    if (!accountId || !approved) return;
    let cancelled = false, timer, active = false, again = false;
    const refresh = async () => {
      if (cancelled || document.visibilityState === "hidden") return;
      if (active) { again = true; return; }
      active = true;
      try {
        const response = await loadNotices();
        if (cancelled || response.data?.success !== true || !Array.isArray(response.data?.data)) return;
        const fresh = tracker.current.receive(response.data.data);
        if (fresh.length) setQueue(previous => [...previous, ...fresh]);
      } catch { /* Retry on the next foreground poll; never expose stale account data. */ }
      finally {
        active = false;
        if (again && !cancelled) { again = false; refresh(); }
      }
    };
    const received = event => { tracker.current.request(event.detail); refresh(); };
    const resumed = () => { if (document.visibilityState !== "hidden") refresh(); };
    window.addEventListener("asan:notification", received);
    window.addEventListener("focus", resumed);
    document.addEventListener("visibilitychange", resumed);
    timer = window.setInterval(refresh, 15000);
    refresh();
    return () => {
      cancelled = true; window.clearInterval(timer);
      window.removeEventListener("asan:notification", received);
      window.removeEventListener("focus", resumed);
      document.removeEventListener("visibilitychange", resumed);
    };
  }, [accountId, approved, loadNotices]);
  useEffect(() => {
    if (!current) return;
    const timer=window.setTimeout(()=>setQueue(previous=>previous.slice(1)),6500);
    return ()=>window.clearTimeout(timer);
  }, [current]);
  if (!current || !approved) return null;
  return <aside className="captain-foreground-notice" data-urgent={current.type === "emergency"} role={current.type === "emergency" ? "alert" : "status"} aria-live={current.type === "emergency" ? "assertive" : "polite"}>
    <span className="captain-foreground-notice__icon"><Bell size={20} aria-hidden="true" /></span>
    <button type="button" className="captain-foreground-notice__content" onClick={async()=>{setQueue(previous=>previous.slice(1));const target=notificationDestination(current,"driver");if(target==="/daily-attendance"&&!await mayOpenAttendance(window.location.pathname))return;navigate(target);}}>
      <span>ASAN Rides Captain</span><strong>{current.title || "New update"}</strong><span>{current.message || "Open Notifications to view this update."}</span>
    </button>
    <button className="captain-foreground-notice__close" type="button" aria-label="Dismiss notification" onClick={()=>setQueue(previous=>previous.slice(1))}><X size={19}/></button>
  </aside>;
}