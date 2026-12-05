// ============================================================================
// CONSTANTE TEHNICE & STARE GLOBALĂ SIMULARE (LE 5100 kW — 060-EA / 477)
// ============================================================================
const G = 9.81;
const M_LOCO = 120000;
const P_NOMINAL = 5100000;
const F_MAX_START = 392000;
const V_MAX_MS = 160 / 3.6;
const GAMMA = 0.08;
const GAUGE = 1.435;
const WHEEL_RAD = 0.625;
const LOCO_LEN = 19.8;
const BODY_LEN = 18.6;
const BODY_WID = 3.02;
const CATENARY_H = 5.45;

const state = {
  x: 0,
  v: 0,
  a: 0,
  targetSpeedKmh: 0,
  manualBrakePct: 0,
  notch: 0,
  shunt: 0,
  brakePct: 0,
  direction: 1,
  sand: false,
  pantoMode: 'both',
  livery: '477',
  slopePermille: 0,
  curveRadiusM: 0,
  windSpeedKmh: 0,
  cargoMassKg: 0,
  railAdhesionFactor: 1.0,
  isSlipping: false,
  fTraction: 0,
  fAdhesionMax: 388500,
  fBrake: 0,
  rRolling: 0,
  rSlope: 0,
  rCurve: 0,
  fWind: 0,
  fInertia: 0,
  fGravity: M_LOCO * G,
  fNormal: M_LOCO * G,
  fNet: 0,
  powerKw: 0,
  motorCurrentA: 0,
  autoModeLabel: 'LIBER / STAȚIONARE (0 km/h)',
  wheelAngle: 0,
  pitchAngle: 0,
  showVectors: true,
  wireframe: false,
  visibleForces: {
    traction: true,
    adhesion: true,
    brake: true,
    rolling: true,
    slope: true,
    curve: true,
    wind: true,
    inertia: true,
    gravity: true,
    normal: true
  },
  camTheta: 0.62,
  camPhi: 0.42,
  camDist: 23,
  camTarget: new THREE.Vector3(0, 2.3, 0),
  pointerMode: null,
  lastPointerX: 0,
  lastPointerY: 0
};

// ============================================================================
// SCENA THREE.JS, ILUMINARE CAD, ȘINĂ & CATENARĂ 25 kV
// ============================================================================
const canvas = document.getElementById('viewport3d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040a14);
scene.fog = new THREE.FogExp2(0x040a14, 0.0085);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 450);

const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.15);
scene.add(hemiLight);

const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.25);
dirLight1.position.set(18, 28, 22);
scene.add(dirLight1);

const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.55);
dirLight2.position.set(-20, 14, -18);
scene.add(dirLight2);

// Grilă CAD de referință pe sol
const gridHelper = new THREE.GridHelper(260, 130, 0x0ea5e9, 0x0b223e);
gridHelper.position.y = -0.22;
scene.add(gridHelper);

const trackWorldGroup = new THREE.Group();
scene.add(trackWorldGroup);

// Terasament, șine și traverse
const ballastMesh = new THREE.Mesh(
  new THREE.BoxGeometry(260, 0.22, 3.6),
  new THREE.MeshStandardMaterial({ color: 0x0f1c2e, roughness: 0.9 })
);
ballastMesh.position.y = -0.11;
trackWorldGroup.add(ballastMesh);

const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.22 });
[-GAUGE / 2, GAUGE / 2].forEach((rz) => {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(260, 0.14, 0.07), railMat);
  rail.position.set(0, 0.07, rz);
  trackWorldGroup.add(rail);
});

const sleepersGroup = new THREE.Group();
trackWorldGroup.add(sleepersGroup);
const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
const sleeperGeom = new THREE.BoxGeometry(0.24, 0.12, 2.5);
for (let sx = -120; sx <= 120; sx += 0.65) {
  const sl = new THREE.Mesh(sleeperGeom, sleeperMat);
  sl.position.set(sx, -0.02, 0);
  sleepersGroup.add(sl);
}

// Linie de contact 25 kV și stâlpi catenară
const contactWireMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const contactWire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 260, 6), contactWireMat);
contactWire.rotation.z = Math.PI / 2;
contactWire.position.y = CATENARY_H;
trackWorldGroup.add(contactWire);

const messengerWire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 260, 6), contactWireMat);
messengerWire.rotation.z = Math.PI / 2;
messengerWire.position.y = CATENARY_H + 0.85;
trackWorldGroup.add(messengerWire);

const mastMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
for (let mx = -90; mx <= 90; mx += 45) {
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.2, 0.24), mastMat);
  mast.position.set(mx, 3.5, -3.1);
  const cantilever = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 3.4), mastMat);
  cantilever.position.set(mx, CATENARY_H + 0.35, -1.5);
  trackWorldGroup.add(mast, cantilever);
}

// ============================================================================
// CONSTRUCȚIA 3D DETALIATĂ & ROTUNJITĂ A LOCOMOTIVEI CFR 477-689-0 / 060-EA
// ============================================================================
const locoRoot = new THREE.Group();
trackWorldGroup.add(locoRoot);

const bodyTiltGroup = new THREE.Group();
bodyTiltGroup.position.y = 1.16;
locoRoot.add(bodyTiltGroup);

const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.38 });
const wheelSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
const tireSilverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.18 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b192c, metalness: 0.25, roughness: 0.08, transparent: true, opacity: 0.86 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.95, roughness: 0.14 });
const pantoRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.35 });
const collectorGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.8, roughness: 0.25 });

function createRoundedBox(width, height, depth, radius, smoothness = 4) {
  const shape = new THREE.Shape();
  const eps = 0.0001;
  const r = Math.min(radius, width * 0.45, height * 0.45, depth * 0.45) - eps;
  const w = width - 2 * r;
  const h = height - 2 * r;
  shape.absarc(eps, eps, eps, -Math.PI / 2, -Math.PI, true);
  shape.absarc(eps, h, eps, Math.PI, Math.PI / 2, true);
  shape.absarc(w, h, eps, Math.PI / 2, 0, true);
  shape.absarc(w, eps, eps, 0, -Math.PI / 2, true);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * r,
    bevelEnabled: true,
    bevelSegments: smoothness,
    steps: 1,
    bevelSize: r,
    bevelThickness: r,
    curveSegments: smoothness
  });
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

// Boghiuri Co'Co' (6 osii motoare + arcuri elicoidale duble + cutii de osie)
const wheelMeshes = [];
const axleXPositions = [-6.65, -4.55, -2.45, 2.45, 4.55, 6.65];

[-4.55, 4.55].forEach((bogieX) => {
  const bogieGrp = new THREE.Group();
  bogieGrp.position.x = bogieX;
  locoRoot.add(bogieGrp);

  const centerBolster = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.32, 1.55), darkSteelMat);
  centerBolster.position.set(0, WHEEL_RAD + 0.16, 0);
  bogieGrp.add(centerBolster);

  [-GAUGE / 2 - 0.19, GAUGE / 2 + 0.19].forEach((sideZ) => {
    const frameBeam = new THREE.Mesh(createRoundedBox(5.45, 0.26, 0.15, 0.04, 3), darkSteelMat);
    frameBeam.position.set(0, WHEEL_RAD, sideZ);
    bogieGrp.add(frameBeam);

    [-1.05, 1.05].forEach((springOffX) => {
      [-0.17, 0.17].forEach((springPairX) => {
        const springMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.50, 14), darkSteelMat);
        springMesh.position.set(springOffX + springPairX, WHEEL_RAD + 0.34, sideZ);
        bogieGrp.add(springMesh);
      });
    });
  });
});

