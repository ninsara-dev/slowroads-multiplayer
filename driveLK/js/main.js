(function () {
  "use strict";

  const { clamp, lerp } = window.DLKMath;
  const { BIOMES, WorldGenerator } = window.DLKWorld;
  const { VehicleController } = window.DLKVehicles;
  const { SoundEngine } = window.DLKAudio;

  const BIOME_ORDER = [
    "highland-day",
    "golden-sunrise",
    "coastal-sunset",
    "monsoon-rain",
    "starlight-night",
  ];
  const CAM_MODES = ["Chase", "Far Chase", "Hood", "Cockpit"];

  function randomSeedString() {
    return "lk" + Math.random().toString(36).slice(2, 7);
  }

  class DriveLKApp {
    constructor() {
      this.canvas = document.getElementById("gl-canvas");
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(
        64,
        window.innerWidth / window.innerHeight,
        0.2,
        2400
      );

      this.world = new WorldGenerator(this.scene, this.camera);
      this.vehicle = new VehicleController(this.scene, this.world);
      this.sound = new SoundEngine();

      this.seed = window.localStorage.getItem("drivelk_seed") || randomSeedString();
      this.selectedVehicle = window.localStorage.getItem("drivelk_vehicle") || "car";
      if (this.selectedVehicle !== "car" && this.selectedVehicle !== "bus") {
        this.selectedVehicle = "car";
      }
      this.selectedBiome = window.localStorage.getItem("drivelk_biome") || "highland-day";
      if (!BIOMES[this.selectedBiome]) this.selectedBiome = "highland-day";

      this.camModeIndex = 0;
      this.camPos = new THREE.Vector3();
      this.camLook = new THREE.Vector3();

      this.inSplash = true;
      this.paused = false;
      this.hudHidden = false;
      this.splashOrbit = 0;

      this.keys = Object.create(null);

      // DOM elements
      this.dom = {
        splash: document.getElementById("splash-screen"),
        hudRoot: document.getElementById("hud-root"),
        pauseBanner: document.getElementById("pause-banner"),
        seedInput: document.getElementById("seed-input"),
        seedRandomBtn: document.getElementById("seed-random-btn"),
        btnDrive: document.getElementById("btn-drive"),
        btnCam: document.getElementById("btn-cam"),
        btnAuto: document.getElementById("btn-autodrive"),
        btnLights: document.getElementById("btn-lights"),
        btnAudio: document.getElementById("btn-audio"),
        btnReset: document.getElementById("btn-reset"),
        btnMenu: document.getElementById("btn-menu"),
        hudSpeed: document.getElementById("hud-speed"),
        hudDist: document.getElementById("hud-dist"),
        hudBiomeName: document.getElementById("hud-biome-name"),
        hudSeedLabel: document.getElementById("hud-seed-label"),
      };

      this._bindUI();
      this._bindInput();

      // Initialize world + vehicle
      this.setBiome(this.selectedBiome, false);
      this.setVehicle(this.selectedVehicle, false);
      this.applySeed(this.seed);

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    }

    _bindUI() {
      this.dom.seedInput.value = this.seed;

      this.dom.seedRandomBtn.addEventListener("click", () => {
        const s = randomSeedString();
        this.dom.seedInput.value = s;
        this.applySeed(s);
      });

      this.dom.seedInput.addEventListener("change", () => {
        const s = this.dom.seedInput.value.trim() || randomSeedString();
        this.dom.seedInput.value = s;
        this.applySeed(s);
      });

      document.querySelectorAll("#splash-vehicle-picks .seg-btn, #hud-veh-group .pill-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.setVehicle(btn.dataset.veh, true);
        });
      });

      document.querySelectorAll("#splash-biome-picks .seg-btn, #hud-biome-group .pill-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.setBiome(btn.dataset.biome, true);
        });
      });

      this.dom.btnDrive.addEventListener("click", () => this.enterDrive());
      this.dom.btnMenu.addEventListener("click", () => this.showSplash());
      this.dom.btnCam.addEventListener("click", () => this.cycleCamera());
      this.dom.btnAuto.addEventListener("click", () => this.toggleAutodrive());
      this.dom.btnLights.addEventListener("click", () => this.toggleLights());
      this.dom.btnReset.addEventListener("click", () => this.vehicle.resetToRoad());
      this.dom.btnAudio.addEventListener("click", () => {
        this.sound.init();
        this.sound.setEnabled(!this.sound.enabled);
        this.dom.btnAudio.textContent = this.sound.enabled ? "Audio: On" : "Audio: Off";
      });
      this.dom.pauseBanner.addEventListener("click", () => this.togglePause(false));

      window.addEventListener("resize", () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });
    }

    _bindInput() {
      window.addEventListener("keydown", (e) => {
        if (document.activeElement === this.dom.seedInput) return;
        this.keys[e.code] = true;

        if (!this.inSplash) {
          this.sound.init();
        }

        if (e.code === "Escape") {
          if (!this.inSplash) this.togglePause();
        } else if (e.code === "KeyC" && !this.inSplash) {
          this.cycleCamera();
        } else if (e.code === "KeyR" && !this.inSplash) {
          this.vehicle.resetToRoad();
        } else if (e.code === "KeyF" && !this.inSplash) {
          this.toggleAutodrive();
        } else if (e.code === "KeyL" && !this.inSplash) {
          this.toggleLights();
        } else if (e.code === "KeyU" && !this.inSplash) {
          this.hudHidden = !this.hudHidden;
          this.dom.hudRoot.classList.toggle("hidden", this.hudHidden);
        } else if (e.code === "KeyE" && !this.inSplash) {
          const idx = (BIOME_ORDER.indexOf(this.selectedBiome) + 1) % BIOME_ORDER.length;
          this.setBiome(BIOME_ORDER[idx], true);
        } else if (e.code === "KeyQ" && !this.inSplash) {
          const idx = (BIOME_ORDER.indexOf(this.selectedBiome) - 1 + BIOME_ORDER.length) % BIOME_ORDER.length;
          this.setBiome(BIOME_ORDER[idx], true);
        }
      });

      window.addEventListener("keyup", (e) => {
        this.keys[e.code] = false;
      });
    }

    applySeed(seedStr) {
      this.seed = seedStr;
      window.localStorage.setItem("drivelk_seed", this.seed);
      this.dom.hudSeedLabel.textContent = this.seed;
      this.world.initSeed(this.seed);
      const startNode = this.world.getStartNode();
      this.vehicle.placeOnNode(startNode);
      this.vehicle.distanceMeters = 0;

      const fwdX = Math.sin(startNode.angle);
      const fwdZ = Math.cos(startNode.angle);
      this.camPos.set(
        startNode.x - fwdX * 7.5,
        startNode.y + 3.2,
        startNode.z - fwdZ * 7.5
      );
      this.camLook.set(startNode.x, startNode.y + 1.2, startNode.z);
    }

    setVehicle(vehKey, resetPose) {
      const clean = vehKey === "bus" ? "bus" : "car";
      this.selectedVehicle = clean;
      window.localStorage.setItem("drivelk_vehicle", clean);
      this.vehicle.setVehicleType(clean);
      if (resetPose) {
        this.vehicle.resetToRoad();
      }

      document.querySelectorAll("#splash-vehicle-picks .seg-btn, #hud-veh-group .pill-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.veh === clean);
      });
    }

    setBiome(biomeKey, persist) {
      const b = BIOMES[biomeKey] || BIOMES["highland-day"];
      this.selectedBiome = b.id;
      if (persist) {
        window.localStorage.setItem("drivelk_biome", b.id);
      }
      this.world.applyBiome(b.id);
      this.vehicle.manualLights = false;
      this.vehicle.setHeadlights(b.isNight, false);
      this.dom.hudBiomeName.textContent = b.label;
      this.dom.btnLights.classList.toggle("active", this.vehicle.headlightsOn);

      document.querySelectorAll("#splash-biome-picks .seg-btn, #hud-biome-group .pill-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.biome === b.id);
      });
    }

    enterDrive() {
      this.sound.init();
      this.inSplash = false;
      this.paused = false;
      this.dom.splash.classList.add("hidden");
      this.dom.hudRoot.classList.remove("hidden");
      this.dom.pauseBanner.classList.add("hidden");
    }

    showSplash() {
      this.inSplash = true;
      this.paused = false;
      this.dom.splash.classList.remove("hidden");
      this.dom.hudRoot.classList.add("hidden");
    }

    togglePause(force) {
      this.paused = typeof force === "boolean" ? force : !this.paused;
      this.dom.pauseBanner.classList.toggle("hidden", !this.paused);
    }

    cycleCamera() {
      this.camModeIndex = (this.camModeIndex + 1) % CAM_MODES.length;
      this.dom.btnCam.textContent = "Cam: " + CAM_MODES[this.camModeIndex];
    }

    toggleAutodrive() {
      this.vehicle.autodrive = !this.vehicle.autodrive;
      this.dom.btnAuto.textContent = this.vehicle.autodrive ? "Auto: On" : "Auto: Off";
      this.dom.btnAuto.classList.toggle("active", this.vehicle.autodrive);
    }

    toggleLights() {
      this.vehicle.setHeadlights(!this.vehicle.headlightsOn, true);
      this.dom.btnLights.classList.toggle("active", this.vehicle.headlightsOn);
    }

    _updateCamera(dt) {
      if (this.inSplash) {
        this.splashOrbit += dt * 0.22;
        const dist = this.vehicle.type === "bus" ? 11.5 : 7.2;
        const h = this.vehicle.type === "bus" ? 4.2 : 2.6;
        const tx = this.vehicle.pos.x + Math.sin(this.splashOrbit) * dist;
        const tz = this.vehicle.pos.z + Math.cos(this.splashOrbit) * dist;
        this.camPos.lerp(new THREE.Vector3(tx, this.vehicle.pos.y + h, tz), 1 - Math.exp(-3 * dt));
        this.camLook.set(this.vehicle.pos.x, this.vehicle.pos.y + 1.1, this.vehicle.pos.z);
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camLook);
        return;
      }

      const spec = this.vehicle.spec;
      const mode = CAM_MODES[this.camModeIndex];
      const vPos = this.vehicle.pos;
      const hd = this.vehicle.heading;
      const fwdX = Math.sin(hd);
      const fwdZ = Math.cos(hd);
      const rightX = Math.cos(hd);
      const rightZ = -Math.sin(hd);

      if (mode === "Hood" || mode === "Cockpit") {
        const off = mode === "Hood" ? spec.hoodOffset : spec.cockpitOffset;
        const cx = vPos.x + rightX * off[0] + fwdX * off[2];
        const cy = vPos.y + off[1];
        const cz = vPos.z + rightZ * off[0] + fwdZ * off[2];
        this.camera.position.set(cx, cy, cz);
        this.camera.lookAt(cx + fwdX * 30, cy - 0.6, cz + fwdZ * 30);
        return;
      }

      const dist = mode === "Far Chase" ? spec.camFarDist : spec.camChaseDist;
      const height = mode === "Far Chase" ? spec.camFarHeight : spec.camChaseHeight;
      const desiredX = vPos.x - fwdX * dist;
      const desiredZ = vPos.z - fwdZ * dist;
      const groundAtCam = this.world.sampleGround(desiredX, desiredZ).y;
      const desiredY = Math.max(vPos.y + height, groundAtCam + 1.4);

      const alpha = 1 - Math.exp(-7.5 * dt);
      this.camPos.x = lerp(this.camPos.x, desiredX, alpha);
      this.camPos.y = lerp(this.camPos.y, desiredY, alpha);
      this.camPos.z = lerp(this.camPos.z, desiredZ, alpha);

      const lookAhead = 8 + clamp(this.vehicle.speed * 0.25, 0, 12);
      const targetLookX = vPos.x + fwdX * lookAhead;
      const targetLookY = vPos.y + (this.vehicle.type === "bus" ? 2.1 : 1.15);
      const targetLookZ = vPos.z + fwdZ * lookAhead;
      this.camLook.x = lerp(this.camLook.x, targetLookX, 1 - Math.exp(-11 * dt));
      this.camLook.y = lerp(this.camLook.y, targetLookY, 1 - Math.exp(-11 * dt));
      this.camLook.z = lerp(this.camLook.z, targetLookZ, 1 - Math.exp(-11 * dt));

      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    }

    _loop(now) {
      requestAnimationFrame((t) => this._loop(t));
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) * 0.001));
      this.lastTime = now;

      if (!this.paused) {
        if (!this.inSplash) {
          const inputState = {
            forward: !!(this.keys.KeyW || this.keys.ArrowUp),
            backward: !!(this.keys.KeyS || this.keys.ArrowDown),
            left: !!(this.keys.KeyA || this.keys.ArrowLeft),
            right: !!(this.keys.KeyD || this.keys.ArrowRight),
            handbrake: !!this.keys.Space,
            boost: !!(this.keys.ShiftLeft || this.keys.ShiftRight),
          };
          this.vehicle.update(dt, inputState);
          this.sound.update(this.vehicle.speed, this.vehicle.type);

          // Keep HUD autodrive pill synced if user canceled autodrive by steering
          const autoLabel = this.vehicle.autodrive ? "Auto: On" : "Auto: Off";
          if (this.dom.btnAuto.textContent !== autoLabel) {
            this.dom.btnAuto.textContent = autoLabel;
            this.dom.btnAuto.classList.toggle("active", this.vehicle.autodrive);
          }

          this.dom.hudSpeed.textContent = Math.round(this.vehicle.speed * 3.6);
          this.dom.hudDist.textContent = (this.vehicle.distanceMeters / 1000).toFixed(2);
        }

        this.world.update(dt, this.vehicle.pos);
        this._updateCamera(dt);
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.DriveLK = new DriveLKApp();
  });
})();
