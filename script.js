// Master State & Variables
let currentMode = "mode1"; // "mode1", "mode2", "mode3"
let mediaStream = null;
let isDetecting = false;
let ttsEnabled = true;

// Detection Models
let handDetector = null;
let faceModel = null;
let lastFingerCount = -1;
let lastGesture = "";

// Mode 3 Engine Instances
let threeScene = null;
let particleSystem = null;
let handEffects = null;
let faceEffects = null;
let wsManager = null;

// Photo Blur State (Mode 2)
let isPhotoBlurActive = false;
let photoBlurIntensity = 25; // px

// Custom Names - editabel oleh user (index 0 = Tinju/Fist, 1-5 = jumlah jari)
// Disimpan di localStorage agar tetap tersimpan setelah refresh
function loadCustomNames() {
  const saved = localStorage.getItem('customNames');
  return saved ? JSON.parse(saved) : [
    "Taufiq",   // 0 jari / Tinju (Fist)
    "Ikhsan",   // 1 jari
    "Muzaky",   // 2 jari
    "Panggil",  // 3 jari
    "Saya",     // 4 jari
    "Zaky"      // 5 jari
  ];
}

let customNames = loadCustomNames();

function saveCustomNames() {
  localStorage.setItem('customNames', JSON.stringify(customNames));
}

function updateNameFromInput(index, value) {
  customNames[index] = value.trim() || customNames[index];
  saveCustomNames();
}

function populateNameInputs() {
  customNames.forEach((name, i) => {
    const input = document.getElementById(`name-input-${i}`);
    if (input) input.value = name;
  });
}

// TTS Voice Synthesizer
function speak(text) {
  if (!ttsEnabled) return;
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }
}

// Check Finger Count for TTS Names (pakai customNames)
function checkForSpeech(fingerCount, gesture) {
  if (fingerCount !== lastFingerCount) {
    const name = customNames[fingerCount];
    if (name) speak(name);
    lastFingerCount = fingerCount;
  }
}

// Init Media Stream
async function initCamera() {
  if (mediaStream) return true;
  try {
    const constraints = { video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" } };
    mediaStream = await navigator.mediaDevices.getUserMedia(constraints);

    const v1 = document.getElementById("video-mode1");
    const v2 = document.getElementById("video-mode2");
    const v3 = document.getElementById("video-mode3");
    const v4 = document.getElementById("video-mode4");
    const v5 = document.getElementById("video-mode5");
    const v6 = document.getElementById("video-mode6");
    const v7 = document.getElementById("video-mode7");
    const v8 = document.getElementById("video-mode8");

    if (v1) v1.srcObject = mediaStream;
    if (v2) v2.srcObject = mediaStream;
    if (v3) v3.srcObject = mediaStream;
    if (v4) v4.srcObject = mediaStream;
    if (v5) v5.srcObject = mediaStream;
    if (v6) v6.srcObject = mediaStream;
    if (v7) v7.srcObject = mediaStream;
    if (v8) v8.srcObject = mediaStream;

    return true;
  } catch (err) {
    console.error("Camera access failed:", err);
    return false;
  }
}

// Load TensorFlow / MediaPipe Models
async function loadModels() {
  const loading = document.getElementById("loading-status");
  if (loading) loading.style.display = "block";
  try {
    if (window.blazeface) faceModel = await window.blazeface.load();
    if (window.handPoseDetection) {
      const model = window.handPoseDetection.SupportedModels.MediaPipeHands;
      handDetector = await window.handPoseDetection.createDetector(model, {
        runtime: 'mediapipe',
        modelType: 'full',
        maxHands: 4,
        solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/'
      });
    }
    if (loading) loading.style.display = "none";
    console.log("✅ MediaPipe & BlazeFace models loaded successfully!");
    return true;
  } catch (err) {
    if (loading) loading.style.display = "none";
    console.error("Failed loading models:", err);
    return false;
  }
}

// Count extended fingers from keypoints
function countFingers(k) {
  if (!k || k.length < 21) return 0;
  let c = 0;
  if (k[4].x > k[3].x) c++; // Thumb
  if (k[8].y < k[6].y) c++; // Index
  if (k[12].y < k[10].y) c++; // Middle
  if (k[16].y < k[14].y) c++; // Ring
  if (k[20].y < k[18].y) c++; // Pinky
  return c;
}

// Main Frame Detection Loop
async function processFrame() {
  if (!isDetecting) return;

  let activeVideo = document.getElementById("video-mode1");
  if (currentMode === "mode2") activeVideo = document.getElementById("video-mode2");
  if (currentMode === "mode3") activeVideo = document.getElementById("video-mode3");
  if (currentMode === "mode4") activeVideo = document.getElementById("video-mode4");
  if (currentMode === "mode5") activeVideo = document.getElementById("video-mode5");
  if (currentMode === "mode6") activeVideo = document.getElementById("video-mode6");
  if (currentMode === "mode7") activeVideo = document.getElementById("video-mode7");
  if (currentMode === "mode8") activeVideo = document.getElementById("video-mode8");

  let faces = [];
  let hands = [];

  if (activeVideo && activeVideo.readyState >= 2) {
    if (faceModel && (currentMode === "mode1" || currentMode === "mode2")) {
      try { faces = await faceModel.estimateFaces(activeVideo, false); } catch (e) { }
    }
    if (handDetector) {
      try { hands = await handDetector.estimateHands(activeVideo); } catch (e) { }
    }
  }

  // Handle Current Mode Rendering
  if (currentMode === "mode1") {
    renderMode1(faces, hands);
  } else if (currentMode === "mode2") {
    renderMode2(faces, hands);
  } else if (currentMode === "mode3") {
    renderMode3(faces, hands);
  } else if (currentMode === "mode4") {
    renderMode4(faces, hands);
  } else if (currentMode === "mode5") {
    renderMode5(faces, hands);
  } else if (currentMode === "mode6") {
    renderMode6(faces, hands);
  } else if (currentMode === "mode7") {
    renderMode7(faces, hands);
  } else if (currentMode === "mode8") {
    renderMode8(faces, hands, activeVideo);
  }

  requestAnimationFrame(processFrame);
}

// MODE 1: Render Overlay & Sidebar Stats
function renderMode1(faces, hands) {
  const overlay = document.getElementById("overlay-mode1");
  if (!overlay) return;
  const ctx = overlay.getContext("2d");

  const v = document.getElementById("video-mode1");
  if (v && v.videoWidth) {
    overlay.width = v.videoWidth;
    overlay.height = v.videoHeight;
  }

  ctx.clearRect(0, 0, overlay.width, overlay.height);

  // Draw Faces
  faces.forEach(f => {
    const s = f.topLeft, e = f.bottomRight;
    ctx.strokeStyle = '#00ff99';
    ctx.lineWidth = 3;
    ctx.strokeRect(s[0], s[1], e[0] - s[0], e[1] - s[1]);
  });

  let totalFingers = 0;
  let gestText = "-";

  // Draw Hands
  hands.forEach((h, i) => {
    const k = h.keypoints;
    ctx.fillStyle = '#ff0078';
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;

    k.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, 2 * Math.PI);
      ctx.fill();
    });

    // Draw Skeleton Lines
    const drawLine = (a, b) => {
      ctx.beginPath();
      ctx.moveTo(k[a].x, k[a].y);
      ctx.lineTo(k[b].x, k[b].y);
      ctx.stroke();
    };

    [0, 1, 2, 3, 0, 5, 6, 7, 5, 9, 10, 11, 9, 13, 14, 15, 13, 17, 18, 19, 0, 17].forEach((_, idx, arr) => {
      if (idx % 2 === 0 && arr[idx + 1] !== undefined) drawLine(arr[idx], arr[idx + 1]);
    });

    // Count fingers - cek tinju/kepalan (fist) dulu
    const isFist = k[8].y > k[6].y && k[12].y > k[10].y && k[16].y > k[14].y && k[20].y > k[18].y;
    let fCount = 0;
    if (!isFist) {
      if (k[8].y < k[6].y) fCount++;
      if (k[12].y < k[10].y) fCount++;
      if (k[16].y < k[14].y) fCount++;
      if (k[20].y < k[18].y) fCount++;
      if (k[4].x < k[3].x) fCount++;
    }
    // Tinju = 0 jari = slot 0 = "Taufiq" (default)

    totalFingers += fCount;
    if (i === 0) {
      gestText = customNames[fCount] || "-";
    }
  });

  // Update UI & TTS
  checkForSpeech(totalFingers, gestText);

  const elFaceCount = document.getElementById("res-face-count");
  const elFaceStatus = document.getElementById("res-face-status");
  const elHandCount = document.getElementById("res-hand-count");
  const elHandStatus = document.getElementById("res-hand-status");
  const elFingerCount = document.getElementById("res-finger-count");
  const elGesture = document.getElementById("res-gesture");

  if (elFaceCount) elFaceCount.textContent = faces.length;
  if (elFaceStatus) elFaceStatus.textContent = faces.length > 0 ? "Terdeteksi" : "Tidak terdeteksi";
  if (elHandCount) elHandCount.textContent = hands.length;
  if (elHandStatus) elHandStatus.textContent = hands.length > 0 ? "Terdeteksi" : "Tidak terdeteksi";
  if (elFingerCount) elFingerCount.textContent = totalFingers;
  if (elGesture) elGesture.textContent = gestText;
}

// MODE 2: Photo Blur Trend (Portrait Depth Bokeh)
// BLUR hanya aktif saat ✌️ 2 jari (telunjuk + jari tengah naik, lainnya turun)
function renderMode2(faces, hands) {
  const videoElem = document.getElementById("video-mode2");
  const blurCanvas = document.getElementById("overlay-mode2");
  if (!videoElem || !blurCanvas) return;

  const ctx = blurCanvas.getContext("2d");
  if (videoElem.videoWidth) {
    blurCanvas.width = videoElem.videoWidth;
    blurCanvas.height = videoElem.videoHeight;
  }

  ctx.clearRect(0, 0, blurCanvas.width, blurCanvas.height);

  // Deteksi ✌️ Peace / 2 jari: HANYA telunjuk & jari tengah naik, jari manis & kelingking turun
  let isPeaceGesture = false;
  let peaceHand = null;

  hands.forEach(h => {
    const k = h.keypoints;
    const indexUp = k[8].y < k[6].y;   // telunjuk naik
    const middleUp = k[12].y < k[10].y;  // jari tengah naik
    const ringDown = k[16].y > k[14].y;  // jari manis turun
    const pinkyDown = k[20].y > k[18].y;  // kelingking turun

    if (indexUp && middleUp && ringDown && pinkyDown) {
      isPeaceGesture = true;
      peaceHand = k;
    }
  });

  const isBlurActive = isPeaceGesture || isPhotoBlurActive;

  // Terapkan blur HANYA kalau gesture ✌️ 2 jari terdeteksi
  if (isBlurActive) {
    videoElem.classList.add("blurred");

    // Overlay titik neon di atas tangan yang gesture ✌️
    if (peaceHand) {
      const k = peaceHand;
      ctx.save();

      // Halo besar di ujung 2 jari (tips)
      [[8, "#00f0ff"], [12, "#ff0090"]].forEach(([idx, color]) => {
        const grad = ctx.createRadialGradient(k[idx].x, k[idx].y, 0, k[idx].x, k[idx].y, 40);
        grad.addColorStop(0, color.replace(")", ", 0.7)").replace("rgb(", "rgba(") || color + "bb");
        grad.addColorStop(1, "transparent");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(k[idx].x, k[idx].y, 40, 0, Math.PI * 2);
        ctx.fill();
      });

      // Titik landmark tangan
      ctx.fillStyle = "rgba(0, 255, 153, 0.5)";
      ctx.shadowColor = "#00ff99";
      ctx.shadowBlur = 18;
      k.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      // Label HUD
      ctx.shadowBlur = 0;
      ctx.font = "bold 18px Outfit, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("✌️ Photo Blur ON", 16, 32);

      ctx.restore();
    }
  } else {
    videoElem.classList.remove("blurred");

    // Tampilkan hint kalau ada tangan tapi bukan 2 jari
    if (hands.length > 0) {
      ctx.font = "bold 16px Outfit, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillText("✌️ Tunjuk 2 jari untuk blur", 16, 32);
    }
  }

  // --- Update Sidebar Results (Header Kanan Mode 2) ---
  const elBlurStatus = document.getElementById("res-mode2-blur-status");
  const elGesture = document.getElementById("res-mode2-gesture");
  const elFaceCount = document.getElementById("res-mode2-face-count");
  const elHandCount = document.getElementById("res-mode2-hand-count");

  if (elBlurStatus) {
    elBlurStatus.textContent = isBlurActive ? "✨ AKTIF (Bokeh)" : "Off (Butuh ✌️ 2 Jari)";
    elBlurStatus.style.color = isBlurActive ? "var(--neon-green)" : "var(--neon-cyan)";
  }
  if (elGesture) {
    elGesture.textContent = isPeaceGesture ? "✌️ 2 Jari (Peace)" : (hands.length > 0 ? "Tangan Terdeteksi" : "-");
  }
  if (elFaceCount) elFaceCount.textContent = faces.length;
  if (elHandCount) elHandCount.textContent = hands.length;

  // Sync Mode 2 Audio Playback with Blur status
  syncMode2AudioWithBlur(isBlurActive);
}

// --- MODE 2 MP3 AUDIO & SYNTH ENGINE ---
let mode2AudioElement = new Audio("photo_blur.mp3");
let isMode2AudioPlaying = false;
let isAutoSyncAudioEnabled = true;
let mode2SynthAudioCtx = null;
let mode2SynthOsc = null;
let mode2SynthGain = null;
let isUsingCustomMP3 = true;
let prevBlurActiveState = false;

mode2AudioElement.loop = true;
mode2AudioElement.volume = 0.8;

mode2AudioElement.onplay = () => {
  isMode2AudioPlaying = true;
  updateMode2AudioUI();
};
mode2AudioElement.onpause = () => {
  try {
    mode2AudioElement.currentTime = 0;
  } catch (e) { }
  isMode2AudioPlaying = false;
  updateMode2AudioUI();
};

function playSynthFallback() {
  try {
    if (!mode2SynthAudioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) mode2SynthAudioCtx = new AudioCtx();
    }
    if (!mode2SynthAudioCtx) return;
    if (mode2SynthAudioCtx.state === 'suspended') {
      mode2SynthAudioCtx.resume();
    }
    if (!mode2SynthOsc) {
      mode2SynthOsc = mode2SynthAudioCtx.createOscillator();
      mode2SynthGain = mode2SynthAudioCtx.createGain();
      mode2SynthOsc.type = 'triangle';
      mode2SynthOsc.frequency.setValueAtTime(329.63, mode2SynthAudioCtx.currentTime); // E4 note
      mode2SynthGain.gain.setValueAtTime(0.12, mode2SynthAudioCtx.currentTime);
      mode2SynthOsc.connect(mode2SynthGain);
      mode2SynthGain.connect(mode2SynthAudioCtx.destination);
      mode2SynthOsc.start();
    } else if (mode2SynthGain) {
      mode2SynthGain.gain.setValueAtTime(0.12, mode2SynthAudioCtx.currentTime);
    }
    isMode2AudioPlaying = true;
    updateMode2AudioUI();
  } catch (err) {
    console.log("Synth audio error:", err);
  }
}

function stopSynthFallback() {
  if (mode2SynthGain && mode2SynthAudioCtx) {
    try {
      mode2SynthGain.gain.setValueAtTime(0, mode2SynthAudioCtx.currentTime);
    } catch (e) { }
  }
  isMode2AudioPlaying = false;
  updateMode2AudioUI();
}

function toggleMode2Audio() {
  if (isUsingCustomMP3 && mode2AudioElement.src) {
    if (mode2AudioElement.paused) {
      mode2AudioElement.currentTime = 0;
      mode2AudioElement.play().catch(e => console.log("Audio play error:", e));
    } else {
      mode2AudioElement.pause();
      mode2AudioElement.currentTime = 0;
    }
  } else {
    if (isMode2AudioPlaying) {
      if (mode2AudioElement.src) {
        mode2AudioElement.pause();
        mode2AudioElement.currentTime = 0;
      }
      stopSynthFallback();
    } else {
      if (mode2AudioElement.src) {
        mode2AudioElement.currentTime = 0;
        mode2AudioElement.play().catch(() => playSynthFallback());
      } else {
        playSynthFallback();
      }
    }
  }
}

function handleMode2AudioUpload(e) {
  const file = e.target.files[0];
  if (file) {
    stopSynthFallback();
    const url = URL.createObjectURL(file);
    mode2AudioElement.src = url;
    isUsingCustomMP3 = true;

    const titleEl = document.getElementById("mode2-audio-title");
    if (titleEl) titleEl.textContent = file.name;

    mode2AudioElement.currentTime = 0;
    mode2AudioElement.play().catch(err => console.log("Audio upload autoplay error:", err));
  }
}