axleXPositions.forEach((axX) => {
  const axleGrp = new THREE.Group();
  axleGrp.position.set(axX, WHEEL_RAD, 0);
  locoRoot.add(axleGrp);

  const axleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, GAUGE + 0.48, 12), darkSteelMat);
  axleShaft.rotation.x = Math.PI / 2;
  axleGrp.add(axleShaft);

  [-GAUGE / 2, GAUGE / 2].forEach((wz) => {
    const wheelDisk = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_RAD - 0.03, WHEEL_RAD - 0.03, 0.13, 28), wheelSteelMat);
    wheelDisk.rotation.x = Math.PI / 2;
    wheelDisk.position.z = wz;
    axleGrp.add(wheelDisk);

    const tireRing = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_RAD, WHEEL_RAD, 0.135, 28), tireSilverMat);
    tireRing.rotation.x = Math.PI / 2;
    tireRing.position.z = wz;
    axleGrp.add(tireRing);

    const spokeBar = new THREE.Mesh(new THREE.BoxGeometry(WHEEL_RAD * 1.65, 0.08, 0.145), tireSilverMat);
    spokeBar.position.z = wz;
    axleGrp.add(spokeBar);

    const axleBox = new THREE.Mesh(createRoundedBox(0.34, 0.30, 0.20, 0.04, 2), darkSteelMat);
    axleBox.position.set(0, 0, wz + (wz > 0 ? 0.18 : -0.18));
    axleGrp.add(axleBox);
  });

  wheelMeshes.push(axleGrp);
});

// Rezervoare principale de aer și cutii baterii sub șasiu
[-0.95, 0.95].forEach((tz) => {
  const airTank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 18), darkSteelMat);
  airTank.rotation.z = Math.PI / 2;
  airTank.position.set(-0.6, 0.68, tz);
  const batteryBox = new THREE.Mesh(createRoundedBox(1.55, 0.56, 0.55, 0.05, 2), darkSteelMat);
  batteryBox.position.set(1.15, 0.68, tz * 1.15);
  locoRoot.add(airTank, batteryBox);
});

// Texturi dinamice pentru caroserie și front (477-689-0 Delfin & 060-EA-247 Clasic)
function buildLiveryTextures(liveryType) {
  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = 1024;
  sideCanvas.height = 256;
  const sctx = sideCanvas.getContext('2d');

  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = 512;
  frontCanvas.height = 512;
  const fctx = frontCanvas.getContext('2d');

  if (liveryType === '477') {
    sctx.fillStyle = '#c81e2b';
    sctx.fillRect(0, 0, 1024, 188);
    sctx.fillStyle = '#64748b';
    sctx.fillRect(0, 188, 1024, 68);

    sctx.fillStyle = '#e2e8f0';
    sctx.beginPath();
    sctx.moveTo(0, 162);
    sctx.bezierCurveTo(250, 152, 340, 62, 512, 62);
    sctx.bezierCurveTo(684, 62, 774, 152, 1024, 162);
    sctx.lineTo(1024, 188);
    sctx.bezierCurveTo(774, 182, 684, 100, 512, 100);
    sctx.bezierCurveTo(340, 100, 250, 182, 0, 188);
    sctx.closePath();
    sctx.fill();

    sctx.fillStyle = '#f8fafc';
    sctx.font = 'bold 20px Inter, sans-serif';
    sctx.fillText('C F R', 475, 174);
    sctx.font = 'bold 13px JetBrains Mono, monospace';
    sctx.fillText('91-53-0-477-689-0', 610, 174);

    fctx.fillStyle = '#e2e8f0';
    fctx.fillRect(0, 0, 512, 376);
    fctx.fillStyle = '#64748b';
    fctx.fillRect(0, 376, 512, 136);

    fctx.fillStyle = '#c81e2b';
    fctx.beginPath();
    fctx.moveTo(0, 0);
    fctx.lineTo(512, 0);
    fctx.lineTo(512, 232);
    fctx.quadraticCurveTo(335, 244, 256, 368);
    fctx.quadraticCurveTo(177, 244, 0, 232);
    fctx.closePath();
    fctx.fill();

    fctx.strokeStyle = '#f8fafc';
    fctx.lineWidth = 4;
    fctx.beginPath();
    fctx.moveTo(0, 232);
    fctx.quadraticCurveTo(177, 244, 256, 368);
    fctx.quadraticCurveTo(335, 244, 512, 232);
    fctx.stroke();

    fctx.fillStyle = '#ffffff';
    fctx.font = 'bold 21px JetBrains Mono, monospace';
    fctx.textAlign = 'center';
    fctx.fillText('91-53-0-477-689-0', 256, 232);
  } else {
    sctx.fillStyle = '#cbd5e1';
    sctx.fillRect(0, 0, 1024, 172);
    sctx.fillStyle = '#dc2626';
    sctx.fillRect(0, 152, 1024, 7);
    sctx.fillStyle = '#facc15';
    sctx.fillRect(0, 159, 1024, 7);
    sctx.fillStyle = '#2563eb';
    sctx.fillRect(0, 166, 1024, 7);
    sctx.fillStyle = '#2b6cb0';
    sctx.fillRect(0, 173, 1024, 83);

    sctx.fillStyle = '#1e3a8a';
    sctx.font = 'bold 22px Inter, sans-serif';
    sctx.fillText('C F R', 475, 140);

    fctx.fillStyle = '#cbd5e1';
    fctx.fillRect(0, 0, 512, 376);
    fctx.fillStyle = '#dc2626';
    fctx.fillRect(0, 200, 512, 10);
    fctx.fillStyle = '#facc15';
    fctx.fillRect(0, 210, 512, 10);
    fctx.fillStyle = '#2563eb';
    fctx.fillRect(0, 220, 512, 10);
    fctx.fillStyle = '#ea580c';
    fctx.fillRect(0, 376, 512, 136);

    fctx.fillStyle = '#b91c1c';
    fctx.fillRect(156, 285, 200, 34);
    fctx.strokeStyle = '#f8fafc';
    fctx.lineWidth = 2;
    fctx.strokeRect(156, 285, 200, 34);
    fctx.fillStyle = '#ffffff';
    fctx.font = 'bold 21px JetBrains Mono, monospace';
    fctx.textAlign = 'center';
    fctx.fillText('060-EA-247', 256, 309);
  }

  const sideTex = new THREE.CanvasTexture(sideCanvas);
  const frontTex = new THREE.CanvasTexture(frontCanvas);
  return { sideTex, frontTex };
}

const initialTex = buildLiveryTextures(state.livery);
const bodySideMat = new THREE.MeshStandardMaterial({ map: initialTex.sideTex, metalness: 0.25, roughness: 0.42 });
const cabFrontMat = new THREE.MeshStandardMaterial({ map: initialTex.frontTex, metalness: 0.25, roughness: 0.42 });
const cabAccentMat = new THREE.MeshStandardMaterial({ color: 0xc81e2b, metalness: 0.25, roughness: 0.42 });
const chassisSideMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.35, roughness: 0.48 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.32, roughness: 0.45 });
const curtainMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.78 });

// Cutia principală (sala mașinilor)
const centerBody = new THREE.Mesh(
  new THREE.BoxGeometry(BODY_LEN - 3.6, 2.75, BODY_WID),
  [cabAccentMat, cabAccentMat, roofMat, darkSteelMat, bodySideMat, bodySideMat]
);
centerBody.position.y = 1.48;
bodyTiltGroup.add(centerBody);

