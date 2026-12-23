import { aiAnalyze } from "../../api/Aianalyze";
import { useEffect, useRef, useState } from "react";
import { isVideoFile, validateMediaFile } from "../../utils/mediaUpload";

export const defaultSkinCapture = {
  minimumQuality: 0.55, angles: "front", minimumBrightness: 42, maximumBrightness: 225, minimumSharpness: 6,
  minimumFaceSize: 0.24, maximumFaceSize: 0.88, maximumAngle: 15, allowUpload: true, retakeLimit: 4,
  retakeMessage: "Try again in even lighting with your face clearly visible.",
};
const labels = { front: "Front", left: "Left", right: "Right" };
const instructions = { front: "Face the camera straight on.", left: "Turn slightly to your left.", right: "Turn slightly to your right." };
const button = "border border-[#A58B70] px-4 py-3 text-sm disabled:opacity-50";

export async function getUploadFrame(file, snapshot) {
  if (!isVideoFile(file)) {
    const bitmap = await createImageBitmap(file);
    try { return snapshot(bitmap); } finally { bitmap.close(); }
  }
  const video = document.createElement("video");
  const url = URL.createObjectURL(file);
  video.muted = true;
  video.preload = "auto";
  try {
    await new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("Video did not load.")), 7000);
      video.onloadeddata = () => { window.clearTimeout(timeout); resolve(); };
      video.onerror = () => { window.clearTimeout(timeout); reject(new Error("Unable to read this video.")); };
      video.src = url;
    });
    return snapshot(video);
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

async function encode(canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("Could not capture the photo.");
  return new File([blob], "beige-portrait.jpg", { type: "image/jpeg" });
}