function updateMode2AudioVolume(val) {
  const vol = parseFloat(val) / 100;
  mode2AudioElement.volume = vol;
  if (mode2SynthGain && mode2SynthAudioCtx) {
    try {
      mode2SynthGain.gain.setValueAtTime(vol * 0.12, mode2SynthAudioCtx.currentTime);
    } catch (e) { }
  }
  const valEl = document.getElementById("mode2-volume-val");
  if (valEl) valEl.textContent = Math.round(vol * 100) + "%";
}

function toggleAutoSyncAudio(enabled) {
  isAutoSyncAudioEnabled = enabled;
}

function updateMode2AudioUI() {
  const btn = document.getElementById("btn-toggle-mode2-audio");
  if (btn) {
    btn.textContent = isMode2AudioPlaying ? "⏸️ Mute Audio MP3" : "🎵 Play Musik MP3";
    btn.style.color = "#ffffff";
    btn.style.fontWeight = "700";
    btn.style.textShadow = "0 1px 4px rgba(0,0,0,0.5)";
    btn.style.background = isMode2AudioPlaying
      ? "linear-gradient(135deg, #ff0055, #ff0090)"
      : "linear-gradient(135deg, var(--neon-cyan), var(--neon-blue))";
  }
}

function syncMode2AudioWithBlur(isBlurActive) {
  if (isBlurActive === prevBlurActiveState) return;
  prevBlurActiveState = isBlurActive;

  if (!isAutoSyncAudioEnabled) return;

  if (isBlurActive) {
    if (!isMode2AudioPlaying) {
      if (isUsingCustomMP3 && mode2AudioElement.src) {
        mode2AudioElement.currentTime = 0;
        mode2AudioElement.play().catch(() => { });
      } else {
        playSynthFallback();
      }
    }
  }
  // Catatan: Tidak ada auto-pause saat isBlurActive false, agar musik Mode 2 tidak mati saat pengguna bergerak/gestur berubah!
}


// --- MODE 4 MP3 AUDIO ENGINE (Hand_Tracking.mp3) ---
let mode4AudioElement = new Audio("Hand_Tracking.mp3");
let isMode4AudioPlaying = false;
let isAutoSyncMode4AudioEnabled = true;
let prevMode4HandDetectedState = false;

mode4AudioElement.loop = true;
mode4AudioElement.volume = 0.8;

mode4AudioElement.onplay = () => {
  isMode4AudioPlaying = true;
  updateMode4AudioUI();
};
mode4AudioElement.onpause = () => {
  try {
    mode4AudioElement.currentTime = 0;
  } catch (e) { }
  isMode4AudioPlaying = false;
  updateMode4AudioUI();
};

function toggleMode4Audio() {
  if (mode4AudioElement.paused) {
    mode4AudioElement.currentTime = 0;
    mode4AudioElement.play().catch(e => console.log("Mode 4 Audio play error:", e));
  } else {
    mode4AudioElement.pause();
    mode4AudioElement.currentTime = 0;
  }
}

function updateMode4AudioVolume(val) {
  const vol = parseFloat(val) / 100;
  mode4AudioElement.volume = vol;
  const valEl = document.getElementById("mode4-volume-val");
  if (valEl) valEl.textContent = Math.round(vol * 100) + "%";
}

function toggleAutoSyncMode4Audio(enabled) {
  isAutoSyncMode4AudioEnabled = enabled;
}

function updateMode4AudioUI() {
  const btn = document.getElementById("btn-toggle-mode4-audio");
  if (btn) {
    btn.textContent = isMode4AudioPlaying ? "⏸️ Mute Audio MP3" : "🎵 Play Musik MP3";
    btn.style.color = "#ffffff";
    btn.style.fontWeight = "700";
    btn.style.textShadow = "0 1px 4px rgba(0,0,0,0.5)";
    btn.style.background = isMode4AudioPlaying
      ? "linear-gradient(135deg, #ff0055, #ff0090)"
      : "linear-gradient(135deg, #a855f7, #6366f1)";
  }
}

function syncMode4AudioWithHands(isHandDetected) {
  if (isHandDetected === prevMode4HandDetectedState) return;
  prevMode4HandDetectedState = isHandDetected;

  if (!isAutoSyncMode4AudioEnabled) return;

  if (isHandDetected) {
    if (!isMode4AudioPlaying) {
      mode4AudioElement.currentTime = 0;
      mode4AudioElement.play().catch(() => { });
    }
  } else {
    if (isMode4AudioPlaying) {
      mode4AudioElement.pause();
      mode4AudioElement.currentTime = 0;
    }
  }
}


// =====================================================
// MODE 3: NovaSpark 3D Engine  Professional Particle Interaction
// =====================================================

const M3_SHAPES = [
  { id: "HEART", name: "REALISTIC LOVE 3D", emoji: "💖" },
  { id: "STAR_FORGE", name: "STAR FORGE 3D", emoji: "⚡" },
  { id: "EARTH_SOLAR", name: "BUMI TATA SURYA", emoji: "🌍" },
  { id: "MZKYZAK_NAME", name: "PARTIKEL MZKYZAK", emoji: "✨" },
  { id: "GALAXY", name: "GALAXY", emoji: "🌌" },
  { id: "NEBULA", name: "NEBULA", emoji: "🌠" },
  { id: "SATURN", name: "SATURN", emoji: "🪐" },
  { id: "LOTUS", name: "LOTUS", emoji: "🪷" },
  { id: "JELLYFISH", name: "JELLYFISH", emoji: "🪼" },
  { id: "TORUS", name: "TORUS", emoji: "🍩" },
  { id: "TORNADO", name: "TORNADO", emoji: "🌪️" },
  { id: "DOUBLEHELIX", name: "DOUBLE HELIX", emoji: "🧬" },
  { id: "CUBE", name: "CUBE", emoji: "🧊" },
  { id: "BUTTERFLY", name: "BUTTERFLY", emoji: "🦋" },
  { id: "PEACHBLOSSOM", name: "PEACH BLOSSOM", emoji: "🌸" },
  { id: "MZKYZAK_STAR", name: "MZKYZAK STAR", emoji: "⭐" },
];

let m3_shapeIdx = 0;
let m3_inited = false;
let m3_lastSlapTime = 0;
let m3_prevPalmX = null;
let m3_prevPalmPos = null;
let m3_prevFingerPos = null;
let m3_prevRollAngle = null;
let m3_handScale = 1.0;

function m3_initFilterBar() {
  const bar = document.getElementById("filter-bar-mode3");
  if (!bar || bar.childElementCount > 0) return;
  M3_SHAPES.forEach((s, i) => {
    const chip = document.createElement("button");
    chip.className = "filter-chip" + (i === 0 ? " active-chip" : "");
    chip.dataset.shape = s.id;
    chip.textContent = s.emoji + " " + s.name;
    chip.onclick = () => m3_setShape(i);
    bar.appendChild(chip);
  });
}

function m3_setShape(idx) {
  m3_shapeIdx = (idx + M3_SHAPES.length) % M3_SHAPES.length;
  const s = M3_SHAPES[m3_shapeIdx];
  if (particleSystem) particleSystem.setShape(s.id);
  document.querySelectorAll("#filter-bar-mode3 .filter-chip").forEach((c, i) => {
    c.classList.toggle("active-chip", i === m3_shapeIdx);
  });
  const activeChip = document.querySelector("#filter-bar-mode3 .filter-chip.active-chip");
  if (activeChip) activeChip.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  const label = document.getElementById("mode3-shape-name");
  if (label) label.textContent = s.emoji + " " + s.name;
  const sidebarShape = document.getElementById("res-mode3-shape");
  if (sidebarShape) sidebarShape.textContent = s.emoji + " " + s.name;
}

function renderMode3(faces, hands) {
  const canvas = document.getElementById("particle-canvas-mode3");
  if (!canvas) return;

  const wrapper = canvas.parentElement;
  const W = wrapper ? wrapper.clientWidth : window.innerWidth;
  const H = wrapper ? wrapper.clientHeight : window.innerHeight;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const ctx = canvas.getContext("2d");

  // Fill cosmic gradient background
  const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * 0.7);
  bgGrad.addColorStop(0, "#080c1d");
  bgGrad.addColorStop(0.6, "#04060f");
  bgGrad.addColorStop(1, "#020308");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  if (!m3_inited) {
    m3_initFilterBar();
    m3_inited = true;
  }

  if (!particleSystem) {
    particleSystem = new ParticleSystem(null, 1800);
    particleSystem.setShape(M3_SHAPES[m3_shapeIdx].id);
  }

  // Handle Hand Interaction & Gesture Detection
  let detectedGesture = "-";
  let addRotX = 0, addRotY = 0, addRotZ = 0;
  let targetScale = 1.0;
  let isBurst = false;

  if (hands.length > 0) {
    const v3 = document.getElementById("video-mode3");
    const vw = (v3 && v3.videoWidth) ? v3.videoWidth : 640;
    const vh = (v3 && v3.videoHeight) ? v3.videoHeight : 480;
    const scaleX = W / vw;
    const scaleY = H / vh;

    // TANGAN 1 (hands[0]) is the MASTER REFERENCE for rotation & gesture control
    const k0 = hands[0].keypoints;
    const pts0 = k0.map(p => ({
      x: W - p.x * scaleX,
      y: p.y * scaleY
    }));

    // Tangan 1 Palm Center for continuous 3D view rotation control
    const palmX0 = (pts0[0].x + pts0[9].x) / 2;
    const palmY0 = (pts0[0].y + pts0[9].y) / 2;

    if (m3_prevPalmPos !== null) {
      const dxPalm = palmX0 - m3_prevPalmPos.x;
      const dyPalm = palmY0 - m3_prevPalmPos.y;
      addRotY += dxPalm * 0.006;
      addRotX += -dyPalm * 0.006;
    }
    m3_prevPalmPos = { x: palmX0, y: palmY0 };

    // Hand bounding size & depth (distance between wrist 0 and middle tip 12)
    const dx = pts0[12].x - pts0[0].x;
    const dy = pts0[12].y - pts0[0].y;
    const handSpan = Math.sqrt(dx * dx + dy * dy);

    // Forward-only expansion: minimum 1.0 (never shrinks when hand moves backward)
    const rawSpanRatio = (handSpan - 140) / 120;
    const forwardScale = Math.max(0, Math.min(1.2, rawSpanRatio));
    const depthScale = 1.0 + forwardScale; // Smooth 1.0 -> 2.2 scale

    // Check Finger Extensions for Tangan 1
    const indexUp = k0[8].y < k0[6].y;
    const middleUp = k0[12].y < k0[10].y;
    const ringUp = k0[16].y < k0[14].y;
    const pinkyUp = k0[20].y < k0[18].y;
    const isFiveFingers = indexUp && middleUp && ringUp && pinkyUp;
    const isTwoFingers = indexUp && middleUp && !ringUp && !pinkyUp;
    const isIndexOnly = indexUp && !middleUp && !ringUp && !pinkyUp;

    // Palm position for horizontal slap/swipe detection (Next Shape)
    const now = Date.now();
    if (m3_prevPalmX !== null) {
      const palmSpeed = Math.abs(pts0[9].x - m3_prevPalmX);
      if (isFiveFingers && palmSpeed > 35 && (now - m3_lastSlapTime > 600)) {
        m3_lastSlapTime = now;
        m3_setShape((m3_shapeIdx + 1) % M3_SHAPES.length);
        detectedGesture = " Kibasan Tangan 1 (Next Shape)";
      }
    }
    m3_prevPalmX = pts0[9].x;

    if (detectedGesture === "-") {
      // Dynamic Supernova Burst when 5 fingers open OR moving hand forward smoothly!
      if (isFiveFingers) {
        isBurst = true;
        addRotY += 0.02;
        addRotX += 0.01;
        targetScale = 1.35 * depthScale;
        detectedGesture = "💥 5 Jari Open (Cosmic Supernova)";
      } else if (forwardScale > 0.35) {
        isBurst = true;
        addRotY += 0.018;
        addRotX += 0.008;
        targetScale = 1.25 * depthScale;
        detectedGesture = "🚀 Tangan 1 Maju (Forward Motion)";
      } else if (isTwoFingers) {
        // Plane Roll (Z-axis rotation)
        const angle = Math.atan2(pts0[8].y - pts0[12].y, pts0[8].x - pts0[12].x);
        if (m3_prevRollAngle !== null) {
          let delta = angle - m3_prevRollAngle;
          if (delta > Math.PI) delta -= Math.PI * 2;
          if (delta < -Math.PI) delta += Math.PI * 2;
          addRotZ = -delta * 1.8;
        }
        m3_prevRollAngle = angle;
        targetScale = 1.1;
        detectedGesture = "✌️ 2 Jari (Plane Roll Z)";
      } else if (isIndexOnly) {
        // Fine Precision View Rotation (Index Tip)
        if (m3_prevFingerPos !== null) {
          const fx = pts0[8].x - m3_prevFingerPos.x;
          const fy = pts0[8].y - m3_prevFingerPos.y;
          addRotY += fx * 0.008;
          addRotX += -fy * 0.008;
        }
        m3_prevFingerPos = { x: pts0[8].x, y: pts0[8].y };
        targetScale = 1.15;
        detectedGesture = " 1 Jari (Precision Rotation)";
      } else {
        targetScale = depthScale;
        detectedGesture = ` Tangan 1 Ref (${hands.length} Total Hand${hands.length > 1 ? 's' : ''})`;
      }
    }

    // Reset tracking memory if gesture switched
    if (!isIndexOnly) m3_prevFingerPos = null;
    if (!isTwoFingers) m3_prevRollAngle = null;

    // Draw Hand Tracking Overlay for ALL DETECTED HANDS (Tangan 1 as primary gold/cyan reference)
    const skeletonPairs = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]
    ];

    hands.forEach((h, hIdx) => {
      const ptsH = h.keypoints.map(p => ({
        x: W - p.x * scaleX,
        y: p.y * scaleY
      }));

      ctx.save();
      const isHand1 = (hIdx === 0);
      ctx.strokeStyle = isHand1 ? "rgba(0, 240, 255, 0.6)" : "rgba(255, 0, 120, 0.4)";
      ctx.lineWidth = isHand1 ? 3 : 2;
      ctx.shadowColor = isHand1 ? "#00f0ff" : "#ff0078";
      ctx.shadowBlur = isHand1 ? 10 : 5;

      skeletonPairs.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(ptsH[a].x, ptsH[a].y);
        ctx.lineTo(ptsH[b].x, ptsH[b].y);
        ctx.stroke();
      });

      // Glowing fingertips
      [4, 8, 12, 16, 20].forEach(idx => {
        ctx.beginPath();
        ctx.arc(ptsH[idx].x, ptsH[idx].y, isHand1 ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = isHand1 ? (idx === 8 ? "#ff0090" : "#00ff99") : "#ffb700";
        ctx.fill();
      });

      // Label for Hand 1 Reference anchor
      if (isHand1) {
        ctx.font = "bold 13px Outfit, sans-serif";
        ctx.fillStyle = "#00f0ff";
        ctx.shadowColor = "#000000";
        ctx.shadowBlur = 4;
        ctx.fillText(" TANGAN 1 (REF ROTASI)", ptsH[0].x - 40, ptsH[0].y + 25);
      }
      ctx.restore();
    });

  } else {
    // No hand detected: Smooth auto rotation & reset tracking states
    addRotY = 0.008;
    targetScale = 1.0;
    m3_prevPalmX = null;
    m3_prevPalmPos = null;
    m3_prevFingerPos = null;
    m3_prevRollAngle = null;
    detectedGesture = "-";
  }

  // Smooth lerp scale (ultra fluid motion)
  m3_handScale += (targetScale - m3_handScale) * 0.07;

  // Update & Draw Particle System with isBurst flag
  particleSystem.update(isBurst);
  particleSystem.draw(ctx, W / 2, H / 2, m3_handScale, addRotX, addRotY, addRotZ, isBurst);

  // Render Special Star Badge for MZKYZAK_STAR shape
  if (M3_SHAPES[m3_shapeIdx].id === "MZKYZAK_STAR") {
    ctx.save();
    ctx.font = "900 18px Outfit, sans-serif";
    ctx.fillStyle = "#00f0ff";
    ctx.textAlign = "center";
    ctx.shadowColor = "#00ff99";
    ctx.shadowBlur = 20;
    ctx.fillText("⭐ MZKYZAK BINTANG KECIL 3D ⭐", W / 2, 45);
    ctx.restore();
  }

  // Floating Live Webcam Overlay (in bottom-left preview box)
  const v3 = document.getElementById("video-mode3");
  const overlay3 = document.getElementById("overlay-mode3");
  if (v3 && overlay3 && v3.readyState >= 2) {
    const oCtx = overlay3.getContext("2d");
    if (overlay3.width !== v3.videoWidth || overlay3.height !== v3.videoHeight) {
      overlay3.width = v3.videoWidth;
      overlay3.height = v3.videoHeight;
    }
    oCtx.save();
    oCtx.translate(overlay3.width, 0);
    oCtx.scale(-1, 1);
    oCtx.drawImage(v3, 0, 0, overlay3.width, overlay3.height);
    oCtx.restore();

    // Draw hands on webcam preview box
    hands.forEach(h => {
      const k = h.keypoints;
      oCtx.save();
      oCtx.fillStyle = "#ff0078";
      oCtx.strokeStyle = "#00e5ff";
      oCtx.lineWidth = 2;
      k.forEach(p => {
        const mx = overlay3.width - p.x;
        oCtx.beginPath();
        oCtx.arc(mx, p.y, 4, 0, Math.PI * 2);
        oCtx.fill();
      });
      oCtx.restore();
    });
  }

  // Update Sidebar Results (Header Kanan Mode 3)
  const elShape = document.getElementById("res-mode3-shape");
  const elGesture = document.getElementById("res-mode3-gesture");
  const elHandCount = document.getElementById("res-mode3-hand-count");
  const elFps = document.getElementById("res-mode3-fps");

  const currentS = M3_SHAPES[m3_shapeIdx];
  if (elShape) elShape.textContent = currentS.emoji + " " + currentS.name;
  if (elGesture) elGesture.textContent = detectedGesture;
  if (elHandCount) elHandCount.textContent = hands.length;
  if (elFps) {
    elFps.textContent = hands.length > 0 ? `Active (${hands.length} Tangan)` : "Active (60 FPS)";
    elFps.style.color = hands.length > 0 ? "var(--neon-green)" : "var(--neon-cyan)";
  }
}

