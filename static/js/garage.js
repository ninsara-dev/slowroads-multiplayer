(function () {
  "use strict";

  const STORAGE_KEY = "sr_garage_designs_v1";
  const TEX_SIZE = 512;

  const COLOR_SWATCHES = [
    "#f8f8f8",
    "#e63946",
    "#2a9d8f",
    "#3a86ff",
    "#ffbe0b",
    "#fb5607",
    "#8338ec",
    "#ff006e",
    "#2b2d42",
    "#52b788",
    "#adb5bd",
    "#d4a373",
  ];

  const PREDEFINED_STICKERS = [
    { id: "star", label: "Star", draw: drawStarSticker },
    { id: "bolt", label: "Bolt", draw: drawBoltSticker },
    { id: "stripes", label: "Stripes", draw: drawStripesSticker },
    { id: "checker", label: "Checkered", draw: drawCheckerSticker },
    { id: "flame", label: "Flame", draw: drawFlameSticker },
    { id: "num01", label: "#01", draw: (ctx, s) => drawNumberSticker(ctx, s, "01", "#e63946") },
    { id: "num77", label: "#77", draw: (ctx, s) => drawNumberSticker(ctx, s, "77", "#3a86ff") },
    { id: "slow", label: "SLOW", draw: (ctx, s) => drawBadgeSticker(ctx, s, "SLOW", "#2a9d8f") },
    { id: "heart", label: "Heart", draw: drawHeartSticker },
    { id: "turbo", label: "Turbo", draw: (ctx, s) => drawBadgeSticker(ctx, s, "TURBO", "#fb5607") },
  ];

  function drawStarSticker(ctx, s) {
    ctx.fillStyle = "#ffbe0b";
    ctx.strokeStyle = "#111";
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? s * 0.44 : s * 0.19;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawBoltSticker(ctx, s) {
    ctx.fillStyle = "#ffea00";
    ctx.strokeStyle = "#111";
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(s * 0.06, -s * 0.45);
    ctx.lineTo(-s * 0.25, s * 0.04);
    ctx.lineTo(-s * 0.02, s * 0.04);
    ctx.lineTo(-s * 0.1, s * 0.45);
    ctx.lineTo(s * 0.26, -s * 0.05);
    ctx.lineTo(s * 0.02, -s * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawStripesSticker(ctx, s) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-s * 0.32, -s * 0.45, s * 0.22, s * 0.9);
    ctx.fillRect(s * 0.1, -s * 0.45, s * 0.22, s * 0.9);
    ctx.fillStyle = "#e63946";
    ctx.fillRect(-s * 0.06, -s * 0.45, s * 0.12, s * 0.9);
  }

  function drawCheckerSticker(ctx, s) {
    const n = 4;
    const cell = (s * 0.8) / n;
    const start = -s * 0.4;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#111" : "#fff";
        ctx.fillRect(start + x * cell, start + y * cell, cell, cell);
      }
    }
    ctx.strokeStyle = "#111";
    ctx.lineWidth = s * 0.04;
    ctx.strokeRect(start, start, s * 0.8, s * 0.8);
  }

  function drawFlameSticker(ctx, s) {
    ctx.fillStyle = "#ff5400";
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.45);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.05, s * 0.25, s * 0.42);
    ctx.quadraticCurveTo(0, s * 0.25, -s * 0.25, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.42, -s * 0.05, 0, -s * 0.45);
    ctx.fill();
    ctx.fillStyle = "#ffbd00";
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.2);
    ctx.quadraticCurveTo(s * 0.22, s * 0.05, s * 0.12, s * 0.34);
    ctx.quadraticCurveTo(0, s * 0.22, -s * 0.12, s * 0.34);
    ctx.quadraticCurveTo(-s * 0.22, s * 0.05, 0, -s * 0.2);
    ctx.fill();
  }

  function drawNumberSticker(ctx, s, text, bg) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = s * 0.06;
    ctx.strokeStyle = bg;
    ctx.stroke();
    ctx.fillStyle = "#111";
    ctx.font = "bold " + Math.round(s * 0.42) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, s * 0.03);
  }

  function drawBadgeSticker(ctx, s, text, bg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect
      ? ctx.roundRect(-s * 0.44, -s * 0.24, s * 0.88, s * 0.48, s * 0.1)
      : ctx.rect(-s * 0.44, -s * 0.24, s * 0.88, s * 0.48);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = s * 0.04;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold " + Math.round(s * 0.22) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, s * 0.02);
  }

  function drawHeartSticker(ctx, s) {
    ctx.fillStyle = "#ff006e";
    ctx.beginPath();
    const top = -s * 0.1;
    ctx.moveTo(0, s * 0.38);
    ctx.bezierCurveTo(-s * 0.5, s * 0.05, -s * 0.42, -s * 0.4, 0, top);
    ctx.bezierCurveTo(s * 0.42, -s * 0.4, s * 0.5, s * 0.05, 0, s * 0.38);
    ctx.fill();
  }

  function invertMatrix4(m) {
    const out = new Float32Array(16);
    const m00 = m[0], m01 = m[1], m02 = m[2], m03 = m[3];
    const m10 = m[4], m11 = m[5], m12 = m[6], m13 = m[7];
    const m20 = m[8], m21 = m[9], m22 = m[10], m23 = m[11];
    const m30 = m[12], m31 = m[13], m32 = m[14], m33 = m[15];

    const b00 = m00 * m11 - m01 * m10;
    const b01 = m00 * m12 - m02 * m10;
    const b02 = m00 * m13 - m03 * m10;
    const b03 = m01 * m12 - m02 * m11;
    const b04 = m01 * m13 - m03 * m11;
    const b05 = m02 * m13 - m03 * m12;
    const b06 = m20 * m31 - m21 * m30;
    const b07 = m20 * m32 - m22 * m30;
    const b08 = m20 * m33 - m23 * m30;
    const b09 = m21 * m32 - m22 * m31;
    const b10 = m21 * m33 - m23 * m31;
    const b11 = m22 * m33 - m23 * m32;

    let det =
      b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return null;
    det = 1.0 / det;

    out[0] = (m11 * b11 - m12 * b10 + m13 * b09) * det;
    out[1] = (m02 * b10 - m01 * b11 - m03 * b09) * det;
    out[2] = (m31 * b05 - m32 * b04 + m33 * b03) * det;
    out[3] = (m22 * b04 - m21 * b05 - m23 * b03) * det;
    out[4] = (m12 * b08 - m10 * b11 - m13 * b07) * det;
    out[5] = (m00 * b11 - m02 * b08 + m03 * b07) * det;
    out[6] = (m32 * b02 - m30 * b05 - m33 * b01) * det;
    out[7] = (m20 * b05 - m22 * b02 + m23 * b01) * det;
    out[8] = (m10 * b10 - m11 * b08 + m13 * b06) * det;
    out[9] = (m01 * b08 - m00 * b10 - m03 * b06) * det;
    out[10] = (m30 * b04 - m31 * b02 + m33 * b00) * det;
    out[11] = (m21 * b02 - m20 * b04 - m23 * b00) * det;
    out[12] = (m11 * b07 - m10 * b09 - m12 * b06) * det;
    out[13] = (m00 * b09 - m01 * b07 + m02 * b06) * det;
    out[14] = (m31 * b01 - m30 * b03 - m32 * b00) * det;
    out[15] = (m20 * b03 - m21 * b01 + m22 * b00) * det;
    return out;
  }

  function transformPoint(m, x, y, z) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
    ];
  }

  function transformDir(m, x, y, z) {
    const dx = m[0] * x + m[4] * y + m[8] * z;
    const dy = m[1] * x + m[5] * y + m[9] * z;
    const dz = m[2] * x + m[6] * y + m[10] * z;
    const len = Math.hypot(dx, dy, dz) || 1;
    return [dx / len, dy / len, dz / len];
  }

  function raycastMeshUV(rayOrigin, rayDir, meshes) {
    let bestT = Infinity;
    let bestUV = null;

    for (const mesh of meshes) {
      if (!mesh || !mesh.geometry || !mesh.geometry.attributes) continue;
      const posAttr = mesh.geometry.attributes.position;
      const uvAttr = mesh.geometry.attributes.uv;
      if (!posAttr || !uvAttr) continue;

      const inv = invertMatrix4(mesh.matrixWorld.elements);
      if (!inv) continue;
      const ro = transformPoint(inv, rayOrigin[0], rayOrigin[1], rayOrigin[2]);
      const rd = transformDir(inv, rayDir[0], rayDir[1], rayDir[2]);

      const index = mesh.geometry.index;
      const count = index ? index.count : posAttr.count;
      const posArr = posAttr.array;
      const uvArr = uvAttr.array;

      for (let i = 0; i < count; i += 3) {
        const i0 = index ? index.getX(i) : i;
        const i1 = index ? index.getX(i + 1) : i + 1;
        const i2 = index ? index.getX(i + 2) : i + 2;

        const ax = posArr[i0 * 3], ay = posArr[i0 * 3 + 1], az = posArr[i0 * 3 + 2];
        const bx = posArr[i1 * 3], by = posArr[i1 * 3 + 1], bz = posArr[i1 * 3 + 2];
        const cx = posArr[i2 * 3], cy = posArr[i2 * 3 + 1], cz = posArr[i2 * 3 + 2];

        const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
        const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;

        const px = rd[1] * e2z - rd[2] * e2y;
        const py = rd[2] * e2x - rd[0] * e2z;
        const pz = rd[0] * e2y - rd[1] * e2x;

        const det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-6) continue;
        const invDet = 1 / det;

        const tx = ro[0] - ax, ty = ro[1] - ay, tz = ro[2] - az;
        const u = (tx * px + ty * py + tz * pz) * invDet;
        if (u < 0 || u > 1) continue;

        const qx = ty * e1z - tz * e1y;
        const qy = tz * e1x - tx * e1z;
        const qz = tx * e1y - ty * e1x;
        const v = (rd[0] * qx + rd[1] * qy + rd[2] * qz) * invDet;
        if (v < 0 || u + v > 1) continue;

        const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
        if (t > 0.01 && t < bestT) {
          const w = 1 - u - v;
          const u0 = uvArr[i0 * 2], v0 = uvArr[i0 * 2 + 1];
          const u1 = uvArr[i1 * 2], v1 = uvArr[i1 * 2 + 1];
          const u2 = uvArr[i2 * 2], v2 = uvArr[i2 * 2 + 1];
          bestT = t;
          bestUV = {
            u: (((w * u0 + u * u1 + v * u2) % 1) + 1) % 1,
            v: (((w * v0 + u * v1 + v * v2) % 1) + 1) % 1,
          };
        }
      }
    }
    return bestUV;
  }

  class GarageController {
    constructor() {
      this.engine = null;
      this.designs = this._loadDesigns();
      this.roadsterBaseImg = null;
      this.isOpen = false;
      this.currentVehicle = "Roadster";
      this.tool = "orbit"; // orbit | brush | sticker
      this.brushColor = "#ffbe0b";
      this.brushSize = 18;
      this.selectedStickerId = "star";
      this.customStickerImg = null;
      this.stickerSize = 72;
      this.stickerRotation = 0;

      this.listeners = new Set();
      this.localTextureCache = {};

      // 3D garage objects
      this.overlay = null;
      this.canvas = null;
      this.renderer = null;
      this.scene = null;
      this.camera = null;
      this.vehicleHolder = null;
      this.paintableMeshes = [];
      this.rafId = null;
      this.orbitYaw = 0.7;
      this.orbitPitch = 0.25;
      this.orbitDist = 5.2;
      this.dragging = false;
      this.painting = false;
      this.lastPointer = { x: 0, y: 0 };
      this.lastUV = null;

      // Per-session vehicle texture canvases
      this.workCanvases = {};
      this.workColors = {};
      this.bodyTex = null;
    }

    _loadDesigns() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") return parsed;
        }
      } catch (_) {}
      return {};
    }

    _saveDesignsToStorage() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.designs));
      } catch (err) {
        console.warn("Garage save failed:", err);
      }
    }

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    bindEngine(engine) {
      this.engine = engine;
      const roadsterDef = engine.vehicleDefs.Roadster;
      if (roadsterDef && roadsterDef.map) {
        const img = new Image();
        img.onload = () => {
          this.roadsterBaseImg = img;
          this.applyToLocalVehicle();
          if (this.isOpen && this.workCanvases.Roadster) {
            this._redrawBase("Roadster");
            this._composeTexture("Roadster");
          }
        };
        img.src = roadsterDef.map;
      }
    }

    getAllDesigns() {
      return { ...this.designs };
    }

    getDesign(vehicleType) {
      return this.designs[vehicleType] || null;
    }

    createTextureFromDataUrl(dataUrl, cb) {
      if (!this.engine || !dataUrl) return null;
      const THREE = this.engine.THREE;
      const tex = new THREE.S().load(dataUrl, () => {
        tex.needsUpdate = true;
        if (cb) cb(tex);
      });
      tex.wrapS = THREE.N;
      tex.wrapT = THREE.N;
      return tex;
    }

    applyToLocalVehicle() {
      if (!this.engine) return;
      const vType = this.engine.vehicleConfig.value.type || "Roadster";
      const Cl = this.engine.materials;
      const def = this.engine.vehicleDefs[vType];
      const design = this.designs[vType];

      if (vType === "Roadster") {
        if (design && design.webp) {
          Cl.map.map = this.createTextureFromDataUrl(design.webp);
          Cl.map.needsUpdate = true;
        } else if (def && def.map) {
          Cl.map.map = this.engine.loadTexture(def.map);
          Cl.map.needsUpdate = true;
        }
      } else {
        if (design && design.webp) {
          Cl.body.map = this.createTextureFromDataUrl(design.webp);
          Cl.body.color.setHex(0xffffff);
          Cl.body.needsUpdate = true;
        } else {
          Cl.body.map = null;
          Cl.body.color.setHex(0xf8f8f8);
          Cl.body.needsUpdate = true;
        }
      }
    }

    _ensureWorkCanvas(vType) {
      if (this.workCanvases[vType]) return this.workCanvases[vType];
      const base = document.createElement("canvas");
      base.width = TEX_SIZE;
      base.height = TEX_SIZE;
      const paint = document.createElement("canvas");
      paint.width = TEX_SIZE;
      paint.height = TEX_SIZE;
      const comp = document.createElement("canvas");
      comp.width = TEX_SIZE;
      comp.height = TEX_SIZE;

      const saved = this.designs[vType];
      this.workColors[vType] = (saved && saved.baseColor) || "#f8f8f8";

      const entry = {
        base: base,
        paint: paint,
        comp: comp,
        loadedSaved: false,
      };
      this.workCanvases[vType] = entry;
      this._redrawBase(vType);

      const savedSrc = (saved && (saved.paintWebp || saved.webp)) || null;
      if (savedSrc) {
        const img = new Image();
        img.onload = () => {
          const pctx = entry.paint.getContext("2d");
          pctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
          pctx.drawImage(img, 0, 0, TEX_SIZE, TEX_SIZE);
          entry.loadedSaved = true;
          this._composeTexture(vType);
        };
        img.src = savedSrc;
      }
      return entry;
    }

    _redrawBase(vType) {
      const entry = this.workCanvases[vType];
      if (!entry) return;
      const ctx = entry.base.getContext("2d");
      const col = this.workColors[vType] || "#f8f8f8";
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
      if (vType === "Roadster" && this.roadsterBaseImg) {
        ctx.drawImage(this.roadsterBaseImg, 0, 0, TEX_SIZE, TEX_SIZE);
        if (col.toLowerCase() !== "#f8f8f8" && col.toLowerCase() !== "#ffffff") {
          ctx.globalCompositeOperation = "multiply";
          ctx.fillStyle = col;
          ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
          ctx.globalCompositeOperation = "source-over";
        }
      } else {
        ctx.fillStyle = col;
        ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
      }
    }

    _composeTexture(vType) {
      const entry = this.workCanvases[vType];
      if (!entry) return;
      const cctx = entry.comp.getContext("2d");
      cctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
      cctx.drawImage(entry.base, 0, 0);
      cctx.drawImage(entry.paint, 0, 0);
      if (this.bodyTex && vType === this.currentVehicle) {
        this.bodyTex.image = entry.comp;
        this.bodyTex.needsUpdate = true;
      }
    }

    open(initialVehicle) {
      if (!this.engine || this.isOpen) return;
      this.isOpen = true;
      this.currentVehicle =
        initialVehicle || this.engine.vehicleConfig.value.type || "Roadster";
      this.tool = "orbit";
      if (this.engine.input) this.engine.input.lockKeys();
      this._buildOverlay();
      this._initThree();
      this._loadVehicleInGarage(this.currentVehicle);
      this._startRenderLoop();
    }

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.renderer) {
        try {
          this.renderer.dispose();
        } catch (_) {}
        this.renderer = null;
      }
      if (this.overlay && this.overlay.parentNode) {
        this.overlay.parentNode.removeChild(this.overlay);
      }
      this.overlay = null;
      this.scene = null;
      this.camera = null;
      this.paintableMeshes = [];
      if (this.engine && this.engine.input) this.engine.input.unlockKeys();
    }

    _buildOverlay() {
      const root = document.createElement("div");
      root.id = "garage-overlay";
      root.innerHTML = `
        <div id="garage-topbar">
          <div id="garage-title">GARAGE</div>
          <div id="garage-veh-tabs">
            <button type="button" class="garage-vtab" data-veh="Roadster">Roadster</button>
            <button type="button" class="garage-vtab" data-veh="Bike">Bike</button>
            <button type="button" class="garage-vtab" data-veh="Coach">Coach</button>
          </div>
          <div id="garage-hint">Drag to rotate • Scroll to zoom</div>
        </div>
        <canvas id="garage-canvas"></canvas>
        <div id="garage-controls">
          <div id="garage-colors-row"></div>
          <div id="garage-tool-opts" style="display:none;"></div>
          <div id="garage-actions-row">
            <button type="button" class="garage-action-btn garage-save" id="garage-btn-save">Save &amp; Home</button>
            <button type="button" class="garage-action-btn" id="garage-btn-brush">Paint Brush</button>
            <button type="button" class="garage-action-btn" id="garage-btn-sticker">Stickers</button>
            <button type="button" class="garage-action-btn garage-reset" id="garage-btn-reset">Reset</button>
          </div>
        </div>
      `;
      document.body.appendChild(root);
      this.overlay = root;
      this.canvas = root.querySelector("#garage-canvas");

      // Vehicle tabs
      root.querySelectorAll(".garage-vtab").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.veh === this.currentVehicle);
        btn.addEventListener("click", () => {
          this.currentVehicle = btn.dataset.veh;
          root.querySelectorAll(".garage-vtab").forEach((b) =>
            b.classList.toggle("active", b.dataset.veh === this.currentVehicle)
          );
          this._loadVehicleInGarage(this.currentVehicle);
        });
      });

      // Color boxes
      const colRow = root.querySelector("#garage-colors-row");
      for (const hex of COLOR_SWATCHES) {
        const box = document.createElement("button");
        box.type = "button";
        box.className = "garage-color-box";
        box.style.backgroundColor = hex;
        box.title = hex;
        box.addEventListener("click", () => {
          this._ensureWorkCanvas(this.currentVehicle);
          this.workColors[this.currentVehicle] = hex;
          this._redrawBase(this.currentVehicle);
          this._composeTexture(this.currentVehicle);
        });
        colRow.appendChild(box);
      }
      const customPicker = document.createElement("input");
      customPicker.type = "color";
      customPicker.className = "garage-color-picker";
      customPicker.value = this.workColors[this.currentVehicle] || "#4ecdc4";
      customPicker.title = "Custom Vehicle Color";
      customPicker.addEventListener("input", (e) => {
        this._ensureWorkCanvas(this.currentVehicle);
        this.workColors[this.currentVehicle] = e.target.value;
        this._redrawBase(this.currentVehicle);
        this._composeTexture(this.currentVehicle);
      });
      colRow.appendChild(customPicker);

      // 4 main buttons
      const btnSave = root.querySelector("#garage-btn-save");
      const btnBrush = root.querySelector("#garage-btn-brush");
      const btnSticker = root.querySelector("#garage-btn-sticker");
      const btnReset = root.querySelector("#garage-btn-reset");

      btnSave.addEventListener("click", () => this._saveAndHome());
      btnBrush.addEventListener("click", () => {
        this.tool = this.tool === "brush" ? "orbit" : "brush";
        this._refreshToolUI();
      });
      btnSticker.addEventListener("click", () => {
        this.tool = this.tool === "sticker" ? "orbit" : "sticker";
        this._refreshToolUI();
      });
      btnReset.addEventListener("click", () => this._resetCurrentVehicle());

      this._bindCanvasPointerEvents();
      this._refreshToolUI();
    }

    _refreshToolUI() {
      if (!this.overlay) return;
      const btnBrush = this.overlay.querySelector("#garage-btn-brush");
      const btnSticker = this.overlay.querySelector("#garage-btn-sticker");
      const opts = this.overlay.querySelector("#garage-tool-opts");
      const hint = this.overlay.querySelector("#garage-hint");

      btnBrush.classList.toggle("active", this.tool === "brush");
      btnSticker.classList.toggle("active", this.tool === "sticker");

      if (this.tool === "brush") {
        hint.textContent = "Touch/drag on vehicle to paint • Drag outside to rotate";
        opts.style.display = "flex";
        opts.innerHTML = `
          <div class="garage-opt-group">
            <span>Size</span>
            <input id="garage-brush-size" type="range" min="4" max="48" value="${this.brushSize}" />
            <span id="garage-brush-size-val">${this.brushSize}px</span>
          </div>
          <div class="garage-opt-group">
            <span>Paint</span>
            <div id="garage-brush-swatches"></div>
            <input id="garage-brush-color" type="color" value="${this.brushColor}" class="garage-color-picker" />
          </div>
        `;
        const sizeIn = opts.querySelector("#garage-brush-size");
        const sizeVal = opts.querySelector("#garage-brush-size-val");
        sizeIn.addEventListener("input", (e) => {
          this.brushSize = Number(e.target.value);
          sizeVal.textContent = this.brushSize + "px";
        });
        const swWrap = opts.querySelector("#garage-brush-swatches");
        for (const c of ["#ffbe0b", "#e63946", "#3a86ff", "#ffffff", "#111111", "#2a9d8f"]) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "garage-mini-swatch" + (this.brushColor === c ? " active" : "");
          b.style.backgroundColor = c;
          b.addEventListener("click", () => {
            this.brushColor = c;
            opts.querySelector("#garage-brush-color").value = c;
            swWrap.querySelectorAll(".garage-mini-swatch").forEach((el) =>
              el.classList.toggle("active", el === b)
            );
          });
          swWrap.appendChild(b);
        }
        opts.querySelector("#garage-brush-color").addEventListener("input", (e) => {
          this.brushColor = e.target.value;
        });
      } else if (this.tool === "sticker") {
        hint.textContent = "Tap vehicle surface to place sticker • Drag outside to rotate";
        opts.style.display = "flex";
        opts.innerHTML = `
          <div class="garage-sticker-strip" id="garage-sticker-strip"></div>
          <div class="garage-opt-group">
            <span>Size</span>
            <input id="garage-sticker-size" type="range" min="28" max="150" value="${this.stickerSize}" />
            <span>Angle</span>
            <input id="garage-sticker-rot" type="range" min="-180" max="180" value="${this.stickerRotation}" />
            <label class="garage-upload-btn">
              + Custom
              <input id="garage-sticker-file" type="file" accept="image/*" style="display:none;" />
            </label>
          </div>
        `;
        const strip = opts.querySelector("#garage-sticker-strip");
        for (const st of PREDEFINED_STICKERS) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className =
            "garage-sticker-btn" +
            (this.selectedStickerId === st.id && !this.customStickerImg ? " active" : "");
          btn.textContent = st.label;
          btn.addEventListener("click", () => {
            this.selectedStickerId = st.id;
            this.customStickerImg = null;
            strip.querySelectorAll(".garage-sticker-btn").forEach((el) =>
              el.classList.toggle("active", el === btn)
            );
          });
          strip.appendChild(btn);
        }
        opts.querySelector("#garage-sticker-size").addEventListener("input", (e) => {
          this.stickerSize = Number(e.target.value);
        });
        opts.querySelector("#garage-sticker-rot").addEventListener("input", (e) => {
          this.stickerRotation = Number(e.target.value);
        });
        opts.querySelector("#garage-sticker-file").addEventListener("change", (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              this.customStickerImg = img;
              this.selectedStickerId = "custom";
              strip.querySelectorAll(".garage-sticker-btn").forEach((el) =>
                el.classList.remove("active")
              );
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(file);
        });
      } else {
        hint.textContent = "Drag to rotate • Scroll to zoom • Pick color, brush, or sticker";
        opts.style.display = "none";
        opts.innerHTML = "";
      }
    }

    _initThree() {
      const THREE = this.engine.THREE;
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;

      this.renderer = new THREE.V({
        canvas: this.canvas,
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      this.renderer.setSize(w, h, false);
      this.renderer.setClearColor(0x13161c, 1);

      this.scene = new THREE.O();
      this.camera = new THREE.H(48, w / h, 0.1, 100);

      const amb = new THREE.a(0xffffff, 0.55);
      const hemi = new THREE.s(0xddeeff, 0x222630, 0.75);
      const key = new THREE.j(0xfff4e0, 1.0);
      key.position.set(5, 8, 6);
      const rim = new THREE.j(0x70b8ff, 0.55);
      rim.position.set(-6, 4, -5);
      this.scene.add(amb);
      this.scene.add(hemi);
      this.scene.add(key);
      this.scene.add(rim);

      // Garage showroom floor turntable
      const floorCanvas = document.createElement("canvas");
      floorCanvas.width = 512;
      floorCanvas.height = 512;
      const fctx = floorCanvas.getContext("2d");
      fctx.fillStyle = "#181c24";
      fctx.fillRect(0, 0, 512, 512);
      const grad = fctx.createRadialGradient(256, 256, 20, 256, 256, 250);
      grad.addColorStop(0, "rgba(255,255,255,0.16)");
      grad.addColorStop(0.55, "rgba(78,205,196,0.08)");
      grad.addColorStop(1, "rgba(19,22,28,0)");
      fctx.fillStyle = grad;
      fctx.fillRect(0, 0, 512, 512);
      fctx.strokeStyle = "rgba(255,255,255,0.18)";
      fctx.lineWidth = 3;
      fctx.beginPath();
      fctx.arc(256, 256, 185, 0, Math.PI * 2);
      fctx.stroke();
      fctx.strokeStyle = "rgba(255,255,255,0.07)";
      fctx.lineWidth = 1;
      for (let i = 0; i <= 512; i += 32) {
        fctx.beginPath();
        fctx.moveTo(i, 0);
        fctx.lineTo(i, 512);
        fctx.stroke();
        fctx.beginPath();
        fctx.moveTo(0, i);
        fctx.lineTo(512, i);
        fctx.stroke();
      }
      const floorTex = new THREE.S().load(floorCanvas.toDataURL("image/png"));
      const floor = new THREE.B(
        new THREE.I(16, 16),
        new THREE.C({ map: floorTex })
      );
      floor.rotation.x = -Math.PI / 2;
      this.scene.add(floor);

      this.vehicleHolder = new THREE.G();
      this.scene.add(this.vehicleHolder);

      this.bodyTex = new THREE.S().load(floorCanvas.toDataURL("image/png"));
      this.bodyTex.wrapS = THREE.N;
      this.bodyTex.wrapT = THREE.N;
    }

    _loadVehicleInGarage(vType) {
      if (!this.engine || !this.vehicleHolder) return;
      const THREE = this.engine.THREE;
      const Cl = this.engine.materials;
      const def =
        this.engine.vehicleDefs[vType] || this.engine.vehicleDefs.Roadster;

      while (this.vehicleHolder.children.length) {
        this.vehicleHolder.remove(
          this.vehicleHolder.children[this.vehicleHolder.children.length - 1]
        );
      }
      this.paintableMeshes = [];

      const work = this._ensureWorkCanvas(vType);
      this.bodyTex.image = work.comp;
      this.bodyTex.needsUpdate = true;

      const bodyMat = new THREE.F({
        color: 0xffffff,
        roughness: 0.42,
        map: this.bodyTex,
      });

      this.orbitDist = vType === "Coach" ? 8.2 : vType === "Bike" ? 4.2 : 5.2;

      const loader = new this.engine.OBJLoader();
      loader.load(def.bodyObj.default, (obj) => {
        if (!this.isOpen || this.currentVehicle !== vType) return;
        obj.traverse((child) => {
          if (child.isMesh) {
            const matKey = child.name.split("_")[1];
            if (matKey === "body" || matKey === "map") {
              child.material = bodyMat;
              this.paintableMeshes.push(child);
            } else if (matKey in Cl) {
              child.material = Cl[matKey];
            } else {
              child.material = Cl.default;
            }
          }
        });
        obj.rotation.y = -Math.PI / 2;
        obj.position.z = -def.wheels.length / 2;
        this.vehicleHolder.add(obj);
      });

      loader.load(def.wheelObj.default, (wObj) => {
        if (!this.isOpen || this.currentVehicle !== vType) return;
        wObj.traverse((child) => {
          if (child.isMesh) {
            const matKey = child.name.split("_")[1];
            child.material = matKey in Cl ? Cl[matKey] : Cl.wheel;
            child.position.z -= def.wheels.tyreWidth;
          }
        });
        const w = def.wheels;
        const zOff = -w.length / 2;
        const locs = def.bike
          ? [
              [0, w.radius, w.length + zOff, Math.PI / 2],
              [0, w.radius, zOff, -Math.PI / 2],
            ]
          : [
              [w.width / 2, w.radius, w.length + zOff, Math.PI / 2],
              [-w.width / 2, w.radius, w.length + zOff, -Math.PI / 2],
              [w.width / 2, w.radius, zOff, Math.PI / 2],
              [-w.width / 2, w.radius, zOff, -Math.PI / 2],
            ];
        for (const [x, y, z, ry] of locs) {
          const wm = wObj.clone();
          wm.position.set(x, y, z);
          wm.rotation.y = ry;
          this.vehicleHolder.add(wm);
        }
      });

      this._composeTexture(vType);
    }

    _getRay(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
      const target = [0, 0.85, 0];
      const cx = this.camera.position.x;
      const cy = this.camera.position.y;
      const cz = this.camera.position.z;

      let fx = target[0] - cx, fy = target[1] - cy, fz = target[2] - cz;
      const fl = Math.hypot(fx, fy, fz) || 1;
      fx /= fl; fy /= fl; fz /= fl;

      // right = normalize(cross(fwd, up(0,1,0)))
      let rx = -fz, ry = 0, rz = fx;
      const rl = Math.hypot(rx, ry, rz) || 1;
      rx /= rl; rz /= rl;

      // up = cross(right, fwd)
      const ux = ry * fz - rz * fy;
      const uy = rz * fx - rx * fz;
      const uz = rx * fy - ry * fx;

      const tanFov = Math.tan(((this.camera.fov || 48) * Math.PI) / 360);
      const aspect = rect.width / (rect.height || 1);

      const dx = fx + rx * (ndcX * tanFov * aspect) + ux * (ndcY * tanFov);
      const dy = fy + ry * (ndcX * tanFov * aspect) + uy * (ndcY * tanFov);
      const dz = fz + rz * (ndcX * tanFov * aspect) + uz * (ndcY * tanFov);
      const dl = Math.hypot(dx, dy, dz) || 1;

      return {
        origin: [cx, cy, cz],
        dir: [dx / dl, dy / dl, dz / dl],
      };
    }

    _paintAtUV(uv, prevUV) {
      const entry = this._ensureWorkCanvas(this.currentVehicle);
      const ctx = entry.paint.getContext("2d");
      const x1 = uv.u * TEX_SIZE;
      const y1 = (1 - uv.v) * TEX_SIZE;
      ctx.strokeStyle = this.brushColor;
      ctx.fillStyle = this.brushColor;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = this.brushSize;

      const drawStroke = (ox, oy) => {
        if (prevUV && Math.hypot(uv.u - prevUV.u, uv.v - prevUV.v) < 0.25) {
          const x0 = prevUV.u * TEX_SIZE + ox;
          const y0 = (1 - prevUV.v) * TEX_SIZE + oy;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1 + ox, y1 + oy);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(x1 + ox, y1 + oy, this.brushSize / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      for (const ox of [-TEX_SIZE, 0, TEX_SIZE]) {
        for (const oy of [-TEX_SIZE, 0, TEX_SIZE]) {
          if (
            x1 + ox >= -this.brushSize &&
            x1 + ox <= TEX_SIZE + this.brushSize &&
            y1 + oy >= -this.brushSize &&
            y1 + oy <= TEX_SIZE + this.brushSize
          ) {
            drawStroke(ox, oy);
          }
        }
      }
      this._composeTexture(this.currentVehicle);
    }

    _stampStickerAtUV(uv) {
      const entry = this._ensureWorkCanvas(this.currentVehicle);
      const ctx = entry.paint.getContext("2d");
      const cx = uv.u * TEX_SIZE;
      const cy = (1 - uv.v) * TEX_SIZE;
      const s = this.stickerSize;
      const rad = (this.stickerRotation * Math.PI) / 180;
      const st = PREDEFINED_STICKERS.find((x) => x.id === this.selectedStickerId);

      for (const ox of [-TEX_SIZE, 0, TEX_SIZE]) {
        for (const oy of [-TEX_SIZE, 0, TEX_SIZE]) {
          const px = cx + ox;
          const py = cy + oy;
          if (px < -s || px > TEX_SIZE + s || py < -s || py > TEX_SIZE + s) {
            continue;
          }
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rad);
          if (this.customStickerImg) {
            const aspect =
              this.customStickerImg.width /
              (this.customStickerImg.height || 1);
            const dw = aspect >= 1 ? s : s * aspect;
            const dh = aspect >= 1 ? s / aspect : s;
            ctx.drawImage(this.customStickerImg, -dw / 2, -dh / 2, dw, dh);
          } else if (st) {
            st.draw(ctx, s);
          }
          ctx.restore();
        }
      }
      this._composeTexture(this.currentVehicle);
    }

    _bindCanvasPointerEvents() {
      const onDown = (clientX, clientY) => {
        this.lastPointer = { x: clientX, y: clientY };
        this.lastUV = null;
        if (this.tool === "brush" || this.tool === "sticker") {
          const ray = this._getRay(clientX, clientY);
          const uv = raycastMeshUV(ray.origin, ray.dir, this.paintableMeshes);
          if (uv) {
            this.painting = true;
            if (this.tool === "brush") {
              this._paintAtUV(uv, null);
              this.lastUV = uv;
            } else {
              this._stampStickerAtUV(uv);
            }
            return;
          }
        }
        this.dragging = true;
      };

      const onMove = (clientX, clientY) => {
        if (this.painting && this.tool === "brush") {
          const ray = this._getRay(clientX, clientY);
          const uv = raycastMeshUV(ray.origin, ray.dir, this.paintableMeshes);
          if (uv) {
            this._paintAtUV(uv, this.lastUV);
            this.lastUV = uv;
          }
          return;
        }
        if (this.dragging) {
          const dx = clientX - this.lastPointer.x;
          const dy = clientY - this.lastPointer.y;
          this.lastPointer = { x: clientX, y: clientY };
          this.orbitYaw -= dx * 0.01;
          this.orbitPitch = Math.max(0.06, Math.min(1.25, this.orbitPitch + dy * 0.008));
        }
      };

      const onUp = () => {
        this.dragging = false;
        this.painting = false;
        this.lastUV = null;
      };

      this.canvas.addEventListener("mousedown", (e) => onDown(e.clientX, e.clientY));
      window.addEventListener("mousemove", (e) => {
        if (this.isOpen) onMove(e.clientX, e.clientY);
      });
      window.addEventListener("mouseup", () => {
        if (this.isOpen) onUp();
      });

      this.canvas.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length === 1) {
            e.preventDefault();
            onDown(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: false }
      );
      this.canvas.addEventListener(
        "touchmove",
        (e) => {
          if (e.touches.length === 1) {
            e.preventDefault();
            onMove(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: false }
      );
      this.canvas.addEventListener("touchend", () => onUp());

      this.canvas.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          this.orbitDist = Math.max(
            2.4,
            Math.min(13, this.orbitDist + Math.sign(e.deltaY) * 0.5)
          );
        },
        { passive: false }
      );
    }

    _resetCurrentVehicle() {
      const vType = this.currentVehicle;
      delete this.designs[vType];
      this.workColors[vType] = "#f8f8f8";
      const entry = this.workCanvases[vType];
      if (entry) {
        entry.paint.getContext("2d").clearRect(0, 0, TEX_SIZE, TEX_SIZE);
        this._redrawBase(vType);
        this._composeTexture(vType);
      }
      this._saveDesignsToStorage();
      this.applyToLocalVehicle();
    }

    _saveAndHome() {
      for (const vType of ["Roadster", "Bike", "Coach"]) {
        const entry = this.workCanvases[vType];
        if (!entry) continue;
        this._composeTexture(vType);
        let webp = null;
        let paintWebp = null;
        try {
          webp = entry.comp.toDataURL("image/webp", 0.72);
          if (!webp || !webp.startsWith("data:image/webp")) {
            webp = entry.comp.toDataURL("image/png");
          }
          paintWebp = entry.paint.toDataURL("image/webp", 0.75);
          if (!paintWebp || !paintWebp.startsWith("data:image/webp")) {
            paintWebp = entry.paint.toDataURL("image/png");
          }
        } catch (err) {
          console.warn("WebP export fallback:", err);
        }
        if (webp) {
          this.designs[vType] = {
            baseColor: this.workColors[vType] || "#f8f8f8",
            webp: webp,
            paintWebp: paintWebp,
            updatedAt: Date.now(),
          };
        }
      }
      this._saveDesignsToStorage();
      if (this.engine) {
        this.engine.vehicleConfig.set("type", this.currentVehicle);
        this.applyToLocalVehicle();
      }
      if (window.SRMultiplayer && window.SRMultiplayer.syncLocalDesigns) {
        window.SRMultiplayer.syncLocalDesigns();
      }
      this.close();
    }

    _startRenderLoop() {
      const loop = () => {
        if (!this.isOpen || !this.renderer || !this.scene || !this.camera) {
          return;
        }
        const cw = this.canvas.clientWidth || window.innerWidth;
        const ch = this.canvas.clientHeight || window.innerHeight;
        if (
          this.canvas.width !== Math.round(cw * Math.min(2, window.devicePixelRatio || 1)) ||
          this.canvas.height !== Math.round(ch * Math.min(2, window.devicePixelRatio || 1))
        ) {
          this.renderer.setSize(cw, ch, false);
          this.camera.aspect = cw / (ch || 1);
          this.camera.updateProjectionMatrix();
        }
        const cosP = Math.cos(this.orbitPitch);
        this.camera.position.set(
          Math.sin(this.orbitYaw) * cosP * this.orbitDist,
          0.85 + Math.sin(this.orbitPitch) * this.orbitDist,
          Math.cos(this.orbitYaw) * cosP * this.orbitDist
        );
        this.camera.lookAt(0, 0.85, 0);
        this.renderer.render(this.scene, this.camera);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  window.SRGarage = new GarageController();
})();
