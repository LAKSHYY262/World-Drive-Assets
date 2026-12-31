(() => {
  const BUILD_TAG = "wd-20261229-fast-radio";
  if (window.worldDriveBuild === BUILD_TAG) return;
  window.worldDriveBuild = BUILD_TAG;
  window.worldDriveStarted = true;

 const BASE = "./";

  const VEHICLES = {
    "SPORTS CAR": "black-sports-car.glb",
    "BLACK CAR": "black-car.glb",
    "1990s SUPERCAR": "1990s-supercar.glb",
    "1970s COUPE": "1970s-personal-luxury-coupe.glb",
    "VINTAGE CAR": "1920s-vintage-touring-car.glb",
    "AUTO RICKSHAW": "auto-rickshaw.glb",
    "STREET BIKE": "blue-street-motorbike.glb",
    "SPORT BIKE": "blue-sport-bike-motorcycle.glb",
    "CRUISER BIKE": "black-cruiser-motorcycle.glb",
    "TOURING BIKE": "adventure-touring-motorcycle.glb"
  };
const BUILDINGS = [
    "art-deco-skyscraper.glb",
    "brutalist-concrete-building.glb",
    "abandoned-apartment-building.glb",
    "abandoned-city-block.glb",
    "airport-terminal-building.glb",
    "auto-repair-garage.glb",
    "abandoned-gas-station.glb",
    "abandoned-train-station.glb"
  ];
  
  const TRACKS = [
    
    "Brown Rang - Yo Yo Honey Singh.mp3",
    "Built Different - Saabi Bhinder.mp3",
    "CEO - Cheema Y.mp3",
    "California Love.mp3",
    "Invincible_1.mp3",
    "Jug Jug Jeeve.mp3",
    "Legend - Sidhu Moose Wala.mp3",
    
    "Same Beef (Full Song) - Sidhu Moose Wala.mp3",
    "So High (Mar Gaye Oye Loko) - Sidhu Moose Wala.mp3",
    "The Last Ride - Sidhu Moose Wala.mp3",
    "Trump.mp3",
    "Tutor - Cheema Y.mp3",
    "Winning Speech - Karan Aujla.mp3",
    
    
   
    "Luxury - Cheema Y.mp3",
    "WARNING_320(KoshalWorld.Com).mp3"
  ];

  const BUILDING_TIMEOUT_MS = 15000;
  const MODEL_FORWARD_OFFSET = Math.PI;

  let scene, camera, renderer, loader, clock;
  let player, vehicleModel, fallbackBody = null, nitroFlames = null;
  let showroomScene, showroomCamera, showroomRenderer, showroomModel = null;

  let selectedVehicle = "SPORTS CAR";
  let selectedMode = "OPEN WORLD";
  let raceDistance = 0;
  let raceTarget = 1800;
  let raceRank = 1;
  let raceFinished = false;
  let driftScore = 0;
  let driftCombo = 1;
  let nearMissCount = 0;
  let modeBannerTimer = 0;
  let cameraMode = "chase";
  let lastHudModeText = "";

  let speed = 0;
  let heading = 0;
  let steerValue = 0;
  let lateralSpeed = 0;
  let bodyTilt = 0;
  let nitroMeter = 100;
  let nitroActive = false;
  let lightsOn = true;
  let nightMode = false;
  let driftActive = false;
  let sfxMuted = false;
  let started = false;

  const keys = {};
  const touch = {
    left: false,
    right: false,
    accelerate: false,
    brake: false,
    nitro: false,
    drift: false
  };

  const modelCache = {};
  const buildingBoxes = [];
  const trafficCars = [];
  const vehicleWheels = [];
  const headlights = [];
  const brakeLights = [];
  const nearMissCooldown = new WeakMap();

  const $ = id => document.getElementById(id);
  const cameraTarget = new THREE.Vector3();

  function isMobileDevice() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth <= 900;
  }

  function setHudMode(text) {
    if (text === lastHudModeText) return;
    lastHudModeText = text;
    if ($("hudMode")) $("hudMode").textContent = text;
  }

  function injectBrandingAndLayout() {
    $("worldDriveMinimap")?.remove();

    if (!$("worldDrivePolishStyle")) {
      const style = document.createElement("style");
      style.id = "worldDrivePolishStyle";
      style.textContent = `
        .radha-menu-line {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin: 6px auto 10px;
          padding: 4px 14px;
          border-radius: 999px;
          background: rgba(20, 14, 24, 0.92);
          border: 1px solid rgba(255, 215, 110, 0.65);
          color: #ffe28a;
          font-family: 'Noto Sans Devanagari', sans-serif;
          font-size: 14px;
          font-weight: 700;
          pointer-events: none;
          user-select: none;
        }
        .radha-hud-tag {
          display: inline-flex !important;
          align-items: center;
          margin-left: 8px;
          padding: 2px 10px;
          border-radius: 999px;
          background: rgba(20, 14, 24, 0.88);
          border: 1px solid rgba(255, 215, 110, 0.65);
          color: #ffe28a;
          font-family: 'Noto Sans Devanagari', sans-serif;
          font-size: 12px;
          font-weight: 700;
          pointer-events: none;
          user-select: none;
          white-space: nowrap;
        }
        #hudVehicle { white-space: nowrap; }
        #hudMode { display: inline-block; min-width: 118px; white-space: nowrap; }
        #gameUI .top-bar, #gameUI .hud-actions, .cam-bar-wrap, #cameraBar, .camera-bar {
          display: flex !important;
          flex-wrap: nowrap;
          gap: 6px;
          max-width: 100%;
        }
        #trackPicker {
          width: 100%;
          margin-top: 6px;
          padding: 5px 8px;
          border-radius: 8px;
          background: rgba(12, 22, 36, 0.92);
          border: 1px solid rgba(255, 215, 110, 0.45);
          color: #eef7ff;
          font-size: 12px;
          outline: none;
        }
        #nitroBarWrap {
          position: fixed;
          right: 14px;
          bottom: 14px;
          width: 132px;
          padding: 6px 8px;
          border-radius: 10px;
          background: rgba(9, 17, 28, 0.84);
          border: 1px solid rgba(255, 215, 110, 0.45);
          z-index: 85;
          pointer-events: none;
          font-size: 11px;
          font-weight: 700;
          color: #d7f4ff;
        }
        #nitroBarTrack {
          width: 100%;
          height: 7px;
          margin-top: 4px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.14);
          overflow: hidden;
        }
        #nitroBarFill {
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, #00b4ff, #8cf3ff);
          transition: width 0.08s linear;
        }
        @media (max-width: 720px) {
          #nitroBarWrap { width: 96px; right: 8px; bottom: 8px; }
          #gameUI button { font-size: 11px; padding: 5px 8px; white-space: nowrap; }
        }
      `;
      document.head.appendChild(style);
    }

    const menu = $("menu");
    if (menu && !$("radhaMenuTag")) {
      const line = document.createElement("div");
      line.id = "radhaMenuTag";
      line.className = "radha-menu-line";
      line.textContent = "श्री राधा  !!";
      menu.prepend(line);
    }

    const gameUI = $("gameUI");
    if (gameUI && !$("radhaHudTag")) {
      const tag = document.createElement("span");
      tag.id = "radhaHudTag";
      tag.className = "radha-hud-tag";
      tag.textContent = "श्री राधा  !!";
      const hudVehicle = $("hudVehicle");
      if (hudVehicle && hudVehicle.parentElement) hudVehicle.parentElement.appendChild(tag);
    }

    if (!$("nitroBarWrap")) {
      const wrap = document.createElement("div");
      wrap.id = "nitroBarWrap";
      wrap.style.display = "none";
      wrap.innerHTML = `<div id="nitroBarLabel">NITRO 100%</div><div id="nitroBarTrack"><div id="nitroBarFill"></div></div>`;
      document.body.appendChild(wrap);
    }
  }

  function applyDevicePolish() {
    const mobile = isMobileDevice();
    document.body.style.overscrollBehavior = "none";
    document.body.style.userSelect = "none";
    document.body.style.webkitUserSelect = "none";
    if (mobile) {
      document.body.style.touchAction = "none";
      document.body.style.overflow = "hidden";
    }
  }

  // =====================================
  // RADIO (FAST PICKER + NORMAL PITCH)
  // =====================================

  const audio = $("music");
  let trackIndex = 0;
  let musicPlaying = false;
  let radioReqId = 0;

  const preloadAudio = new Audio();
  preloadAudio.preload = "metadata";

  function formatTrackLabel(filename) {
    return filename
      .replace(/\.mp3$/i, "")
      .replace(/_320\(KoshalWorld\.Com\)/i, "")
      .replace(/\(KoshalWorld\.Com\)/i, "")
      .trim();
  }

  function showTrack(suffix = "") {
    if ($("trackName")) $("trackName").textContent = formatTrackLabel(TRACKS[trackIndex]) + suffix;
    const picker = $("trackPicker");
    if (picker && picker.value !== String(trackIndex)) picker.value = String(trackIndex);
  }

  function normalizeAudioPitch(el) {
    if (!el) return;
    el.playbackRate = 1.0;
    if ("preservesPitch" in el) el.preservesPitch = true;
    if ("mozPreservesPitch" in el) el.mozPreservesPitch = true;
    if ("webkitPreservesPitch" in el) el.webkitPreservesPitch = true;
  }

  function encodeAssetPath(filename) {
    return filename.split("/").map(part => encodeURIComponent(part)).join("/");
  }

  function prefetchNextTrack(index) {
    const nextIdx = (index + 1) % TRACKS.length;
    preloadAudio.src = BASE + encodeAssetPath(TRACKS[nextIdx]);
  }

  function buildTrackPicker() {
    const host = $("musicToggle")?.parentElement || $("trackName")?.parentElement;
    if (!host) return;

    let select = $("trackPicker");
    if (!select) {
      select = document.createElement("select");
      select.id = "trackPicker";
      select.setAttribute("aria-label", "Choose radio track");
      host.appendChild(select);
      select.addEventListener("change", () => playTrack(Number(select.value)));
    }

    select.innerHTML = TRACKS
      .map((name, i) => `<option value="${i}">${i + 1}. ${formatTrackLabel(name)}</option>`)
      .join("");
    select.value = String(trackIndex);
  }

  function playTrack(index) {
    if (!audio) return;
    const reqId = ++radioReqId;

    trackIndex = (index + TRACKS.length) % TRACKS.length;
    const chosen = TRACKS[trackIndex];

    audio.pause();
    audio.preload = "auto";
    audio.src = BASE + encodeAssetPath(chosen);
    audio.currentTime = 0;
    audio.volume = $("volume") ? Number($("volume").value) : 0.5;
    normalizeAudioPitch(audio);
    showTrack();
    prefetchNextTrack(trackIndex);

    audio.play().then(() => {
      if (reqId !== radioReqId) return;
      normalizeAudioPitch(audio);
      musicPlaying = true;
      if ($("musicToggle")) $("musicToggle").textContent = "PAUSE";
    }).catch(() => {
      if (reqId !== radioReqId) return;
      musicPlaying = false;
      if ($("musicToggle")) $("musicToggle").textContent = "PLAY";
      showTrack(" • UNAVAILABLE");
    });
  }

  function setupMusic() {
    if (!audio) return;
    audio.preload = "auto";
    audio.crossOrigin = "anonymous";
    normalizeAudioPitch(audio);
    buildTrackPicker();
    showTrack();
    prefetchNextTrack(trackIndex);

    audio.addEventListener("playing", () => normalizeAudioPitch(audio));
    audio.addEventListener("error", () => {
      musicPlaying = false;
      if ($("musicToggle")) $("musicToggle").textContent = "PLAY";
      showTrack(" • UNAVAILABLE");
    });

    $("musicToggle")?.addEventListener("click", () => {
      if (musicPlaying) {
        audio.pause();
        musicPlaying = false;
        if ($("musicToggle")) $("musicToggle").textContent = "PLAY";
      } else if (!audio.src) {
        playTrack(trackIndex);
      } else {
        normalizeAudioPitch(audio);
        audio.play().then(() => {
          musicPlaying = true;
          if ($("musicToggle")) $("musicToggle").textContent = "PAUSE";
        }).catch(() => playTrack(trackIndex));
      }
    });

    $("musicNext")?.addEventListener("click", () => playTrack(trackIndex + 1));
    $("musicPrev")?.addEventListener("click", () => playTrack(trackIndex - 1));
    $("volume")?.addEventListener("input", () => { audio.volume = Number($("volume").value); });
    audio.addEventListener("ended", () => playTrack(trackIndex + 1));
  }

  // =====================================
  // WEB AUDIO SFX
  // =====================================

  let sfxCtx = null;
  let lastNitroCue = 0;
  let lastDriftCue = 0;
  let lastNearMissCue = 0;

  function ensureSfxCtx(allowCreate = false) {
    if (sfxCtx) return sfxCtx;
    if (!allowCreate) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    sfxCtx = new AudioCtx();
    return sfxCtx;
  }

  function unlockAudioOnGesture() {
    const unlock = () => {
      const ctx = ensureSfxCtx(true);
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
  }

  function playNitroBoostCue() {
    if (sfxMuted) return;
    const nowMs = performance.now();
    if (nowMs - lastNitroCue < 420) return;
    lastNitroCue = nowMs;
    const ctx = ensureSfxCtx(false);
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const spool = ctx.createOscillator();
    const spoolGain = ctx.createGain();
    spool.type = "sine";
    spool.frequency.setValueAtTime(190, now);
    spool.frequency.exponentialRampToValueAtTime(510, now + 0.26);
    spoolGain.gain.setValueAtTime(0.001, now);
    spoolGain.gain.linearRampToValueAtTime(0.055, now + 0.05);
    spoolGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    spool.connect(spoolGain);
    spoolGain.connect(ctx.destination);
    spool.start(now);
    spool.stop(now + 0.31);
  }

  function playDriftScreech() {
    if (sfxMuted) return;
    const nowMs = performance.now();
    if (nowMs - lastDriftCue < 220) return;
    lastDriftCue = nowMs;
    const ctx = ensureSfxCtx(false);
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.linearRampToValueAtTime(1120, now + 0.14);
    filter.type = "bandpass";
    filter.frequency.value = 1220;
    filter.Q.value = 4.5;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.03, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playNearMissCue() {
    if (sfxMuted) return;
    const nowMs = performance.now();
    if (nowMs - lastNearMissCue < 480) return;
    lastNearMissCue = nowMs;
    const ctx = ensureSfxCtx(false);
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // =====================================
  // THREE.JS SCENE & WORLD
  // =====================================

  function makeMaterial(color, roughness = 0.85, metalness = 0.05) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }

  function init() {
    const mobile = isMobileDevice();
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9bb7ca);
    scene.fog = new THREE.FogExp2(0x9aafbd, 0.0011);

    camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 1600);
    renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: "high-performance", stencil: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.1 : 1.25));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    $("gameCanvas")?.appendChild(renderer.domElement);
    clock = new THREE.Clock();
    loader = new THREE.GLTFLoader();

    addLighting();
    createGround();
    createRoadNetwork();
    createTraffic();
    createStreetDetails();
    createPlayer();
    createBrakeLights();

    setupUI();
    setupKeyboard();
    setupTouchControls();
    setupGarageButtons();
    setupMusic();
    unlockAudioOnGesture();
    $("shreeRadhaBadge")?.remove();
    injectBrandingAndLayout();
    buildTrackPicker();
    applyDevicePolish();

    updateShowroom(selectedVehicle);
    loadCity();
    animate();
  }

  function addLighting() {
    scene.add(new THREE.HemisphereLight(0xd8edff, 0x39404a, 2.0));
    const sun = new THREE.DirectionalLight(0xffedcf, 3.2);
    sun.position.set(-130, 190, 100);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -220;
    sun.shadow.camera.right = 220;
    sun.shadow.camera.top = 220;
    sun.shadow.camera.bottom = -220;
    sun.shadow.camera.far = 500;
    sun.shadow.bias = -0.00015;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 3;
    scene.add(sun, sun.target);

    const fill = new THREE.DirectionalLight(0x8abfff, 0.75);
    fill.position.set(100, 60, -100);
    scene.add(fill);
  }

  function createGround() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), makeMaterial(0x46534b, 1));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    scene.add(ground);
  }

  function createRoadNetwork() {
    const group = new THREE.Group();
    const asphalt = makeMaterial(0x20272d, 0.96);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xe4dfc9 });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xe5b83d });
    const sidewalkMat = makeMaterial(0x858b8d);

    [-100, 0, 100].forEach(p => {
      const h = new THREE.Mesh(new THREE.PlaneGeometry(850, 23), asphalt);
      h.rotation.x = -Math.PI / 2;
      h.position.set(0, 0.015, p);
      group.add(h);

      const v = new THREE.Mesh(new THREE.PlaneGeometry(23, 850), asphalt);
      v.rotation.x = -Math.PI / 2;
      v.position.set(p, 0.016, 0);
      group.add(v);

      for (let i = -400; i < 400; i += 15) {
        const d1 = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.18), lineMat);
        d1.rotation.x = -Math.PI / 2;
        d1.position.set(i, 0.04, p);
        group.add(d1);

        const d2 = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 5), lineMat);
        d2.rotation.x = -Math.PI / 2;
        d2.position.set(p, 0.041, i);
        group.add(d2);
      }

      const divider1 = new THREE.Mesh(new THREE.PlaneGeometry(850, 0.22), yellowMat);
      divider1.rotation.x = -Math.PI / 2;
      divider1.position.set(0, 0.045, p - 0.2);
      group.add(divider1);

      const divider2 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 850), yellowMat);
      divider2.rotation.x = -Math.PI / 2;
      divider2.position.set(p - 0.2, 0.046, 0);
      group.add(divider2);

      [-13.5, 13.5].forEach(offset => {
        const w1 = new THREE.Mesh(new THREE.PlaneGeometry(850, 4), sidewalkMat);
        w1.rotation.x = -Math.PI / 2;
        w1.position.set(0, 0.02, p + offset);
        group.add(w1);

        const w2 = new THREE.Mesh(new THREE.PlaneGeometry(4, 850), sidewalkMat);
        w2.rotation.x = -Math.PI / 2;
        w2.position.set(p + offset, 0.021, 0);
        group.add(w2);
      });
    });

    scene.add(group);
  }

  function createTrafficCar(color, axis, road, direction, position) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.72, 3.7), makeMaterial(color, 0.35, 0.3));
    body.position.y = 0.75;
    body.castShadow = true;
    body.receiveShadow = true;
    car.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 1.8), makeMaterial(0x263746, 0.25, 0.25));
    cabin.position.set(0, 1.38, 0.05);
    cabin.castShadow = true;
    car.add(cabin);

    const wheels = [];
    const wheelMat = makeMaterial(0x111111, 0.9);
    for (const x of [-0.95, 0.95]) {
      for (const z of [-1.15, 1.15]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12), wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, 0.35, z);
        car.add(wheel);
        wheels.push(wheel);
      }
    }

    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
    for (const x of [-0.58, 0.58]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), lampMat);
      lamp.position.set(x, 0.85, -1.88);
      car.add(lamp);
    }

    if (axis === "z") {
      car.position.set(road, 0, position);
      car.rotation.y = direction > 0 ? Math.PI : 0;
    } else {
      car.position.set(position, 0, road);
      car.rotation.y = direction > 0 ? -Math.PI / 2 : Math.PI / 2;
    }

    car.userData = { axis, direction, wheels, speed: 13 + Math.random() * 8 };
    trafficCars.push(car);
    scene.add(car);
  }

  function createTraffic() {
    const colors = [0xe53935, 0xeeeeee, 0x202020, 0x1976d2, 0xf9a825, 0x43a047];
    [-100, 0, 100].forEach(road => {
      for (let i = 0; i < 2; i++) {
        const direction = i === 0 ? 1 : -1;
        const lane = road + (i === 0 ? -4.5 : 4.5);
        createTrafficCar(colors[Math.floor(Math.random() * colors.length)], "z", lane, direction, -300 + Math.random() * 600);
        createTrafficCar(colors[Math.floor(Math.random() * colors.length)], "x", lane, direction, -300 + Math.random() * 600);
      }
    });
  }

  function updateTraffic(delta) {
    trafficCars.forEach(car => {
      const movement = car.userData.direction * car.userData.speed * delta;
      if (car.userData.axis === "z") {
        car.position.z += movement;
        if (selectedMode === "TRAFFIC RACE") {
          if (car.position.z > player.position.z + 65) car.position.z = player.position.z - (260 + Math.random() * 240);
        } else {
          if (car.position.z > 430) car.position.z = -430;
          if (car.position.z < -430) car.position.z = 430;
        }
      } else {
        car.position.x += movement;
        if (car.position.x > 430) car.position.x = -430;
        if (car.position.x < -430) car.position.x = 430;
      }
      car.userData.wheels.forEach(w => { w.rotation.x += movement * 0.8; });
    });
  }

  function addStreetLight(x, z, poleMat, lampMat) {
    const group = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 8, 8), poleMat);
    pole.position.y = 4;
    pole.castShadow = true;
    group.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.12), poleMat);
    arm.position.set(1, 7.7, 0);
    group.add(arm);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.5), lampMat);
    lamp.position.set(2, 7.6, 0);
    group.add(lamp);

    group.position.set(x, 0, z);
    scene.add(group);
  }

  function createStreetDetails() {
    const poleMat = makeMaterial(0x222a30, 0.5);
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe8ad, emissive: 0xffbd55, emissiveIntensity: 0.8 });
    for (let road = -100; road <= 100; road += 100) {
      for (let i = -350; i <= 350; i += 50) {
        addStreetLight(i, road - 16, poleMat, lampMat);
        addStreetLight(road + 16, i, poleMat, lampMat);
      }
    }

    const trunkMat = makeMaterial(0x51402c);
    const leafMat = makeMaterial(0x234b37);
    for (let x = -180; x <= 180; x += 30) {
      for (let z = -180; z <= 180; z += 30) {
        if (Math.abs(x % 100) < 20 || Math.abs(z % 100) < 20 || Math.random() > 0.48) continue;
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 7), trunkMat);
        trunk.position.y = 1.5;
        trunk.castShadow = true;
        tree.add(trunk);
        const leaves = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 7), leafMat);
        leaves.position.y = 4;
        leaves.castShadow = true;
        tree.add(leaves);
        tree.position.set(x, 0, z);
        scene.add(tree);
      }
    }
  }

  function loadModel(file, timeoutMs = 0) {
    if (modelCache[file]) return modelCache[file];
    modelCache[file] = new Promise((resolve, reject) => {
      let settled = false;
      const timerId = timeoutMs > 0 ? setTimeout(() => {
        if (settled) return;
        settled = true;
        delete modelCache[file];
        reject(new Error("Timeout"));
      }, timeoutMs) : null;

      loader.load(
        BASE + encodeURIComponent(file),
        gltf => {
          if (timerId) clearTimeout(timerId);
          if (settled) return;
          settled = true;
          const model = gltf.scene;
          model.traverse(obj => {
            if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; }
          });
          resolve(model);
        },
        undefined,
        error => {
          if (timerId) clearTimeout(timerId);
          if (settled) return;
          settled = true;
          delete modelCache[file];
          reject(error);
        }
      );
    });
    return modelCache[file];
  }

  function prepareBuilding(model, targetHeight) {
    const clone = model.clone(true);
    let box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    clone.scale.multiplyScalar(targetHeight / Math.max(size.y, 0.1));
    box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(clone.position.x - center.x, clone.position.y - box.min.y, clone.position.z - center.z);
    return clone;
  }

  async function loadCity() {
    const statusEl = $("loadStatus");
    const barEl = $("loadBar");
    const loadingEl = $("loading");
    if (statusEl) statusEl.textContent = "Loading buildings...";
    if (barEl) barEl.style.width = "0%";

    const loaded = [];
    for (let i = 0; i < BUILDINGS.length; i++) {
      const file = BUILDINGS[i];
      if (statusEl) statusEl.textContent = `Loading ${file} (${i + 1}/${BUILDINGS.length})...`;
      try { loaded.push(await loadModel(file, BUILDING_TIMEOUT_MS)); } catch (_) {}
      if (barEl) barEl.style.width = Math.round(((i + 1) / BUILDINGS.length) * 80) + "%";
    }

    let count = 0;
    [-150, -50, 50, 150].forEach(x => {
      [-150, -50, 50, 150].forEach(z => {
        if (!loaded.length) return;
        const b = prepareBuilding(loaded[Math.floor(Math.random() * loaded.length)], 16 + Math.random() * 24);
        b.position.x += x + (Math.random() - 0.5) * 9;
        b.position.z += z + (Math.random() - 0.5) * 9;
        b.scale.multiplyScalar(0.85 + Math.random() * 0.3);
        scene.add(b);
        buildingBoxes.push(new THREE.Box3().setFromObject(b));
        count++;
      });
    });

    for (let i = 0; i < 18 && loaded.length; i++) {
      const b = prepareBuilding(loaded[i % loaded.length], 28 + Math.random() * 45);
      const side = i % 4;
      const dist = 220 + Math.random() * 100;
      if (side === 0) b.position.set(dist, 0, Math.random() * 450 - 225);
      if (side === 1) b.position.set(-dist, 0, Math.random() * 450 - 225);
      if (side === 2) b.position.set(Math.random() * 450 - 225, 0, dist);
      if (side === 3) b.position.set(Math.random() * 450 - 225, 0, -dist);
      scene.add(b);
      buildingBoxes.push(new THREE.Box3().setFromObject(b));
      count++;
    }

    if (statusEl) statusEl.textContent = count + " buildings loaded.";
    if (barEl) barEl.style.width = "92%";
    await selectVehicle(selectedVehicle);
    if (barEl) barEl.style.width = "100%";
    if (loadingEl) loadingEl.style.display = "none";
  }

  function createNitroFlames() {
    if (nitroFlames || !player) return;
    const group = new THREE.Group();
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.9 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
    [-0.52, 0.52].forEach(x => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 10), flameMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(x, 0.55, 2.55);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.95, 8), coreMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(x, 0.55, 2.35);
      group.add(cone, core);
    });
    group.visible = false;
    player.add(group);
    nitroFlames = group;
  }

  function createPlayer() {
    player = new THREE.Group();
    player.position.set(0, 0, 25);
    scene.add(player);
    createNitroFlames();
    fallbackBody = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 4), new THREE.MeshStandardMaterial({ color: 0x101820, metalness: 0.7, roughness: 0.25 }));
    fallbackBody.position.y = 0.8;
    player.add(fallbackBody);
  }

  function createBrakeLights() {
    if (brakeLights.length || !player) return;
    const mat = new THREE.MeshBasicMaterial({ color: 0xff1e1e, transparent: true, opacity: 0.2 });
    [-0.68, 0.68].forEach(x => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.12), mat.clone());
      bar.position.set(x, 0.72, 2.15);
      player.add(bar);
      brakeLights.push(bar);
    });
  }

  function updateBrakeLights(braking, reversing) {
    if (!brakeLights.length) createBrakeLights();
    const active = braking || reversing;
    brakeLights.forEach(bar => {
      bar.material.color.setHex(reversing ? 0xffb347 : 0xff1e1e);
      bar.material.opacity = active ? 0.98 : 0.18;
      bar.scale.set(active ? 1.15 : 1, active ? 1.2 : 1, 1);
    });
  }

  function findWheels(model) {
    vehicleWheels.length = 0;
    model.traverse(obj => {
      if (!obj.isMesh) return;
      const name = (obj.name || "").toLowerCase();
      if (name.includes("wheel") || name.includes("tyre") || name.includes("tire") || name.includes("rim") || name.includes("rotor")) {
        vehicleWheels.push(obj);
      }
    });
  }

  async function selectVehicle(name) {
    selectedVehicle = name;
    if ($("hudVehicle")) $("hudVehicle").textContent = "The OG    !!";
    const file = VEHICLES[name];
    if (!file) return;

    try {
      const model = (await loadModel(file)).clone(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const isBike = name.includes("BIKE");
const isAuto = name.includes("AUTO");
const targetLength = isBike ? 2.8 : (isAuto ? 3.2 : 4.5);
      model.scale.multiplyScalar(targetLength / Math.max(size.x, size.z, 0.1));
      const adjusted = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      adjusted.getCenter(center);
      model.position.set(-center.x, model.position.y - adjusted.min.y, -center.z);

      if (vehicleModel) player.remove(vehicleModel);
      if (fallbackBody) {
        player.remove(fallbackBody);
        fallbackBody.geometry.dispose();
        fallbackBody.material.dispose();
        fallbackBody = null;
      }
      player.add(model);
      vehicleModel = model;
      findWheels(model);
    } catch (_) {}
  }

  function initShowroom() {
    const host = $("showroomCanvas");
    if (!host || showroomRenderer) return;
    showroomScene = new THREE.Scene();
    showroomScene.background = new THREE.Color(0x071524);
    showroomCamera = new THREE.PerspectiveCamera(45, host.clientWidth / Math.max(host.clientHeight, 1), 0.1, 100);
    showroomCamera.position.set(0, 2.2, 6.2);
    showroomCamera.lookAt(0, 0.8, 0);

    showroomRenderer = new THREE.WebGLRenderer({ antialias: true });
    showroomRenderer.setSize(host.clientWidth, host.clientHeight);
    showroomRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    showroomRenderer.outputEncoding = THREE.sRGBEncoding;
    host.appendChild(showroomRenderer.domElement);

    showroomScene.add(new THREE.HemisphereLight(0xd8edff, 0x1b2836, 1.8));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 7, 5);
    showroomScene.add(key);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.18, 32), makeMaterial(0x132638, 0.4, 0.5));
    pad.position.y = -0.09;
    showroomScene.add(pad);
  }

  async function updateShowroom(name) {
    initShowroom();
    const file = VEHICLES[name];
    const label = $("showroomLabel");
    if (label && file) label.textContent = `${name} — ${file}`;
    if (!file || !showroomScene) return;

    try {
      const model = (await loadModel(file)).clone(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const targetLen = name === "STREET BIKE" ? 3.2 : 4.4;
      model.scale.multiplyScalar(targetLen / Math.max(size.x, size.z, 0.1));
      const adj = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      adj.getCenter(center);
      model.position.set(-center.x, model.position.y - adj.min.y, -center.z);
      if (showroomModel) showroomScene.remove(showroomModel);
      showroomModel = model;
      showroomScene.add(showroomModel);
    } catch (_) {
      if (label) label.textContent = `${name} — preview unavailable`;
    }
  }

  function createHeadlights() {
    const a = new THREE.SpotLight(0xe6f5ff, 0, 90, Math.PI / 5, 0.35, 1.4);
    const b = new THREE.SpotLight(0xe6f5ff, 0, 90, Math.PI / 5, 0.35, 1.4);
    a.position.set(-0.7, 1.2, 1.8);
    b.position.set(0.7, 1.2, 1.8);
    a.target.position.set(-0.7, 0, 25);
    b.target.position.set(0.7, 0, 25);
    player.add(a, b, a.target, b.target);
    headlights.push(a, b);
    updateHeadlights();
  }

  function updateHeadlights() {
    headlights.forEach(light => { light.intensity = lightsOn && nightMode ? 3.2 : 0; });
  }

  function setNight(enabled) {
    nightMode = enabled;
    scene.background = new THREE.Color(enabled ? 0x071323 : 0x9bb7ca);
    scene.fog.color.set(enabled ? 0x101b2c : 0x9aafbd);
    scene.fog.density = enabled ? 0.0024 : 0.0011;
    updateHeadlights();
  }

  function isTrafficBlocked(x, z) {
    for (const car of trafficCars) {
      const dx = Math.abs(x - car.position.x);
      const dz = Math.abs(z - car.position.z);
      if (car.userData.axis === "z" ? dx < 2.4 && dz < 3.4 : dx < 3.4 && dz < 2.4) return true;
    }
    return false;
  }

  function isBlocked(x, z) {
    if (Math.abs(x) > 420 || Math.abs(z) > 420) return true;
    const radius = selectedVehicle === "STREET BIKE" ? 0.9 : 1.5;
    const length = selectedVehicle === "STREET BIKE" ? 1.6 : 2.5;
    const carBox = new THREE.Box3(new THREE.Vector3(x - radius, 0, z - length), new THREE.Vector3(x + radius, 2.5, z + length));
    return buildingBoxes.some(box => carBox.intersectsBox(box)) || isTrafficBlocked(x, z);
  }

  function respawnOnRoad() {
    if (!player) return;
    const roads = [-100, 0, 100];
    let nearestX = 0;
    let best = Infinity;
    for (const r of roads) {
      const d = Math.abs(player.position.x - r);
      if (d < best) { best = d; nearestX = r; }
    }
    player.position.set(nearestX + 4.5, 0, THREE.MathUtils.clamp(player.position.z, -380, 380));
    heading = 0;
    speed = 0;
    lateralSpeed = 0;
    bodyTilt = 0;
    steerValue = 0;
    player.rotation.set(0, MODEL_FORWARD_OFFSET, 0);
    showModeBanner("RESPAWNED — Back on road (R)");
  }

  function checkNearMiss() {
    if (!player || Math.abs(speed) < 55) return;
    const nowMs = performance.now();
    for (const car of trafficCars) {
      const dist = Math.hypot(car.position.x - player.position.x, car.position.z - player.position.z);
      if (dist > 2.6 && dist < 5.6) {
        const last = nearMissCooldown.get(car) || 0;
        if (nowMs - last > 1800) {
          nearMissCooldown.set(car, nowMs);
          nearMissCount += 1;
          playNearMissCue();
        }
      }
    }
  }

  function updateNitroHud() {
    const wrap = $("nitroBarWrap");
    const fill = $("nitroBarFill");
    const label = $("nitroBarLabel");
    if (!wrap) return;
    if (!started) { wrap.style.display = "none"; return; }
    wrap.style.display = "block";
    const pct = Math.max(0, Math.min(100, Math.round(nitroMeter)));
    if (fill) fill.style.width = pct + "%";
    if (label) label.textContent = nitroActive ? `NITRO ${pct}%` : `BOOST ${pct}%`;
  }

  function updateDriving(delta) {
    const forward = keys.w || keys.arrowup || touch.accelerate;
    const backward = keys.s || keys.arrowdown || touch.brake;
    const left = keys.a || keys.arrowleft || touch.left;
    const right = keys.d || keys.arrowright || touch.right;
    const wantsNitro = keys.shift || touch.nitro;
    nitroActive = wantsNitro && nitroMeter > 2;
    driftActive = keys[" "] || touch.drift;

    nitroMeter = nitroActive ? Math.max(0, nitroMeter - delta * 26) : Math.min(100, nitroMeter + delta * 14);
    const steering = (right ? 1 : 0) - (left ? 1 : 0);
    steerValue = THREE.MathUtils.lerp(steerValue, steering, Math.min(1, delta * 9));

    if (forward) speed += (nitroActive ? 96 : 68) * delta;
    else if (nitroActive) speed += 74 * delta;
    else if (backward) speed -= 62 * delta;
    else speed *= Math.pow(0.982, delta * 60);

    const maxSpeed = nitroActive ? 192 : 165;
    if (nitroActive && speed < 96) speed = Math.min(96, speed + 110 * delta);
    speed = THREE.MathUtils.clamp(speed, -45, maxSpeed);

    const moving = Math.abs(speed) > 0.5;
    const reverse = speed < -0.5;
    const steeringPower = Math.min(Math.abs(speed) / 20, 1);
    if (moving) heading += steerValue * delta * 2.15 * (driftActive ? 1.24 : 1.0) * steeringPower * (reverse ? -1 : 1);

    const forwardX = Math.sin(heading);
    const forwardZ = -Math.cos(heading);
    const sideX = Math.cos(heading);
    const sideZ = Math.sin(heading);

    if (driftActive && moving) lateralSpeed = THREE.MathUtils.clamp(lateralSpeed + steerValue * delta * 17, -12.5, 12.5);
    else lateralSpeed *= Math.pow(0.86, delta * 60);

    const nextX = player.position.x + (forwardX * speed + sideX * lateralSpeed) * delta;
    const nextZ = player.position.z + (forwardZ * speed + sideZ * lateralSpeed) * delta;
    if (!isBlocked(nextX, nextZ)) {
      player.position.x = nextX;
      player.position.z = nextZ;
    } else {
      const bounceSign = speed >= 0 ? -1 : 1;
      const pushX = player.position.x + forwardX * bounceSign * 0.45;
      const pushZ = player.position.z + forwardZ * bounceSign * 0.45;
      if (!isBlocked(pushX, pushZ)) { player.position.x = pushX; player.position.z = pushZ; }
      speed *= -0.25;
      lateralSpeed *= -0.25;
    }

    const maxTilt = selectedVehicle === "STREET BIKE" ? 0.22 : 0.08;
    const targetTilt = (driftActive ? -steerValue * maxTilt : -steerValue * maxTilt * 0.45) * steeringPower;
    bodyTilt = THREE.MathUtils.lerp(bodyTilt, targetTilt, Math.min(1, delta * 10));

    if (vehicleModel) {
      player.rotation.y = MODEL_FORWARD_OFFSET - heading;
      player.rotation.z = bodyTilt;
    }
    vehicleWheels.forEach(w => { w.rotation.x += speed * delta * 0.22; });
    if ($("speed")) $("speed").textContent = Math.round(Math.abs(speed));
    renderer.toneMappingExposure = nitroActive ? 1.18 : 1.1;

    if (nitroFlames) {
      nitroFlames.visible = nitroActive;
      if (nitroActive) nitroFlames.scale.set(1, 1, 0.85 + Math.random() * 0.45);
    }

    let rush = $("nitroRushOverlay");
    if (!rush) {
      rush = document.createElement("div");
      rush.id = "nitroRushOverlay";
      Object.assign(rush.style, {
        position: "fixed", inset: "0", pointerEvents: "none", zIndex: "95", opacity: "0",
        transition: "opacity 0.08s ease",
        background: "radial-gradient(circle at center, transparent 48%, rgba(0, 212, 255, 0.28) 100%)",
        boxShadow: "inset 0 0 70px rgba(0, 200, 255, 0.55)"
      });
      document.body.appendChild(rush);
    }
    rush.style.opacity = nitroActive ? "1" : "0";

    updateBrakeLights(backward && speed > 1, backward && speed <= 1);
    checkNearMiss();
    updateNitroHud();
    if (nitroActive) playNitroBoostCue();
    if (driftActive && Math.abs(speed) > 25) playDriftScreech();

    if (selectedMode === "TRAFFIC RACE" && !raceFinished) {
      raceDistance += Math.max(0, speed) * delta;
      let ahead = 0;
      trafficCars.forEach(car => { if (car.userData.axis === "z" && car.position.z < player.position.z) ahead++; });
      raceRank = ahead + 1;
      setHudMode(`RACE #${raceRank} • ${Math.min(100, Math.round((raceDistance / raceTarget) * 100))}%`);
      if (raceDistance >= raceTarget) { raceFinished = true; showModeBanner(`FINISH! Rank #${raceRank}`); }
    } else if (selectedMode === "DRIFT RUSH") {
      if (driftActive && Math.abs(speed) > 25) {
        driftCombo = Math.min(5, driftCombo + delta * 0.45);
        driftScore += Math.abs(speed) * delta * 1.4 * driftCombo;
      } else {
        driftCombo = Math.max(1, driftCombo - delta * 0.8);
      }
      setHudMode(`DRIFT ${Math.round(driftScore)} (x${driftCombo.toFixed(1)})`);
    } else if (selectedMode === "OPEN WORLD") {
      setHudMode(nitroActive ? "NITRO BOOST" : "OPEN WORLD");
    }
  }

  function updateCamera(delta) {
    if (!player) return;
    const targetFov = nitroActive && Math.abs(speed) > 15 ? 72 : 68;
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, delta * 9));
    camera.updateProjectionMatrix();

    const forwardX = Math.sin(heading);
    const forwardZ = -Math.cos(heading);

    if (cameraMode === "cockpit") {
      const offset = new THREE.Vector3(0, 1.38, -0.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI - heading);
      camera.position.lerp(player.position.clone().add(offset), 1 - Math.pow(0.0002, delta));
      cameraTarget.set(player.position.x + forwardX * 18, 1.32, player.position.z + forwardZ * 18);
    } else if (cameraMode === "hood") {
      const offset = new THREE.Vector3(0, 1.62, -1.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI - heading);
      camera.position.lerp(player.position.clone().add(offset), 1 - Math.pow(0.0004, delta));
      cameraTarget.set(player.position.x + forwardX * 16, 1.25, player.position.z + forwardZ * 16);
    } else {
      const distance = 9.8 + (nitroActive ? 0.9 : 0);
      const desired = new THREE.Vector3(player.position.x - forwardX * distance, 4.25, player.position.z - forwardZ * distance);
      camera.position.lerp(desired, 1 - Math.pow(0.0012, delta));
      cameraTarget.set(player.position.x + forwardX * 4.5, 1.3, player.position.z + forwardZ * 4.5);
    }
    camera.lookAt(cameraTarget);
  }

  function resetCamera() {
    cameraMode = "chase";
    document.querySelectorAll(".cam").forEach(button => button.classList.toggle("active", button.dataset.camera === "chase"));
  }

  function showModeBanner(text) {
    let banner = $("modeBanner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "modeBanner";
      Object.assign(banner.style, {
        position: "fixed", top: "58px", left: "50%", transform: "translateX(-50%)", zIndex: "80",
        padding: "6px 16px", borderRadius: "999px", background: "rgba(9, 18, 32, 0.86)",
        border: "1px solid rgba(255, 215, 110, 0.55)", color: "#ffd966", fontSize: "13px",
        fontWeight: "700", pointerEvents: "none", opacity: "0", transition: "opacity 0.25s ease", whiteSpace: "nowrap"
      });
      document.body.appendChild(banner);
    }
    banner.textContent = text;
    banner.style.opacity = "1";
    modeBannerTimer = 3.0;
  }

  function resetModeState(mode) {
    raceDistance = 0; raceTarget = 1800; raceRank = trafficCars.length + 1; raceFinished = false;
    driftScore = 0; driftCombo = 1; nitroMeter = 100;

    if (mode === "TRAFFIC RACE") {
      player.position.set(4.5, 0, 340); heading = 0; speed = 45; lateralSpeed = 0;
      const lanes = [-104.5, -95.5, -4.5, 4.5, 95.5, 104.5];
      trafficCars.forEach((car, i) => {
        car.userData.axis = "z"; car.userData.direction = 1; car.userData.speed = 28 + (i % 6) * 4.5;
        car.position.set(lanes[i % lanes.length], 0, 300 - i * 48); car.rotation.y = Math.PI;
      });
      showModeBanner("TRAFFIC RACE — Finish 1800m!");
    } else if (mode === "DRIFT RUSH") {
      player.position.set(0, 0, 25); heading = 0; speed = 0; lateralSpeed = 0;
      showModeBanner("DRIFT RUSH — Hold SPACE / DRIFT!");
    } else {
      showModeBanner("OPEN WORLD — Free roam");
    }
  }

  function selectMode(mode) {
    const normalized = mode === "NIGHT DRIVE" ? "OPEN WORLD" : (mode || "OPEN WORLD");
    selectedMode = normalized;
    setHudMode(normalized);
    setNight(mode === "NIGHT DRIVE" || nightMode);
    resetModeState(normalized);
  }

  function setupUI() {
    document.querySelectorAll(".vehicle").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".vehicle").forEach(b => b.classList.remove("active"));
        button.classList.add("active");
        selectedVehicle = button.dataset.car;
        updateShowroom(selectedVehicle);
      });
    });

    const modeContainer = document.querySelector(".mode")?.parentElement;
    if (modeContainer && !modeContainer.querySelector('[data-mode="TRAFFIC RACE"]')) {
      ["TRAFFIC RACE", "DRIFT RUSH"].forEach(value => {
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "mode"; btn.dataset.mode = value; btn.textContent = value;
        modeContainer.appendChild(btn);
      });
    }

    document.querySelectorAll(".mode").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".mode").forEach(b => b.classList.remove("active"));
        button.classList.add("active");
        selectedMode = button.dataset.mode || "OPEN WORLD";
      });
    });

    $("startGame")?.addEventListener("click", async () => {
      unlockAudioOnGesture();
      $("menu")?.classList.add("hidden");
      $("gameUI")?.classList.remove("hidden");
      if ($("driveControls")) $("driveControls").style.display = "flex";
      await selectVehicle(selectedVehicle);
      selectMode(selectedMode);
      if (!headlights.length) createHeadlights();
      resetCamera();
      started = true;
      updateNitroHud();
    });

    const returnToMenu = (resetPos = false) => {
      started = false; speed = 0; lateralSpeed = 0; bodyTilt = 0; nitroActive = false;
      if (resetPos) { heading = 0; steerValue = 0; player.position.set(0, 0, 25); player.rotation.set(0, 0, 0); }
      else player.rotation.z = 0;
      resetCamera(); updateNitroHud();
      $("menu")?.classList.remove("hidden"); $("gameUI")?.classList.add("hidden");
      updateShowroom(selectedVehicle);
    };

    $("garageBtn")?.addEventListener("click", () => returnToMenu(false));
    $("quitBtn")?.addEventListener("click", () => returnToMenu(true));

    $("lightBtn")?.addEventListener("click", () => {
      lightsOn = !lightsOn;
      $("lightBtn").textContent = lightsOn ? "LIGHTS ON" : "LIGHTS OFF";
      updateHeadlights();
    });

    const lightParent = $("lightBtn")?.parentElement;
    if (lightParent && !$("respawnBtn")) {
      const rBtn = document.createElement("button");
      rBtn.id = "respawnBtn"; rBtn.type = "button"; rBtn.textContent = "RESPAWN (R)";
      rBtn.addEventListener("click", () => { if (started) respawnOnRoad(); });
      lightParent.appendChild(rBtn);

      const sBtn = document.createElement("button");
      sBtn.id = "sfxMuteBtn"; sBtn.type = "button"; sBtn.textContent = "SFX ON";
      sBtn.addEventListener("click", () => { sfxMuted = !sfxMuted; sBtn.textContent = sfxMuted ? "SFX OFF" : "SFX ON"; });
      lightParent.appendChild(sBtn);
    }

    $("nightBtn")?.addEventListener("click", () => {
      setNight(!nightMode);
      $("nightBtn").textContent = nightMode ? "DAY MODE" : "NIGHT MODE";
    });

    document.querySelectorAll(".cam").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".cam").forEach(b => b.classList.remove("active"));
        button.classList.add("active");
        cameraMode = button.dataset.camera || "chase";
      });
    });
  }

  function setupKeyboard() {
    window.addEventListener("keydown", e => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === "r" && started) respawnOnRoad();
    });
    window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  }

  function setupTouchControls() {
    const bindElement = (el, prop) => {
      if (!el || el.dataset.wdBound === prop) return;
      el.dataset.wdBound = prop;
      const start = e => { if (e.cancelable && e.type === "touchstart") e.preventDefault(); unlockAudioOnGesture(); touch[prop] = true; };
      const end = () => { touch[prop] = false; };
      el.addEventListener("touchstart", start, { passive: false });
      el.addEventListener("touchend", end, { passive: false });
      el.addEventListener("touchcancel", end, { passive: false });
      el.addEventListener("pointerdown", start);
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
      el.addEventListener("pointerleave", end);
      if (prop === "nitro") {
        el.addEventListener("mousedown", e => { if (e.button === 0) { unlockAudioOnGesture(); touch.nitro = true; } });
        window.addEventListener("mouseup", () => { touch.nitro = false; });
        el.addEventListener("click", () => {
          unlockAudioOnGesture(); touch.nitro = true;
          clearTimeout(el._nitroTimer);
          el._nitroTimer = setTimeout(() => { touch.nitro = false; }, 1100);
        });
      }
    };
    [["btnLeft", "left"], ["btnRight", "right"], ["btnGas", "accelerate"], ["btnBrake", "brake"], ["btnNitro", "nitro"], ["btnDrift", "drift"]]
      .forEach(([id, prop]) => bindElement($(id), prop));
    document.querySelectorAll('[data-nitro], [data-action="nitro"], .btn-nitro, .nitro-btn').forEach(el => bindElement(el, "nitro"));
  }