// Acoperiș bombat și streașină rotunjită continuă
const roofDome = new THREE.Mesh(
  new THREE.CylinderGeometry(BODY_WID * 0.5, BODY_WID * 0.5, BODY_LEN - 0.35, 28, 1, false, -Math.PI / 2, Math.PI),
  roofMat
);
roofDome.rotation.z = Math.PI / 2;
roofDome.scale.set(0.24, 1, 1);
roofDome.position.y = 2.85;
bodyTiltGroup.add(roofDome);

const roofRim = new THREE.Mesh(createRoundedBox(BODY_LEN + 0.08, 0.16, BODY_WID + 0.08, 0.075, 4), roofMat);
roofRim.position.y = 2.86;
bodyTiltGroup.add(roofRim);

// Echipamente de înaltă tensiune pe acoperiș
[-4.2, 0, 4.2].forEach((gx) => {
  const roofGrille = new THREE.Mesh(createRoundedBox(1.85, 0.18, 1.85, 0.04, 2), darkSteelMat);
  roofGrille.position.set(gx, 3.04, 0);
  bodyTiltGroup.add(roofGrille);
});

[-5.0, -2.5, 0, 2.5, 5.0].forEach((ix) => {
  const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 12), copperMat);
  insulator.position.set(ix, 3.16, 0.65);
  bodyTiltGroup.add(insulator);
});
const hvBusBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 11.4, 8), copperMat);
hvBusBar.rotation.z = Math.PI / 2;
hvBusBar.position.set(0, 3.28, 0.65);
bodyTiltGroup.add(hvBusBar);

// Hublouri laterale rotunde cu ramă groasă în relief
[-5.1, -1.7, 1.7, 5.1].forEach((hx) => {
  [-BODY_WID / 2 - 0.01, BODY_WID / 2 + 0.01].forEach((hz) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 12, 28), darkSteelMat);
    ring.position.set(hx, 2.02, hz);
    const pane = new THREE.Mesh(new THREE.CircleGeometry(0.30, 28), glassMat);
    pane.rotation.y = hz > 0 ? 0 : Math.PI;
    pane.position.set(hx, 2.02, hz + (hz > 0 ? 0.006 : -0.006));
    bodyTiltGroup.add(ring, pane);
  });
});

// Construcția ambelor cabine rotunjite (Față +X și Spate -X)
const frontHeadlights = [];
const rearTaillights = [];

[1, -1].forEach((endDir) => {
  const cabGrp = new THREE.Group();
  cabGrp.position.x = endDir * (BODY_LEN / 2 - 0.9);
  if (endDir === -1) cabGrp.rotation.y = Math.PI;
  bodyTiltGroup.add(cabGrp);

  const cabBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 2.75, BODY_WID),
    [cabFrontMat, cabAccentMat, roofMat, darkSteelMat, cabAccentMat, cabAccentMat]
  );
  cabBox.position.y = 1.48;
  cabGrp.add(cabBox);

  [-BODY_WID / 2 + 0.08, BODY_WID / 2 - 0.08].forEach((cz) => {
    const cornerPillarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.04, 18), cabAccentMat);
    cornerPillarTop.position.set(0.84, 1.84, cz);
    const cornerPillarBot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 18), chassisSideMat);
    cornerPillarBot.position.set(0.84, 0.46, cz);
    cabGrp.add(cornerPillarTop, cornerPillarBot);
  });

  [-BODY_WID / 2 - 0.005, BODY_WID / 2 + 0.005].forEach((sz) => {
    const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.72, 0.02), chassisSideMat);
    lowerSkirt.position.set(0, 0.46, sz);

    const doorFrame = new THREE.Mesh(createRoundedBox(0.58, 1.88, 0.03, 0.04, 2), darkSteelMat);
    doorFrame.position.set(-0.35, 1.62, sz);
    const doorGlass = new THREE.Mesh(createRoundedBox(0.36, 0.68, 0.04, 0.03, 2), glassMat);
    doorGlass.position.set(-0.35, 2.15, sz);
    const grabHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.95, 8), pantoRedMat);
    grabHandle.position.set(-0.02, 1.65, sz + (sz > 0 ? 0.04 : -0.04));

    const sideWinFrame = new THREE.Mesh(createRoundedBox(0.62, 0.78, 0.04, 0.07, 3), darkSteelMat);
    sideWinFrame.position.set(0.36, 2.28, sz);
    const sideWinGlass = new THREE.Mesh(createRoundedBox(0.54, 0.70, 0.05, 0.06, 3), glassMat);
    sideWinGlass.position.set(0.36, 2.28, sz);

    const mirrorBracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.24), darkSteelMat);
    mirrorBracket.position.set(0.08, 2.45, sz + (sz > 0 ? 0.12 : -0.12));
    const mirrorHousing = new THREE.Mesh(createRoundedBox(0.14, 0.46, 0.22, 0.03, 2), darkSteelMat);
    mirrorHousing.position.set(0.12, 2.24, sz + (sz > 0 ? 0.20 : -0.20));

    cabGrp.add(lowerSkirt, doorFrame, doorGlass, grabHandle, sideWinFrame, sideWinGlass, mirrorBracket, mirrorHousing);
  });

  [-0.72, 0.72].forEach((wz) => {
    const frame = new THREE.Mesh(createRoundedBox(0.08, 0.80, 1.12, 0.08, 4), darkSteelMat);
    frame.position.set(0.93, 2.29, wz);
    const glass = new THREE.Mesh(createRoundedBox(0.09, 0.70, 1.02, 0.07, 4), glassMat);
    glass.position.set(0.935, 2.29, wz);

    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.94), curtainMat);
    curtain.position.set(0.91, 2.55, wz);

    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.56, 0.025), darkSteelMat);
    wiper.position.set(0.985, 2.27, wz + 0.12);
    wiper.rotation.x = 0.18;

    cabGrp.add(frame, glass, curtain, wiper);
  });

  const frontHandrail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.72, 10), pantoRedMat);
  frontHandrail.rotation.x = Math.PI / 2;
  frontHandrail.position.set(0.98, 1.76, 0);
  cabGrp.add(frontHandrail);

  const topHood = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.34, 20, 1, false, 0, Math.PI), roofMat);
  topHood.rotation.z = Math.PI / 2;
  topHood.position.set(0.96, 2.93, 0);
  cabGrp.add(topHood);

  [-0.085, 0.085].forEach((hlz) => {
    const topBezel = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 10, 20), chromeMat);
    topBezel.rotation.y = Math.PI / 2;
    topBezel.position.set(1.07, 2.91, hlz);

    const topLensMat = new THREE.MeshBasicMaterial({ color: endDir === 1 ? 0xffffff : 0x64748b });
    const topLens = new THREE.Mesh(new THREE.CircleGeometry(0.07, 18), topLensMat);
    topLens.rotation.y = Math.PI / 2;
    topLens.position.set(1.075, 2.91, hlz);

    cabGrp.add(topBezel, topLens);
    if (endDir === 1) frontHeadlights.push(topLensMat);
  });

  [-0.34, 0.34].forEach((hz) => {
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.22, 14), chromeMat);
    horn.rotation.z = Math.PI / 2;
    horn.position.set(0.92, 2.96, hz);
    cabGrp.add(horn);
  });

  [-0.86, 0.86].forEach((fz) => {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.28, 0.36, 28), roofMat);
    cone.rotation.z = -Math.PI / 2;
    cone.position.set(1.05, 1.12, fz);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 14, 28), chromeMat);
    bezel.rotation.y = Math.PI / 2;
    bezel.position.set(1.23, 1.12, fz);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.18, 22, 1, false, -Math.PI * 0.44, Math.PI * 0.88), roofMat);
    visor.rotation.z = Math.PI / 2;
    visor.position.set(1.25, 1.13, fz);

    const lampMat = new THREE.MeshBasicMaterial({ color: endDir === 1 ? 0xffffff : 0xef4444 });
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.175, 24), lampMat);
    lamp.rotation.y = Math.PI / 2;
    lamp.position.set(1.242, 1.12, fz);

    const auxCone = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.24, 20), darkSteelMat);
    auxCone.rotation.z = -Math.PI / 2;
    auxCone.position.set(1.02, 0.44, fz * 1.48);
    const auxLampMat = new THREE.MeshBasicMaterial({ color: endDir === 1 ? 0xfef08a : 0xdc2626 });
    const auxLamp = new THREE.Mesh(new THREE.CircleGeometry(0.095, 18), auxLampMat);
    auxLamp.rotation.y = Math.PI / 2;
    auxLamp.position.set(1.145, 0.44, fz * 1.48);

    cabGrp.add(cone, bezel, visor, lamp, auxCone, auxLamp);
    if (endDir === 1) {
      frontHeadlights.push(lampMat);
      frontHeadlights.push(auxLampMat);
    } else {
      rearTaillights.push(lampMat);
      rearTaillights.push(auxLampMat);
    }
  });

  [-0.88, 0.88].forEach((bz) => {
    const bufSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.46, 16), darkSteelMat);
    bufSleeve.rotation.z = Math.PI / 2;
    bufSleeve.position.set(1.12, 0.42, bz);
    const bufPlate = new THREE.Mesh(createRoundedBox(0.08, 0.34, 0.46, 0.03, 2), darkSteelMat);
    bufPlate.position.set(1.36, 0.42, bz);
    cabGrp.add(bufSleeve, bufPlate);
  });

  const hookBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 18), chassisSideMat);
  hookBase.rotation.z = Math.PI / 2;
  hookBase.position.set(0.96, 0.42, 0);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.20, 0.11), darkSteelMat);
  hook.position.set(1.12, 0.42, 0);
  const screwCoupler = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16), darkSteelMat);
  screwCoupler.rotation.y = Math.PI / 2;
  screwCoupler.position.set(1.22, 0.24, 0);

  [-0.36, 0.36].forEach((hoseZ) => {
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 8, 16, Math.PI), darkSteelMat);
    hose.rotation.z = Math.PI;
    hose.position.set(1.08, 0.26, hoseZ);
    cabGrp.add(hose);
  });

  const plow = new THREE.Mesh(createRoundedBox(0.32, 0.44, 2.55, 0.05, 3), cabAccentMat);
  plow.position.set(1.02, -0.08, 0);
  const plowBlade = new THREE.Mesh(createRoundedBox(0.34, 0.08, 2.58, 0.02, 2), chromeMat);
  plowBlade.position.set(1.03, -0.28, 0);
  cabGrp.add(hookBase, hook, screwCoupler, plow, plowBlade);
});

