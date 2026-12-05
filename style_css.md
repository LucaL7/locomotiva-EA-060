:root {
  --bg-deep: #040a14;
  --cyan-bright: #00f0ff;
  --cyan-mid: #38bdf8;
  --panel-bg: rgba(6, 15, 30, 0.84);
  --panel-border: rgba(56, 189, 248, 0.28);
}

* {
  box-sizing: border-box;
  user-select: none;
  -webkit-user-select: none;
}

body {
  margin: 0;
  padding: 0;
  overflow: hidden;
  background-color: #040a14;
  font-family: 'Inter', sans-serif;
  color: #e2f1ff;
}

.font-mono-tech {
  font-family: 'JetBrains Mono', monospace;
}

.cad-panel {
  background: var(--panel-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--panel-border);
  box-shadow: 0 10px 35px rgba(0, 0, 0, 0.65), inset 0 0 20px rgba(0, 240, 255, 0.05);
}

input[type="range"] {
  -webkit-appearance: none;
  appearance: none;
  background: rgba(12, 30, 58, 0.95);
  height: 6px;
  border-radius: 999px;
  border: 1px solid rgba(56, 189, 248, 0.35);
  outline: none;
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: #00f0ff;
  border: 2px solid #040a14;
  box-shadow: 0 0 10px rgba(0, 240, 255, 0.85);
  cursor: pointer;
  transition: transform 0.1s ease;
}

input[type="range"]::-webkit-slider-thumb:hover {
  transform: scale(1.2);
}

input[type="range"].brake-slider::-webkit-slider-thumb {
  background: #f43f5e;
  box-shadow: 0 0 10px rgba(244, 63, 94, 0.85);
}

input[type="range"].slope-slider::-webkit-slider-thumb {
  background: #facc15;
  box-shadow: 0 0 10px rgba(250, 204, 21, 0.85);
}

input[type="range"].curve-slider::-webkit-slider-thumb {
  background: #e879f9;
  box-shadow: 0 0 10px rgba(232, 121, 249, 0.85);
}

input[type="range"].wind-slider::-webkit-slider-thumb {
  background: #a855f7;
  box-shadow: 0 0 10px rgba(168, 85, 247, 0.85);
}

#viewport3d {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  display: block;
  touch-action: none;
}

.viewcube-scene {
  width: 92px;
  height: 92px;
  perspective: 420px;
}

.viewcube {
  width: 100%;
  height: 100%;
  position: relative;
  transform-style: preserve-3d;
  transition: transform 0.05s linear;
}

.vc-face {
  position: absolute;
  width: 64px;
  height: 64px;
  left: 14px;
  top: 14px;
  background: rgba(8, 24, 48, 0.88);
  border: 1.5px solid rgba(0, 240, 255, 0.55);
  box-shadow: inset 0 0 12px rgba(0, 240, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #7dd3fc;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.vc-face:hover {
  background: rgba(0, 240, 255, 0.35);
  color: #ffffff;
  border-color: #00f0ff;
  box-shadow: inset 0 0 16px rgba(0, 240, 255, 0.55);
}

.vc-front  { transform: rotateY(0deg) translateZ(32px); }
.vc-back   { transform: rotateY(180deg) translateZ(32px); }
.vc-right  { transform: rotateY(90deg) translateZ(32px); }
.vc-left   { transform: rotateY(-90deg) translateZ(32px); }
.vc-top    { transform: rotateX(90deg) translateZ(32px); }
.vc-bottom { transform: rotateX(-90deg) translateZ(32px); }

.pulse-slip {
  animation: slipBlink 0.32s infinite alternate;
}

@keyframes slipBlink {
  from { opacity: 0.45; box-shadow: 0 0 5px rgba(244, 63, 94, 0.35); }
  to { opacity: 1; box-shadow: 0 0 18px rgba(244, 63, 94, 0.95); }
}