// =====================================================
// MODE 4: RetroLens  Hand Portal Filter (python-handtrack)
// =====================================================

let rl_filterIdx = 0;
let rl_paused = false;
let rl_lastPinchTime = 0;
let rl_hudToastMsg = "";
let rl_hudToastExpiry = 0;
let rl_inited = false;

// ---- AF Focus rings (DOM elements) ----
let rl_focusRings = [];

function rl_showToast(msg) {
  rl_hudToastMsg = msg;
  rl_hudToastExpiry = Date.now() + 1600;
}

// Filter bank matching python-handtrack main.py & Retrolens
const RETROLENS_FILTERS = [
  { id: "dual-tone", name: "DUAL-TONE", emoji: "🎨", fn: applyDualTone },
  { id: "mono", name: "MONO", emoji: "⚫", fn: applyMono },
  { id: "pixelate", name: "PIXELATE", emoji: "🟦", fn: applyPixelate },
  { id: "invert", name: "INVERT", emoji: "", fn: applyInvert },
  { id: "sepia", name: "SEPIA", emoji: "📜", fn: applySepia },
  { id: "blur", name: "BLUR", emoji: "🌫️", fn: applyBlur },
  { id: "thermal", name: "THERMAL", emoji: "🌡️", fn: applyThermal },
  { id: "sketch", name: "SKETCH", emoji: "", fn: applySketch },
  { id: "glitch", name: "GLITCH", emoji: "⚡", fn: applyGlitch },
  { id: "neon", name: "NEON", emoji: "", fn: applyNeon },
  { id: "rainbow", name: "RAINBOW", emoji: "🌈", fn: applyRainbowWave },
];

function rl_initFilterBar() {
  const bar = document.getElementById("filter-bar-mode4");
  if (!bar || bar.childElementCount > 0) return;
  RETROLENS_FILTERS.forEach((f, i) => {
    const chip = document.createElement("button");
    chip.className = "filter-chip" + (i === 0 ? " active-chip" : "");
    chip.dataset.idx = i;
    chip.textContent = f.emoji + " " + f.name;
    chip.onclick = () => rl_setFilter(i);
    bar.appendChild(chip);
  });
}

function rl_setFilter(idx) {
  rl_filterIdx = (idx + RETROLENS_FILTERS.length) % RETROLENS_FILTERS.length;
  document.querySelectorAll(".filter-chip").forEach((c, i) => {
    c.classList.toggle("active-chip", i === rl_filterIdx);
  });
  const activeChip = document.querySelector(".filter-chip.active-chip");
  if (activeChip) activeChip.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  const label = document.getElementById("retrolens-filter-name");
  if (label) label.textContent = RETROLENS_FILTERS[rl_filterIdx].emoji + " " + RETROLENS_FILTERS[rl_filterIdx].name;
}

// ---- Pure-CSS focus ring (AF bracket) management ----
function rl_updateFocusRings(handCenters) {
  const container = document.getElementById("focus-ring-container");
  if (!container) return;
  while (rl_focusRings.length > handCenters.length) {
    const old = rl_focusRings.pop();
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }
  const ringColors = ["#00f0ff", "#ff0090"];
  handCenters.forEach((center, i) => {
    if (!rl_focusRings[i]) {
      const ring = document.createElement("div");
      ring.className = "focus-ring";
      ring.innerHTML = `
        <div class="focus-ring-outer" style="width:80px;height:80px;top:-40px;left:-40px;border-color:${ringColors[i % 2]}"></div>
        <div class="af-bracket af-tl" style="top:-28px;left:-28px;"></div>
        <div class="af-bracket af-tr" style="top:-28px;left:12px;"></div>
        <div class="af-bracket af-bl" style="top:12px;left:-28px;"></div>
        <div class="af-bracket af-br" style="top:12px;left:12px;"></div>
      `;
      container.appendChild(ring);
      rl_focusRings[i] = ring;
    }
    const mirroredX = window.innerWidth - center.x;
    rl_focusRings[i].style.left = mirroredX + "px";
    rl_focusRings[i].style.top = center.y + "px";
  });
}

// ---- Offscreen portal poly renderer (ROI Bounding Box 60 FPS Optimized) ----
let rl_offscreenCanvas = document.createElement("canvas");
let rl_offscreenCtx = rl_offscreenCanvas.getContext("2d");

function rl_renderPortalPoly(ctx, sourceBufferCanvas, polyPts, filterFn, filterName) {
  if (!polyPts || polyPts.length < 3 || !filterFn) return;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;

  // 1. Calculate Bounding Box ROI of portal polygon for 60 FPS optimization
  let minX = cw, minY = ch, maxX = 0, maxY = 0;
  for (let i = 0; i < polyPts.length; i++) {
    const px = polyPts[i].x, py = polyPts[i].y;
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  }

  const pad = 12;
  const bx = Math.max(0, Math.floor(minX - pad));
  const by = Math.max(0, Math.floor(minY - pad));
  const bw = Math.min(cw - bx, Math.ceil(maxX - minX + pad * 2));
  const bh = Math.min(ch - by, Math.ceil(maxY - minY + pad * 2));

  if (bw <= 5 || bh <= 5) return;

  // 2. Prepare offscreen canvas sized ONLY to ROI (15x-20x fewer pixels -> 60 FPS!)
  if (rl_offscreenCanvas.width !== bw || rl_offscreenCanvas.height !== bh) {
    rl_offscreenCanvas.width = bw;
    rl_offscreenCanvas.height = bh;
  }
  rl_offscreenCtx.drawImage(sourceBufferCanvas, bx, by, bw, bh, 0, 0, bw, bh);

  // Apply filter to ROI canvas ONLY
  filterFn(rl_offscreenCtx, bw, bh);

  // 3. Clip main canvas to polyPts and draw filtered ROI back at (bx, by)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(polyPts[0].x, polyPts[0].y);
  for (let i = 1; i < polyPts.length; i++) {
    ctx.lineTo(polyPts[i].x, polyPts[i].y);
  }
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(rl_offscreenCanvas, bx, by);
  ctx.restore();

  // 4. Draw glowing white polyline boundary
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(polyPts[0].x, polyPts[0].y);
  for (let i = 1; i < polyPts.length; i++) {
    ctx.lineTo(polyPts[i].x, polyPts[i].y);
  }
  ctx.closePath();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.shadowColor = "#00f0ff";
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();

  // 5. Glowing edge particles along 4 boundary lines
  ctx.save();
  for (let i = 0; i < polyPts.length; i++) {
    const pt1 = polyPts[i];
    const pt2 = polyPts[(i + 1) % polyPts.length];
    for (let p = 0; p < 4; p++) {
      const alpha = Math.random();
      const px = pt1.x * alpha + pt2.x * (1 - alpha) + (Math.random() * 16 - 8);
      const py = pt1.y * alpha + pt2.y * (1 - alpha) + (Math.random() * 16 - 8);
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#ffff00";
      ctx.shadowColor = "#00ffff";
      ctx.shadowBlur = 6;
      ctx.fill();
    }
  }
  ctx.restore();

  // 6. Draw Portal Label text above top point
  ctx.save();
  ctx.font = "bold 15px Outfit, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#00ffff";
  ctx.shadowBlur = 10;
  ctx.fillText(`PORTAL: ${filterName || ''}`, Math.max(10, minX), Math.max(25, minY - 10));
  ctx.restore();
}

// ---- Optimized Hardware-Accelerated Canvas Filter Functions (60 FPS GPU) ----
let rl_pixelateTmpCanvas = document.createElement("canvas");
let rl_pixelateTmpCtx = rl_pixelateTmpCanvas.getContext("2d");