// Pantografe asimetrice pe acoperiș (calibrare exactă la CATENARY_H = 5.45 m)
const pantographs = [];
[6.1, -6.1].forEach((px, idx) => {
  const pBase = new THREE.Group();
  pBase.position.set(px, 3.05, 0);
  bodyTiltGroup.add(pBase);

  const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.55, 0.07), pantoRedMat);
  const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55, 0.06), pantoRedMat);
  const panHead = new THREE.Group();
  const strip1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 1.65), collectorGoldMat);
  strip1.position.x = -0.14;
  const strip2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 1.65), collectorGoldMat);
  strip2.position.x = 0.14;
  panHead.add(strip1, strip2);

  pBase.add(lowerArm, upperArm, panHead);
  pantographs.push({ base: pBase, lowerArm, upperArm, panHead, dir: idx === 0 ? 1 : -1, ext: 1.0 });
});

// ============================================================================
// GARNITURA 3D DE VAGOANE DE MARFĂ (0, 4 SAU 8 VAGOANE EAOS)
// ============================================================================
const wagonsGroup = new THREE.Group();
locoRoot.add(wagonsGroup);

const wagonBodyMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, metalness: 0.35, roughness: 0.65 });
const coalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 });
const wagonWheels = [];

function rebuildWagons(count) {
  while (wagonsGroup.children.length > 0) {
    wagonsGroup.remove(wagonsGroup.children[0]);
  }
  wagonWheels.length = 0;

  const wagonLen = 13.8;
  const gap = 0.75;
  for (let i = 0; i < count; i++) {
    const wx = -(LOCO_LEN / 2 + gap + wagonLen / 2 + i * (wagonLen + gap));
    const wGrp = new THREE.Group();
    wGrp.position.x = wx;
    wagonsGroup.add(wGrp);

    const box = new THREE.Mesh(new THREE.BoxGeometry(wagonLen - 0.6, 2.05, 2.88), wagonBodyMat);
    box.position.y = 2.05;
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(wagonLen - 0.8, 0.25, 2.72), coalMat);
    cargo.position.y = 3.05;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(wagonLen, 0.28, 2.92), darkSteelMat);
    chassis.position.y = 0.96;
    wGrp.add(box, cargo, chassis);

    [-4.5, -2.7, 2.7, 4.5].forEach((ax) => {
      const wg = new THREE.Group();
      wg.position.set(ax, 0.46, 0);
      [-GAUGE / 2, GAUGE / 2].forEach((wz) => {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 18), wheelSteelMat);
        wh.rotation.x = Math.PI / 2;
        wh.position.z = wz;
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.13), tireSilverMat);
        sp.position.z = wz;
        wg.add(wh, sp);
      });
      wGrp.add(wg);
      wagonWheels.push(wg);
    });
  }
}

// Scântei la patinare roată-șină
const sparks = [];
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
for (let i = 0; i < 36; i++) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), sparkMat);
  m.visible = false;
  locoRoot.add(m);
  sparks.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
}

// ============================================================================
// SĂGEȚI DE FORȚĂ 3D MULTICOLORE & ETICHETE PLUTITOARE ÎN TIMP REAL
// ============================================================================
const forceLabelsLayer = document.getElementById('force-labels-layer');
const vectorsGroup = new THREE.Group();
locoRoot.add(vectorsGroup);

function createForceArrow(key, labelText, colorHex, cssColor, yOffset, zOffset, axisType = 'horizontal') {
  const grp = new THREE.Group();
  grp.position.set(0, yOffset, zOffset);
  vectorsGroup.add(grp);

  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const glowMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.32 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 12), mat);
  const glowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 12), glowMat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 16), mat);

  if (axisType === 'horizontal') {
    shaft.rotation.z = -Math.PI / 2;
    glowShaft.rotation.z = -Math.PI / 2;
    head.rotation.z = -Math.PI / 2;
  }

  grp.add(shaft, glowShaft, head);

  const labelEl = document.createElement('div');
  labelEl.className = 'px-1.5 py-0.5 rounded bg-slate-950/85 border font-mono-tech text-[10px] font-bold whitespace-nowrap shadow-md';
  labelEl.style.position = 'absolute';
  labelEl.style.color = cssColor;
  labelEl.style.borderColor = cssColor;
  labelEl.style.transform = 'translate(-50%, -100%)';
  labelEl.style.display = 'none';
  forceLabelsLayer.appendChild(labelEl);

  return { key, labelText, grp, shaft, glowShaft, head, labelEl, axisType };
}

