(() => {
  if (window.worldDriveStarted) return;
  window.worldDriveStarted = true;

  const BASE = "https://raw.githubusercontent.com/LAKSHYY262/World-Drive-Assets/main/";

  const VEHICLES = {
    "SPORTS CAR": "black-sports-car.glb",
    "BLACK CAR": "black-car.glb",
    "STREET BIKE": "blue-street-motorbike.glb"
  };

  const BUILDINGS = [
    "art-deco-skyscraper.glb",
    "brutalist-concrete-building.glb",
    "abandoned-apartment-building.glb",
    "abandoned-city-block.glb",
    "airport-terminal-building.glb",
    "auto-repair-garage.glb",
    "abandoned-gas-station.glb"
  ];

  const TRACKS = [
    "52 Bars - Karan Aujla.mp3",
    "Brown Rang - Yo Yo Honey Singh.mp3",
    "Built Different - Saabi Bhinder.mp3",
    "CEO - Cheema Y.mp3",
    "California Love - Dj Sarj.mp3",
    "Invincible_1.mp3",
    "Legend - Sidhu Moose Wala.mp3",
    "Old Skool Ft. Sidhu Moose Wala - Prem Dhillon.mp3",
    "Same Beef (Full Song) - Sidhu Moose Wala.mp3",
    "So High (Mar Gaye Oye Loko) - Sidhu Moose Wala.mp3",
    "The Last Ride - Sidhu Moose Wala.mp3",
    "Trump.mp3",
    "Tutor - Cheema Y.mp3",
    "Winning Speech - Karan Aujla.mp3"
  ];

  let scene, camera, renderer, loader, clock;
  let player, vehicleModel, fallbackBody = null;
  let selectedVehicle = "SPORTS CAR";
  let selectedMode = "OPEN WORLD";
  let cameraMode = "chase";

  let speed = 0;
  let heading = 0;
  let steerValue = 0;
  let lateralSpeed = 0;
  let nitroActive = false;
  let lightsOn = true;
  let nightMode = false;
  let driftActive = false;
  let started = false;

  const MODEL_FORWARD_OFFSET = Math.PI;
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
  const $ = id => document.getElementById(id);
  const cameraTarget = new THREE.Vector3();

  // =====================================
  // MUSIC
  // =====================================

  const audio = $("music");
  let trackIndex = 0;
  let musicPlaying = false;
  let musicRequestId = 0;

  function showTrack() {
    if ($("trackName")) {
      $("trackName").textContent = TRACKS[trackIndex].replace(".mp3", "");
    }
  }

  async function playTrack(index) {
    if (!audio) return;

    const requestId = ++musicRequestId;
    trackIndex = (index + TRACKS.length) % TRACKS.length;

    const encodedName = TRACKS[trackIndex]
      .split("/")
      .map(part => encodeURIComponent(part))
      .join("/");

    musicPlaying = false;
    audio.pause();
    audio.src = BASE + encodedName;
    audio.volume = $("volume") ? Number($("volume").value) : 0.5;
    audio.load();
    showTrack();

    try {
      await audio.play();

      // Ignore an older play request if the user changed tracks quickly.
      if (requestId !== musicRequestId) return;

      musicPlaying = true;
      if ($("musicToggle")) $("musicToggle").textContent = "PAUSE";
    } catch (error) {
      if (requestId !== musicRequestId) return;

      musicPlaying = false;
      if ($("musicToggle")) $("musicToggle").textContent = "PLAY";

      // AbortError is normal when a newer track request interrupts the old one.
      if (error && error.name !== "AbortError") {
        console.warn("Music could not start:", error);
        if ($("trackName")) {
          $("trackName").textContent = "Tap PLAY again • " + TRACKS[trackIndex].replace(".mp3", "");
        }
      }
    }
  }

  function setupMusic() {
    if (!audio) {
      console.warn("Music element #music was not found.");
      return;
    }

    showTrack();

    audio.addEventListener("error", () => {
      musicPlaying = false;
      if ($("musicToggle")) $("musicToggle").textContent = "PLAY";
      console.error("MP3 loading failed:", audio.currentSrc, audio.error);
      if ($("trackName")) $("trackName").textContent = "TRACK LOAD ERROR";
    });

    audio.addEventListener("play", () => {
      musicPlaying = true;
      if ($("musicToggle")) $("musicToggle").textContent = "PAUSE";
    });

    audio.addEventListener("pause", () => {
      if (audio.ended) return;
      musicPlaying = false;
      if ($("musicToggle")) $("musicToggle").textContent = "PLAY";
    });

    $("musicToggle")?.addEventListener("click", async () => {
      if (musicPlaying && !audio.paused) {
        ++musicRequestId;
        audio.pause();
        return;
      }

      if (!audio.src) {
        await playTrack(trackIndex);
        return;
      }

      const requestId = ++musicRequestId;
      try {
        await audio.play();
        if (requestId === musicRequestId) {
          musicPlaying = true;
          $("musicToggle").textContent = "PAUSE";
        }
      } catch (error) {
        if (requestId === musicRequestId && error?.name !== "AbortError") {
          console.warn("Music playback failed:", error);
          if ($("musicToggle")) $("musicToggle").textContent = "PLAY";
        }
      }
    });

    $("musicNext")?.addEventListener("click", () => playTrack(trackIndex + 1));
    $("musicPrev")?.addEventListener("click", () => playTrack(trackIndex - 1));

    $("volume")?.addEventListener("input", () => {
      audio.volume = Number($("volume").value);
    });

    audio.addEventListener("ended", () => playTrack(trackIndex + 1));
  }

  // =====================================
  // INITIALIZE
  // =====================================

  function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9bb7ca);
    scene.fog = new THREE.FogExp2(0x9aafbd, 0.0011);

    camera = new THREE.PerspectiveCamera(
      68,
      window.innerWidth / window.innerHeight,
      0.1,
      1600
    );

    const isSmallScreen = window.innerWidth < 700;
    renderer = new THREE.WebGLRenderer({
      antialias: !isSmallScreen,
      powerPreference: "high-performance",
      stencil: false
    });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1 : 1.15));

    // Disable real-time shadows to keep the game smooth on phones and low-power laptops.
    renderer.shadowMap.enabled = false;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    $("gameCanvas").appendChild(renderer.domElement);

    clock = new THREE.Clock();
    loader = new THREE.GLTFLoader();

    addLighting();
    createGround();
    createRoadNetwork();
    createTraffic();
    createStreetDetails();
    createPlayer();

    setupUI();
    setupKeyboard();
    setupTouchControls();
    setupMusic();

    loadCity();
    animate();
  }

  function makeMaterial(color, roughness = 0.85, metalness = 0.05) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness
    });
  }

  // =====================================
  // LIGHTING
  // =====================================

  function addLighting() {
    const hemi = new THREE.HemisphereLight(0xd8edff, 0x39404a, 2.0);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffedcf, 3.2);
    sun.position.set(-130, 190, 100);
    sun.castShadow = false;

    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.left = -220;
    sun.shadow.camera.right = 220;
    sun.shadow.camera.top = 220;
    sun.shadow.camera.bottom = -220;
    sun.shadow.camera.far = 500;
    sun.shadow.bias = -0.00015;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 3;

    scene.add(sun);
    scene.add(sun.target);

    const fill = new THREE.DirectionalLight(0x8abfff, 0.75);
    fill.position.set(100, 60, -100);
    scene.add(fill);
  }

  // =====================================
  // GROUND
  // =====================================

  function createGround() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(900, 900),
      makeMaterial(0x46534b, 1)
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    scene.add(ground);
  }

  // =====================================
  // ROADS
  // =====================================

  function createRoadNetwork() {
    const group = new THREE.Group();

    const asphalt = makeMaterial(0x20272d, 0.96);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xe4dfc9 });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xe5b83d });
    const sidewalkMat = makeMaterial(0x858b8d);

    const roads = [-100, 0, 100];

    roads.forEach(p => {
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

      const divider1 = new THREE.Mesh(
        new THREE.PlaneGeometry(850, 0.22), yellowMat
      );
      divider1.rotation.x = -Math.PI / 2;
      divider1.position.set(0, 0.045, p - 0.2);
      group.add(divider1);

      const divider2 = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 850), yellowMat
      );
      divider2.rotation.x = -Math.PI / 2;
      divider2.position.set(p - 0.2, 0.046, 0);
      group.add(divider2);

      [-13.5, 13.5].forEach(offset => {
        const w1 = new THREE.Mesh(
          new THREE.PlaneGeometry(850, 4), sidewalkMat
        );
        w1.rotation.x = -Math.PI / 2;
        w1.position.set(0, 0.02, p + offset);
        group.add(w1);

        const w2 = new THREE.Mesh(
          new THREE.PlaneGeometry(4, 850), sidewalkMat
        );
        w2.rotation.x = -Math.PI / 2;
        w2.position.set(p + offset, 0.021, 0);
        group.add(w2);
      });
    });

    scene.add(group);
  }

  // =====================================
  // TRAFFIC
  // =====================================

  function createTrafficCar(color, axis, road, direction, position) {
    const car = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.72, 3.7),
      makeMaterial(color, 0.35, 0.3)
    );
    body.position.y = 0.75;
    body.castShadow = true;
    body.receiveShadow = true;
    car.add(body);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.72, 1.8),
      makeMaterial(0x263746, 0.25, 0.25)
    );
    cabin.position.set(0, 1.38, 0.05);
    cabin.castShadow = true;
    car.add(cabin);

    const wheels = [];
    const wheelMat = makeMaterial(0x111111, 0.9);

    for (const x of [-0.95, 0.95]) {
      for (const z of [-1.15, 1.15]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12),
          wheelMat
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, 0.35, z);
        car.add(wheel);
        wheels.push(wheel);
      }
    }

    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });

    for (const x of [-0.58, 0.58]) {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.16, 0.08),
        lampMat
      );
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

    car.userData.axis = axis;
    car.userData.direction = direction;
    car.userData.wheels = wheels;
    car.userData.speed = 13 + Math.random() * 8;

    trafficCars.push(car);
    scene.add(car);
  }

  function createTraffic() {
    const colors = [
      0xe53935, 0xeeeeee, 0x202020,
      0x1976d2, 0xf9a825, 0x43a047
    ];

    [-100, 0, 100].forEach(road => {
      for (let i = 0; i < 2; i++) {
        const direction = i === 0 ? 1 : -1;
        const lane = road + (i === 0 ? -4.5 : 4.5);

        createTrafficCar(
          colors[Math.floor(Math.random() * colors.length)],
          "z", lane, direction, -300 + Math.random() * 600
        );

        createTrafficCar(
          colors[Math.floor(Math.random() * colors.length)],
          "x", lane, direction, -300 + Math.random() * 600
        );
      }
    });
  }

  function updateTraffic(delta) {
    trafficCars.forEach(car => {
      const movement = car.userData.direction * car.userData.speed * delta;

      if (car.userData.axis === "z") {
        car.position.z += movement;
        if (car.position.z > 430) car.position.z = -430;
        if (car.position.z < -430) car.position.z = 430;
      } else {
        car.position.x += movement;
        if (car.position.x > 430) car.position.x = -430;
        if (car.position.x < -430) car.position.x = 430;
      }

      car.userData.wheels.forEach(wheel => {
        wheel.rotation.x += movement * 0.8;
      });
    });
  }

  // =====================================
  // STREET DETAILS
  // =====================================

  function addStreetLight(x, z, poleMat, lampMat) {
    const group = new THREE.Group();

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.18, 8, 8),
      poleMat
    );
    pole.position.y = 4;
    pole.castShadow = true;
    group.add(pole);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.12, 0.12),
      poleMat
    );
    arm.position.set(1, 7.7, 0);
    group.add(arm);

    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.18, 0.5),
      lampMat
    );
    lamp.position.set(2, 7.6, 0);
    group.add(lamp);

    group.position.set(x, 0, z);
    scene.add(group);
  }

  function createStreetDetails() {
    const poleMat = makeMaterial(0x222a30, 0.5);

    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffe8ad,
      emissive: 0xffbd55,
      emissiveIntensity: 0.8
    });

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
        if (Math.abs(x % 100) < 20 || Math.abs(z % 100) < 20) continue;
        if (Math.random() > 0.48) continue;

        const tree = new THREE.Group();

        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.35, 3, 7),
          trunkMat
        );
        trunk.position.y = 1.5;
        trunk.castShadow = true;
        tree.add(trunk);

        const leaves = new THREE.Mesh(
          new THREE.SphereGeometry(1.7, 8, 7),
          leafMat
        );
        leaves.position.y = 4;
        leaves.castShadow = true;
        tree.add(leaves);

        tree.position.set(x, 0, z);
        scene.add(tree);
      }
    }
  }

  // =====================================
  // MODEL LOADER
  // =====================================

  function loadModel(file) {
    if (modelCache[file]) return modelCache[file];

    modelCache[file] = new Promise((resolve, reject) => {
      loader.load(
        BASE + encodeURIComponent(file),
        gltf => {
          const model = gltf.scene;

          model.traverse(obj => {
            if (obj.isMesh) {
              obj.castShadow = false;
              obj.receiveShadow = false;
            }
          });

          resolve(model);
        },
        undefined,
        error => {
          console.warn("Could not load:", file, error);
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

    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= box.min.y;

    return clone;
  }

  // =====================================
  // PROCEDURAL BACKUP BUILDINGS
  // =====================================

  function addBackupBuilding(x, z, height, index) {
    const width = 12 + (index % 4) * 2;
    const depth = 12 + (index % 3) * 2;
    const colors = [0x566575, 0x6d747d, 0x7b6e62, 0x485b68, 0x777b83];
    const material = new THREE.MeshStandardMaterial({
      color: colors[index % colors.length],
      roughness: 0.9,
      metalness: 0.05
    });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material
    );
    body.position.set(x, height / 2, z);
    body.castShadow = false;
    body.receiveShadow = false;
    scene.add(body);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width * 1.04, 1.1, depth * 1.04),
      new THREE.MeshStandardMaterial({ color: 0x303943, roughness: 0.95 })
    );
    roof.position.set(x, height + 0.55, z);
    scene.add(roof);

    buildingBoxes.push(new THREE.Box3().setFromObject(body));
  }

  function addBackupCity() {
    let index = 0;

    // Inner city blocks.
    [-150, -50, 50, 150].forEach(x => {
      [-150, -50, 50, 150].forEach(z => {
        if (Math.abs(x) < 20 && Math.abs(z) < 35) return;
        const height = 20 + ((index * 17) % 35);
        addBackupBuilding(
          x + (Math.random() - 0.5) * 8,
          z + (Math.random() - 0.5) * 8,
          height,
                    index++
        );
      });
    });

    // Outer skyline.
    for (let i = 0; i < 16; i++) {
      const side = i % 4;
      const distance = 220 + Math.random() * 75;
      let x, z;

      if (side === 0) {
        x = distance; z = Math.random() * 450 - 225;
      } else if (side === 1) {
        x = -distance; z = Math.random() * 450 - 225;
      } else if (side === 2) {
        x = Math.random() * 450 - 225; z = distance;
      } else {
        x = Math.random() * 450 - 225; z = -distance;
      }

      addBackupBuilding(x, z, 28 + Math.random() * 42, index++);
    }
  }

  // =====================================
  // LOAD CITY
  // =====================================

  async function loadCity() {
    const status = $("loadStatus");
    if (status) status.textContent = "Building your city...";

    const loaded = [];

    // Load every available building asset without an artificial time limit.
    // Promise.allSettled lets valid models load even if another asset fails.
    const results = await Promise.allSettled(
      BUILDINGS.map(file => loadModel(file))
    );

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        loaded.push(result.value);
      } else {
        console.warn("Building skipped:", BUILDINGS[index], result.reason);
      }
    });

    let count = 0;

    if (loaded.length) {
      [-150, -50, 50, 150].forEach(x => {
        [-150, -50, 50, 150].forEach(z => {
          if (Math.abs(x) < 20 && Math.abs(z) < 35) return;

          const model = loaded[Math.floor(Math.random() * loaded.length)];
          const building = prepareBuilding(model, 16 + Math.random() * 24);
          building.position.x += x + (Math.random() - 0.5) * 9;
          building.position.z += z + (Math.random() - 0.5) * 9;
          building.scale.multiplyScalar(0.85 + Math.random() * 0.3);

          building.traverse(obj => {
            if (obj.isMesh) {
              obj.castShadow = false;
              obj.receiveShadow = false;
            }
          });

          scene.add(building);
          buildingBoxes.push(new THREE.Box3().setFromObject(building));
          count++;
        });
      });

      for (let i = 0; i < 16; i++) {
        const building = prepareBuilding(
          loaded[i % loaded.length],
          28 + Math.random() * 45
        );

        const side = i % 4;
        const distance = 220 + Math.random() * 100;

        if (side === 0) building.position.set(distance, 0, Math.random() * 450 - 225);
        if (side === 1) building.position.set(-distance, 0, Math.random() * 450 - 225);
        if (side === 2) building.position.set(Math.random() * 450 - 225, 0, distance);
        if (side === 3) building.position.set(Math.random() * 450 - 225, 0, -distance);

        building.traverse(obj => {
          if (obj.isMesh) {
            obj.castShadow = false;
            obj.receiveShadow = false;
          }
        });

        scene.add(building);
        buildingBoxes.push(new THREE.Box3().setFromObject(building));
        count++;
      }
    } else {
      console.warn("No external building models loaded. Creating backup city.");
      addBackupCity();
      count = buildingBoxes.length;
    }

    if (status) {
      status.textContent = count + " buildings ready. Preparing vehicle...";
    }

    // Wait for the selected vehicle to finish loading; no artificial timeout.
    await selectVehicle(selectedVehicle);

    if ($("loading")) $("loading").style.display = "none";
  }

  // =====================================
  // PLAYER
  // =====================================

  function createPlayer() {
    player = new THREE.Group();
    player.position.set(0, 0, 25);
    scene.add(player);

    fallbackBody = new THREE.Mesh(
      new THREE.BoxGeometry(2, 1, 4),
      new THREE.MeshStandardMaterial({
        color: 0x101820,
        metalness: 0.7,
        roughness: 0.25
      })
    );

    fallbackBody.position.y = 0.8;
    player.add(fallbackBody);
  }

  function findWheels(model) {
    vehicleWheels.length = 0;

    model.traverse(obj => {
      if (!obj.isMesh) return;

      const name = obj.name.toLowerCase();

      if (
        name.includes("wheel") ||
        name.includes("tyre") ||
        name.includes("tire") ||
        name.includes("rim")
      ) {
        vehicleWheels.push(obj);
      }
    });

    console.log("Detected vehicle wheels:", vehicleWheels.length);
  }

  async function selectVehicle(name) {
    selectedVehicle = name;

    if ($("hudVehicle")) {
      $("hudVehicle").textContent = name;
    }

    const file = VEHICLES[name];
    if (!file) return;

    try {
      const original = await loadModel(file);
      const model = original.clone(true);

      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);

      const targetLength = name === "STREET BIKE" ? 2.8 : 4.5;

      model.scale.multiplyScalar(
        targetLength / Math.max(size.x, size.z, 0.1)
      );

      const adjusted = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      adjusted.getCenter(center);

      model.position.x -= center.x;
      model.position.z -= center.z;
      model.position.y -= adjusted.min.y;

      model.traverse(obj => {
        if (obj.isMesh) {
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });

      if (vehicleModel) {
        player.remove(vehicleModel);
      }

      if (fallbackBody) {
        player.remove(fallbackBody);
        fallbackBody.geometry.dispose();
        fallbackBody.material.dispose();
        fallbackBody = null;
      }

      player.add(model);
      vehicleModel = model;

      findWheels(model);

    } catch (error) {
      console.warn("Vehicle unavailable:", file, error);
    }
  }

  // =====================================
  // HEADLIGHTS
  // =====================================

  function createHeadlights() {
    const a = new THREE.SpotLight(
      0xe6f5ff, 0, 90, Math.PI / 5, 0.35, 1.4
    );
    const b = new THREE.SpotLight(
      0xe6f5ff, 0, 90, Math.PI / 5, 0.35, 1.4
    );

    a.position.set(-0.7, 1.2, 1.8);
    b.position.set(0.7, 1.2, 1.8);

    a.target.position.set(-0.7, 0, 25);
    b.target.position.set(0.7, 0, 25);

    player.add(a, b, a.target, b.target);
    headlights.push(a, b);

    updateHeadlights();
  }

  function updateHeadlights() {
    headlights.forEach(light => {
      light.intensity = lightsOn && nightMode ? 3.2 : 0;
    });
  }

  function setNight(enabled) {
    nightMode = enabled;

    scene.background = new THREE.Color(
      enabled ? 0x071323 : 0x9bb7ca
    );

    scene.fog.color.set(
      enabled ? 0x101b2c : 0x9aafbd
    );

    scene.fog.density = enabled ? 0.0024 : 0.0011;

    updateHeadlights();
  }

  // =====================================
  // COLLISION
  // =====================================

  function isTrafficBlocked(x, z) {
    for (const car of trafficCars) {
      const dx = Math.abs(x - car.position.x);
      const dz = Math.abs(z - car.position.z);

      const hit = car.userData.axis === "z"
        ? dx < 2.4 && dz < 3.4
        : dx < 3.4 && dz < 2.4;

      if (hit) return true;
    }

    return false;
  }

  function isBlocked(x, z) {
    if (Math.abs(x) > 420 || Math.abs(z) > 420) return true;

    const radius = selectedVehicle === "STREET BIKE" ? 0.9 : 1.5;
    const length = selectedVehicle === "STREET BIKE" ? 1.6 : 2.5;

    const carBox = new THREE.Box3(
      new THREE.Vector3(x - radius, 0, z - length),
      new THREE.Vector3(x + radius, 2.5, z + length)
    );

    if (buildingBoxes.some(box => carBox.intersectsBox(box))) {
      return true;
    }

    return isTrafficBlocked(x, z);
  }

  // =====================================
  // DRIVING
  // =====================================

  function updateDriving(delta) {
    const forward =
      keys.w || keys.arrowup || touch.accelerate;

    const backward =
      keys.s || keys.arrowdown || touch.brake;

    const left =
      keys.a || keys.arrowleft || touch.left;

    const right =
      keys.d || keys.arrowright || touch.right;

    nitroActive = keys.shift || touch.nitro;
    driftActive = keys[" "] || touch.drift;

    const steering = (right ? 1 : 0) - (left ? 1 : 0);

    steerValue = THREE.MathUtils.lerp(
      steerValue,
      steering,
      Math.min(1, delta * 9)
    );

    if (forward) {
      speed += (nitroActive ? 95 : 55) * delta;
    } else if (backward) {
      speed -= 48 * delta;
    } else {
      speed *= Math.pow(0.985, delta * 60);
    }

    speed = THREE.MathUtils.clamp(
      speed,
      -45,
      nitroActive ? 200 : 150
    );
        const moving = Math.abs(speed) > 0.5;
    const reverse = speed < -0.5;
    const steeringPower = Math.min(Math.abs(speed) / 22, 1);

    if (moving) {
      heading += steerValue * delta * 2.15 *
        steeringPower * (reverse ? -1 : 1);
    }

    const forwardX = Math.sin(heading);
    const forwardZ = -Math.cos(heading);

    const sideX = Math.cos(heading);
    const sideZ = Math.sin(heading);

    if (driftActive && moving) {
      lateralSpeed += steerValue * delta * 15;
      lateralSpeed = THREE.MathUtils.clamp(lateralSpeed, -11, 11);
    } else {
      lateralSpeed *= Math.pow(0.88, delta * 60);
    }

    const nextX = player.position.x +
      (forwardX * speed + sideX * lateralSpeed) * delta;

    const nextZ = player.position.z +
      (forwardZ * speed + sideZ * lateralSpeed) * delta;

    if (!isBlocked(nextX, nextZ)) {
      player.position.x = nextX;
      player.position.z = nextZ;
    } else {
      speed *= 0.15;
      lateralSpeed = 0;
    }

    if (vehicleModel) {
      player.rotation.y = MODEL_FORWARD_OFFSET - heading;
    }

    vehicleWheels.forEach(wheel => {
      wheel.rotation.x += speed * delta * 0.22;
    });

    if ($("speed")) {
      $("speed").textContent = Math.round(Math.abs(speed));
    }

    renderer.toneMappingExposure =
      nitroActive && Math.abs(speed) > 20 ? 1.3 : 1.1;
  }

  // =====================================
  // CAMERA
  // =====================================

  function updateCamera(delta) {
    if (!player) return;

    const forwardX = Math.sin(heading);
    const forwardZ = -Math.cos(heading);

    if (cameraMode === "hood" || cameraMode === "cockpit") {
      const offset = cameraMode === "hood"
        ? new THREE.Vector3(0, 1.65, 1.1)
        : new THREE.Vector3(0, 1.25, 0.2);

      offset.applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        Math.PI - heading
      );

      const desired = player.position.clone().add(offset);

      camera.position.lerp(
        desired,
        1 - Math.pow(0.001, delta)
      );

      cameraTarget.copy(player.position);
      cameraTarget.x += forwardX * 10;
      cameraTarget.y += 1.4;
      cameraTarget.z += forwardZ * 10;
    } else {
      const distance = 10;
      const height = 4.2;

      const desired = new THREE.Vector3(
        player.position.x - forwardX * distance,
        player.position.y + height,
        player.position.z - forwardZ * distance
      );

      camera.position.lerp(
        desired,
        1 - Math.pow(0.001, delta)
      );

      cameraTarget.set(
        player.position.x + forwardX * 3,
        player.position.y + 1.25,
        player.position.z + forwardZ * 3
      );
    }

    camera.lookAt(cameraTarget);
  }

  function resetCamera() {
    cameraMode = "chase";

    document.querySelectorAll(".cam").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.camera === "chase"
      );
    });
  }

  // =====================================
  // MODES
  // =====================================

  function selectMode(mode) {
    selectedMode = mode;
    $("hudMode").textContent = mode;
    setNight(mode === "NIGHT DRIVE");
  }

  // =====================================
  // UI
  // =====================================

  function setupUI() {
    document.querySelectorAll(".vehicle").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".vehicle").forEach(b => {
          b.classList.remove("active");
        });

        button.classList.add("active");
        selectedVehicle = button.dataset.car;
      });
    });

    document.querySelectorAll(".mode").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".mode").forEach(b => {
          b.classList.remove("active");
        });

        button.classList.add("active");
        selectedMode = button.dataset.mode;
      });
    });

    $("startGame").addEventListener("click", async () => {
      $("menu").classList.add("hidden");
      $("gameUI").classList.remove("hidden");

      if ($("driveControls")) {
        $("driveControls").style.display = "flex";
      }

      await selectVehicle(selectedVehicle);
      selectMode(selectedMode);

      if (!headlights.length) {
        createHeadlights();
      }

      resetCamera();
      started = true;
    });

    $("garageBtn").addEventListener("click", () => {
      started = false;
      speed = 0;
      lateralSpeed = 0;

      $("menu").classList.remove("hidden");
      $("gameUI").classList.add("hidden");
    });

    $("quitBtn")?.addEventListener("click", () => {
      started = false;
      speed = 0;
      lateralSpeed = 0;
      heading = 0;
      steerValue = 0;

      player.position.set(0, 0, 25);
      player.rotation.y = 0;

      resetCamera();

      $("menu").classList.remove("hidden");
      $("gameUI").classList.add("hidden");
    });

    $("lightBtn").addEventListener("click", () => {
      lightsOn = !lightsOn;
      $("lightBtn").textContent = lightsOn ? "LIGHTS ON" : "LIGHTS OFF";
      updateHeadlights();
    });

    $("nightBtn").addEventListener("click", () => {
      setNight(!nightMode);
      $("nightBtn").textContent = nightMode ? "DAY MODE" : "NIGHT MODE";
    });

    document.querySelectorAll(".cam").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".cam").forEach(b => {
          b.classList.remove("active");
        });

        button.classList.add("active");
        cameraMode = button.dataset.camera;
      });
    });
  }

  // =====================================
  // KEYBOARD
  // =====================================

  function setupKeyboard() {
    window.addEventListener("keydown", event => {
      const key = event.key.toLowerCase();
      keys[key] = true;

      if (key === " " || key.startsWith("arrow")) {
        event.preventDefault();
      }
    });

    window.addEventListener("keyup", event => {
      keys[event.key.toLowerCase()] = false;
    });

    window.addEventListener("blur", () => {
      Object.keys(keys).forEach(key => {
        keys[key] = false;
      });

      Object.keys(touch).forEach(key => {
        touch[key] = false;
      });
    });
  }

  // =====================================
  // TOUCH + BUTTON CONTROLS
  // =====================================

  function bindHold(id, property) {
    const button = $(id);
    if (!button) return;

    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      touch[property] = true;

      try {
        button.setPointerCapture(event.pointerId);
      } catch (e) {}
    });

    const release = event => {
      event.preventDefault();
      touch[property] = false;
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  }

  function setupTouchControls() {
    bindHold("left", "left");
    bindHold("right", "right");
    bindHold("accelerate", "accelerate");
    bindHold("brake", "brake");
    bindHold("nitro", "nitro");
    bindHold("drift", "drift");
  }

  // =====================================
  // ANIMATION LOOP
  // =====================================

  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.04);

    if (started && player) {
      updateDriving(delta);
      updateTraffic(delta);
      updateCamera(delta);
    }

    renderer.render(scene, camera);
  }

  // =====================================
  // RESIZE
  // =====================================

  window.addEventListener("resize", () => {
    if (!camera || !renderer) return;

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1 : 1.15));
  });

  init();
})();
