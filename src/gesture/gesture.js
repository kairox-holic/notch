import { FilesetResolver, HandLandmarker } from '/vendor/vision_bundle.mjs';

const video = document.getElementById('cam');
const bridge = window.gestureBridge;
const status = (state, message) => { try { bridge.status({ state, message: message || '' }); } catch { /* ignore */ } };

let landmarker = null;
let stream = null;
let running = false;
let lastVideoTime = -1;
let lastSend = 0;

// smoothed pointer + pinch state with hysteresis
let sx = 0.5, sy = 0.5, hasSmooth = false;
let pinched = false;
let lostAt = 0;
let lastHandAt = 0;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function initLandmarker() {
  return FilesetResolver.forVisionTasks('/vendor/wasm').then((vision) => {
    const options = (delegate) => ({
      baseOptions: { modelAssetPath: '/vendor/hand_landmarker.task', delegate },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.5
    });
    return HandLandmarker.createFromOptions(vision, options('GPU'))
      .catch(() => HandLandmarker.createFromOptions(vision, options('CPU')));
  });
}

async function start() {
  status('loading', 'Loading hand tracker…');
  try {
    landmarker = await initLandmarker();
  } catch (err) {
    status('error', 'Could not load the hand tracker. Check that the vendor files are present.');
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      audio: false
    });
    video.srcObject = stream;
    await video.play();
  } catch (err) {
    status('error', err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')
      ? 'Camera access is blocked. Allow it in Windows Settings > Privacy & security > Camera.'
      : 'Camera unavailable. Close other apps that use the camera and try again.');
    return;
  }
  running = true;
  status('ready', 'Show your hand to the camera.');
  requestAnimationFrame(loop);
}

function loop() {
  if (!running) return;
  requestAnimationFrame(loop);
  if (!landmarker || video.readyState < 2) return;
  const now = performance.now();
  if (now - lastSend < 30) return;
  lastSend = now;
  if (video.currentTime === lastVideoTime) {
    if (lastHandAt && now - lastHandAt > 500) {
      lastHandAt = 0;
      bridge.frame({ hand: false, landmarks: [], pinch: false });
    }
    return;
  }
  lastVideoTime = video.currentTime;

  let results;
  try {
    results = landmarker.detectForVideo(video, now);
  } catch {
    return;
  }
  const lm = results && results.landmarks && results.landmarks[0];
  if (!lm || lm.length < 21) {
    if (lastHandAt && now - lastHandAt > 300) {
      lastHandAt = 0;
      if (pinched) pinched = false;
      bridge.frame({ hand: false, landmarks: [], pinch: false });
    }
    return;
  }

  lastHandAt = now;
  const thumb = lm[4];
  const index = lm[8];
  const wrist = lm[0];
  const middleMcp = lm[9];
  const palm = Math.max(dist(wrist, middleMcp), 0.04);
  const ratio = dist(thumb, index) / palm;
  if (!pinched && ratio < 0.34) pinched = true;
  else if (pinched && ratio > 0.46) pinched = false;

  // Mirror the camera so moving right moves the cursor right.
  let tx = 1 - (pinched ? (thumb.x + index.x) / 2 : index.x);
  let ty = pinched ? (thumb.y + index.y) / 2 : index.y;

  if (!hasSmooth) { sx = tx; sy = ty; hasSmooth = true; }
  else { sx += (tx - sx) * 0.45; sy += (ty - sy) * 0.45; }

  bridge.frame({
    hand: true,
    pinch: pinched,
    x: sx,
    y: sy,
    landmarks: lm.map((p) => [Math.round((1 - p.x) * 1000) / 1000, Math.round(p.y * 1000) / 1000])
  });
}

window.addEventListener('beforeunload', () => {
  running = false;
  try { if (stream) stream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
});

start();