const forceArrows = {
  traction: createForceArrow('traction', 'F_tracțiune', 0x00f0ff, '#22d3ee', 2.85, 1.95, 'horizontal'),
  adhesion: createForceArrow('adhesion', 'F_aderență (lim)', 0x10b981, '#34d399', 0.25, 1.95, 'horizontal'),
  brake:    createForceArrow('brake',    'F_frânare',   0xf43f5e, '#fb7185', 2.35, 1.95, 'horizontal'),
  rolling:  createForceArrow('rolling',  'R_rulare',    0xfacc15, '#fde047', 1.85, 1.95, 'horizontal'),
  slope:    createForceArrow('slope',    'R_rampă',     0xfb923c, '#fdba74', 1.35, 1.95, 'horizontal'),
  curve:    createForceArrow('curve',    'R_curbă',     0xe879f9, '#f0abfc', 0.85, 1.95, 'horizontal'),
  wind:     createForceArrow('wind',     'F_vânt',      0xa855f7, '#c084fc', 4.65, 0.0,  'horizontal'),
  inertia:  createForceArrow('inertia',  'F_inerție',   0xa3e635, '#bef264', 3.45, -1.95,'horizontal'),
  gravity:  createForceArrow('gravity',  'G_greutate',  0x38bdf8, '#7dd3fc', 2.20, 0.0,  'vertical'),
  normal:   createForceArrow('normal',   'N_reacțiune', 0xf8fafc, '#f8fafc', 0.05, 0.0,  'vertical')
};

const tipWorldPos = new THREE.Vector3();

function updateForceArrow(arrowObj, forceNewton, forceKeyOverride = null) {
  const fKey = forceKeyOverride || arrowObj.key;
  const isEnabled = state.showVectors && state.visibleForces[fKey];
  const kN = forceNewton / 1000;
  const minThreshold = (fKey === 'adhesion' || fKey === 'gravity' || fKey === 'normal') ? 0.1 : 0.8;

  if (!isEnabled || Math.abs(kN) < minThreshold) {
    arrowObj.grp.visible = false;
    arrowObj.labelEl.style.display = 'none';
    return;
  }

  arrowObj.grp.visible = true;
  const dir = Math.sign(kN);
  const scaleFactor = (fKey === 'gravity' || fKey === 'normal') ? 0.0022 : 0.015;
  const len = Math.min(7.5, 0.85 + Math.abs(kN) * scaleFactor);

  if (arrowObj.axisType === 'horizontal') {
    arrowObj.grp.scale.set(dir, 1, 1);
    arrowObj.shaft.scale.y = len;
    arrowObj.shaft.position.x = len / 2;
    arrowObj.glowShaft.scale.y = len;
    arrowObj.glowShaft.position.x = len / 2;
    arrowObj.head.position.x = len + 0.22;
  } else {
    arrowObj.grp.scale.set(1, dir, 1);
    arrowObj.shaft.scale.y = len;
    arrowObj.shaft.position.y = len / 2;
    arrowObj.glowShaft.scale.y = len;
    arrowObj.glowShaft.position.y = len / 2;
    arrowObj.head.position.y = len + 0.22;
  }

  arrowObj.head.getWorldPosition(tipWorldPos);
  tipWorldPos.project(camera);

  if (tipWorldPos.z < 1.0) {
    const sx = (tipWorldPos.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-tipWorldPos.y * 0.5 + 0.5) * window.innerHeight;
    arrowObj.labelEl.style.display = 'block';
    arrowObj.labelEl.style.left = `${sx.toFixed(0)}px`;
    arrowObj.labelEl.style.top = `${(sy - 14).toFixed(0)}px`;
    arrowObj.labelEl.textContent = `${arrowObj.labelText}: ${Math.abs(kN).toFixed(1)} kN`;
  } else {
    arrowObj.labelEl.style.display = 'none';
  }
}

// ============================================================================
// VIEWCUBE 3D & CONTROL ORBITAL
// ============================================================================
const viewcubeEl = document.getElementById('viewcube');

function updateCameraAndViewCube() {
  const sinP = Math.sin(state.camPhi);
  const cosP = Math.cos(state.camPhi);
  camera.position.set(
    state.camTarget.x + state.camDist * cosP * Math.sin(state.camTheta),
    state.camTarget.y + state.camDist * sinP,
    state.camTarget.z + state.camDist * cosP * Math.cos(state.camTheta)
  );
  camera.lookAt(state.camTarget);

  const rotXDeg = -(state.camPhi * 180) / Math.PI;
  const rotYDeg = -(state.camTheta * 180) / Math.PI;
  viewcubeEl.style.transform = `rotateX(${rotXDeg.toFixed(1)}deg) rotateY(${rotYDeg.toFixed(1)}deg)`;
}

function setPresetView(viewName) {
  state.camTarget.set(0, 2.3, 0);
  switch (viewName) {
    case 'front':  state.camTheta = Math.PI / 2;  state.camPhi = 0.08; state.camDist = 17; break;
    case 'back':   state.camTheta = -Math.PI / 2; state.camPhi = 0.08; state.camDist = 17; break;
    case 'right':  state.camTheta = 0;            state.camPhi = 0.06; state.camDist = 24; break;
    case 'left':   state.camTheta = Math.PI;      state.camPhi = 0.06; state.camDist = 24; break;
    case 'top':    state.camTheta = 0;            state.camPhi = 1.48; state.camDist = 26; break;
    case 'bottom': state.camTheta = 0;            state.camPhi = -1.35;state.camDist = 24; break;
    default:       state.camTheta = 0.62;         state.camPhi = 0.42; state.camDist = 23; break;
  }
  updateCameraAndViewCube();
}

