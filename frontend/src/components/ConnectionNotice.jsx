import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
export default function ConnectionNotice() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  if (online) return null;
  return <div role="status" className="captain-global-offline"><WifiOff size={19} aria-hidden="true"/><span>You’re offline. Keep this screen open to preserve your details, then retry when connected.</span></div>;
}