function setupGarageButtons() {
  const host = document.querySelector("#vehicleGrid, .vehicle-grid, #garageButtons")
    || document.querySelector("[data-vehicle]")?.parentElement;
  if (!host) return;

  host.innerHTML = "";
  Object.keys(VEHICLES).forEach(name => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = name;
    btn.dataset.vehicle = name;
    btn.className = name === selectedVehicle ? "active selected" : "";
    btn.addEventListener("click", async () => {
      host.querySelectorAll("button").forEach(b => b.classList.remove("active", "selected"));
      btn.classList.add("active", "selected");
      await selectVehicle(name);
      updateShowroom(name);
    });
    host.appendChild(btn);
  });
}

function bindSteerButton(selectors, keyName) {
  const els = selectors.map(s => document.querySelector(s)).filter(Boolean);
  els.forEach(el => {
    el.style.touchAction = "none";
    const down = e => {
      e.preventDefault();
      touch[keyName] = true;
      keys[keyName === "left" ? "ArrowLeft" : "ArrowRight"] = true;
    };
    const up = () => {
      touch[keyName] = false;
      keys[keyName === "left" ? "ArrowLeft" : "ArrowRight"] = false;
    };
    el.addEventListener("pointerdown", down, { passive: false });
    ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"].forEach(ev => {
      el.addEventListener(ev, up);
    });
  });
}

