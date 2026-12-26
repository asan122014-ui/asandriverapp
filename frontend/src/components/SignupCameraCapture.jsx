import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, X } from "lucide-react";

export default function SignupCameraCapture({ title, front, onCancel, onCapture }) {
  const videoRef = useRef(null);
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;
  const alive = useRef(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [capturing, setCapturing] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    alive.current = true;
    const keydown = event => { if (event.key === "Escape") cancelRef.current(); };
    window.addEventListener("keydown", keydown);
    return () => { alive.current = false; window.removeEventListener("keydown", keydown); };
  }, []);

  useEffect(() => {
    if (photo) return;
    let cancelled = false;
    let stream;
    setReady(false); setError("");
    async function open() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera is unavailable here. Close this window and choose Files instead.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: { ideal: front ? "user" : "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }
        });
        if (cancelled) { stream.getTracks().forEach(track => track.stop()); return; }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          if (!cancelled) setReady(true);
        }
      } catch {
        stream?.getTracks().forEach(track => track.stop());
        if (!cancelled) setError("Unable to access the camera. Check your camera permission or choose Files.");
      }
    }
    open();
    return () => { cancelled = true; stream?.getTracks().forEach(track => track.stop()); };
  }, [front, photo]);

  useEffect(() => {
    if (!photo) { setPreview(""); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const capture = () => {
    const video = videoRef.current;
    if (!ready || capturing || !video?.videoWidth || !video?.videoHeight) return;
    setCapturing(true);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1920 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) { setError("Could not capture an image. Try Files instead."); setCapturing(false); return; }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      if (!alive.current) return;
      setCapturing(false);
      if (!blob) { setError("Could not capture an image. Please try again."); return; }
      setPhoto(new File([blob], title.toLowerCase().replace(/\s+/g, "-") + ".jpg", { type: "image/jpeg" }));
    }, "image/jpeg", .9);
  };
  return createPortal(<div className="captain-auth__camera-overlay">
    <section role="dialog" aria-modal="true" aria-label={"Camera for " + title} className="captain-auth__camera-dialog">
      <header><h2>{title}</h2><button type="button" onClick={onCancel} aria-label="Close camera" autoFocus><X size={22}/></button></header>
      {error && <p role="alert">{error}</p>}
      {!error && (photo ? preview && <img src={preview} alt="Captured image preview"/> : <video ref={videoRef} autoPlay playsInline muted/>)}
      {!error && !photo && !ready && <p role="status">Opening camera…</p>}
      <div className="captain-auth__camera-actions">
        <button type="button" onClick={photo ? () => setPhoto(null) : onCancel}>{photo ? "Retake" : "Cancel"}</button>
        {!error && <button type="button" disabled={photo ? !preview : !ready || capturing} onClick={photo ? () => onCapture(photo) : capture}>
          <Camera size={18} aria-hidden="true"/>{photo ? "Use photo" : "Capture"}
        </button>}
      </div>
    </section>
  </div>, document.body);
}