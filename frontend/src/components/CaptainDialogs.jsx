import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, MapPin } from "lucide-react";
import { createCaptainDialogQueue } from "../utils/captainDialogQueue";
import "./CaptainDialogs.css";

const DialogContext = createContext(null);

export function CaptainDialogProvider({ children }) {
  const [current, setCurrent] = useState(null);
  const queue = useMemo(() => createCaptainDialogQueue(setCurrent), []);
  useEffect(() => () => queue.cancelAll(), [queue]);
  return <DialogContext.Provider value={queue}>
    {children}
    {current && <CaptainDialog key={current.id} request={current} onResolve={accepted => queue.settle(current.id, accepted)} />}
  </DialogContext.Provider>;
}

export function useCaptainDialogs() {
  const queue = useContext(DialogContext);
  const owner = useRef(null);
  if (!owner.current) owner.current = Symbol("captain-dialog");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; queue?.cancelOwner(owner.current); };
  }, [queue]);
  const show = useCallback((kind, title, message) => {
    if (!active.current || !queue) return Promise.resolve(false);
    return queue.enqueue(owner.current, { kind, title, message: typeof message === "string" ? message : "Please try again." });
  }, [queue]);
  const showNotice = useCallback((title, message) => show("notice", title, message), [show]);
  const confirmNotice = useCallback((title, message) => show("confirm", title, message), [show]);
  return { showNotice, confirmNotice };
}

function CaptainDialog({ request, onResolve }) {
  const dialog = useRef(null);
  const cancel = useRef(null);
  const accept = useRef(null);
  const resolveRef = useRef(onResolve);
  resolveRef.current = onResolve;
  const confirming = request.kind === "confirm";
  useEffect(() => {
    const prior = document.activeElement;
    (confirming ? cancel.current : accept.current)?.focus();
    const handleKey = event => {
      if (event.key === "Escape") {
        event.preventDefault();
        resolveRef.current(false);
      } else if (event.key === "Tab") {
        const buttons = Array.from(dialog.current?.querySelectorAll("button") || []);
        const first = buttons[0], last = buttons.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("keydown", handleKey); if (prior?.isConnected) prior.focus(); };
  }, [confirming]);
  const Icon = confirming ? MapPin : AlertCircle;
  return createPortal(<div className="captain-dialog__overlay">
    <section className="captain-dialog" ref={dialog} role="alertdialog" aria-modal="true" aria-labelledby="captain-dialog-title" aria-describedby="captain-dialog-message">
      <span className="captain-dialog__icon"><Icon size={25} aria-hidden="true"/></span>
      <h2 id="captain-dialog-title">{request.title}</h2>
      <p id="captain-dialog-message">{request.message}</p>
      <div className={confirming ? "captain-dialog__actions captain-dialog__actions--confirm" : "captain-dialog__actions"}>
        {confirming && <button ref={cancel} type="button" onClick={() => onResolve(false)}>Not now</button>}
        <button ref={accept} type="button" onClick={() => onResolve(true)}>{confirming ? "Continue" : "OK"}</button>
      </div>
    </section>
  </div>, document.body);
}