document.querySelectorAll('.vc-face').forEach((face) => {
  face.addEventListener('click', (e) => {
    e.stopPropagation();
    setPresetView(face.dataset.view);
  });
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('pointerdown', (e) => {
  state.pointerMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
  state.lastPointerX = e.clientX;
  state.lastPointerY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!state.pointerMode) return;
  const dx = e.clientX - state.lastPointerX;
  const dy = e.clientY - state.lastPointerY;
  state.lastPointerX = e.clientX;
  state.lastPointerY = e.clientY;

  if (state.pointerMode === 'orbit') {
    state.camTheta += dx * 0.0075;
    state.camPhi = Math.max(-1.42, Math.min(1.48, state.camPhi - dy * 0.0075));
  } else if (state.pointerMode === 'pan') {
    const panScale = state.camDist * 0.0014;
    const rightX = Math.cos(state.camTheta);
    const rightZ = -Math.sin(state.camTheta);
    state.camTarget.x -= dx * panScale * rightX;
    state.camTarget.z -= dx * panScale * rightZ;
    state.camTarget.y = Math.max(0.2, Math.min(12, state.camTarget.y + dy * panScale));
  }
  updateCameraAndViewCube();
});

canvas.addEventListener('pointerup', (e) => {
  state.pointerMode = null;
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  state.camDist = Math.max(7, Math.min(95, state.camDist * (1 + Math.sign(e.deltaY) * 0.09)));
  updateCameraAndViewCube();
}, { passive: false });

// ============================================================================
// MOTOR FIZIC & REGULATOR AUTOMAT DE VITEZĂ (CRUISE CONTROL)
// ============================================================================
function stepPhysics(dt) {
  const mTot = M_LOCO + state.cargoMassKg;
  const vKmh = Math.abs(state.v) * 3.6;
  const vTargetMs = state.targetSpeedKmh / 3.6;
  const dir = state.direction;

  // 1. Regulator automat de viteză vs Frână manuală
  const vSigned = state.v * dir;
  const speedErr = vTargetMs - vSigned;

  if (state.manualBrakePct > 0) {
    state.notch = 0;
    state.shunt = 0;
    state.brakePct = state.manualBrakePct;
    state.autoModeLabel = `FRÂNARE MANUALĂ (${state.manualBrakePct}%)`;
  } else if (state.targetSpeedKmh === 0) {
    state.notch = 0;
    state.shunt = 0;
    state.brakePct = 0;
    if (Math.abs(state.slopePermille) > 0.2) {
      state.autoModeLabel = state.slopePermille > 0 ? 'LIBER ÎN RAMPĂ (Coboară înapoi)' : 'LIBER ÎN PANTĂ (Coboară înainte)';
    } else {
      state.autoModeLabel = 'LIBER / STAȚIONARE (0 km/h)';
    }
  } else if (speedErr > 0.08) {
    const slopeComp = Math.max(0, state.slopePermille * (mTot / 120000) * 1.15);
    const targetNotch = Math.min(40, Math.max(1, Math.round(speedErr * 4.2 + slopeComp)));
    state.notch += Math.sign(targetNotch - state.notch) * Math.min(Math.abs(targetNotch - state.notch), 22 * dt);
    state.shunt = (state.notch > 37 && vKmh > 65) ? Math.min(3, Math.floor((vKmh - 65) / 25) + 1) : 0;
    state.brakePct = 0;
    state.autoModeLabel = `ACCELERARE → ${state.targetSpeedKmh} km/h`;
  } else if (speedErr < -0.18) {
    state.notch = Math.max(0, state.notch - 30 * dt);
    state.shunt = 0;
    state.brakePct = Math.min(85, Math.max(5, Math.round(Math.abs(speedErr) * 14)));
    state.autoModeLabel = `FRÂNARE AUTO → ${state.targetSpeedKmh} km/h`;
  } else {
    const holdDemand = (state.rRolling + state.rSlope + state.rCurve + state.fWind) * (-dir);
    if (holdDemand > 0) {
      const desiredNotch = Math.min(40, Math.max(0, (holdDemand / 260000) * 40 + speedErr * 3.5));
      state.notch += (desiredNotch - state.notch) * Math.min(1, 5 * dt);
      state.brakePct = 0;
    } else {
      state.notch = Math.max(0, state.notch - 20 * dt);
      state.brakePct = Math.min(70, Math.max(0, Math.round((Math.abs(holdDemand) / 220000) * 60 + Math.abs(speedErr) * 10)));
    }
    state.shunt = (state.notch > 37 && vKmh > 65) ? Math.min(3, Math.floor((vKmh - 65) / 25) + 1) : 0;
    state.autoModeLabel = `MENȚINERE (${state.targetSpeedKmh} km/h)`;
  }

  // 2. Forța de tracțiune la obadă & aderența Curtius-Kniffler
  const kEff = state.notch + state.shunt * 1.8;
  const vEff = Math.max(Math.abs(state.v), 1.4);
  const pAvail = P_NOMINAL * (kEff / 40);
  const fMotorReq = kEff > 0.05 ? Math.min(F_MAX_START * (kEff / 32), (0.91 * pAvail) / vEff) : 0;

  const mu = (7.5 / (vKmh + 44.0) + 0.161) * state.railAdhesionFactor * (state.sand ? 1.18 : 1.0);
  state.fAdhesionMax = mu * M_LOCO * G;

  let fMotorActual = fMotorReq;
  if (fMotorReq > state.fAdhesionMax && kEff > 0.1) {
    state.isSlipping = true;
    fMotorActual = 0.64 * state.fAdhesionMax;
  } else {
    state.isSlipping = false;
  }
  state.fTraction = fMotorActual * dir;

  // 3. Putere și curent pe motoarele de tracțiune
  state.powerKw = (fMotorActual * Math.abs(state.v)) / 1000;
  state.motorCurrentA = kEff > 0.05 ? Math.min(1350, (fMotorReq / F_MAX_START) * 1120) : 0;

  // 4. Greutatea, reacțiunea normală și componenta în rampă/pantă
  const slopeAngle = Math.atan(state.slopePermille / 1000);
  state.fGravity = -mTot * G;
  state.fNormal = mTot * G * Math.cos(slopeAngle);
  state.rSlope = -mTot * G * Math.sin(slopeAngle);

  // 5. Rezistența la rulare (Strahl), rezistența în curbă (Von Röckl) și forța vântului
  const moveSign = Math.abs(state.v) > 0.01 ? Math.sign(state.v) : (Math.abs(state.fTraction + state.rSlope + state.fWind) > 10 ? Math.sign(state.fTraction + state.rSlope + state.fWind) : dir);
  const rLocoN = (1.9 + 0.0025 * vKmh * vKmh) * 10 * (M_LOCO / 1000);
  const rWagN = (1.6 + 0.0003 * vKmh * vKmh) * 10 * (state.cargoMassKg / 1000);
  state.rRolling = Math.abs(state.v) > 0.01 ? -(rLocoN + rWagN) * moveSign : 0;

  if (state.curveRadiusM > 60 && Math.abs(state.v) > 0.01) {
    const rCurveN = (650 / (state.curveRadiusM - 55)) * 10 * (mTot / 1000);
    state.rCurve = -rCurveN * moveSign;
  } else {
    state.rCurve = 0;
  }

  const vRelAirMs = state.v + state.windSpeedKmh / 3.6;
  const rhoAir = 1.225;
  const cdArea = 10.5 + (state.cargoMassKg > 0 ? 3.2 : 0);
  state.fWind = -0.5 * rhoAir * cdArea * vRelAirMs * Math.abs(vRelAirMs);

  // 6. Forța de frânare (Knorr + reostatică)
  if (state.brakePct > 0) {
    const phiK = 0.6 * ((16 * vKmh + 100) / (80 * vKmh + 100));
    const fPneumatic = (state.brakePct / 100) * 0.82 * mTot * G * phiK;
    const fRheostatic = (state.brakePct / 100) * 180000 * Math.min(1, vKmh / 20);
    const fBrakeMax = fPneumatic + fRheostatic;
    if (Math.abs(state.v) > 0.01) {
      state.fBrake = -fBrakeMax * Math.sign(state.v);
    } else {
      const fDriveTendency = state.fTraction + state.rSlope + state.fWind;
      state.fBrake = -Math.sign(fDriveTendency) * Math.min(Math.abs(fDriveTendency), fBrakeMax);
    }
  } else {
    state.fBrake = 0;
  }

  // 7. Bilanțul forțelor & integrarea cinematică (inclusiv alunecarea în sens invers pe rampă/pantă)
  const fStaticRollResist = 2200 * (mTot / 1000);
  const fActiveNet = state.fTraction + state.fBrake + state.rSlope + state.fWind;

  if (Math.abs(state.v) < 0.015 && Math.abs(fActiveNet) <= fStaticRollResist) {
    state.v = 0;
    state.a = 0;
    state.fNet = 0;
    state.rRolling = -fActiveNet;
  } else {
    const fTotal = state.fTraction + state.fBrake + state.rRolling + state.rSlope + state.rCurve + state.fWind;
    state.fNet = fTotal;
    state.a = fTotal / (mTot * (1 + GAMMA));
    const prevV = state.v;
    state.v += state.a * dt;
    if (Math.abs(state.v) > V_MAX_MS) state.v = Math.sign(state.v) * V_MAX_MS;

    if (prevV !== 0 && Math.sign(prevV) !== Math.sign(state.v) && state.brakePct > 0) {
      state.v = 0;
      state.a = 0;
    }
  }

  state.x += state.v * dt;
  state.fInertia = -mTot * (1 + GAMMA) * state.a;

  // 8. Animații mecanice (roți, înclinare linie, tangaj subtil suspensie, scântei)
  const wheelOmega = state.v / WHEEL_RAD;
  const slipSpin = state.isSlipping ? state.direction * 9.5 : 0;
  state.wheelAngle -= (wheelOmega + slipSpin) * dt;
  wheelMeshes.forEach((wg) => { wg.rotation.z = state.wheelAngle; });
  wagonWheels.forEach((ww) => { ww.rotation.z = -(state.v / 0.46) * dt + ww.rotation.z; });

  sleepersGroup.position.x = -(state.x % 0.65);
  trackWorldGroup.rotation.z = Math.atan(state.slopePermille / 1000) * 1.8;

  const targetPitch = Math.max(-0.006, Math.min(0.006, -state.a * 0.0035));
  state.pitchAngle += (targetPitch - state.pitchAngle) * Math.min(1, 8 * dt);
  bodyTiltGroup.rotation.z = state.pitchAngle;

  pantographs.forEach((p, idx) => {
    const wantUp = state.pantoMode === 'both' || (state.pantoMode === 'rear' && idx === 1) || (state.pantoMode === 'front' && idx === 0);
    const targetExt = wantUp ? 1.0 : 0.0;
    p.ext += (targetExt - p.ext) * Math.min(1, 4 * dt);

    const baseAngle = (0.36 + p.ext * 0.56) * p.dir;
    const h1 = 1.55 * Math.cos(baseAngle);
    const dx1 = 1.55 * Math.sin(baseAngle);
    p.lowerArm.rotation.z = -baseAngle;
    p.lowerArm.position.set(dx1 * 0.5, h1 * 0.5, 0);

    const upperAngle = -baseAngle * 0.96;
    const h2 = 1.55 * Math.cos(upperAngle);
    const dx2 = 1.55 * Math.sin(upperAngle);
    p.upperArm.rotation.z = -upperAngle;
    p.upperArm.position.set(dx1 + dx2 * 0.5, h1 + h2 * 0.5, 0);

    p.panHead.position.set(dx1 + dx2, h1 + h2 + 0.02, 0);
  });

  sparks.forEach((sp) => {
    if (sp.life > 0) {
      sp.life -= dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      sp.vy -= 9.8 * dt;
      if (sp.life <= 0) sp.mesh.visible = false;
    } else if (state.isSlipping && Math.random() < 0.35) {
      const axX = axleXPositions[Math.floor(Math.random() * axleXPositions.length)];
      const sideZ = Math.random() < 0.5 ? -GAUGE / 2 : GAUGE / 2;
      sp.mesh.position.set(axX, 0.08, sideZ);
      sp.vx = -state.direction * (2 + Math.random() * 4);
      sp.vy = 1.2 + Math.random() * 2.5;
      sp.vz = (Math.random() - 0.5) * 1.8;
      sp.life = 0.25 + Math.random() * 0.2;
      sp.mesh.visible = true;
    }
  });
}

// ============================================================================
// ACTUALIZARE TELEMETRIE UI & EVENIMENTE INTERACTIVE
// ============================================================================
function updateHUD() {
  const vKmh = Math.abs(state.v) * 3.6;
  const vSignPrefix = state.v < -0.02 ? '-' : '';
  document.getElementById('tel-speed-kmh').textContent = `${vSignPrefix}${vKmh.toFixed(1)}`;
  document.getElementById('tel-speed-ms').textContent = `${state.v.toFixed(2)}`;
  document.getElementById('tel-accel').textContent = `${state.a.toFixed(2)}`;
  document.getElementById('tel-power').textContent = `${Math.round(state.powerKw)}`;
  document.getElementById('tel-current').textContent = `${Math.round(state.motorCurrentA)}`;
  document.getElementById('tel-pos').textContent = `${(state.x / 1000).toFixed(3)}`;

  const needleAngle = -135 + Math.min(270, (vKmh / 160) * 270);
  const rad = (needleAngle - 90) * (Math.PI / 180);
  document.getElementById('analog-needle').setAttribute('x2', (50 + 36 * Math.cos(rad)).toFixed(1));
  document.getElementById('analog-needle').setAttribute('y2', (50 + 36 * Math.sin(rad)).toFixed(1));

  document.getElementById('slip-badge').classList.toggle('hidden', !state.isSlipping);

  document.getElementById('val-notch').textContent = `${Math.round(state.notch)}`;
  document.getElementById('val-brake').textContent = `${Math.round(state.brakePct)}`;
  const pipeBar = 5.0 - (state.brakePct / 100) * 1.5;
  document.getElementById('val-pipe-bar').textContent = `(${pipeBar.toFixed(1)} bar)`;

  const fNetKn = state.fNet / 1000;
  const fNetEl = document.getElementById('f-net-badge');
  fNetEl.textContent = `F_rez: ${fNetKn >= 0 ? '+' : ''}${fNetKn.toFixed(1)} kN`;
  fNetEl.className = `text-xs font-mono-tech font-semibold ${Math.abs(fNetKn) < 0.5 ? 'text-sky-300' : fNetKn > 0 ? 'text-emerald-300' : 'text-rose-300'}`;

  document.getElementById('f-tract-val').textContent = `${(state.fTraction / 1000).toFixed(1)}`;
  document.getElementById('f-adh-val').textContent = `${(state.fAdhesionMax / 1000).toFixed(1)}`;
  document.getElementById('f-brake-val').textContent = `${(state.fBrake / 1000).toFixed(1)}`;
  document.getElementById('f-roll-val').textContent = `${(state.rRolling / 1000).toFixed(1)}`;
  document.getElementById('f-slope-val').textContent = `${(state.rSlope / 1000).toFixed(1)}`;
  document.getElementById('f-curve-val').textContent = `${(state.rCurve / 1000).toFixed(1)}`;
  document.getElementById('f-wind-val').textContent = `${(state.fWind / 1000).toFixed(1)}`;
  document.getElementById('f-inertia-val').textContent = `${(state.fInertia / 1000).toFixed(1)}`;
  document.getElementById('f-grav-val').textContent = `${(Math.abs(state.fGravity) / 1000).toFixed(1)} kN`;
  document.getElementById('auto-mode-val').textContent = state.autoModeLabel;

  updateForceArrow(forceArrows.traction, state.fTraction);
  updateForceArrow(forceArrows.adhesion, state.fAdhesionMax * state.direction, 'adhesion');
  updateForceArrow(forceArrows.brake, state.fBrake);
  updateForceArrow(forceArrows.rolling, state.rRolling);
  updateForceArrow(forceArrows.slope, state.rSlope);
  updateForceArrow(forceArrows.curve, state.rCurve);
  updateForceArrow(forceArrows.wind, state.fWind);
  updateForceArrow(forceArrows.inertia, state.fInertia);
  updateForceArrow(forceArrows.gravity, state.fGravity);
  updateForceArrow(forceArrows.normal, state.fNormal);
}

const sliderSpeed = document.getElementById('slider-target-speed');
function setTargetSpeed(val) {
  state.targetSpeedKmh = Math.max(0, Math.min(160, Math.round(val)));
  sliderSpeed.value = state.targetSpeedKmh;
  document.getElementById('val-target-speed').textContent = state.targetSpeedKmh;
  if (state.targetSpeedKmh > 0 && state.manualBrakePct > 0) {
    setManualBrake(0);
  }
}

sliderSpeed.addEventListener('input', (e) => setTargetSpeed(Number(e.target.value)));
document.getElementById('speed-down').addEventListener('click', () => setTargetSpeed(state.targetSpeedKmh - 5));
document.getElementById('speed-up').addEventListener('click', () => setTargetSpeed(state.targetSpeedKmh + 5));
document.querySelectorAll('.vset-preset').forEach((btn) => {
  btn.addEventListener('click', () => setTargetSpeed(Number(btn.dataset.vset)));
});

const sliderBrake = document.getElementById('slider-brake');
function setManualBrake(pct) {
  state.manualBrakePct = Math.max(0, Math.min(100, Math.round(pct)));
  sliderBrake.value = state.manualBrakePct;
  if (state.manualBrakePct > 0 && state.targetSpeedKmh > 0) {
    state.targetSpeedKmh = 0;
    sliderSpeed.value = 0;
    document.getElementById('val-target-speed').textContent = '0';
  }
}

sliderBrake.addEventListener('input', (e) => setManualBrake(Number(e.target.value)));
document.getElementById('brake-release').addEventListener('click', () => setManualBrake(0));
document.getElementById('brake-rapid').addEventListener('click', () => setManualBrake(100));

const btnDir = document.getElementById('btn-dir');
btnDir.addEventListener('click', () => {
  if (Math.abs(state.v) > 0.5) return;
  state.direction *= -1;
  btnDir.textContent = state.direction === 1 ? 'ÎNAINTE →' : '← ÎNAPOI';
  frontHeadlights.forEach((m) => m.color.setHex(state.direction === 1 ? 0xffffff : 0xef4444));
  rearTaillights.forEach((m) => m.color.setHex(state.direction === 1 ? 0xef4444 : 0xffffff));
});

const btnSand = document.getElementById('btn-sand');
function toggleSand() {
  state.sand = !state.sand;
  btnSand.textContent = state.sand ? 'Nisip: ON' : 'Nisip: OFF';
  btnSand.className = state.sand
    ? 'py-1.5 px-1.5 rounded-lg text-[11px] font-mono-tech bg-amber-500/30 border border-amber-400 text-amber-200 cursor-pointer'
    : 'py-1.5 px-1.5 rounded-lg text-[11px] font-mono-tech bg-sky-950/75 border border-sky-500/30 text-sky-300 hover:bg-sky-900 cursor-pointer';
}
btnSand.addEventListener('click', toggleSand);

const btnPanto = document.getElementById('btn-panto');
const pantoOrder = ['both', 'rear', 'front', 'down'];
const pantoLabels = { both: 'Panto: 2', rear: 'Panto: Spate', front: 'Panto: Față', down: 'Panto: Jos' };
btnPanto.addEventListener('click', () => {
  const nextIdx = (pantoOrder.indexOf(state.pantoMode) + 1) % pantoOrder.length;
  state.pantoMode = pantoOrder[nextIdx];
  btnPanto.textContent = pantoLabels[state.pantoMode];
});

document.getElementById('slider-slope').addEventListener('input', (e) => {
  state.slopePermille = Number(e.target.value);
  document.getElementById('val-slope').textContent = state.slopePermille.toFixed(1);
  document.getElementById('slope-label').textContent =
    state.slopePermille > 0.2 ? '(Rampă)' : state.slopePermille < -0.2 ? '(Pantă)' : '(Palier)';
});

document.getElementById('slider-curve').addEventListener('input', (e) => {
  const raw = Number(e.target.value);
  if (raw === 0) {
    state.curveRadiusM = 0;
    document.getElementById('val-curve').textContent = 'Aliniament (∞)';
  } else {
    state.curveRadiusM = Math.round(2000 - (raw / 100) * 1800);
    document.getElementById('val-curve').textContent = `R = ${state.curveRadiusM} m`;
  }
});

document.getElementById('slider-wind').addEventListener('input', (e) => {
  state.windSpeedKmh = Number(e.target.value);
  document.getElementById('val-wind').textContent = `${state.windSpeedKmh}`;
  document.getElementById('wind-label').textContent =
    state.windSpeedKmh > 0 ? '(Din față)' : state.windSpeedKmh < 0 ? '(Din spate)' : '(Calm)';
});

document.getElementById('select-cargo').addEventListener('change', (e) => {
  state.cargoMassKg = Number(e.target.value);
  const wagonCount = Math.round(state.cargoMassKg / 100);
  rebuildWagons(wagonCount);
});

document.getElementById('select-rail').addEventListener('change', (e) => {
  state.railAdhesionFactor = Number(e.target.value);
});

const btnLivery = document.getElementById('btn-livery');
btnLivery.addEventListener('click', () => {
  state.livery = state.livery === '477' ? '247' : '477';
  const tex = buildLiveryTextures(state.livery);
  bodySideMat.map = tex.sideTex;
  bodySideMat.needsUpdate = true;
  cabFrontMat.map = tex.frontTex;
  cabFrontMat.needsUpdate = true;

  if (state.livery === '477') {
    cabAccentMat.color.setHex(0xc81e2b);
    chassisSideMat.color.setHex(0x64748b);
    roofMat.color.setHex(0xe2e8f0);
    btnLivery.textContent = '🎨 477-689-0';
    document.getElementById('header-loco-title').textContent = 'CFR 477-689-0';
    document.getElementById('pupitru-loco-label').textContent = 'Pupitru // 477-689-0';
  } else {
    cabAccentMat.color.setHex(0xcbd5e1);
    chassisSideMat.color.setHex(0x2b6cb0);
    roofMat.color.setHex(0x94a3b8);
    btnLivery.textContent = '🎨 060-EA-247';
    document.getElementById('header-loco-title').textContent = 'CFR 060-EA-247';
    document.getElementById('pupitru-loco-label').textContent = 'Pupitru // 060-EA-247';
  }
});

document.getElementById('btn-iso').addEventListener('click', () => setPresetView('iso'));

const btnVectors = document.getElementById('btn-vectors');
const btnToggleAllForces = document.getElementById('btn-toggle-all-forces');
function syncVectorButtons() {
  btnVectors.textContent = state.showVectors ? '↗ Vectori: ON' : '↗ Vectori: OFF';
  btnToggleAllForces.textContent = state.showVectors ? 'Toți Vectorii: ON' : 'Toți Vectorii: OFF';
}
btnVectors.addEventListener('click', () => { state.showVectors = !state.showVectors; syncVectorButtons(); });
btnToggleAllForces.addEventListener('click', () => { state.showVectors = !state.showVectors; syncVectorButtons(); });

document.querySelectorAll('.force-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const fKey = btn.dataset.force;
    const nextVal = !state.visibleForces[fKey];
    state.visibleForces[fKey] = nextVal;
    if (fKey === 'gravity') state.visibleForces.normal = nextVal;
    btn.style.opacity = nextVal ? '1' : '0.42';
  });
});