export default function SkinCapture({ settings, captures, onChange }) {
  const angles = settings.angles === "three" ? ["front", "left", "right"] : ["front"];
  const angle = angles.find((key) => !captures[key]);
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [quality, setQuality] = useState(null);
  const [notice, setNotice] = useState("");
  const [retakes, setRetakes] = useState(0);
  const video = useRef(null);
  const fileInput = useRef(null);
  const stream = useRef(null);
  const detector = useRef(null);
  const mounted = useRef(true);
  const limitReached = retakes >= settings.retakeLimit;

  function stopCamera() {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setCamera(false);
    setQuality(null);
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stream.current?.getTracks().forEach((track) => track.stop());
      detector.current?.then(({ instance }) => instance.close()).catch(() => {});
      detector.current = null;
    };
  }, []);

  function detectorTools() {
    detector.current ??= import("../../utils/captureQuality")
      .then(async (tools) => {
        const instance = await tools.createCaptureDetector();
        if (instance.basic && mounted.current) setNotice(tools.basicCheckNotice);
        return { ...tools, instance };
      })
      .catch((error) => { detector.current = null; throw error; });
    return detector.current;
  }

  useEffect(() => {
    if (!camera || !video.current || !stream.current) return;
    video.current.srcObject = stream.current;
    video.current.play().catch(() => {});
  }, [camera]);

  useEffect(() => {
    if (!camera || !angle) return;
    let active = true;
    const tick = async () => {
      try {
        const tools = await detectorTools();
        if (!active || !video.current || video.current.readyState < 2) return;
        const frame = tools.snapshot(video.current, 420);
        if (frame) setQuality(tools.checkCapture(frame, tools.instance, settings, angle));
      } catch {
        if (active) setMessage("Camera quality checks are unavailable. Try reloading the page.");
      }
    };
    const timer = window.setInterval(tick, 500);
    return () => { active = false; window.clearInterval(timer); };
  }, [angle, camera, settings]);

  async function startCamera() {
    setBusy(true);
    setMessage("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is unavailable in this browser.");
      await detectorTools();
      const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (!mounted.current) { opened.getTracks().forEach((track) => track.stop()); return; }
      stream.current = opened;
      setCamera(true);
    } catch {
      if (mounted.current) setMessage("Unable to start the camera. Check your camera permission and try again.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  function rejectCapture(reason) {
    setRetakes((value) => value + 1);
    aiAnalyze.event("skin", "retakes");
    setMessage(reason);
  }

  function accept(files, score, source, colour) {
    onChange({ ...captures, [angle]: { files, score, source, colour } });
    setMessage("");
    stopCamera();
  }

  async function takePhoto() {
    if (!video.current) return;
    setBusy(true);
    setMessage("");
    try {
      const tools = await detectorTools();
      const samples = [];
      for (let index = 0; index < (angles.length === 1 ? 3 : 1); index += 1) {
        if (index) await new Promise((resolve) => window.setTimeout(resolve, 120));
        if (!mounted.current || !video.current) return;
        const frame = tools.snapshot(video.current);
        if (!frame) throw new Error("The camera is not ready.");
        const checked = tools.checkCapture(frame, tools.instance, settings, angle, true);
        if (!checked.accepted) { rejectCapture(checked.message); return; }
        samples.push({ file: await encode(frame), score: checked.score, colour: checked.colour });
      }
      const colours = samples.map(({ colour }) => colour).filter(Boolean);
      const average = colours.length >= Math.ceil(samples.length / 2)
        ? [0, 1, 2].map((channel) => Math.round(colours.reduce((sum, rgb) => sum + rgb[channel], 0) / colours.length))
        : null;
      if (mounted.current) accept(samples.map(({ file }) => file),
        samples.reduce((sum, { score }) => sum + score, 0) / samples.length, "camera", average);
    } catch (error) {
      if (mounted.current) rejectCapture(error.message || "Unable to capture the photo.");
    } finally { if (mounted.current) setBusy(false); }
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const error = validateMediaFile(file);
    if (error || (angles.length === 3 && isVideoFile(file))) {
      rejectCapture(error || "Upload a separate photo for each angle.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const tools = await detectorTools();
      const frame = await getUploadFrame(file, tools.snapshot);
      if (!mounted.current) return;
      const checked = frame && tools.checkCapture(frame, tools.instance, settings, angle, true);
      if (!checked?.accepted) { rejectCapture(checked?.message || "Unable to check this photo."); return; }
      accept([file], checked.score, "upload", checked.colour);
    } catch {
      if (mounted.current) rejectCapture("Unable to check this file. Try a supported photo or use the camera.");
    } finally { if (mounted.current) setBusy(false); }
  }

  return <section className="space-y-3">
    <ul aria-label="Capture progress" className="flex flex-wrap gap-3 text-sm">
      {angles.map((key) => <li key={key} className="border border-line px-3 py-1">
        {labels[key]}{captures[key] && " ✓"}
      </li>)}
    </ul>
    {angle && <p className="text-sm">{instructions[angle]} Use even lighting and remove anything covering your face.</p>}
    {camera && <video ref={video} autoPlay playsInline muted className="max-h-80 w-full bg-black object-contain" />}
    {quality && camera && <p aria-live="polite" className="text-sm">{quality.message}</p>}
    <div className="flex flex-wrap gap-2">
      {angle && !camera && !limitReached && <>
        <button type="button" className={button} disabled={busy} onClick={startCamera}>Use camera</button>
        {settings.allowUpload && <button type="button" className={button} disabled={busy} onClick={() => fileInput.current?.click()}>
          {angles.length === 1 ? "Upload photo or video" : "Upload photo"}
        </button>}
      </>}
      {camera && <>
        <button type="button" className={button} disabled={!quality?.accepted || busy || limitReached} onClick={takePhoto}>Capture photo</button>
        <button type="button" className={button} disabled={busy} onClick={stopCamera}>Cancel camera</button>
      </>}
      {(!angle || limitReached) && <button type="button" className={button} disabled={busy} onClick={() => {
        stopCamera(); setRetakes(0); setMessage(""); onChange({});
      }}>Start over</button>}
    </div>
    {settings.allowUpload && <input ref={fileInput} type="file" hidden onChange={upload}
      accept={angles.length === 1 ? "image/jpeg,image/png,image/webp,video/*,.mkv,.mov,.webm" : "image/jpeg,image/png,image/webp"} />}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {busy && <p role="status" className="text-sm">Checking capture…</p>}
    {(message || limitReached) && <p role="alert" className="text-sm text-red-700">{limitReached ? settings.retakeMessage : message}</p>}
    {!angle && <p role="status" className="text-sm">Capture complete.</p>}
  </section>;
}
