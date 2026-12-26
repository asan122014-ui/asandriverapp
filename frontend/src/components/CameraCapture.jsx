import { useEffect, useRef, useState } from "react";
import { useCaptainDialogs } from "./CaptainDialogs";
import { Camera as CameraIcon } from "lucide-react";

function CameraCapture({ onCapture, onCancel }) {
  const { showNotice } = useCaptainDialogs();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  // Preview state
  const [previewBlob, setPreviewBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    startCamera();

    return () => {
      stopCamera();

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, []);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      await showNotice("Camera unavailable", "This device does not support camera access.");
      onCancel();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: {
            ideal: "environment",
          },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;

        try {
          await videoRef.current.play();
        } catch (err) {
          console.error(err);
          stopCamera(); await showNotice("Camera unavailable", "The camera could not start. Please try again.");
          stopCamera();
          onCancel();
        }
      }
    } catch (err) {
      console.error(err);
      stopCamera();
      await showNotice("Camera access needed", "Allow camera access in your device settings and try again.");
      onCancel();
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
  };

  const capturePhoto = () => {
    if (isCapturing) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) {
      showNotice("Camera not ready", "Please wait for the camera to open.");
      return;
    }

    if (!cameraReady || video.readyState < 2) {
      showNotice("Camera is loading", "Please wait a moment before taking the photo.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          showNotice("Photo capture failed", "Please try taking the photo again.");
          return;
        }

        stopCamera();

        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }

        setPreviewBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
      },
      "image/jpeg",
      0.95
    );
  };

  const confirmPhoto = async () => {
    if (!previewBlob) return;

    setIsCapturing(true);

    try {
      await onCapture(previewBlob);

      URL.revokeObjectURL(previewUrl);
      setPreviewBlob(null);
      setPreviewUrl("");
    } catch (err) {
      console.error(err);
      await showNotice("Photo upload failed", "The photo could not be uploaded. Please try again.");

      URL.revokeObjectURL(previewUrl);
      setPreviewBlob(null);
      setPreviewUrl("");

      await startCamera();
    } finally {
      setIsCapturing(false);
    }
  };

  const retakePhoto = async () => {
    URL.revokeObjectURL(previewUrl);

    setPreviewBlob(null);
    setPreviewUrl("");

    await startCamera();
  };

  // ================= PREVIEW SCREEN =================

  if (previewUrl) {
    return (
      <div className="captain-trip-camera">
      <header className="captain-trip-camera__header"><CameraIcon aria-hidden="true"/><h2>Verification photo</h2></header>
        <img
          src={previewUrl}
          alt="Preview"
          className="flex-1 w-full object-contain bg-black"
        />

        <div className="captain-trip-camera__actions">
          <button
            onClick={retakePhoto}
            disabled={isCapturing}
            type="button"
          >
            Retake
          </button>

          <button
            onClick={confirmPhoto}
            disabled={isCapturing}
            type="button"
          >
            {isCapturing ? "Uploading..." : "Use photo"}
          </button>
        </div>
      </div>
    );
  }

  // ================= CAMERA SCREEN =================

  return (
    <div className="captain-trip-camera">
      <header className="captain-trip-camera__header"><CameraIcon aria-hidden="true"/><h2>Verification photo</h2></header>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        onLoadedMetadata={() => {
          setCameraReady(true);
          videoRef.current?.play().catch(console.error);
        }}
        className="flex-1 w-full object-cover"
      />

      <canvas ref={canvasRef} className="hidden" />

      <div className="captain-trip-camera__actions">
        <button
          onClick={() => {
            stopCamera();
            onCancel();
          }}
          disabled={isCapturing}
          type="button"
        >
          Cancel
        </button>

        <button
          onClick={capturePhoto}
          disabled={!cameraReady || isCapturing}
          type="button"
        >
          Capture
        </button>
      </div>
    </div>
  );
}

export default CameraCapture;