function applyMono(ctx, w, h) {
  ctx.filter = "grayscale(100%)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applyDualTone(ctx, w, h) {
  ctx.filter = "contrast(180%) sepia(100%) hue-rotate(280deg)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applySepia(ctx, w, h) {
  ctx.filter = "sepia(100%)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applyThermal(ctx, w, h) {
  ctx.filter = "contrast(220%) hue-rotate(180deg) saturate(300%)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applySketch(ctx, w, h) {
  ctx.filter = "grayscale(100%) invert(100%) contrast(150%)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applyPixelate(ctx, w, h) {
  const block = 12;
  const pw = Math.max(1, Math.floor(w / block));
  const ph = Math.max(1, Math.floor(h / block));
  if (rl_pixelateTmpCanvas.width !== pw || rl_pixelateTmpCanvas.height !== ph) {
    rl_pixelateTmpCanvas.width = pw;
    rl_pixelateTmpCanvas.height = ph;
  }
  rl_pixelateTmpCtx.drawImage(ctx.canvas, 0, 0, pw, ph);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(rl_pixelateTmpCanvas, 0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
}

function applyGlitch(ctx, w, h) {
  const shift = Math.floor(Math.random() * 14 - 7);
  ctx.drawImage(ctx.canvas, shift, 0);
  ctx.save();
  ctx.fillStyle = "rgba(0, 255, 255, 0.2)";
  ctx.fillRect(0, Math.floor(Math.random() * h), w, 8);
  ctx.restore();
}

function applyInvert(ctx, w, h) {
  ctx.filter = "invert(100%)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applyRedChannel(ctx, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = "color-burn";
  ctx.fillStyle = "#ff0000";
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function applyEdge(ctx, w, h) {
  ctx.filter = "contrast(300%) grayscale(100%) invert(100%)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applyCartoon(ctx, w, h) {
  ctx.filter = "contrast(180%) saturate(260%) brightness(110%)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applyNeon(ctx, w, h) {
  ctx.filter = "contrast(250%) grayscale(100%) invert(100%)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applyBlur(ctx, w, h) {
  ctx.filter = "blur(10px)";
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

function applyRainbowWave(ctx, w, h) {
  const hueShift = (Date.now() * 0.12) % 360;
  ctx.filter = `hue-rotate(${hueShift}deg) saturate(220%) contrast(120%)`;
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = "none";
}

// Geometry & Gesture Helpers matching Python RetroLens
function rl_isFistClosed(k) {
  const wrist = k[0];
  const tips = [8, 12, 16, 20];
  let sum = 0;
  tips.forEach(tIdx => {
    sum += Math.hypot(k[tIdx].x - wrist.x, k[tIdx].y - wrist.y);
  });
  return (sum / 4) < 95;
}

function rl_isHandRotated(thumb, index) {
  const dx = index.x - thumb.x;
  const dy = index.y - thumb.y;
  return (dy > 25) || (Math.abs(dx) > Math.abs(dy) * 1.1);
}

function rl_sortQuadClean(pts) {
  if (pts.length < 4) return pts;
  const sorted = [...pts].sort((a, b) => a.x - b.x);
  const left = sorted.slice(0, 2).sort((a, b) => a.y - b.y);
  const right = sorted.slice(2, 4).sort((a, b) => a.y - b.y);
  return [left[0], right[0], right[1], left[1]];
}

function rl_sortQuadBowtie(pts) {
  if (pts.length < 4) return pts;
  const sorted = [...pts].sort((a, b) => a.x - b.x);
  const left = sorted.slice(0, 2).sort((a, b) => a.y - b.y);
  const right = sorted.slice(2, 4).sort((a, b) => a.y - b.y);
  return [left[0], right[1], right[0], left[1]];
}

// Source buffer canvas for clean frame caching
let rl_sourceBuffer = document.createElement("canvas");
let rl_sourceBufferCtx = rl_sourceBuffer.getContext("2d");
let rl_prevHandsPoints = [];
let rl_is3DMode = false;
let rl_lastModeToggleTime = 0;

function rl_getSmoothedKeypoints(rawHands, cw, ch, vw, vh, scale) {
  const alpha = 0.7; // Smoothness factor
  const result = [];

  rawHands.forEach((h, hIdx) => {
    const k = h.keypoints;
    const mirrorK = k.map(p => ({
      x: cw - (p.x * scale + (cw - vw * scale) / 2),
      y: p.y * scale + (ch - vh * scale) / 2
    }));

    if (rl_prevHandsPoints[hIdx] && rl_prevHandsPoints[hIdx].length === mirrorK.length) {
      const smoothed = mirrorK.map((p, pIdx) => {
        const prev = rl_prevHandsPoints[hIdx][pIdx];
        return {
          x: p.x * alpha + prev.x * (1 - alpha),
          y: p.y * alpha + prev.y * (1 - alpha)
        };
      });
      result.push(smoothed);
    } else {
      result.push(mirrorK);
    }
  });

  rl_prevHandsPoints = result;
  return result;
}

function renderMode4(faces, hands) {
  const video = document.getElementById("video-mode4");
  const canvas = document.getElementById("overlay-mode4");
  if (!video || !canvas || !video.videoWidth) return;

  // Auto-Sync Mode 4 Audio Playback with Hand Detection
  syncMode4AudioWithHands(hands && hands.length > 0);

  const wrapper = canvas.parentElement;
  const cw = wrapper ? wrapper.clientWidth : window.innerWidth;
  const ch = wrapper ? wrapper.clientHeight : window.innerHeight;

  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const ctx = canvas.getContext("2d");

  if (!rl_inited) { rl_initFilterBar(); rl_inited = true; }

  // 1. Draw raw mirrored camera frame to main canvas (100% CLEAN UNFILTERED BACKGROUND!)
  const scale = Math.max(cw / vw, ch / vh);
  const dw = vw * scale, dh = vh * scale;
  const dx = (cw - dw) / 2, dy = (ch - dh) / 2;

  ctx.save();
  ctx.translate(cw, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, -dx, dy, dw, dh);
  ctx.restore();

  // Cache clean frame into offscreen buffer for portal filter clipping
  if (rl_sourceBuffer.width !== cw || rl_sourceBuffer.height !== ch) {
    rl_sourceBuffer.width = cw;
    rl_sourceBuffer.height = ch;
  }
  rl_sourceBufferCtx.drawImage(canvas, 0, 0);

  const now = Date.now();
  let pts_portal = [];
  let handCenters = [];
  let change_filter = false;
  let fist_count = 0;
  let is_bowtie = false;

  // Scale & Smooth hand landmarks to canvas screen coords
  const smoothedHandPoints = rl_getSmoothedKeypoints(hands, cw, ch, vw, vh, scale);
  const scaledHands = smoothedHandPoints.map((mirrorK, hIdx) => {
    return { raw: hands[hIdx], mirrorK };
  });

  // Check Gestures & Collect Landmarks
  scaledHands.forEach(({ mirrorK }) => {
    const thumb = mirrorK[4];
    const index = mirrorK[8];
    const pinky = mirrorK[20];

    pts_portal.push(thumb);
    pts_portal.push(index);

    // Fast Pinch Check (Thumb & Pinky < 45px)
    if (Math.hypot(thumb.x - pinky.x, thumb.y - pinky.y) < 45) {
      change_filter = true;
    }

    // Fist Check (Dual Fist Mode Switch)
    if (rl_isFistClosed(mirrorK)) {
      fist_count++;
    }

    // Collect hand center for AF focus ring
    const wrist = mirrorK[0];
    const midFinger = mirrorK[12];
    const cx = (wrist.x + midFinger.x) / 2;
    const cy = (wrist.y + midFinger.y) / 2;
    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvasRect.width / cw;
    const scaleY = canvasRect.height / ch;
    handCenters.push({
      x: canvasRect.left + cx * scaleX,
      y: canvasRect.top + cy * scaleY,
    });
  });

  // Touch Check Between Hand Pairs (Touch 2 Index Tips)
  for (let i = 0; i < scaledHands.length; i++) {
    for (let j = i + 1; j < scaledHands.length; j++) {
      const pt0 = scaledHands[i].mirrorK[8];
      const pt1 = scaledHands[j].mirrorK[8];
      if (Math.hypot(pt0.x - pt1.x, pt0.y - pt1.y) < 50) {
        change_filter = true;
      }
    }
  }

  // Dual Fist Mode Toggle Trigger
  if (fist_count >= 2 && now - rl_lastModeToggleTime > 1200) {
    rl_is3DMode = !rl_is3DMode;
    rl_lastModeToggleTime = now;
    rl_showToast(`👊 DUAL FIST: Switched to ${rl_is3DMode ? "3D Mesh Mode" : "2D Quad Mode"}`);
  }

  // Filter Switch Trigger with cooldown
  if (change_filter && now - rl_lastPinchTime > 400) {
    rl_setFilter((rl_filterIdx + 1) % RETROLENS_FILTERS.length);
    rl_lastPinchTime = now;
    rl_showToast("👌 FILTER Switched: " + RETROLENS_FILTERS[rl_filterIdx].name);
  }

  // --- RENDER PORTAL FILTER PIPELINE MATCHING PYTHON RETROLENS ---
  const activeFilter = RETROLENS_FILTERS[rl_filterIdx];
  const filterFn = activeFilter.fn;
  const secondaryFilter = RETROLENS_FILTERS[(rl_filterIdx + 1) % RETROLENS_FILTERS.length];

  if (!rl_paused && filterFn) {
    if (rl_is3DMode) {
      // 3D MESH MODE
      if (scaledHands.length >= 2) {
        const h0 = scaledHands[0].mirrorK;
        const h1 = scaledHands[1].mirrorK;
        // Primary Top Portal Poly
        rl_renderPortalPoly(ctx, rl_sourceBuffer, [h0[4], h0[8], h0[12], h1[12], h1[8], h1[4]], filterFn, activeFilter.name);
        // Secondary Bottom Portal Poly
        if (secondaryFilter && secondaryFilter.fn) {
          rl_renderPortalPoly(ctx, rl_sourceBuffer, [h0[12], h0[16], h0[20], h1[20], h1[16], h1[12]], secondaryFilter.fn, secondaryFilter.name);
        }
      } else if (scaledHands.length === 1) {
        const t = scaledHands[0].mirrorK;
        rl_renderPortalPoly(ctx, rl_sourceBuffer, [t[4], t[8], t[12], t[16], t[20]], filterFn, activeFilter.name);
      }
    } else {
      // 2D QUAD / BOWTIE MODE
      if (scaledHands.length >= 2) {
        const corners = [scaledHands[0].mirrorK[4], scaledHands[0].mirrorK[8], scaledHands[1].mirrorK[4], scaledHands[1].mirrorK[8]];
        if (rl_isHandRotated(corners[0], corners[1]) || rl_isHandRotated(corners[2], corners[3])) {
          const quad = rl_sortQuadBowtie(corners);
          is_bowtie = true;
          rl_renderPortalPoly(ctx, rl_sourceBuffer, quad, filterFn, `${activeFilter.name} (BOWTIE)`);
        } else {
          const quad = rl_sortQuadClean(corners);
          rl_renderPortalPoly(ctx, rl_sourceBuffer, quad, filterFn, activeFilter.name);
        }
      } else if (scaledHands.length === 1) {
        const t = scaledHands[0].mirrorK;
        rl_renderPortalPoly(ctx, rl_sourceBuffer, [t[4], t[8], t[12], t[20]], filterFn, activeFilter.name);
      }
    }
  }

  // --- DRAW ANIMATED FINGERTIP TARGET MARKERS ("Animasi Jari Kecil Real-Time") ---
  const FINGER_COLORS = ["#ffb700", "#00f0ff", "#00ff99", "#c462ff", "#ff0090"];
  const FINGER_IDXS = [4, 8, 12, 16, 20];
  const HAND_NEON_COLORS = ["#00f0ff", "#ff0090", "#00ff99", "#ffb700"];

  scaledHands.forEach(({ mirrorK }, hIdx) => {
    const col = HAND_NEON_COLORS[hIdx % HAND_NEON_COLORS.length];
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20],
      [0, 17]
    ];

    // Skeleton Lines
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = col;
    ctx.shadowBlur = 8;
    ctx.globalAlpha = 0.8;
    connections.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(mirrorK[a].x, mirrorK[a].y);
      ctx.lineTo(mirrorK[b].x, mirrorK[b].y);
      ctx.stroke();
    });
    ctx.restore();

    // 5 Glowing Animated Fingertip Target Dots (Thumb, Index, Middle, Ring, Pinky)
    FINGER_IDXS.forEach((tipIdx, fIdx) => {
      const p = mirrorK[tipIdx];
      const tipCol = FINGER_COLORS[fIdx];
      const pulseR = 7 + Math.sin(now * 0.01 + fIdx * 1.2) * 2;

      ctx.save();
      // Outer Pulsating Radar Ring
      ctx.beginPath();
      ctx.arc(p.x, p.y, pulseR + 4, 0, Math.PI * 2);
      ctx.strokeStyle = tipCol;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = tipCol;
      ctx.shadowBlur = 10;
      ctx.stroke();

      // Inner Solid Target Dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, pulseR, 0, Math.PI * 2);
      ctx.fillStyle = tipCol;
      ctx.shadowColor = tipCol;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.restore();
    });
  });

  // Update AF Focus Rings (DOM elements)
  rl_updateFocusRings(handCenters);
  if (handCenters.length === 0) rl_updateFocusRings([]);

  // --- HUD Text Overlay ---
  ctx.save();
  ctx.font = "bold 14px Outfit, monospace";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 4;
  const modeStr = rl_is3DMode ? "3D Mesh Portal" : (is_bowtie ? "2D Bowtie Quad" : "2D Clean Quad");
  ctx.fillText(`MODE: ${modeStr} [2 Fist 👊 / Key 'C']`, 14, 28);
  ctx.fillStyle = "#00ffff";
  ctx.fillText(`FILTER: ${activeFilter.name} [Pinch 👌 / Key 'N'/'P']`, 14, 50);
  ctx.restore();

  // --- Toast Alert Popup ---
  if (rl_hudToastMsg && now < rl_hudToastExpiry) {
    ctx.save();
    ctx.font = "bold 16px Outfit, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.shadowColor = "#00f0ff";
    ctx.shadowBlur = 16;
    ctx.fillText(rl_hudToastMsg, cw / 2, 42);
    ctx.restore();
  }

  // Hint when no hand detected
  if (hands.length === 0) {
    ctx.save();
    ctx.font = "13px Outfit, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.textAlign = "center";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 6;
    ctx.fillText("👋 Bentangkan tangan lu (hingga 4 tangan) untuk membuka portal filter retro! 🙂", cw / 2, ch - 90);
    ctx.restore();
  }

  // --- Update Sidebar Results (Header Kanan Mode 4) ---
  const elFilterName = document.getElementById("res-mode4-filter");
  const elPortalType = document.getElementById("res-mode4-portal-type");
  const elGesture = document.getElementById("res-mode4-gesture");
  const elHandCount = document.getElementById("res-mode4-hand-count");

  if (elFilterName) elFilterName.textContent = activeFilter.emoji + " " + activeFilter.name;
  if (elPortalType) {
    elPortalType.textContent = scaledHands.length > 0 ? `✨ ${modeStr} (${scaledHands.length} Tangan)` : "Off (Tanpa Tangan)";
    elPortalType.style.color = scaledHands.length > 0 ? "var(--neon-green)" : "var(--neon-cyan)";
  }
  if (elGesture) {
    elGesture.textContent = fist_count >= 2 ? "👊 Dual Fist (Toggle Mode)" : (change_filter ? "👌 Pinch (Switch Filter)" : (scaledHands.length > 0 ? `${scaledHands.length} Tangan Terdeteksi` : "-"));
  }
  if (elHandCount) elHandCount.textContent = hands.length;
}

