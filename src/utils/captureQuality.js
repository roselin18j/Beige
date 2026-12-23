import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

const wasmRoot = import.meta.env.VITE_FACE_LANDMARKER_WASM_URL ||
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const modelUrl = import.meta.env.VITE_FACE_LANDMARKER_MODEL_URL ||
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

// MediaPipe passes every image through a WebGL texture, even on its CPU delegate. Without WebGL
// it throws "Cannot read properties of undefined (reading 'activeTexture')".
export function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

// Stands in for the face detector when WebGL is unavailable; checkCapture then skips face position.
const basicDetector = { basic: true, close() {} };

export async function createCaptureDetector() {
  if (!hasWebGL()) return basicDetector;
  const runtime = await FilesetResolver.forVisionTasks(wasmRoot);
  return FaceLandmarker.createFromOptions(runtime, {
    baseOptions: { modelAssetPath: modelUrl },
    runningMode: "IMAGE",
    numFaces: 2,
    outputFacialTransformationMatrixes: true,
  });
}

export function snapshot(source, size = 768) {
  const width = source.videoWidth || source.naturalWidth || source.width;
  const height = source.videoHeight || source.naturalHeight || source.height;
  if (!width || !height) return null;
  const ratio = Math.min(size / Math.max(width, height), 1);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function analyseLighting(source, bounds) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const [left, top, right, bottom] = bounds;
  const w = source.width;
  const h = source.height;
  context.drawImage(source, left * w, top * h, (right - left) * w, (bottom - top) * h, 0, 0, 64, 64);
  const colors = context.getImageData(0, 0, 64, 64).data;
  const pixels = new Float32Array(4096);
  let leftSum = 0;
  let rightSum = 0;
  let edges = 0;
  for (let index = 0; index < pixels.length; index += 1) {
    const i = 4 * index;
    const gray = 0.213 * colors[i] + 0.715 * colors[i + 1] + 0.072 * colors[i + 2];
    pixels[index] = gray;
    if (index % 64 < 32) leftSum += gray;
    else rightSum += gray;
  }
  for (let row = 1; row < 63; row += 1) {
    for (let col = 1; col < 63; col += 1) {
      const i = row * 64 + col;
      const edge = 4 * pixels[i] - pixels[i - 1] - pixels[i + 1] - pixels[i - 64] - pixels[i + 64];
      edges += edge ** 2;
    }
  }
  return { brightness: (leftSum + rightSum) / 4096, unevenness: Math.abs(leftSum - rightSum) / 2048,
    sharpness: Math.sqrt(edges / (62 * 62)) };
}

const degrees = (rad) => 180 * rad / Math.PI;
const limit = (value) => Math.min(1, Math.max(0, value));
const fail = (message) => ({ accepted: false, score: 0, message });
// The middle of the frame, where the capture instructions ask for the face.
const centreBounds = [0.25, 0.15, 0.75, 0.85];
export const basicCheckNotice = "This browser cannot check your face position. Make sure your whole face is visible and centred.";

// Average small patches on both cheeks. The image remains on the device for this measurement.
export function sampleCheekColour(canvas, points) {
  const context = canvas.getContext("2d");
  const radius = Math.max(1, Math.round(Math.abs(points[234].x - points[454].x) * canvas.width * 0.035));
  const samples = [50, 280].map((index) => {
    const { x, y } = points[index];
    const left = Math.max(0, Math.min(canvas.width - 1, Math.floor(x * canvas.width) - radius));
    const top = Math.max(0, Math.min(canvas.height - 1, Math.floor(y * canvas.height) - radius));
    const pixels = context.getImageData(left, top, Math.min(canvas.width - left, radius * 2 + 1),
      Math.min(canvas.height - top, radius * 2 + 1)).data;
    const channels = [[], [], []];
    for (let i = 0; i < pixels.length; i += 4) {
      for (let channel = 0; channel < 3; channel += 1) channels[channel].push(pixels[i + channel]);
    }
    return channels.map((values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]);
  });
  // Do not estimate a tone when the cheeks are lit very differently.
  if (samples[0].some((value, channel) => Math.abs(value - samples[1][channel]) > 28)) return null;
  return samples[0].map((value, channel) => Math.round((value + samples[1][channel]) / 2));
}

export function checkCapture(canvas, detector, settings, angle, measureTone = false) {
  if (detector.basic) return checkPhotoQuality(canvas, centreBounds, settings, false);
  const result = detector.detect(canvas);
  if (result.faceLandmarks.length !== 1) return fail(result.faceLandmarks.length > 1
    ? "Only one face should be in the frame." : "Keep your face fully visible in the centre of the frame.");
  const points = result.faceLandmarks[0];
  const bounds = [
    Math.min(...points.map(({ x }) => x)), Math.min(...points.map(({ y }) => y)),
    Math.max(...points.map(({ x }) => x)), Math.max(...points.map(({ y }) => y)),
  ];
  const [, top, , bottom] = bounds;
  if (bounds[0] < 0.02 || top < 0.02 || bounds[2] > 0.98 || bottom > 0.98) return fail("Keep your whole face inside the frame.");
  const faceSize = bottom - top;
  if (faceSize < settings.minimumFaceSize) return fail("Move closer to the camera.");
  if (faceSize > settings.maximumFaceSize) return fail("Move back a little.");
  const matrix = result.facialTransformationMatrixes?.[0]?.data;
  if (!matrix || matrix.length !== 16) return fail("Hold still so the camera can check your angle.");
  const yaw = degrees(Math.atan2(matrix[8], matrix[10]));
  const pitch = degrees(Math.atan2(-matrix[9], Math.hypot(matrix[8], matrix[10])));
  const roll = degrees(Math.atan2(matrix[1], matrix[0]));
  if (Math.abs(pitch) > settings.maximumAngle || Math.abs(roll) > settings.maximumAngle) return fail("Keep your head level.");
  if (angle === "front" && Math.abs(yaw) > settings.maximumAngle) return fail("Look directly at the camera.");
  if (angle !== "front" && ((angle === "left" ? yaw : -yaw) < settings.maximumAngle || Math.abs(yaw) > 45)) {
    return fail(angle === "left" ? "Turn your face slightly to your left." : "Turn your face slightly to your right.");
  }
  const checked = checkPhotoQuality(canvas, bounds, settings, true);
  return { ...checked, colour: measureTone && angle === "front" && checked.accepted ? sampleCheekColour(canvas, points) : null };
}

function checkPhotoQuality(canvas, bounds, settings, faceChecked) {
  const { brightness, unevenness, sharpness } = analyseLighting(canvas, bounds);
  if (brightness < settings.minimumBrightness) return fail("Move into brighter, even lighting.");
  if (brightness > settings.maximumBrightness) return fail("Move away from direct light or glare.");
  // Without a face outline the background can cause this difference, so only lower the score.
  if (faceChecked && unevenness > 63) return fail("Use even lighting on both sides of your face.");
  if (sharpness < settings.minimumSharpness) return fail("Hold still and keep the camera in focus.");
  const light = limit(1 - Math.abs(brightness - 128) / 192);
  const focus = limit(sharpness / Math.max(settings.minimumSharpness * 2, 1));
  const evenness = limit(1 - unevenness / 100);
  const score = 0.4 * light + 0.35 * focus + 0.25 * evenness;
  return {
    accepted: score >= settings.minimumQuality,
    score,
    colour: null,
    message: score >= settings.minimumQuality ? "Ready to capture." : "Improve lighting or focus before continuing.",
  };
}
