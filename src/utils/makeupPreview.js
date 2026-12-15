import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

const wasmRoot = import.meta.env.VITE_FACE_LANDMARKER_WASM_URL ||
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const modelUrl = import.meta.env.VITE_FACE_LANDMARKER_MODEL_URL ||
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

export async function createPreviewDetector() {
  const runtime = await FilesetResolver.forVisionTasks(wasmRoot);
  return FaceLandmarker.createFromOptions(runtime, {
    baseOptions: { modelAssetPath: modelUrl },
    runningMode: "VIDEO",
    numFaces: 1,
  });
}

function closedContours(connections) {
  const neighbors = new Map();
  for (const { start, end } of connections) {
    neighbors.set(start, [...(neighbors.get(start) || []), end]);
    neighbors.set(end, [...(neighbors.get(end) || []), start]);
  }
  const remaining = new Set(neighbors.keys());
  const contours = [];
  while (remaining.size) {
    const first = remaining.values().next().value;
    const contour = [first];
    remaining.delete(first);
    let current = first;
    for (;;) {
      const next = neighbors.get(current).find((point) => remaining.has(point));
      if (next === undefined) break;
      contour.push(next);
      remaining.delete(next);
      current = next;
    }
    if (contour.length >= 3 && neighbors.get(current).includes(first)) contours.push(contour);
  }
  return contours;
}

const lipContours = closedContours(FaceLandmarker.FACE_LANDMARKS_LIPS);
const faceContours = [
  ...closedContours(FaceLandmarker.FACE_LANDMARKS_FACE_OVAL),
  ...closedContours(FaceLandmarker.FACE_LANDMARKS_LEFT_EYE),
  ...closedContours(FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE),
  ...lipContours,
];

function fillContours(context, landmarks, contours, color, opacity, blend) {
  if (!color) return;
  const { width, height } = context.canvas;
  context.save();
  context.globalAlpha = opacity;
  context.globalCompositeOperation = blend;
  context.fillStyle = color;
  context.beginPath();
  for (const contour of contours) {
    const [first, ...rest] = contour.map((index) => landmarks[index]);
    context.moveTo(first.x * width, first.y * height);
    for (const { x, y } of rest) context.lineTo(x * width, y * height);
    context.closePath();
  }
  context.fill("evenodd");
  context.restore();
}

export function drawPreview(context, video, landmarks, { lip, foundation }) {
  const { width, height } = context.canvas;
  context.drawImage(video, 0, 0, width, height);
  if (!landmarks?.length) return;
  fillContours(context, landmarks, faceContours, foundation, 0.28, "soft-light");
  fillContours(context, landmarks, lipContours, lip, 0.57, "multiply");
}