// Global Keyboard listener for Mode 4 RetroLens controls
window.addEventListener("keydown", (e) => {
  if (currentMode !== "mode4") return;
  const key = e.key.toLowerCase();
  if (key === "n") {
    rl_setFilter((rl_filterIdx + 1) % RETROLENS_FILTERS.length);
    rl_showToast("👌 NEXT FILTER: " + RETROLENS_FILTERS[rl_filterIdx].name);
  } else if (key === "p") {
    rl_setFilter((rl_filterIdx - 1 + RETROLENS_FILTERS.length) % RETROLENS_FILTERS.length);
    rl_showToast("👌 PREV FILTER: " + RETROLENS_FILTERS[rl_filterIdx].name);
  } else if (key === "s") {
    const canvas = document.getElementById("overlay-mode4");
    if (canvas) {
      const link = document.createElement("a");
      link.download = `retrolens_${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      rl_showToast("📸 SNAPSHOT SAVED!");
    }
  }
});

// Tab Switcher Handler
function switchMode(mode) {
  currentMode = mode;

  document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));
  document.querySelectorAll(".page-view").forEach(page => page.classList.remove("active"));

  const targetTab = document.getElementById(`tab-${mode}`);
  const targetPage = document.getElementById(`page-${mode}`);

  if (targetTab) {
    targetTab.classList.add("active");
    targetTab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }
  if (targetPage) targetPage.classList.add("active");

  if (mode !== "mode2") {
    if (mode2AudioElement && !mode2AudioElement.paused) {
      mode2AudioElement.pause();
    }
    stopSynthFallback();
  }
  if (mode !== "mode4") {
    if (mode4AudioElement && !mode4AudioElement.paused) {
      mode4AudioElement.pause();
    }
  }
  if (mode !== "mode8") {
    if (typeof mode8AudioElement !== "undefined" && mode8AudioElement && !mode8AudioElement.paused) {
      mode8AudioElement.pause();
    }
    prevMode8HandDetectedState = false;
  }

  if (mode === "mode3" && mediaStream) {
    const v3 = document.getElementById("video-mode3");
    if (v3 && !v3.srcObject) v3.srcObject = mediaStream;
  }
  if (mode === "mode4" && mediaStream) {
    const v4 = document.getElementById("video-mode4");
    if (v4 && !v4.srcObject) v4.srcObject = mediaStream;
    rl_initFilterBar();
  }
  if (mode === "mode5" && mediaStream) {
    const v5 = document.getElementById("video-mode5");
    if (v5 && !v5.srcObject) v5.srcObject = mediaStream;
  }
  if (mode === "mode6" && mediaStream) {
    const v6 = document.getElementById("video-mode6");
    if (v6 && !v6.srcObject) v6.srcObject = mediaStream;
  }
  if (mode === "mode7" && mediaStream) {
    const v7 = document.getElementById("video-mode7");
    if (v7 && !v7.srcObject) v7.srcObject = mediaStream;
  }
  if (mode === "mode8" && mediaStream) {
    const v8 = document.getElementById("video-mode8");
    if (v8 && !v8.srcObject) v8.srcObject = mediaStream;
  }
}

// Toggle Guide Modal (Kiri Atas Header)
function toggleGuideModal() {
  const modal = document.getElementById("guide-modal");
  if (modal) modal.classList.toggle("active");
}

function closeGuideModalOutside(e) {
  const modal = document.getElementById("guide-modal");
  if (modal && e.target === modal) modal.classList.remove("active");
}

// Dark / Light Theme Toggle
function toggleTheme() {
  document.body.classList.toggle("light-mode");
  const isLight = document.body.classList.contains("light-mode");
  const btn = document.getElementById("theme-toggle-btn");
  if (btn) btn.textContent = isLight ? "☀️ Light" : "🌙 Dark";
  localStorage.setItem("appTheme", isLight ? "light" : "dark");
}

function loadSavedTheme() {
  const saved = localStorage.getItem("appTheme");
  if (saved === "light") {
    document.body.classList.add("light-mode");
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) btn.textContent = "☀️ Light";
  }
}

window.switchMode = switchMode;
window.updateNameFromInput = updateNameFromInput;
window.toggleGuideModal = toggleGuideModal;
window.closeGuideModalOutside = closeGuideModalOutside;
window.toggleTheme = toggleTheme;
window.toggleMode2Audio = toggleMode2Audio;
window.handleMode2AudioUpload = handleMode2AudioUpload;
window.updateMode2AudioVolume = updateMode2AudioVolume;
window.toggleAutoSyncAudio = toggleAutoSyncAudio;

// Controls Setup
document.addEventListener("DOMContentLoaded", async () => {
  // Load saved theme preference
  loadSavedTheme();

  // Populate saved names into inputs
  populateNameInputs();

  await initCamera();
  await loadModels();

  isDetecting = true;
  processFrame();

  // Mode Tabs Event Listeners
  document.getElementById("tab-mode1").addEventListener("click", () => switchMode("mode1"));
  document.getElementById("tab-mode2").addEventListener("click", () => switchMode("mode2"));
  document.getElementById("tab-mode3").addEventListener("click", () => switchMode("mode3"));
  document.getElementById("tab-mode4").addEventListener("click", () => switchMode("mode4"));
  const tabMode5 = document.getElementById("tab-mode5");
  if (tabMode5) tabMode5.addEventListener("click", () => switchMode("mode5"));
  const tabMode6 = document.getElementById("tab-mode6");
  if (tabMode6) tabMode6.addEventListener("click", () => switchMode("mode6"));
  const tabMode7 = document.getElementById("tab-mode7");
  if (tabMode7) tabMode7.addEventListener("click", () => switchMode("mode7"));
  const tabMode8 = document.getElementById("tab-mode8");
  if (tabMode8) tabMode8.addEventListener("click", () => switchMode("mode8"));

  // Connect video-mode4 at start
  if (mediaStream) {
    const v4 = document.getElementById("video-mode4");
    if (v4) v4.srcObject = mediaStream;
  }

  // Toggle Photo Blur Button (Mode 2)
  const btnToggleBlur = document.getElementById("btn-toggle-blur");
  if (btnToggleBlur) {
    btnToggleBlur.addEventListener("click", () => {
      isPhotoBlurActive = !isPhotoBlurActive;
      btnToggleBlur.textContent = isPhotoBlurActive ? "📸 Blur Active" : "📸 Toggle Photo Blur";
    });
  }
});


// =====================================================
// =====================================================
// MODE 5 — API TANGAN (Fire Hand Particle Engine)
// Fixed & fast JS port of Python class Api
// Keypoints from TF HandPose = pixel coords in video space
// =====================================================

// --- Config (1:1 Python constants) ---
const F5_SPAWN = 100;
const F5_MAKS = 12000;
const F5_RADIUS = 0.22;
const F5_TINGGI_LAHIR = 0.07;
const F5_TAJAM = 1.4;
const F5_HALO_R = 8.0;
const F5_HALO_K = 0.80;
const F5_INTI_BLUR = 0.7;
const F5_DERAU = 0.22;
const F5_ANGKAT = 3.6;
const F5_LEHER = 0.030;
const F5_PANAS_ANGKAT = 0.6;
const F5_SERET = 0.30;
const F5_GLOW = 0.55;
const F5_ASAP = 0.50;
const F5_SKALA = 2;       // half-res internal buffer
const F5_AMBANG_JARI = 1.12;
const F5_AMBANG_JEMPOL = 1.15;

// --- LUT gradients (fire: warm orange/red/white) ---
let f5LutLuar = null, f5LutInti = null, f5LutAsap = null;
function _f5Lerpstops(stops, t) {
  for (let j = 0; j < stops.length - 1; j++) {
    const [a, ca] = stops[j], [b, cb] = stops[j + 1];
    if (t >= a && t <= b) {
      const u = (t - a) / Math.max(1, b - a);
      return [ca[0] + (cb[0] - ca[0]) * u, ca[1] + (cb[1] - ca[1]) * u, ca[2] + (cb[2] - ca[2]) * u];
    }
  }
  return stops[stops.length - 1][1];
}
function f5InitLUT() {
  if (f5LutLuar) return;
  // Outer: black -> dark red -> orange -> amber
  const SL = [[0, [0, 0, 0]], [25, [50, 5, 2]], [80, [180, 30, 8]], [150, [235, 90, 18]], [220, [255, 155, 40]], [255, [255, 220, 100]]];
  // Core: black -> bright orange -> yellow -> white
  const SI = [[0, [0, 0, 0]], [50, [140, 70, 10]], [130, [255, 200, 70]], [200, [255, 248, 180]], [255, [255, 255, 255]]];
  // Smoke: warm dark gray
  const SA = [[0, [0, 0, 0]], [120, [65, 50, 35]], [255, [100, 82, 58]]];
  f5LutLuar = []; f5LutInti = []; f5LutAsap = [];
  for (let i = 0; i < 256; i++) {
    f5LutLuar.push(_f5Lerpstops(SL, i));
    f5LutInti.push(_f5Lerpstops(SI, i));
    f5LutAsap.push(_f5Lerpstops(SA, i));
  }
}

// --- Simple animated noise (replaces Python DERAU_X/Y) ---
// Use fast sin-based pseudo turbulence, no precomputation needed
function f5NoiseXY(x, y, t) {
  const nx = Math.sin(x * 0.045 + y * 0.023 + t * 1.7) * Math.cos(y * 0.038 - t * 0.9);
  const ny = Math.cos(x * 0.031 - y * 0.041 + t * 2.1) * Math.sin(x * 0.027 + t * 1.3);
  return [nx, ny];
}

// --- Particle pool (TypedArrays = fast) ---
let f5x, f5y, f5vx, f5vy, f5ax, f5hidup, f5umur, f5panas;
let f5PoolInited = false;
function f5InitPool() {
  if (f5PoolInited) return;
  f5x = new Float32Array(F5_MAKS); f5y = new Float32Array(F5_MAKS);
  f5vx = new Float32Array(F5_MAKS); f5vy = new Float32Array(F5_MAKS);
  f5ax = new Float32Array(F5_MAKS); f5hidup = new Float32Array(F5_MAKS);
  f5umur = new Float32Array(F5_MAKS); f5panas = new Float32Array(F5_MAKS);
  f5PoolInited = true;
}

// --- Spawn (matches Python Api.lahir) ---
function f5Lahir(cx, cy, jml, radius, hx, hy) {
  let spawned = 0;
  for (let i = 0; i < F5_MAKS && spawned < jml; i++) {
    if (f5hidup[i] > 0) continue;
    const a = Math.random() * Math.PI * 2;
    const r = radius * Math.sqrt(Math.random());
    f5x[i] = cx + Math.cos(a) * r;
    f5y[i] = cy + Math.sin(a) * r * 0.30;  // ellipse like Python
    f5ax[i] = cx;
    // Group-based velocities (simplified from Python nk groups)
    const gx = (Math.random() - 0.5) * 0.84 + hx * F5_SERET;
    const gy = -Math.random() * 0.9 + hy * F5_SERET;
    const gp = 0.55 + Math.random() * 0.45;
    f5vx[i] = (Math.random() - 0.5) * 0.10 + gx;
    f5vy[i] = -(0.5 + Math.random() * 0.9) + gy;
    f5panas[i] = Math.min(1, gp * (0.8 + Math.random() * 0.35));
    f5umur[i] = 0.55 + Math.random() * 0.60;
    f5hidup[i] = f5umur[i];
    spawned++;
  }
}

// --- Advance physics (matches Python Api.maju) ---
function f5Maju(dt, t) {
  for (let i = 0; i < F5_MAKS; i++) {
    if (f5hidup[i] <= 0) continue;
    const frac = f5hidup[i] / Math.max(1e-6, f5umur[i]);
    // Lift (API_ANGKAT * (1 + API_PANAS_ANGKAT * panas))
    f5vy[i] -= F5_ANGKAT * (1.0 + F5_PANAS_ANGKAT * f5panas[i]) * dt * 60 * 0.016;
    // Noise turbulence (sin-based, matches spirit of Python DERAU)
    const [nx, ny] = f5NoiseXY(f5x[i], f5y[i], t);
    f5vx[i] += nx * F5_DERAU;
    f5vy[i] += ny * F5_DERAU * 0.55;
    // Neck attraction to spawn anchor (API_LEHER)
    f5vx[i] += (f5ax[i] - f5x[i]) * F5_LEHER * frac;
    f5vx[i] *= 0.955;
    f5x[i] += f5vx[i];
    f5y[i] += f5vy[i];
    f5hidup[i] -= dt;
  }
}

// --- Offscreen buffer (persistent, no per-frame allocation) ---
let f5Off = null, f5OffCtx = null, f5OffW = 0, f5OffH = 0;
let f5Glow = null, f5GlowCtx = null;
function f5EnsureOff(lw, lh) {
  if (f5Off && f5OffW === lw && f5OffH === lh) return;
  f5Off = document.createElement("canvas");
  f5Off.width = lw; f5Off.height = lh;
  f5OffCtx = f5Off.getContext("2d", { willReadFrequently: true });
  f5Glow = document.createElement("canvas");
  f5Glow.width = lw; f5Glow.height = lh;
  f5GlowCtx = f5Glow.getContext("2d");
  f5OffW = lw; f5OffH = lh;
}

// --- 3-buffer render (matches Python Api.buffer3 + Api.render) ---
function f5Render(ctx, cw, ch) {
  const lw = Math.ceil(cw / F5_SKALA);
  const lh = Math.ceil(ch / F5_SKALA);
  f5EnsureOff(lw, lh);

  // Build 3 float accumulation buffers
  const b1 = new Float32Array(lw * lh);  // outer (panas*frac*1.2)
  const b2 = new Float32Array(lw * lh);  // core  (frac>=0.55, panas*frac*1.5)
  const b3 = new Float32Array(lw * lh);  // smoke (frac<=0.22)
  let hasAny = false;

  for (let i = 0; i < F5_MAKS; i++) {
    if (f5hidup[i] <= 0) continue;
    const frac = f5hidup[i] / Math.max(1e-6, f5umur[i]);
    const xi = f5x[i] | 0, yi = f5y[i] | 0;
    if (xi < 0 || xi >= lw || yi < 0 || yi >= lh) continue;
    hasAny = true;
    const idx = yi * lw + xi;
    b1[idx] += f5panas[i] * frac * 1.2;
    if (frac >= 0.55) b2[idx] += f5panas[i] * frac * 1.5;
    if (frac <= 0.22) b3[idx] += f5panas[i] * frac;
  }
  if (!hasAny) return;

  // Convert to pixels via LUT (matches Python LUT_LUAR/LUT_INTI/LUT_ASAP)
  const img = f5OffCtx.createImageData(lw, lh);
  const pix = img.data;

  for (let i = 0; i < lw * lh; i++) {
    // b1 -> LUT_LUAR (outer glow, max of tajam+halo combined)
    const v1 = Math.min(255, (b1[i] * 2.8 * 255) | 0);
    const [r1, g1, b1c] = f5LutLuar[v1];
    const p = i << 2;
    pix[p] = r1 | 0; pix[p + 1] = g1 | 0; pix[p + 2] = b1c | 0; pix[p + 3] = 255;
  }
  for (let i = 0; i < lw * lh; i++) {
    if (b2[i] <= 0) continue;
    const v2 = Math.min(255, (b2[i] * 3.5 * 255) | 0);
    const [r2, g2, b2c] = f5LutInti[v2];
    const p = i << 2;
    pix[p] = Math.min(255, (pix[p] + (r2 | 0)));
    pix[p + 1] = Math.min(255, (pix[p + 1] + (g2 | 0)));
    pix[p + 2] = Math.min(255, (pix[p + 2] + (b2c | 0)));
  }
  for (let i = 0; i < lw * lh; i++) {
    if (b3[i] <= 0.005) continue;
    const v3 = Math.min(255, (b3[i] * 5.0 * F5_ASAP * 255) | 0);
    const [r3, g3, b3c] = f5LutAsap[v3];
    const p = i << 2;
    pix[p] = Math.min(255, (pix[p] + (r3 | 0)));
    pix[p + 1] = Math.min(255, (pix[p + 1] + (g3 | 0)));
    pix[p + 2] = Math.min(255, (pix[p + 2] + (b3c | 0)));
  }
  f5OffCtx.putImageData(img, 0, 0);

  // Glow pass: blur offscreen and composite with "lighter" (additive)
  f5GlowCtx.clearRect(0, 0, lw, lh);
  f5GlowCtx.filter = `blur(${Math.max(1, F5_HALO_R * 0.35) | 0}px)`;
  f5GlowCtx.drawImage(f5Off, 0, 0);
  f5GlowCtx.filter = "none";

  // 1. Sharp base (Api.render: api = luar+inti)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 1.0;
  ctx.drawImage(f5Off, 0, 0, lw, lh, 0, 0, cw, ch);

  // 2. Glow overlay (Api.render: gab = glow*API_GLOW + api)
  ctx.globalAlpha = F5_GLOW;
  ctx.drawImage(f5Glow, 0, 0, lw, lh, 0, 0, cw, ch);
  ctx.restore();
}

// --- Finger detection (matches Python jari_terbuka) ---
// --- Helper mapping: Video pixels -> Canvas pixels (Mirrored) ---
function f5MapPoint(px, py, vw, vh, cw, ch) {
  const vr = vw / vh, cr = cw / ch;
  let sw, sh, sx, sy;
  if (vr > cr) {
    sh = ch; sw = sh * vr; sx = (cw - sw) / 2; sy = 0;
  } else {
    sw = cw; sh = sw / vr; sx = 0; sy = (ch - sh) / 2;
  }
  return {
    x: cw - (sx + (px / vw) * sw),
    y: sy + (py / vh) * sh
  };
}

// --- Quad sorting & tracking for 2-hand "L" Bingkai Frame ---
function f5SortQuad(pts) {
  if (!pts || pts.length < 4) return null;
  const c = {
    x: (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4,
    y: (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4
  };
  const sorted = [...pts].sort((a, b) => Math.atan2(a.y - c.y, a.x - c.x) - Math.atan2(b.y - c.y, b.x - c.x));
  let minIdx = 0, minSum = Infinity;
  sorted.forEach((p, i) => {
    const sum = p.x + p.y;
    if (sum < minSum) { minSum = sum; minIdx = i; }
  });
  const res = [];
  for (let i = 0; i < 4; i++) res.push(sorted[(minIdx + i) % 4]);
  return res;
}

function f5MatchQuad(qNew, qOld) {
  if (!qOld || !qNew) return qNew;
  let bestR = 0, minScore = Infinity;
  for (let r = 0; r < 4; r++) {
    let score = 0;
    for (let i = 0; i < 4; i++) {
      const p1 = qNew[(i + r) % 4];
      const p2 = qOld[i];
      score += (p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2;
    }
    if (score < minScore) { minScore = score; bestR = r; }
  }
  const res = [];
  for (let i = 0; i < 4; i++) res.push(qNew[(i + bestR) % 4]);
  return res;
}

function f5DrawQuadBrackets(ctx, q, color) {
  if (!q || q.length < 4) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const p = q[i];
    for (const j of [(i + 3) % 4, (i + 1) % 4]) {
      const vx = q[j].x - p.x;
      const vy = q[j].y - p.y;
      const L = Math.hypot(vx, vy);
      if (L < 2) continue;
      const len = Math.min(L * 0.28, 55);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + (vx / L) * len, p.y + (vy / L) * len);
      ctx.stroke();
    }
  }
}

// --- Finger detection (robust & matches Python jari_terbuka) ---
function f5JariTerbuka(pts) {
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const w = pts[0], ref = pts[17];
  const thumb = d(pts[4], ref) > d(pts[2], ref) * 1.02;
  const f = [thumb];
  for (const [tip, pip] of [[8, 6], [12, 10], [16, 14], [20, 18]]) {
    f.push(d(pts[tip], w) > d(pts[pip], w) * 1.02);
  }
  return f;  // [thumb, index, middle, ring, pinky]
}
function f5IsL(f) { return f[0] && f[1] && !f[2] && !f[3] && !f[4]; }
function f5IsTunjuk(f) { return f[1] && !f[2] && !f[3] && !f[4]; }
function f5Count(f) { return f.reduce((s, v) => s + (v ? 1 : 0), 0); }

// --- State ---
let f5ShowCamera = true, f5Intensity = 1.0, f5SizeScale = 0.8;
let f5PrevPts = [], f5Inited = false, f5T = 0;
let f5KilatSampai = 0, f5ToastUntil = 0;
let f5TrailPoints = [], f5IsDrawMode = true;

// 3-second hold timers & unlock flags
let f5HoldTunjukStart = null;
let f5IsDrawUnlocked = false;
let f5HoldScreenshotStart = null;

// --- Main render (called from processFrame) ---
function renderMode5(faces, hands) {
  if (!f5Inited) { f5InitLUT(); f5InitPool(); f5Inited = true; f5T = performance.now() / 1000; }

  const canvas = document.getElementById("canvas-fire"); if (!canvas) return;
  const video = document.getElementById("video-mode5");
  const ctx = canvas.getContext("2d");

  // Ensure video stream is playing
  if (video && mediaStream && !video.srcObject) {
    video.srcObject = mediaStream;
    video.play().catch(() => { });
  }

  // Size canvas to parent container
  const parent = canvas.parentElement;
  const cw = (parent ? parent.clientWidth : window.innerWidth) | 0;
  const ch = (parent ? parent.clientHeight : window.innerHeight) | 0;
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

  // Delta time
  const now = performance.now() / 1000;
  const dt = Math.min(0.08, now - f5T); f5T = now;

  // === Draw camera background (mirrored) ===
  if (f5ShowCamera && video && video.readyState >= 2 && video.videoWidth > 0) {
    const vw = video.videoWidth, vh = video.videoHeight;
    const vr = vw / vh, cr = cw / ch;
    let sw, sh, sx, sy;
    if (vr > cr) { sh = ch; sw = sh * vr; sx = (cw - sw) / 2; sy = 0; }
    else { sw = cw; sh = sw / vr; sx = 0; sy = (ch - sh) / 2; }
    ctx.save();
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, -sx, sy, sw, sh);
    ctx.restore();
    ctx.fillStyle = "rgba(0,0,0,0.52)";
    ctx.fillRect(0, 0, cw, ch);
  } else {
    ctx.fillStyle = "#0a0004";
    ctx.fillRect(0, 0, cw, ch);
  }

  let totalEmitters = 0, gestureLabel = "-";
  let openHandsCount = 0;
  let isAny1FingerTunjuk = false;
  let tunjukTipPt = null;

  if (hands && hands.length > 0) {
    const vw = (video && video.videoWidth) ? video.videoWidth : cw;
    const vh = (video && video.videoHeight) ? video.videoHeight : ch;

    hands.forEach((hand, hIdx) => {
      const kp = hand.keypoints || hand.keypoints3D;
      if (!kp || kp.length < 21) return;

      // Accurately map keypoints to canvas pixels (mirrored)
      const pts = kp.map(p => f5MapPoint(p.x, p.y, vw, vh, cw, ch));

      // Detect fingers (count >= 3 counts as open hand)
      const f = f5JariTerbuka(pts);
      const fc = f5Count(f);

      if (fc >= 3) openHandsCount++;

      // Hand size
      const handSize = Math.hypot(pts[9].x - pts[0].x, pts[9].y - pts[0].y);
      const skala = Math.max(0.4, Math.min(2.4, handSize / 90.0)) * f5SizeScale * f5Intensity;

      // Active fingertip indices
      let tips = [];
      if (fc === 0) {
        gestureLabel = "👊 Tinju (Api Padam)";
      } else if (f5IsTunjuk(f)) {
        isAny1FingerTunjuk = true;
        tunjukTipPt = pts[8];
        tips = [8];
      } else if (fc === 1) {
        gestureLabel = "☝️ 1 Jari";
        tips = f[0] ? [4] : f[1] ? [8] : f[2] ? [12] : f[3] ? [16] : [20];
      } else if (fc === 2) {
        gestureLabel = "✌️ 2 Jari";
        tips = [8, 12];
      } else if (fc === 3) {
        gestureLabel = "🤟 3 Jari";
        tips = [8, 12, 16];
      } else if (fc === 4) {
        gestureLabel = "🖖 4 Jari";
        tips = [8, 12, 16, 20];
      } else {
        gestureLabel = "🖐️ 5 Jari — API LEDAK!";
        tips = [4, 8, 12, 16, 20];
      }

      // Draw hand skeleton lines (like Python cv2.line)
      const connections = [
        [0, 1], [1, 2], [2, 3], [3, 4],
        [0, 5], [5, 6], [6, 7], [7, 8],
        [5, 9], [9, 10], [10, 11], [11, 12],
        [9, 13], [13, 14], [14, 15], [15, 16],
        [13, 17], [17, 18], [18, 19], [19, 20],
        [0, 17]
      ];
      ctx.lineWidth = 2;
      ctx.strokeStyle = tips.length > 0 ? "rgba(255, 120, 0, 0.65)" : "rgba(0, 229, 255, 0.45)";
      connections.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
        ctx.stroke();
      });

      // Draw joint dots
      pts.forEach((pt, jIdx) => {
        if ([4, 8, 12, 16, 20].includes(jIdx)) return;
        ctx.fillStyle = "rgba(0, 229, 255, 0.7)";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, 2 * Math.PI);
        ctx.fill();
      });

      // Draw fingertip indicators
      [4, 8, 12, 16, 20].forEach(tidx => {
        const isEmitter = tips.includes(tidx);
        const pt = pts[tidx];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isEmitter ? 7 : 4, 0, 2 * Math.PI);
        ctx.fillStyle = isEmitter ? "#ffea00" : "rgba(0, 229, 255, 0.8)";
        ctx.fill();
        ctx.lineWidth = isEmitter ? 2.5 : 1;
        ctx.strokeStyle = isEmitter ? "#ff3300" : "#00e5ff";
        ctx.stroke();
      });

      const prev = f5PrevPts[hIdx] || pts;

      tips.forEach(tidx => {
        const tip = pts[tidx]; if (!tip) return;
        totalEmitters++;

        const pt = prev[tidx] || tip;
        const dx = (tip.x - pt.x) / F5_SKALA;
        const dy = (tip.y - pt.y) / F5_SKALA;

        const spawnY = tip.y - handSize * F5_TINGGI_LAHIR;
        const cx = tip.x / F5_SKALA;
        const cy = spawnY / F5_SKALA;
        const radius = Math.max(1.5, handSize * F5_RADIUS / F5_SKALA) * skala;

        f5Lahir(cx, cy, Math.round(F5_SPAWN * skala), radius, dx, dy);
      });

      f5PrevPts[hIdx] = pts;
    });
  } else {
    gestureLabel = "-";
    f5PrevPts = [];
  }

  // === ✏️ 1 JARI (TELUNJUK): TAHAN 3 DETIK BARU NULIS DESIGN AKTIFF (TANPA BUG LOOP) ===
  if (isAny1FingerTunjuk && tunjukTipPt) {
    if (f5IsDrawUnlocked) {
      gestureLabel = "✏️ 1 Jari — Nulis Design / Melukis (Aktif)!";
      if (f5IsDrawMode) {
        const lastP = f5TrailPoints[f5TrailPoints.length - 1];
        if (!lastP || Math.hypot(tunjukTipPt.x - lastP.x, tunjukTipPt.y - lastP.y) > 3) {
          f5TrailPoints.push({ x: tunjukTipPt.x, y: tunjukTipPt.y, t: now });
          if (f5TrailPoints.length > 500) f5TrailPoints.shift();
        }
      }
    } else {
      if (f5HoldTunjukStart === null) f5HoldTunjukStart = now;
      const tahanTunjukSec = now - f5HoldTunjukStart;
      const sisaDraw = 3.0 - tahanTunjukSec;

      if (sisaDraw > 0) {
        gestureLabel = `☝️ 1 Jari (Nulis Design dalam ${Math.ceil(sisaDraw)}s...)`;
        // Draw progress ring around index fingertip
        ctx.save();
        ctx.beginPath();
        ctx.arc(tunjukTipPt.x, tunjukTipPt.y, 24, -Math.PI / 2, -Math.PI / 2 + (1.0 - sisaDraw / 3.0) * 2 * Math.PI);
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#00e5ff";
        ctx.stroke();
        ctx.restore();
      } else {
        f5IsDrawUnlocked = true;
        gestureLabel = "✏️ Mode Nulis Design Aktif!";
      }
    }
  } else {
    f5HoldTunjukStart = null;
    f5IsDrawUnlocked = false;
  }

  // === 🖐️ TANGAN TERBUKA: HAND TRACKING & FIRE BURST ANIMATION ===
  if (openHandsCount > 0) {
    if (!gestureLabel.includes("✏️")) {
      gestureLabel = "🖐️ Tangan Terbuka (Hand Tracking & Fire Burst)";
    }
  }

  // Draw Glowing Hand Skeleton & Animated Fingertip Pulse Nodes Overlay
  if (hands && hands.length > 0) {
    const f5SkeletonPairs = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]
    ];

    hands.forEach(h => {
      const pts = h.keypoints.map(kp => f5MapPoint(kp, cw, ch, vw, vh));
      ctx.save();
      ctx.strokeStyle = "rgba(255, 102, 0, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "#ff6600";
      ctx.shadowBlur = 10;

      f5SkeletonPairs.forEach(([a, b]) => {
        if (pts[a] && pts[b]) {
          ctx.beginPath();
          ctx.moveTo(pts[a].x, pts[a].y);
          ctx.lineTo(pts[b].x, pts[b].y);
          ctx.stroke();
        }
      });

      // Animated Glowing Fingertip Nodes
      [4, 8, 12, 16, 20].forEach((idx, fIdx) => {
        const pt = pts[idx];
        if (pt) {
          const pulseR = 6 + Math.sin(now * 8 + fIdx) * 2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pulseR, 0, Math.PI * 2);
          ctx.fillStyle = "#ffcc00";
          ctx.shadowColor = "#ffaa00";
          ctx.shadowBlur = 12;
          ctx.fill();
        }
      });
      ctx.restore();
    });
  }

  // Advance physics & render fire
  f5Maju(dt, now);
  f5Render(ctx, cw, ch);

  // === ✏️ DRAW 1-FINGER TRAIL ("NULIS DESIGN") ===
  if (f5TrailPoints.length > 1) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Outer glow pass
    ctx.strokeStyle = "#ff5500";
    ctx.shadowColor = "#ffaa00";
    ctx.shadowBlur = 14;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(f5TrailPoints[0].x, f5TrailPoints[0].y);
    for (let i = 1; i < f5TrailPoints.length; i++) {
      ctx.lineTo(f5TrailPoints[i].x, f5TrailPoints[i].y);
    }
    ctx.stroke();

    // Inner bright core pass
    ctx.strokeStyle = "#ffffff";
    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 6;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // White Flash Effect on Screenshot
  if (now < f5KilatSampai) {
    const alpha = (f5KilatSampai - now) / 0.35;
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1.0, alpha)})`;
    ctx.fillRect(0, 0, cw, ch);
  }

  // 📸 2-Second Screenshot Toast Overlay (Retro Lens Style)
  if (now < f5ToastUntil) {
    ctx.save();
    const bw = 360, bh = 44;
    const bx = (cw - bw) / 2, by = 35;
    ctx.fillStyle = "rgba(10, 0, 15, 0.88)";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 8);
    else ctx.rect(bx, by, bw, bh);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 15px sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("📸 SCREENSHOT TERSIMPAN AUTOMATIS!", cw / 2, by + 22);
    ctx.restore();
  }

  // Count active particles
  let alive = 0;
  for (let i = 0; i < F5_MAKS; i++) if (f5hidup[i] > 0) alive++;

  // Update sidebar stats
  const e1 = document.getElementById("res-mode5-gesture");
  const e2 = document.getElementById("res-mode5-hands");
  const e3 = document.getElementById("res-mode5-particles");
  const e4 = document.getElementById("res-mode5-emitters");
  if (e1) e1.textContent = gestureLabel;
  if (e2) e2.textContent = hands ? hands.length : 0;
  if (e3) e3.textContent = alive;
  if (e4) e4.textContent = totalEmitters;
}

// --- Mode 5 Controls & Snapshot
function setFireIntensity(val) {
  f5Intensity = parseFloat(val) / 100;
  const e = document.getElementById("fire-intensity-val");
  if (e) e.textContent = Math.round(f5Intensity * 100) + "%";
}
function setFireSize(val) {
  f5SizeScale = parseFloat(val) / 100;
  const e = document.getElementById("fire-size-val");
  if (e) e.textContent = Math.round(f5SizeScale * 100) + "%";
}
function setFireShowCamera(val) { f5ShowCamera = val; }
function setFireDrawMode(val) { f5IsDrawMode = val; }
function clearFireTrail() { f5TrailPoints = []; }

function takeFireSnapshot(tag = "fire_art") {
  const canvas = document.getElementById("canvas-fire");
  if (!canvas) return;
  f5KilatSampai = performance.now() / 1000 + 0.35;
  try {
    const link = document.createElement("a");
    link.download = `${tag}_${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  } catch (err) { }
}

// untuk gunakan manual seperti [C] apus design, [S] ambil screenshot
window.addEventListener("keydown", (e) => {
  if (currentMode !== "mode5") return;
  const k = e.key.toLowerCase();
  if (k === "c") clearFireTrail();
  if (k === "s") takeFireSnapshot("manual_snap");
});

window.setFireIntensity = setFireIntensity;
window.setFireSize = setFireSize;
window.setFireShowCamera = setFireShowCamera;
window.setFireDrawMode = setFireDrawMode;
window.clearFireTrail = clearFireTrail;
window.takeFireSnapshot = takeFireSnapshot;

// ==========================================
// DUAL PLAYER SEPARATION UTILITY (MODE 6 & 7)
// ==========================================
function m67SeparatePlayers(hands) {
  if (!hands || hands.length === 0) {
    return { p1Hands: [], p2Hands: [] };
  }

  const handsWithPos = hands.map(h => {
    const wrist = h.keypoints[0];
    const screenX = 1 - (wrist.x / (activeVideo ? activeVideo.videoWidth || 960 : 960));
    return { hand: h, screenX, wrist };
  });

  handsWithPos.sort((a, b) => a.screenX - b.screenX);

  const p1Hands = [];
  const p2Hands = [];

  if (handsWithPos.length === 1) {
    if (handsWithPos[0].screenX <= 0.5) {
      p1Hands.push(handsWithPos[0].hand);
    } else {
      p2Hands.push(handsWithPos[0].hand);
    }
  } else {
    handsWithPos.forEach(item => {
      if (item.screenX <= 0.5) {
        p1Hands.push(item.hand);
      } else {
        p2Hands.push(item.hand);
      }
    });

    if (p1Hands.length === 0 && handsWithPos.length > 0) {
      p1Hands.push(handsWithPos[0].hand);
    }
    if (p2Hands.length === 0 && handsWithPos.length > 1) {
      p2Hands.push(handsWithPos[handsWithPos.length - 1].hand);
    }
  }

  return { p1Hands, p2Hands };
}

const SKELETON_PAIRS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17]
];

function detectGestureName(hand) {
  if (!hand || !hand.keypoints) return "UNKNOWN";
  const fc = f5JariTerbuka(hand);
  if (fc === 0) return "✊ FIST (Tinju)";
  if (fc === 1) return "☝️ POINT (Telunjuk)";
  if (fc === 2) return "✌️ PEACE (2 Jari)";
  if (fc === 3) return "🤟 THREE FINGERS";
  if (fc >= 4) return "🖐️ OPEN HAND";
  return `${fc} FINGERS`;
}

// ==========================================
// MODE 6: DUAL VISION — 2 PLAYER HAND TRACKING
// ==========================================
function renderMode6(faces, hands) {
  const canvas = document.getElementById("canvas-mode6");
  const video = document.getElementById("video-mode6");
  if (!canvas || !video) return;

  const ctx = canvas.getContext("2d");
  const vw = video.videoWidth || 960;
  const vh = video.videoHeight || 540;

  if (canvas.width !== video.clientWidth || canvas.height !== video.clientHeight) {
    canvas.width = video.clientWidth || 960;
    canvas.height = video.clientHeight || 540;
  }
  const cw = canvas.width;
  const ch = canvas.height;

  ctx.clearRect(0, 0, cw, ch);

  const { p1Hands, p2Hands } = m67SeparatePlayers(hands);

  const showSkeleton = document.getElementById("chk-m6-skeleton") ? document.getElementById("chk-m6-skeleton").checked : true;
  const showBBox = document.getElementById("chk-m6-bbox") ? document.getElementById("chk-m6-bbox").checked : true;

  function mapPt(kp) {
    const scale = Math.max(cw / vw, ch / vh);
    const offsetX = (cw - vw * scale) / 2;
    const offsetY = (ch - vh * scale) / 2;
    const px = cw - (kp.x * scale + offsetX);
    const py = kp.y * scale + offsetY;
    return { x: px, y: py };
  }

  function drawPlayer(playerHands, colorHex, glowHex, playerLabel) {
    if (!playerHands || playerHands.length === 0) return { gesture: "-", fingers: 0, posStr: "(0, 0)", status: "SEARCHING" };

    let totalFingers = 0;
    let mainGesture = "-";
    let firstPos = "(0, 0)";

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    playerHands.forEach((hand, hIdx) => {
      const fingers = f5JariTerbuka(hand);
      totalFingers += fingers;
      if (hIdx === 0) mainGesture = detectGestureName(hand);

      const pts = hand.keypoints.map(kp => mapPt(kp));
      if (hIdx === 0 && pts[0]) {
        firstPos = `(${Math.round(pts[0].x)}, ${Math.round(pts[0].y)})`;
      }

      pts.forEach(pt => {
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      });

      if (showSkeleton) {
        ctx.save();
        ctx.strokeStyle = colorHex;
        ctx.lineWidth = 3;
        ctx.shadowColor = glowHex;
        ctx.shadowBlur = 10;

        SKELETON_PAIRS.forEach(([i, j]) => {
          if (pts[i] && pts[j]) {
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        });

        pts.forEach((pt, idx) => {
          const isTip = [4, 8, 12, 16, 20].includes(idx);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isTip ? 7 : 4, 0, Math.PI * 2);
          ctx.fillStyle = isTip ? "#ffffff" : colorHex;
          ctx.fill();
          if (isTip) {
            ctx.strokeStyle = colorHex;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        });
        ctx.restore();
      }
    });

    if (showBBox && minX !== Infinity) {
      const pad = 20;
      const bx = Math.max(0, minX - pad);
      const by = Math.max(0, minY - pad);
      const bw = Math.min(cw - bx, (maxX - minX) + pad * 2);
      const bh = Math.min(ch - by, (maxY - minY) + pad * 2);

      ctx.save();
      ctx.strokeStyle = colorHex;
      ctx.lineWidth = 2;
      ctx.shadowColor = glowHex;
      ctx.shadowBlur = 12;
      ctx.strokeRect(bx, by, bw, bh);

      ctx.fillStyle = colorHex;
      ctx.fillRect(bx, by - 24, 110, 24);
      ctx.fillStyle = "#000000";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(playerLabel, bx + 8, by - 7);
      ctx.restore();
    }

    return {
      gesture: mainGesture,
      fingers: totalFingers,
      posStr: firstPos,
      status: "ONLINE ●"
    };
  }

  const p1Res = drawPlayer(p1Hands, "#00f0ff", "rgba(0,240,255,0.8)", "PLAYER 1");
  const p2Res = drawPlayer(p2Hands, "#ff007f", "rgba(255,0,127,0.8)", "PLAYER 2");

  const updateEl = (id, text, color) => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = text;
      if (color) el.style.color = color;
    }
  };

  updateEl("res-m6-p1-gesture", p1Res.gesture);
  updateEl("res-m6-p1-fingers", p1Res.fingers);
  updateEl("res-m6-p1-hands", p1Hands.length);
  updateEl("res-m6-p1-pos", p1Res.posStr);
  updateEl("res-m6-p1-status", p1Res.status, p1Res.status.includes("ONLINE") ? "#00f0ff" : "#888");

  updateEl("res-m6-p2-gesture", p2Res.gesture);
  updateEl("res-m6-p2-fingers", p2Res.fingers);
  updateEl("res-m6-p2-hands", p2Hands.length);
  updateEl("res-m6-p2-pos", p2Res.posStr);
  updateEl("res-m6-p2-status", p2Res.status, p2Res.status.includes("ONLINE") ? "#ff007f" : "#888");
}

function takeMode6Snapshot() {
  const canvas = document.getElementById("canvas-mode6");
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = `dual_vision_${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

// ==========================================
// MODE 7: ENERGY DUEL — 2 PLAYER BATTLE
// ==========================================
let m7P1HP = 100;
let m7P2HP = 100;
let m7P1Score = 0;
let m7P2Score = 0;
let m7Round = 1;
let m7CollisionRatio = 0.5;
let m7Particles = [];
let m7Winner = null;
let m7ResetTimer = 0;

function resetDuelBattle() {
  m7P1HP = 100;
  m7P2HP = 100;
  m7CollisionRatio = 0.5;
  m7Particles = [];
  m7Winner = null;
  m7ResetTimer = 0;

  const logEl = document.getElementById("m7-duel-action-log");
  if (logEl) {
    logEl.textContent = "🔥 SEIMBANG / READY TO CLASH!";
    logEl.style.color = "#00ff99";
  }
}

function takeDuelSnapshot() {
  const canvas = document.getElementById("canvas-mode7");
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = `energy_duel_${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function renderMode7(faces, hands) {
  const canvas = document.getElementById("canvas-mode7");
  const video = document.getElementById("video-mode7");
  if (!canvas || !video) return;

  const ctx = canvas.getContext("2d");
  const vw = video.videoWidth || 960;
  const vh = video.videoHeight || 540;

  if (canvas.width !== video.clientWidth || canvas.height !== video.clientHeight) {
    canvas.width = video.clientWidth || 960;
    canvas.height = video.clientHeight || 540;
  }
  const cw = canvas.width;
  const ch = canvas.height;

  ctx.clearRect(0, 0, cw, ch);

  const { p1Hands, p2Hands } = m67SeparatePlayers(hands);

  function mapPt(kp) {
    const scale = Math.max(cw / vw, ch / vh);
    const offsetX = (cw - vw * scale) / 2;
    const offsetY = (ch - vh * scale) / 2;
    return { x: cw - (kp.x * scale + offsetX), y: kp.y * scale + offsetY };
  }

  let p1Pos = null, p1Gesture = "NONE";
  let p2Pos = null, p2Gesture = "NONE";

  if (p1Hands.length > 0 && p1Hands[0].keypoints) {
    const pt = mapPt(p1Hands[0].keypoints[9]);
    p1Pos = pt;
    p1Gesture = detectGestureName(p1Hands[0]);
  }

  if (p2Hands.length > 0 && p2Hands[0].keypoints) {
    const pt = mapPt(p2Hands[0].keypoints[9]);
    p2Pos = pt;
    p2Gesture = detectGestureName(p2Hands[0]);
  }

  const now = performance.now() / 1000;

  if (m7Winner) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 0, cw, ch);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowBlur = 20;

    if (m7Winner === "P1") {
      ctx.fillStyle = "#00f0ff";
      ctx.shadowColor = "#00f0ff";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText("🏆 PLAYER 1 VICTORIOUS!", cw / 2, ch / 2 - 20);
    } else {
      ctx.fillStyle = "#ff007f";
      ctx.shadowColor = "#ff007f";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText("🏆 PLAYER 2 VICTORIOUS!", cw / 2, ch / 2 - 20);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px sans-serif";
    const timeLeft = Math.max(0, Math.ceil(m7ResetTimer - now));
    ctx.fillText(`Round baru dalam ${timeLeft}s...`, cw / 2, ch / 2 + 30);
    ctx.restore();

    if (now >= m7ResetTimer) {
      m7Round++;
      resetDuelBattle();
    }
    return;
  }

  let actionLogText = "🔥 READY TO CLASH!";
  let actionLogColor = "#00ff99";

  if (p1Pos || p2Pos) {
    let p1Pushes = 0, p1Shields = false;
    if (p1Gesture.includes("FIST")) {
      m7P1HP = Math.min(100, m7P1HP + 0.15);
      actionLogText = "⚡ P1 CHARGING ENERGY!";
      actionLogColor = "#00f0ff";
    } else if (p1Gesture.includes("OPEN")) {
      p1Pushes = 0.006;
      actionLogText = "💥 P1 ENERGY BLAST!";
      actionLogColor = "#00f0ff";
    } else if (p1Gesture.includes("POINT")) {
      p1Pushes = 0.012;
      actionLogText = "🎯 P1 LASER BEAM!";
      actionLogColor = "#00f0ff";
    } else if (p1Gesture.includes("PEACE")) {
      p1Shields = true;
      actionLogText = "🛡️ P1 SHIELD DEFENSE!";
      actionLogColor = "#00f0ff";
    }

    let p2Pushes = 0, p2Shields = false;
    if (p2Gesture.includes("FIST")) {
      m7P2HP = Math.min(100, m7P2HP + 0.15);
      actionLogText = "⚡ P2 CHARGING ENERGY!";
      actionLogColor = "#ff007f";
    } else if (p2Gesture.includes("OPEN")) {
      p2Pushes = 0.006;
      actionLogText = "💥 P2 ENERGY BLAST!";
      actionLogColor = "#ff007f";
    } else if (p2Gesture.includes("POINT")) {
      p2Pushes = 0.012;
      actionLogText = "🎯 P2 LASER BEAM!";
      actionLogColor = "#ff007f";
    } else if (p2Gesture.includes("PEACE")) {
      p2Shields = true;
      actionLogText = "🛡️ P2 SHIELD DEFENSE!";
      actionLogColor = "#ff007f";
    }

    if (p1Pos && p2Pos) {
      if (p1Pushes > 0 && p2Shields) p1Pushes *= 0.2;
      if (p2Pushes > 0 && p1Shields) p2Pushes *= 0.2;

      m7CollisionRatio += (p1Pushes - p2Pushes);
      m7CollisionRatio = Math.max(0.1, Math.min(0.9, m7CollisionRatio));

      if (m7CollisionRatio > 0.75 && !p2Shields) {
        m7P2HP = Math.max(0, m7P2HP - (p1Pushes * 35));
      }
      if (m7CollisionRatio < 0.25 && !p1Shields) {
        m7P1HP = Math.max(0, m7P1HP - (p2Pushes * 35));
      }
    }
  }

  if (m7P1HP <= 0) {
    m7Winner = "P2";
    m7P2Score++;
    m7ResetTimer = now + 3.0;
  } else if (m7P2HP <= 0) {
    m7Winner = "P1";
    m7P1Score++;
    m7ResetTimer = now + 3.0;
  }
  // SEKARANG MODE 8 YANG LAGI VIRAL
  const defaultP1 = { x: cw * 0.2, y: ch * 0.5 };
  const defaultP2 = { x: cw * 0.8, y: ch * 0.5 };
  const pos1 = p1Pos || defaultP1;
  const pos2 = p2Pos || defaultP2;

  const cx = pos1.x + (pos2.x - pos1.x) * m7CollisionRatio;
  const cy = pos1.y + (pos2.y - pos1.y) * m7CollisionRatio;

  ctx.save();
  ctx.beginPath();
  ctx.arc(pos1.x, pos1.y, 35, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 240, 255, 0.35)";
  ctx.shadowColor = "#00f0ff";
  ctx.shadowBlur = 25;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(pos2.x, pos2.y, 35, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 0, 127, 0.35)";
  ctx.shadowColor = "#ff007f";
  ctx.shadowBlur = 25;
  ctx.fill();
  ctx.restore();

  ctx.save();
  const grad = ctx.createLinearGradient(pos1.x, pos1.y, pos2.x, pos2.y);
  grad.addColorStop(0, "#00f0ff");
  grad.addColorStop(m7CollisionRatio, "#ffffff");
  grad.addColorStop(1, "#ff007f");

  ctx.strokeStyle = grad;
  ctx.lineWidth = 14;
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.moveTo(pos1.x, pos1.y);
  ctx.lineTo(pos2.x, pos2.y);
  ctx.stroke();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pos1.x, pos1.y);
  const steps = 8;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const lx = pos1.x + (pos2.x - pos1.x) * t;
    const ly = pos1.y + (pos2.y - pos1.y) * t + (Math.random() - 0.5) * 24;
    ctx.lineTo(lx, ly);
  }
  ctx.lineTo(pos2.x, pos2.y);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 28 + Math.random() * 8, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#ffcc00";
  ctx.shadowBlur = 30;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 45, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 204, 0, 0.7)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 4; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 3 + Math.random() * 6;
    m7Particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 1.0,
      color: Math.random() > 0.5 ? "#00f0ff" : "#ff007f"
    });
  }

  ctx.save();
  for (let i = m7Particles.length - 1; i >= 0; i--) {
    const p = m7Particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.04;
    if (p.life <= 0) {
      m7Particles.splice(i, 1);
      continue;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.life * 4, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.fill();
  }
  ctx.restore();

  const p1Bar = document.getElementById("m7-p1-hp-bar");
  const p1Txt = document.getElementById("m7-p1-hp-text");
  const p2Bar = document.getElementById("m7-p2-hp-bar");
  const p2Txt = document.getElementById("m7-p2-hp-text");
  const scoreTxt = document.getElementById("m7-score-badge");
  const roundTxt = document.getElementById("m7-round-badge");
  const logEl = document.getElementById("m7-duel-action-log");

  if (p1Bar) p1Bar.style.width = Math.round(m7P1HP) + "%";
  if (p1Txt) p1Txt.textContent = Math.round(m7P1HP) + "%";
  if (p2Bar) p2Bar.style.width = Math.round(m7P2HP) + "%";
  if (p2Txt) p2Txt.textContent = Math.round(m7P2HP) + "%";
  if (scoreTxt) scoreTxt.textContent = `${m7P1Score} - ${m7P2Score}`;
  if (roundTxt) roundTxt.textContent = `ROUND ${m7Round}`;
  if (logEl) {
    logEl.textContent = actionLogText;
    logEl.style.color = actionLogColor;
  }
}

window.takeMode6Snapshot = takeMode6Snapshot;
window.resetDuelBattle = resetDuelBattle;
window.takeDuelSnapshot = takeDuelSnapshot;

// ==========================================
// MODE 8: TREND EFEK GESTUR (BADAI PETIR, HUJAN, LOVE, DISKO)
// ==========================================
let m8_history = [];
let m8_lastSeen = { rain: 0, storm: 0, love: 0, disco: 0 };
let m8_power = { rain: 1, storm: 1, love: 1, disco: 1 };
let m8_override = null;

// Rain & Storm state
let m8_rainDrops = [];
let m8_stormIntensity = 0;
let m8_nextBolt = 0;
let m8_bolt = null;
let m8_boltTime = -10;
let m8_wasStormActive = false;

// Love state
let m8_hearts = [];
let m8_spawnTick = 0;
const M8_HEART_PALETTE = [
  { fill: "rgb(255, 182, 203)", outline: "rgb(230, 100, 140)" },
  { fill: "rgb(255, 140, 180)", outline: "rgb(220, 70, 120)" },
  { fill: "rgb(255, 190, 230)", outline: "rgb(230, 110, 170)" },
  { fill: "rgb(255, 205, 190)", outline: "rgb(235, 135, 120)" },
  { fill: "rgb(255, 170, 210)", outline: "rgb(225, 90, 150)" }
];

// Disco state
let m8_discoIntensity = 0;
const M8_LASER_COLORS = [
  "rgb(0, 255, 0)",
  "rgb(255, 0, 0)",
  "rgb(0, 255, 255)",
  "rgb(255, 0, 255)",
  "rgb(255, 255, 0)"
];

function m8_hsvToRgb(h, s, v) {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  let r, g, b;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function m8_dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function m8_handSize(pts) {
  return m8_dist(pts[0], pts[9]) + 1e-6;
}

function m8_fingerExtended(pts, tip, pip) {
  return m8_dist(pts[tip], pts[0]) > m8_dist(pts[pip], pts[0]) * 1.05;
}

function m8_handState(pts) {
  const pinkyMcp = pts[17];
  const thumb = m8_dist(pts[4], pinkyMcp) > m8_dist(pts[3], pinkyMcp) * 1.05;
  return {
    thumb,
    index: m8_fingerExtended(pts, 8, 6),
    middle: m8_fingerExtended(pts, 12, 10),
    ring: m8_fingerExtended(pts, 16, 14),
    pinky: m8_fingerExtended(pts, 20, 18)
  };
}

function m8_isRock(pts) {
  const s = m8_handState(pts);
  return s.index && s.pinky && !s.middle && !s.ring;
}

function m8_isThumbsDown(pts) {
  const s = m8_handState(pts);
  const folded = !(s.index || s.middle || s.ring || s.pinky);
  const thumbTipY = pts[4].y;
  const lowestOther = Math.max(pts[0].y, pts[5].y, pts[9].y, pts[13].y, pts[17].y);
  return s.thumb && folded && thumbTipY > lowestOther;
}

function m8_isFist(pts) {
  const s = m8_handState(pts);
  const folded = !(s.index || s.middle || s.ring || s.pinky);
  const hs = m8_handSize(pts);
  const thumbNotDown = pts[4].y <= pts[5].y + 0.35 * hs;
  const thumbNotHeart = m8_dist(pts[4], pts[8]) > 0.25 * hs || !s.thumb;
  return folded && !s.thumb && thumbNotDown && thumbNotHeart;
}

function m8_isFingerHeart(pts) {
  const s = m8_handState(pts);
  const close = m8_dist(pts[4], pts[8]) < m8_handSize(pts) * 0.40;
  return close && !(s.middle || s.ring || s.pinky);
}

function m8_twoHandHeart(allPts) {
  if (allPts.length < 2) return null;
  const a = allPts[0];
  const b = allPts[1];
  const hs = (m8_handSize(a) + m8_handSize(b)) / 2;
  const thumbD = m8_dist(a[4], b[4]);
  const indexD = m8_dist(a[8], b[8]);
  const indexAbove = a[8].y < a[4].y && b[8].y < b[4].y;
  if (thumbD < hs * 0.9 && indexD < hs * 0.9 && indexAbove) {
    return {
      x: (a[4].x + b[4].x + a[8].x + b[8].x) / 4,
      y: (a[4].y + b[4].y + a[8].y + b[8].y) / 4
    };
  }
  return null;
}

function m8_jagged(x, y, steps, stepH, spread, drift = 0) {
  const pts = [{ x, y }];
  for (let i = 0; i < steps; i++) {
    x += (Math.random() * 2 - 1) * spread + drift;
    y += stepH * (0.6 + Math.random() * 0.6);
    pts.push({ x, y });
  }
  return pts;
}

function m8_makeBolt(w, h) {
  const main = m8_jagged(
    w * (0.1 + Math.random() * 0.8),
    0,
    6 + Math.floor(Math.random() * 4),
    h / 8,
    Math.max(4, w * 0.05)
  );
  const paths = [main];
  for (let b = 0; b < 2; b++) {
    const idx = 2 + Math.floor(Math.random() * Math.max(1, main.length - 3));
    const origin = main[idx];
    const dir = Math.random() < 0.5 ? -1 : 1;
    paths.push(
      m8_jagged(
        origin.x,
        origin.y,
        2 + Math.floor(Math.random() * 3),
        h / 12,
        Math.max(3, w * 0.04),
        dir * w * 0.03
      )
    );
  }
  return paths;
}

function m8_updateDrawRainStorm(ctx, w, h, active, isStorm, power, now) {
  const S = w / 640;
  const target = active ? 1.0 : 0.0;
  m8_stormIntensity += (target - m8_stormIntensity) * 0.14;

  if (active) {
    if (isStorm && !m8_wasStormActive) {
      m8_nextBolt = now + 0.15 + Math.random() * 0.45;
    }
    const dropCount = (isStorm ? 20 : 12) * power;
    for (let i = 0; i < dropCount; i++) {
      m8_rainDrops.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 30,
        speed: (isStorm ? 22 + Math.random() * 16 : 16 + Math.random() * 14) * S,
        len: (isStorm ? 20 + Math.random() * 22 : 14 + Math.random() * 18) * S
      });
    }
    if (isStorm && now >= m8_nextBolt) {
      m8_bolt = m8_makeBolt(w, h);
      m8_boltTime = now;
      m8_nextBolt = now + (0.55 + Math.random() * 1.1) / power;
    }
  }
  m8_wasStormActive = active && isStorm;

  if (m8_stormIntensity > 0.02) {
    ctx.save();
    ctx.fillStyle = isStorm
      ? `rgba(12, 22, 48, ${0.52 * m8_stormIntensity})`
      : `rgba(20, 40, 80, ${0.32 * m8_stormIntensity})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Draw rain drops
  if (m8_rainDrops.length > 0) {
    ctx.save();
    ctx.strokeStyle = isStorm ? "rgba(190, 225, 255, 0.8)" : "rgba(160, 210, 255, 0.72)";
    ctx.lineWidth = Math.max(1, 1.8 * S);
    ctx.beginPath();
    const alive = [];
    for (let i = 0; i < m8_rainDrops.length; i++) {
      const d = m8_rainDrops[i];
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3 * S, d.y + d.len);
      d.x -= (isStorm ? 3.5 : 2) * S;
      d.y += d.speed;
      if (d.y < h + 40) alive.push(d);
    }
    ctx.stroke();
    ctx.restore();
    m8_rainDrops = alive;
  }

  // Draw lightning bolt & thunder flash
  const age = now - m8_boltTime;
  if (m8_bolt && age < 0.35) {
    if (age < 0.22 && !(age > 0.09 && age < 0.12)) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      m8_bolt.forEach((pts, idx) => {
        const k = idx === 0 ? 1.0 : 0.6;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);

        ctx.strokeStyle = "rgba(80, 160, 255, 0.7)";
        ctx.lineWidth = Math.max(2, 11 * S * k);
        ctx.shadowColor = "#66ccff";
        ctx.shadowBlur = 20;
        ctx.stroke();

        ctx.strokeStyle = "rgba(180, 230, 255, 0.9)";
        ctx.lineWidth = Math.max(1, 5 * S * k);
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(1, 2 * S * k);
        ctx.stroke();
      });
      ctx.restore();
    }

    const flash =
      0.55 * Math.max(0, 1 - age / 0.35) +
      0.25 * Math.max(0, 1 - Math.abs(age - 0.13) / 0.06);
    if (flash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(235, 245, 255, ${Math.min(0.75, flash)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
}

function m8_drawCuteHeart(ctx, cx, cy, size, fill, outline, face = true) {
  if (size < 2) return;
  ctx.save();
  ctx.beginPath();
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    const px = cx + (x / 16) * size;
    const py = cy + (y / 16) * size;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(1, size / 9);
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Glossy highlight
  ctx.beginPath();
  ctx.ellipse(
    cx - size * 0.45,
    cy - size * 0.32,
    Math.max(1, size * 0.18),
    Math.max(1, size * 0.10),
    -0.6,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fill();

  if (face && size >= 15) {
    const eyeR = Math.max(1.2, size * 0.09);
    const ey = cy + size * 0.08;
    [-1, 1].forEach(sx => {
      ctx.beginPath();
      ctx.arc(cx + sx * size * 0.52, cy + size * 0.28, Math.max(1, size * 0.11), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 130, 160, 0.7)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx + sx * size * 0.30, ey, eyeR, 0, Math.PI * 2);
      ctx.fillStyle = "rgb(50, 30, 60)";
      ctx.fill();
    });

    ctx.beginPath();
    ctx.arc(cx, cy + size * 0.24, Math.max(1, size * 0.10), 0, Math.PI);
    ctx.strokeStyle = "rgb(50, 30, 60)";
    ctx.lineWidth = Math.max(1, size / 16);
    ctx.stroke();
  }
  ctx.restore();
}

function m8_drawSparkle(ctx, cx, cy, s, color) {
  const k = 0.28;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.lineTo(cx + s * k, cy - s * k);
  ctx.lineTo(cx + s, cy);
  ctx.lineTo(cx + s * k, cy + s * k);
  ctx.lineTo(cx, cy + s);
  ctx.lineTo(cx - s * k, cy + s * k);
  ctx.lineTo(cx - s, cy);
  ctx.lineTo(cx - s * k, cy - s * k);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function m8_updateDrawLove(ctx, w, h, active, heartPts, bigPts, S, now) {
  if (active) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 60, 150, 0.16)";
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    m8_spawnTick++;
    if (m8_spawnTick % 2 === 0 && m8_hearts.length < 75) {
      // Spawn from bottom
      for (let i = 0; i < 2; i++) {
        const pal = M8_HEART_PALETTE[Math.floor(Math.random() * M8_HEART_PALETTE.length)];
        m8_hearts.push({
          kind: "heart",
          x: Math.random() * w,
          y: h + 30,
          vx: (Math.random() * 2 - 1) * 0.8 * S,
          vy: -(2.5 + Math.random() * 3.5) * S,
          size: (14 + Math.random() * 24) * S,
          life: 90 + Math.floor(Math.random() * 50),
          phase: Math.random() * 6.28,
          fill: pal.fill,
          outline: pal.outline
        });
      }
      // Spawn near detected heart hands
      heartPts.forEach(([hx, hy, cnt]) => {
        for (let i = 0; i < cnt; i++) {
          const pal = M8_HEART_PALETTE[Math.floor(Math.random() * M8_HEART_PALETTE.length)];
          m8_hearts.push({
            kind: Math.random() < 0.7 ? "heart" : "spark",
            x: hx + (Math.random() * 2 - 1) * 50 * S,
            y: hy + (Math.random() * 2 - 1) * 50 * S,
            vx: (Math.random() * 2 - 1) * 1.2 * S,
            vy: -(2 + Math.random() * 2.5) * S,
            size: (8 + Math.random() * 14) * S,
            life: 35 + Math.floor(Math.random() * 30),
            phase: Math.random() * 6.28,
            fill: pal.fill,
            outline: pal.outline
          });
        }
      });
    }
  }

  const alive = [];
  for (let i = 0; i < m8_hearts.length; i++) {
    const p = m8_hearts[i];
    p.x += p.vx + Math.sin(now * 3 + p.phase) * 1.4 * S;
    p.y += p.vy;
    p.phase += 0.15;
    p.life--;
    if (p.life > 0 && p.y > -60) {
      const s = p.size * Math.min(1.0, p.life / 20);
      if (p.kind === "heart") {
        m8_drawCuteHeart(ctx, p.x, p.y, s, p.fill, p.outline, true);
      } else {
        const twinkle = 0.6 + 0.4 * Math.sin(p.phase * 2);
        const col = Math.floor(p.phase) % 2 === 0 ? "#ffffff" : "#ffe680";
        m8_drawSparkle(ctx, p.x, p.y, s * 0.9 * twinkle, col);
      }
      alive.push(p);
    }
  }
  m8_hearts = alive;

  if (active) {
    bigPts.forEach(([bx, by]) => {
      const pulse = 1 + 0.12 * Math.sin(now * 9);
      const size = 28 * S * pulse;
      const cy = by - 60 * S;
      m8_drawCuteHeart(ctx, bx, cy, size, "rgb(255, 182, 203)", "rgb(230, 100, 140)", true);
      for (let k = 0; k < 2; k++) {
        const a = now * 3 + k * Math.PI;
        m8_drawSparkle(ctx, bx + Math.cos(a) * 50 * S, cy + Math.sin(a) * 40 * S, 7 * S, "#ffffff");
      }
    });
  }
}

function m8_updateDrawDisco(ctx, w, h, active, power, now) {
  const S = w / 640;
  m8_discoIntensity += ((active ? 1.0 : 0.0) - m8_discoIntensity) * 0.15;
  if (m8_discoIntensity < 0.02) return;

  const I = m8_discoIntensity;
  const hue = (now * 1.5) % 1.0;
  const [r, g, b] = m8_hsvToRgb(hue, 1, 1);
  const beat = Math.sin(now * 22) > 0;

  ctx.save();
  ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(beat ? 0.36 : 0.16) * I})`;
  ctx.fillRect(0, 0, w, h);

  // Spotlight beams
  ctx.globalCompositeOperation = "lighter";
  const n = 6;
  for (let i = 0; i < n; i++) {
    const x0 = w * (i + 0.5) / n;
    const x1 = x0 + Math.sin(now * 4 + i) * w * 0.25;
    const [br, bg, bb] = m8_hsvToRgb((hue + i / n) % 1.0, 1, 1);
    ctx.fillStyle = `rgba(${br}, ${bg}, ${bb}, ${0.32 * I})`;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x1 - 70 * S, h);
    ctx.lineTo(x1 + 70 * S, h);
    ctx.closePath();
    ctx.fill();
  }

  // Lasers
  const emitters = [0.0, 1.0, 0.5];
  if (power >= 2) emitters.push(0.25, 0.75);
  const cx = w / 2;
  const cy = h * 0.6;
  const len = 2 * Math.hypot(w, h);
  emitters.forEach((ex, ei) => {
    const ox = ex * w;
    const oy = 0;
    const col = M8_LASER_COLORS[ei % M8_LASER_COLORS.length];
    const base = Math.atan2(cy - oy, cx - ox);
    for (let k = 0; k < 4; k++) {
      const ang = base + 0.95 * Math.sin(now * 1.7 + k * 0.9 + ei * 1.3);
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.45 * I;
      ctx.lineWidth = Math.max(1.5, 3 * S);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
      ctx.stroke();
    }
  });
  ctx.globalAlpha = 1.0;

  // Sparkles
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * I})`;
    ctx.beginPath();
    ctx.arc(Math.random() * w, Math.random() * h, (1.5 + Math.random() * 3) * S, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Disco ball
  ctx.save();
  ctx.globalAlpha = I;
  const ballR = 28 * S;
  ctx.fillStyle = "#e6e6e6";
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(w / 2, 38 * S, ballR, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.random() * (ballR * 0.8);
    ctx.fillStyle = `rgb(${Math.floor(Math.random() * 255)}, ${Math.floor(Math.random() * 255)}, ${Math.floor(Math.random() * 255)})`;
    ctx.beginPath();
    ctx.arc(w / 2 + Math.cos(a) * rr, 38 * S + Math.sin(a) * rr, 3 * S, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function setMode8Override(eff) {
  m8_override = eff;
  const autoBtn = document.getElementById("btn-m8-auto");
  if (autoBtn) {
    autoBtn.textContent = eff ? `🔄 Kembali ke Auto Gestur (Aktif: ${eff.toUpperCase()})` : "🤖 Auto Deteksi Gestur";
  }
}

function takeMode8Snapshot() {
  const canvas = document.getElementById("canvas-mode8");
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = `trend_efek_${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function renderMode8(faces, hands, video) {
  const canvas = document.getElementById("canvas-mode8");
  const vid = video || document.getElementById("video-mode8");
  if (!canvas || !vid) return;

  const ctx = canvas.getContext("2d");
  const vw = vid.videoWidth || 960;
  const vh = vid.videoHeight || 540;

  if (canvas.width !== vid.clientWidth || canvas.height !== vid.clientHeight) {
    canvas.width = vid.clientWidth || 960;
    canvas.height = vid.clientHeight || 540;
  }
  const cw = canvas.width;
  const ch = canvas.height;
  const S = cw / 640;
  const now = performance.now() / 1000;

  // Draw mirrored cover-fit video onto canvas
  ctx.save();
  ctx.clearRect(0, 0, cw, ch);
  if (vid.readyState >= 2) {
    const scale = Math.max(cw / vw, ch / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(vid, cw - dx - dw, dy, dw, dh);
  }
  ctx.restore();

  function mapPt(kp) {
    const scale = Math.max(cw / vw, ch / vh);
    const offsetX = (cw - vw * scale) / 2;
    const offsetY = (ch - vh * scale) / 2;
    return {
      x: cw - (kp.x * scale + offsetX),
      y: kp.y * scale + offsetY
    };
  }

  const allPts = (hands || []).map(h => h.keypoints.map(mapPt));
  const counts = { rain: 0, storm: 0, love: 0, disco: 0 };
  const heartPts = [];
  const bigPts = [];
  let rawGesture = null;

  if (allPts.length > 0) {
    const center = m8_twoHandHeart(allPts);
    if (center) {
      counts.love += 2;
      heartPts.push([center.x, center.y, 4]);
      bigPts.push([center.x, center.y]);
      rawGesture = "love";
    }

    allPts.forEach(pts => {
      if (m8_isRock(pts)) {
        counts.disco++;
        if (!rawGesture) rawGesture = "disco";
      } else if (m8_isFist(pts)) {
        counts.storm++;
        if (!rawGesture) rawGesture = "storm";
      } else if (m8_isThumbsDown(pts)) {
        counts.rain++;
        if (!rawGesture) rawGesture = "rain";
      } else if (!center && m8_isFingerHeart(pts)) {
        counts.love++;
        const px = (pts[4].x + pts[8].x) / 2;
        const py = (pts[4].y + pts[8].y) / 2;
        heartPts.push([px, py, 2]);
        bigPts.push([px, py]);
        if (!rawGesture) rawGesture = "love";
      }
    });
  }

  // History smoothing (deque maxlen 6, majority >= 4)
  m8_history.push(rawGesture);
  if (m8_history.length > 6) m8_history.shift();
  const freq = {};
  m8_history.forEach(g => {
    const k = g || "none";
    freq[k] = (freq[k] || 0) + 1;
  });
  let common = null;
  let maxCount = 0;
  for (const [k, v] of Object.entries(freq)) {
    if (v > maxCount) {
      maxCount = v;
      common = k === "none" ? null : k;
    }
  }
  let stable = maxCount >= 4 ? common : null;

  for (const k of ["rain", "storm", "love", "disco"]) {
    if (counts[k] > 0) {
      m8_lastSeen[k] = now;
      m8_power[k] = Math.min(2, counts[k]);
    }
  }

  if (m8_override) {
    stable = m8_override;
    m8_lastSeen[m8_override] = now;
    m8_power[m8_override] = Math.max(1, counts[m8_override] || 1);
  }

  const HOLD = 0.15;
  const stormActive = stable === "storm" || (!m8_override && now - m8_lastSeen.storm < HOLD);
  const rainActive = !stormActive && (stable === "rain" || (!m8_override && now - m8_lastSeen.rain < HOLD));
  const discoActive = stable === "disco" || (!m8_override && now - m8_lastSeen.disco < HOLD);
  const loveActive = stable === "love" || (!m8_override && now - m8_lastSeen.love < HOLD);

  // Apply effects
  m8_updateDrawRainStorm(
    ctx,
    cw,
    ch,
    stormActive || rainActive,
    stormActive,
    stormActive ? m8_power.storm : m8_power.rain,
    now
  );
  m8_updateDrawDisco(ctx, cw, ch, discoActive, m8_power.disco, now);
  m8_updateDrawLove(ctx, cw, ch, loveActive, heartPts, bigPts, S, now);

  // Optional hand skeleton overlay
  const showSkel = document.getElementById("chk-m8-skeleton")
    ? document.getElementById("chk-m8-skeleton").checked
    : true;
  if (showSkel && allPts.length > 0) {
    allPts.forEach(pts => {
      ctx.save();
      ctx.strokeStyle = "#00ff88";
      ctx.lineWidth = 2;
      SKELETON_PAIRS.forEach(([a, b]) => {
        if (pts[a] && pts[b]) {
          ctx.beginPath();
          ctx.moveTo(pts[a].x, pts[a].y);
          ctx.lineTo(pts[b].x, pts[b].y);
          ctx.stroke();
        }
      });
      pts.forEach(pt => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#ff2255";
        ctx.fill();
      });
      ctx.restore();
    });
  }

  // Bottom HUD label
  const LABELS = {
    storm: "✊ Tangan Kepal -> BADAI PETIR!",
    rain: "👎 Jempol ke Bawah -> HUJAN",
    love: "💖 Love -> LOVE IMUT",
    disco: "🤘 Rock / Metal -> DISKO + LASER"
  };
  const activeKey = stormActive ? "storm" : rainActive ? "rain" : discoActive ? "disco" : loveActive ? "love" : null;
  const hudText = activeKey
    ? LABELS[activeKey]
    : "Tunjukkan gestur: ✊ Kepal (Badai Petir) | 👎 Jempol Bawah (Hujan) | 🫰 Love | 🤘 Rock (Disko)";

  ctx.save();
  ctx.font = `bold ${Math.max(13, Math.round(14 * S))}px Outfit, sans-serif`;
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(10, ch - 42, cw - 20, 30);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(hudText, 20, ch - 27);
  ctx.restore();

  // Update sidebar stats
  const elEff = document.getElementById("res-m8-effect");
  const elGes = document.getElementById("res-m8-gesture");
  const elHnd = document.getElementById("res-m8-hands");
  const elPow = document.getElementById("res-m8-power");
  if (elEff) elEff.textContent = activeKey ? activeKey.toUpperCase() : "Standby";
  if (elGes) elGes.textContent = rawGesture ? rawGesture.toUpperCase() : "-";
  if (elHnd) elHnd.textContent = allPts.length;
  if (elPow) elPow.textContent = (activeKey ? m8_power[activeKey] : 1) + "x";

  // Auto-play trend_tiktok.mp3 saat hand tracking aktif di Mode 8
  syncMode8AudioWithHands(allPts.length > 0);
}

// --- MODE 8 MP3 AUDIO ENGINE (trend_tiktok.mp3) ---
let mode8AudioElement = new Audio("trend_tiktok.mp3");
let isMode8AudioPlaying = false;
let isAutoSyncMode8AudioEnabled = true;
let prevMode8HandDetectedState = false;

mode8AudioElement.loop = true;
mode8AudioElement.volume = 0.8;

mode8AudioElement.onplay = () => {
  isMode8AudioPlaying = true;
  updateMode8AudioUI();
};
mode8AudioElement.onpause = () => {
  try {
    mode8AudioElement.currentTime = 0;
  } catch (e) { }
  isMode8AudioPlaying = false;
  updateMode8AudioUI();
};

function toggleMode8Audio() {
  if (mode8AudioElement.paused) {
    mode8AudioElement.currentTime = 0;
    mode8AudioElement.play().catch(e => console.log("Mode 8 Audio play error:", e));
  } else {
    mode8AudioElement.pause();
    mode8AudioElement.currentTime = 0;
  }
}

function updateMode8AudioVolume(val) {
  const vol = parseFloat(val) / 100;
  mode8AudioElement.volume = vol;
  const valEl = document.getElementById("mode8-volume-val");
  if (valEl) valEl.textContent = Math.round(vol * 100) + "%";
}

function toggleAutoSyncMode8Audio(enabled) {
  isAutoSyncMode8AudioEnabled = enabled;
}

function updateMode8AudioUI() {
  const btn = document.getElementById("btn-toggle-mode8-audio");
  if (btn) {
    btn.textContent = isMode8AudioPlaying ? "⏸️ Mute Audio MP3" : "🎵 Play Musik MP3";
    btn.style.color = "#ffffff";
    btn.style.fontWeight = "700";
    btn.style.textShadow = "0 1px 4px rgba(0,0,0,0.5)";
    btn.style.background = isMode8AudioPlaying
      ? "linear-gradient(135deg, #ff0055, #ff0090)"
      : "linear-gradient(135deg, #ff007f, #ffcc00)";
  }
}

function syncMode8AudioWithHands(isHandDetected) {
  if (isHandDetected === prevMode8HandDetectedState) return;
  prevMode8HandDetectedState = isHandDetected;

  if (!isAutoSyncMode8AudioEnabled) return;

  if (isHandDetected) {
    if (!isMode8AudioPlaying) {
      mode8AudioElement.currentTime = 0;
      mode8AudioElement.play().catch(() => { });
    }
  }
}

window.setMode8Override = setMode8Override;
window.takeMode8Snapshot = takeMode8Snapshot;
window.toggleMode8Audio = toggleMode8Audio;
window.updateMode8AudioVolume = updateMode8AudioVolume;
window.toggleAutoSyncMode8Audio = toggleAutoSyncMode8Audio;
