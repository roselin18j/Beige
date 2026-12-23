import { useEffect, useRef, useState } from "react";

export default function LiveMakeupPreview({ lips, foundations, initialLip, initialFoundation, onBack }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const colors = useRef({});
  const [started, setStarted] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Loading face tracking…");
  const [lip, setLip] = useState(initialLip || lips[1]?.id || "none");
  const [foundation, setFoundation] = useState(initialFoundation || "none");
  colors.current = {
    lip: lips.find((shade) => shade.id === lip)?.color,
    foundation: foundations.find((shade) => shade.id === foundation)?.color,
  };

  useEffect(() => {
    if (!started) return undefined;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    let active = true;
    let camera;
    let detector;
    let frame;
    let lastInference = 0;
    let lastVideoTime = -1;
    let landmarks;
    let faceVisible;

    function release() {
      cancelAnimationFrame(frame);
      camera?.getTracks().forEach((track) => track.stop());
      detector?.close();
      detector = null;
      video.srcObject = null;
    }

    function fail(message) {
      release();
      if (active) setError(message);
    }

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Live preview requires a browser with camera access.");
        }
        const { hasWebGL } = await import("../../utils/captureQuality");
        if (!hasWebGL()) {
          fail("Live preview needs WebGL. Turn on graphics acceleration in your browser settings, then restart the browser.");
          return;
        }
        const { createPreviewDetector, drawPreview } = await import("../../utils/makeupPreview");
        if (!active) return;
        const loaded = await createPreviewDetector();
        if (!active) {
          loaded.close();
          return;
        }
        detector = loaded;
        setStatus("Waiting for camera access…");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        camera = stream;
        video.srcObject = stream;
        await video.play();
        if (!active) return;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Unable to start the shade preview.");

        function render(now) {
          if (!active) return;
          try {
            if (video.readyState >= 2 && now - lastInference >= 80 && video.currentTime !== lastVideoTime) {
              lastInference = now;
              lastVideoTime = video.currentTime;
              landmarks = detector.detectForVideo(video, now).faceLandmarks[0];
              if (Boolean(landmarks) !== faceVisible) {
                faceVisible = Boolean(landmarks);
                setStatus(faceVisible ? "Live preview active" : "Centre your face in the camera.");
              }
            }
            if (video.readyState >= 2) drawPreview(context, video, landmarks, colors.current);
            frame = requestAnimationFrame(render);
          } catch {
            fail("Face tracking stopped. Restart the live preview to try again.");
          }
        }
        frame = requestAnimationFrame(render);
      } catch (failure) {
        fail(failure.name === "NotAllowedError"
          ? "Allow camera access to use the live shade preview."
          : "Unable to start live preview. Check camera access and your connection.");
      }
    }
    start();
    return () => { active = false; release(); };
  }, [started]);

  return (
    <section className="min-h-0 overflow-y-auto p-5">
      <h3 className="font-serif text-xl">Live shade preview</h3>
      <p className="mt-2 text-sm text-muted">
        This preview uses your camera in the browser. Colours are approximate and camera frames stay on your device.
      </p>
      {started && !error && (
        <>
          <video ref={videoRef} className="hidden" autoPlay muted playsInline />
          <canvas ref={canvasRef} className="mt-4 max-h-80 w-full rounded bg-sand object-contain [transform:scaleX(-1)]"
            aria-label="Mirrored camera preview with virtual makeup" />
          <p className="mt-2 text-sm" role="status">{status}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="text-sm">Lip colour
              <select className="mt-1 w-full border border-line bg-white p-2" value={lip} onChange={(event) => setLip(event.target.value)}>
                {lips.map((shade) => <option key={shade.id} value={shade.id}>{shade.name}</option>)}
              </select>
            </label>
            <label className="text-sm">Foundation
              <select className="mt-1 w-full border border-line bg-white p-2" value={foundation} onChange={(event) => setFoundation(event.target.value)}>
                {foundations.map((shade) => <option key={shade.id} value={shade.id}>{shade.name}</option>)}
              </select>
            </label>
          </div>
        </>
      )}
      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {!started && <button type="button" onClick={() => { setError(""); setStarted(true); }} className="bg-mocha px-3 py-2 text-sm text-white">Enable camera</button>}
        {started && <button type="button" className="border border-line px-3 py-2 text-sm"
          onClick={() => { setStarted(false); setError(""); setStatus("Loading face tracking…"); }}>
          {error ? "Reset preview" : "Stop camera"}
        </button>}
        <button type="button" onClick={onBack} className="border border-line px-3 py-2 text-sm">Back to Look Advisor</button>
      </div>
    </section>
  );
}