bindSteerButton(["#leftBtn", "#steerLeft", "[data-control='left']", "[data-action='left']"], "left");
bindSteerButton(["#rightBtn", "#steerRight", "[data-control='right']", "[data-action='right']"], "right");
  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    if (modeBannerTimer > 0) {
      modeBannerTimer -= delta;
      if (modeBannerTimer <= 0 && $("modeBanner")) $("modeBanner").style.opacity = "0";
    }
    if (started) { updateDriving(delta); updateTraffic(delta); updateCamera(delta); }
    else if (showroomRenderer && showroomScene && showroomCamera) {
      if (showroomModel) showroomModel.rotation.y += delta * 0.45;
      showroomRenderer.render(showroomScene, showroomCamera);
    }
    renderer.render(scene, camera);
  }
  (() => {
  const inputState = {
    accelerate: false,
    nitro: false,
    brake: false,
    left: false,
    right: false
  };

  // 1. Common IDs/selectors for Accelerate & Nitro (tumhare HTML ke hisaab se match karega)
  const ACCEL_SELECTORS = [
    '#accelerate', '#accel', '#btn-accelerate', '#btn-accel',
    '[data-control="accelerate"]', '[data-action="accelerate"]',
    '.accelerate-btn', '.accel-btn'
  ];

  const NITRO_SELECTORS = [
    '#nitro', '#boost', '#btn-nitro', '#btn-boost',
    '[data-control="nitro"]', '[data-action="nitro"]',
    '.nitro-btn', '.boost-btn'
  ];

  function findControls() {
    const accelEls = new Set();
    const nitroEls = new Set();

    ACCEL_SELECTORS.forEach((sel) => document.querySelectorAll(sel).forEach((el) => accelEls.add(el)));
    NITRO_SELECTORS.forEach((sel) => document.querySelectorAll(sel).forEach((el) => nitroEls.add(el)));

    // Fallback: text se button dhoondna agar ID/class alag ho
    document.querySelectorAll('button, [role="button"], .btn, div').forEach((el) => {
      if (el.children.length > 2) return;
      const txt = (el.textContent || '').trim().toLowerCase();
      if (txt === 'accelerate' || txt === 'accel' || txt === 'gas') accelEls.add(el);
      if (txt === 'nitro' || txt === 'boost') nitroEls.add(el);
    });

    return {
      accel: Array.from(accelEls),
      nitro: Array.from(nitroEls)
    };
  }

  // 2. Invisible overlay ya HUD layer jo click rok rahi ho use fix karna
  function unblockHudLayers() {
    const style = document.createElement('style');
    style.id = 'wd-input-fix-style';
    style.textContent = `
      .hud, .controls, .touch-controls, .overlay-controls, #controls, #hud {
        pointer-events: none;
      }
      #accelerate, #accel, #btn-accelerate, #btn-accel,
      #nitro, #boost, #btn-nitro, #btn-boost,
      [data-control="accelerate"], [data-control="nitro"],
      .accelerate-btn, .accel-btn, .nitro-btn, .boost-btn {
        position: relative;
        z-index: 9999;
        pointer-events: auto !important;
        touch-action: none !important;
        user-select: none !important;
        -webkit-user-select: none !important;
        -webkit-touch-callout: none !important;
      }
    `;
    if (!document.getElementById(style.id)) {
      document.head.appendChild(style);
    }
  }

  function setState(key, value) {
    inputState[key] = Boolean(value);

    // Global bridge objects taaki existing game loop turant read kar sake
    window.controls = Object.assign({}, window.controls || {}, inputState);
    window.input = Object.assign({}, window.input || {}, inputState);

    if (key === 'accelerate') {
      window.isAccelerating = inputState.accelerate;
      window.acceleratePressed = inputState.accelerate;
    }
    if (key === 'nitro') {
      window.isNitroActive = inputState.nitro;
      window.nitroPressed = inputState.nitro;
    }

    // Agar game mein direct handler functions hain
    if (inputState.accelerate && typeof window.accelerate === 'function') {
      window.accelerate();
    }
    if (inputState.nitro && typeof window.activateNitro === 'function') {
      window.activateNitro();
    }
  }

  // 3. Pointer + Touch hold binding (Android Capacitor WebView / Redmi 14C 5G friendly)
  function bindHoldButton(el, key) {
    if (!el || el.dataset.wdBound === '1') return;
    el.dataset.wdBound = '1';

    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof el.setPointerCapture === 'function' && e.pointerId !== undefined) {
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
      }
      el.classList.add('is-active', 'active', 'pressed');
      setState(key, true);
    };

    const release = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      el.classList.remove('is-active', 'active', 'pressed');
      setState(key, false);
    };

    el.addEventListener('pointerdown', press, { passive: false });
    el.addEventListener('pointerup', release, { passive: false });
    el.addEventListener('pointercancel', release, { passive: false });
    el.addEventListener('lostpointercapture', release);

    // Older WebView fallback
    el.addEventListener('touchstart', press, { passive: false });
    el.addEventListener('touchend', release, { passive: false });
    el.addEventListener('touchcancel', release, { passive: false });

    // PC mouse fallback
    el.addEventListener('mousedown', press);
    window.addEventListener('mouseup', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // 4. PC Keyboard controls (Primebook / wireless keyboard)
  function bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setState('accelerate', true);
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') {
        e.preventDefault();
        setState('nitro', true);
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') setState('brake', true);
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') setState('left', true);
      if (e.code === 'ArrowRight' || e.code === 'KeyD') setState('right', true);
    }, { passive: false });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') setState('accelerate', false);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') setState('nitro', false);
      if (e.code === 'ArrowDown' || e.code === 'KeyS') setState('brake', false);
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') setState('left', false);
      if (e.code === 'ArrowRight' || e.code === 'KeyD') setState('right', false);
    });

    window.addEventListener('blur', () => {
      setState('accelerate', false);
      setState('nitro', false);
      setState('brake', false);
      setState('left', false);
      setState('right', false);
    });
  }

  // 5. Game loop ke andar speed & nitro apply karne wala hook
  function patchPhysicsLoop() {
    const origRAF = window.requestAnimationFrame.bind(window);
    let patched = false;

    window.requestAnimationFrame = function (cb) {
      if (patched) return origRAF(cb);
      patched = true;

      return origRAF(function wrapped(ts) {
        applyInputToGame();
        cb(ts);
        patched = false;
      });
    };
  }

  function applyInputToGame() {
    // Agar tumhare code mein car / player / vehicle object global hai
    const car = window.car || window.player || window.vehicle || null;
    if (car) {
      if (inputState.accelerate) {
        if (typeof car.speed === 'number') car.speed = Math.min((car.maxSpeed || 220), car.speed + 2.2);
        if (typeof car.acceleration === 'number') car.acceleration = Math.max(car.acceleration, 1);
      }
      if (inputState.nitro) {
        if (typeof car.nitro === 'number') car.nitro = Math.max(0, car.nitro - 0.6);
        if (typeof car.speed === 'number') car.speed = Math.min((car.maxSpeed || 220) * 1.35, car.speed + 4.5);
        car.boosting = true;
      } else {
        car.boosting = false;
      }
    }
  }

  function init() {
    unblockHudLayers();
    bindKeyboard();
    patchPhysicsLoop();

    const attach = () => {
      const { accel, nitro } = findControls();
      accel.forEach((el) => bindHoldButton(el, 'accelerate'));
      nitro.forEach((el) => bindHoldButton(el, 'nitro'));
    };

    attach();
    // Dynamic UI / menus ke liye re-check
    const observer = new MutationObserver(attach);
    observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }
(() => {
  const pedalMap = [
    { id: 'accelerate', keys: ['KeyW', 'ArrowUp'], flag: 'accelerate' },
    { id: 'brake', keys: ['KeyS', 'ArrowDown'], flag: 'brake' },
    { id: 'nitro', keys: ['ShiftLeft', 'ShiftRight'], flag: 'nitro' },
    { id: 'drift', keys: ['Space'], flag: 'drift' }
  ];

  window.worldDrivePedals = window.worldDrivePedals || {
    accelerate: false,
    brake: false,
    nitro: false,
    drift: false
  };

  const dispatchKey = (code, type) => {
    const key = code === 'ArrowUp' ? 'ArrowUp'
      : code === 'ArrowDown' ? 'ArrowDown'
      : code === 'Space' ? ' '
      : code.startsWith('Shift') ? 'Shift'
      : code.replace('Key', '').toLowerCase();

    const ev = new KeyboardEvent(type, {
      code,
      key,
      bubbles: true,
      cancelable: true
    });
    window.dispatchEvent(ev);
    document.dispatchEvent(ev);
  };

  const setPedal = (item, active) => {
    window.worldDrivePedals[item.flag] = active;
    item.keys.forEach((code) => dispatchKey(code, active ? 'keydown' : 'keyup'));
  };

  const bindPedals = () => {
    pedalMap.forEach((item) => {
      const el = document.getElementById(item.id);
      if (!el || el.dataset.wdBound === '1') return;
      el.dataset.wdBound = '1';
      el.style.touchAction = 'none';

      const onDown = (e) => {
        e.preventDefault();
        if (el.setPointerCapture && e.pointerId !== undefined) {
          try { el.setPointerCapture(e.pointerId); } catch (_) {}
        }
        setPedal(item, true);
      };

      const onUp = (e) => {
        e.preventDefault();
        setPedal(item, false);
      };

      el.addEventListener('pointerdown', onDown, { passive: false });
      el.addEventListener('pointerup', onUp, { passive: false });
      el.addEventListener('pointercancel', onUp, { passive: false });
      el.addEventListener('lostpointercapture', onUp);
      el.addEventListener('mouseleave', () => setPedal(item, false));
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindPedals);
  } else {
    bindPedals();
  }
})();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.WorldDriveInput = inputState;
})();

  window.addEventListener("resize", () => {
    const mobile = isMobileDevice();
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.1 : 1.25));
    applyDevicePolish();
  });

  init();
})();