const btnWireframe = document.getElementById('btn-wireframe');
btnWireframe.addEventListener('click', () => {
  state.wireframe = !state.wireframe;
  btnWireframe.textContent = state.wireframe ? '⬡ CAD: Wireframe' : '⬡ CAD: Realist';
  scene.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => { if ('wireframe' in m) m.wireframe = state.wireframe; });
    }
  });
});

function resetSimulation() {
  state.x = 0;
  state.v = 0;
  state.a = 0;
  state.notch = 0;
  state.shunt = 0;
  setTargetSpeed(0);
  setManualBrake(0);
  setPresetView('iso');
}
document.getElementById('btn-reset').addEventListener('click', resetSimulation);

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    resetSimulation();
  }
});

const btnTogglePanels = document.getElementById('btn-toggle-panels');
const controlsBody = document.getElementById('controls-body');
btnTogglePanels.addEventListener('click', () => {
  const hidden = controlsBody.classList.toggle('hidden');
  btnTogglePanels.textContent = hidden ? '▸ Arată' : '▾ Ascunde';
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

setTimeout(() => {
  const hint = document.getElementById('hint-banner');
  if (hint) hint.style.opacity = '0';
}, 6000);

// ============================================================================
// BUCLA PRINCIPALĂ DE SIMULARE & RANDARE 3D
// ============================================================================
updateCameraAndViewCube();
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  stepPhysics(dt);
  updateHUD();
  renderer.render(scene, camera);
}

window.onload = function () {
  lastTime = performance.now();
  requestAnimationFrame(animate);
};
