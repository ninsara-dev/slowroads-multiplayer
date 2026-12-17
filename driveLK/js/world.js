(function (global) {
  "use strict";

  const { Noise2D, createRng, clamp, lerp, smoothstep, wrapAngle } = global.DLKMath;
  const T = global.DLKTextures;

  const NODE_STEP = 10;
  const ROAD_HALF_W = 4.5;
  const WATER_Y = 0;
  const CHUNK_SIZE = 120;
  const CHUNK_SEGS = 20;
  const CHUNK_RADIUS = 4;

  const BIOMES = {
    "highland-day": {
      id: "highland-day",
      label: "Highland Day",
      skyTop: "#3b8beb",
      skyBot: "#c7ecff",
      fogCol: 0xbfe4f7,
      fogDensity: 0.0021,
      ambCol: 0xcce4f5,
      ambInt: 0.62,
      hemiSky: 0x99d6ff,
      hemiGround: 0x456338,
      hemiInt: 0.55,
      sunCol: 0xfff5d8,
      sunInt: 1.05,
      sunPos: [140, 220, 120],
      waterCol: 0x26799c,
      grassCol: [0.32, 0.58, 0.25],
      highCol: [0.24, 0.45, 0.22],
      sandCol: [0.78, 0.72, 0.54],
      rockCol: [0.46, 0.46, 0.49],
      isNight: false,
      isRain: false,
      hasClouds: true,
    },
    "golden-sunrise": {
      id: "golden-sunrise",
      label: "Golden Sunrise",
      skyTop: "#7f6a93",
      skyBot: "#ffae75",
      fogCol: 0xf4b68c,
      fogDensity: 0.0024,
      ambCol: 0xffd0ad,
      ambInt: 0.55,
      hemiSky: 0xffb38a,
      hemiGround: 0x4b4230,
      hemiInt: 0.5,
      sunCol: 0xffc178,
      sunInt: 1.05,
      sunPos: [220, 75, 160],
      waterCol: 0x3b6c88,
      grassCol: [0.36, 0.55, 0.24],
      highCol: [0.28, 0.42, 0.22],
      sandCol: [0.8, 0.68, 0.48],
      rockCol: [0.5, 0.46, 0.47],
      isNight: false,
      isRain: false,
      hasClouds: true,
    },
    "coastal-sunset": {
      id: "coastal-sunset",
      label: "Coastal Sunset",
      skyTop: "#3c4b7e",
      skyBot: "#ff8c66",
      fogCol: 0xec9472,
      fogDensity: 0.0025,
      ambCol: 0xffb899,
      ambInt: 0.52,
      hemiSky: 0xff9472,
      hemiGround: 0x3a2e2b,
      hemiInt: 0.48,
      sunCol: 0xff9452,
      sunInt: 1.0,
      sunPos: [-210, 62, 180],
      waterCol: 0x355c7d,
      grassCol: [0.33, 0.5, 0.23],
      highCol: [0.25, 0.38, 0.2],
      sandCol: [0.76, 0.64, 0.45],
      rockCol: [0.47, 0.43, 0.46],
      isNight: false,
      isRain: false,
      hasClouds: true,
    },
    "monsoon-rain": {
      id: "monsoon-rain",
      label: "Monsoon Rain",
      skyTop: "#495a66",
      skyBot: "#8ea0aa",
      fogCol: 0x8597a1,
      fogDensity: 0.0036,
      ambCol: 0xaabcc6,
      ambInt: 0.68,
      hemiSky: 0x99aeb8,
      hemiGround: 0x2c402c,
      hemiInt: 0.55,
      sunCol: 0xcbd9e0,
      sunInt: 0.52,
      sunPos: [80, 180, 90],
      waterCol: 0x2a5468,
      grassCol: [0.22, 0.46, 0.22],
      highCol: [0.18, 0.36, 0.19],
      sandCol: [0.58, 0.55, 0.44],
      rockCol: [0.36, 0.38, 0.4],
      isNight: false,
      isRain: true,
      hasClouds: true,
    },
    "starlight-night": {
      id: "starlight-night",
      label: "Starlight Night",
      skyTop: "#080d1a",
      skyBot: "#15233d",
      fogCol: 0x111c30,
      fogDensity: 0.0029,
      ambCol: 0x3f5880,
      ambInt: 0.46,
      hemiSky: 0x344c75,
      hemiGround: 0x101a16,
      hemiInt: 0.36,
      sunCol: 0xaac4f0,
      sunInt: 0.42,
      sunPos: [-120, 190, -140],
      waterCol: 0x12263a,
      grassCol: [0.16, 0.3, 0.16],
      highCol: [0.12, 0.24, 0.14],
      sandCol: [0.42, 0.4, 0.34],
      rockCol: [0.28, 0.3, 0.34],
      isNight: true,
      isRain: false,
      hasClouds: false,
    },
  };

  function distPointToSegSq(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 1e-6) {
      const ex = px - ax;
      const ez = pz - az;
      return { distSq: ex * ex + ez * ez, t: 0 };
    }
    let t = ((px - ax) * dx + (pz - az) * dz) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const ex = px - cx;
    const ez = pz - cz;
    return { distSq: ex * ex + ez * ez, t };
  }

  class WorldGenerator {
    constructor(scene, camera) {
      this.scene = scene;
      this.camera = camera;
      this.seed = "kandy77";
      this.biomeKey = "highland-day";

      this.terrainNoise = null;
      this.detailNoise = null;
      this.roadCurveNoise = null;

      this.nodes = []; // active continuous road nodes
      this.nodeByIndex = new Map();
      this.spatialBuckets = new Map(); // "gx,gz" -> array of node indices
      this.headIndex = 0;
      this.tailIndex = -1;
      this.vehicleNodeIndex = 0;

      this.chunks = new Map(); // "cx,cz" -> chunk group & data
      this.roadSegments = new Map(); // nodeIndex -> group
      this.lastChunkX = 999999;
      this.lastChunkZ = 999999;

      // Shared materials & textures
      this.roadTex = T.createAsphaltTexture();
      this.terrainTex = T.createTerrainTexture();
      this.waterTex = T.createWaterTexture();

      this.roadMat = new THREE.MeshStandardMaterial({
        map: this.roadTex,
        roughness: 0.85,
        metalness: 0.04,
      });
      this.shoulderMat = new THREE.MeshStandardMaterial({
        color: 0x76746b,
        roughness: 0.95,
      });
      this.railMat = new THREE.MeshStandardMaterial({
        color: 0xdce2e6,
        roughness: 0.5,
        metalness: 0.3,
      });
      this.postMat = new THREE.MeshStandardMaterial({
        color: 0x555c63,
        roughness: 0.7,
      });
      this.terrainMat = new THREE.MeshStandardMaterial({
        map: this.terrainTex,
        vertexColors: true,
        roughness: 0.94,
        metalness: 0.02,
        flatShading: true,
      });

      this.waterMat = new THREE.MeshStandardMaterial({
        color: 0x26799c,
        map: this.waterTex,
        roughness: 0.28,
        metalness: 0.18,
      });

      // Tree geometries & materials (original low-poly templates)
      this._initPropPrototypes();

      // Root containers
      this.worldGroup = new THREE.Group();
      this.roadGroup = new THREE.Group();
      this.chunkGroup = new THREE.Group();
      this.worldGroup.add(this.roadGroup);
      this.worldGroup.add(this.chunkGroup);
      this.scene.add(this.worldGroup);

      // Infinite water plane & sky dome
      const waterGeo = new THREE.PlaneGeometry(3200, 3200);
      waterGeo.rotateX(-Math.PI / 2);
      this.waterMesh = new THREE.Mesh(waterGeo, this.waterMat);
      this.waterMesh.position.y = WATER_Y;
      this.waterMesh.receiveShadow = true;
      this.worldGroup.add(this.waterMesh);

      this.skyGeo = new THREE.SphereGeometry(1800, 24, 14);
      this.skyMat = new THREE.MeshBasicMaterial({
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      });
      this.skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
      this.worldGroup.add(this.skyMesh);

      // Lights
      this.ambLight = new THREE.AmbientLight(0xffffff, 0.6);
      this.hemiLight = new THREE.HemisphereLight(0x99d6ff, 0x456338, 0.55);
      this.sunLight = new THREE.DirectionalLight(0xfff5d8, 1.0);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 1;
      this.sunLight.shadow.camera.far = 260;
      const d = 55;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.scene.add(this.ambLight);
      this.scene.add(this.hemiLight);
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      // Rain particles for Monsoon mode
      this._initRainSystem();

      this.applyBiome(this.biomeKey);
    }

    _initPropPrototypes() {
      this.trunkMat = new THREE.MeshStandardMaterial({
        color: 0x6f513b,
        roughness: 0.92,
        flatShading: true,
      });
      this.palmLeafMat = new THREE.MeshStandardMaterial({
        color: 0x4b933b,
        roughness: 0.85,
        side: THREE.DoubleSide,
        flatShading: true,
      });
      this.pineLeafMat = new THREE.MeshStandardMaterial({
        color: 0x2d683b,
        roughness: 0.88,
        flatShading: true,
      });
      this.canopyLeafMat = new THREE.MeshStandardMaterial({
        color: 0x468834,
        roughness: 0.88,
        flatShading: true,
      });
      this.rockMat = new THREE.MeshStandardMaterial({
        color: 0x7b7d82,
        roughness: 0.92,
        flatShading: true,
      });

      // Helper to merge simple non-indexed BufferGeometries
      this.palmTrunkGeo = this._buildPalmTrunkGeo();
      this.palmCrownGeo = this._buildPalmCrownGeo();
      this.pineTrunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 2.6, 5);
      this.pineTrunkGeo.translate(0, 1.3, 0);
      this.pineCrownGeo = this._buildPineCrownGeo();
      this.canopyTrunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 3.0, 5);
      this.canopyTrunkGeo.translate(0, 1.5, 0);
      this.canopyCrownGeo = this._buildCanopyCrownGeo();
      this.boulderGeo = new THREE.DodecahedronGeometry(1.1, 0);
      this.boulderGeo.scale(1.2, 0.72, 1.0);
    }

    _mergeGeos(geos) {
      let totalVerts = 0;
      const nonIndexed = geos.map((g) => {
        const ng = g.index ? g.toNonIndexed() : g;
        totalVerts += ng.attributes.position.count;
        return ng;
      });
      const pos = new Float32Array(totalVerts * 3);
      const norm = new Float32Array(totalVerts * 3);
      let offset = 0;
      for (const g of nonIndexed) {
        g.computeVertexNormals();
        const p = g.attributes.position.array;
        const n = g.attributes.normal.array;
        pos.set(p, offset * 3);
        norm.set(n, offset * 3);
        offset += g.attributes.position.count;
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      out.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
      return out;
    }

    _buildPalmTrunkGeo() {
      const segs = [];
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < 4; i++) {
        const g = new THREE.CylinderGeometry(0.22 - i * 0.03, 0.27 - i * 0.03, 1.9, 5);
        g.rotateZ(-0.08 * (i + 1));
        cx += 0.14 * i;
        cy += 1.75;
        g.translate(cx, cy - 0.9, 0);
        segs.push(g);
      }
      return this._mergeGeos(segs);
    }

    _buildPalmCrownGeo() {
      const fronds = [];
      const topX = 0.84;
      const topY = 6.95;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const f = new THREE.ConeGeometry(0.55, 2.7, 3);
        f.scale(1.0, 1.0, 0.24);
        f.translate(0, 1.35, 0);
        f.rotateX(Math.PI * 0.62);
        f.rotateY(ang);
        f.translate(topX, topY, 0);
        fronds.push(f);
      }
      return this._mergeGeos(fronds);
    }

    _buildPineCrownGeo() {
      const cones = [];
      const layers = [
        { r: 1.75, h: 2.8, y: 3.1 },
        { r: 1.38, h: 2.5, y: 4.5 },
        { r: 0.95, h: 2.2, y: 5.8 },
      ];
      for (const l of layers) {
        const c = new THREE.ConeGeometry(l.r, l.h, 6);
        c.translate(0, l.y, 0);
        cones.push(c);
      }
      return this._mergeGeos(cones);
    }

    _buildCanopyCrownGeo() {
      const blobs = [
        { r: 1.9, x: 0, y: 3.8, z: 0 },
        { r: 1.4, x: 1.1, y: 3.3, z: 0.6 },
        { r: 1.35, x: -1.0, y: 3.4, z: -0.5 },
      ];
      const geos = blobs.map((b) => {
        const g = new THREE.IcosahedronGeometry(b.r, 0);
        g.scale(1.0, 0.78, 1.0);
        g.translate(b.x, b.y, b.z);
        return g;
      });
      return this._mergeGeos(geos);
    }

    _initRainSystem() {
      const count = 900;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 90;
        pos[i * 3 + 1] = Math.random() * 45;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xd0e4ef,
        size: 0.28,
        transparent: true,
        opacity: 0.55,
      });
      this.rainPoints = new THREE.Points(geo, mat);
      this.rainPoints.visible = false;
      this.scene.add(this.rainPoints);
    }

    applyBiome(biomeKey) {
      const b = BIOMES[biomeKey] || BIOMES["highland-day"];
      this.biomeKey = b.id;
      this.biome = b;

      this.scene.fog = new THREE.FogExp2(b.fogCol, b.fogDensity);
      this.scene.background = new THREE.Color(b.fogCol);

      this.ambLight.color.setHex(b.ambCol);
      this.ambLight.intensity = b.ambInt;
      this.hemiLight.color.setHex(b.hemiSky);
      this.hemiLight.groundColor.setHex(b.hemiGround);
      this.hemiLight.intensity = b.hemiInt;
      this.sunLight.color.setHex(b.sunCol);
      this.sunLight.intensity = b.sunInt;

      this.waterMat.color.setHex(b.waterCol);
      this.roadMat.roughness = b.isRain ? 0.35 : 0.85;
      this.roadMat.metalness = b.isRain ? 0.25 : 0.04;

      if (this.skyMat.map) this.skyMat.map.dispose();
      this.skyMat.map = T.createSkyTexture(b.skyTop, b.skyBot, b.hasClouds);
      this.skyMat.needsUpdate = true;

      this.rainPoints.visible = !!b.isRain;

      // Retint tree materials subtly for biome mood
      if (b.isNight) {
        this.palmLeafMat.color.setHex(0x284e24);
        this.pineLeafMat.color.setHex(0x1b3f26);
        this.canopyLeafMat.color.setHex(0x264b22);
      } else if (b.isRain) {
        this.palmLeafMat.color.setHex(0x3b7b35);
        this.pineLeafMat.color.setHex(0x235533);
        this.canopyLeafMat.color.setHex(0x366f2f);
      } else {
        this.palmLeafMat.color.setHex(0x4b933b);
        this.pineLeafMat.color.setHex(0x2d683b);
        this.canopyLeafMat.color.setHex(0x468834);
      }

      // Refresh chunk vertex colors for the new biome
      for (const chunk of this.chunks.values()) {
        this._recolorChunk(chunk);
      }
    }

    initSeed(seedStr) {
      this.seed = String(seedStr || "kandy77").trim() || "kandy77";
      this.terrainNoise = new Noise2D(this.seed + "-terrain");
      this.detailNoise = new Noise2D(this.seed + "-detail");
      this.roadCurveNoise = new Noise2D(this.seed + "-curve");

      this._clearWorld();

      this.nodes = [];
      this.nodeByIndex.clear();
      this.spatialBuckets.clear();
      this.headIndex = 0;
      this.tailIndex = -1;
      this.vehicleNodeIndex = 0;
      this.lastChunkX = 999999;
      this.lastChunkZ = 999999;

      // Find a pleasant starting elevation above water
      const startPos = this._findStartOrigin();
      this._ensureNodesThrough(110, startPos.x, startPos.z, startPos.angle);
      this.updateChunks(startPos.x, startPos.z);
    }

    _clearWorld() {
      for (const seg of this.roadSegments.values()) {
        this.roadGroup.remove(seg);
        seg.traverse((c) => {
          if (c.geometry) c.geometry.dispose();
        });
      }
      this.roadSegments.clear();

      for (const chunk of this.chunks.values()) {
        this.chunkGroup.remove(chunk.group);
        chunk.group.traverse((c) => {
          if (c.geometry) c.geometry.dispose();
        });
      }
      this.chunks.clear();
    }

    _findStartOrigin() {
      const rng = createRng(this.seed + "-origin");
      let ox = 0;
      let oz = 0;
      for (let k = 0; k < 25; k++) {
        const h = this.getMacroHeight(ox, oz);
        if (h > 4 && h < 42) break;
        ox += (rng() - 0.5) * 320;
        oz += (rng() - 0.5) * 320;
      }
      return { x: ox, z: oz, angle: rng() * Math.PI * 2 };
    }

    getMacroHeight(x, z) {
      const hills = this.terrainNoise.fbm(x * 0.0018, z * 0.0018, 4) * 58;
      const ridge = this.terrainNoise.ridged(x * 0.0009 + 11.4, z * 0.0009 - 7.2, 3) * 44;
      const roll = this.detailNoise.fbm(x * 0.007, z * 0.007, 2) * 8;
      return hills + ridge * 0.65 + roll - 12;
    }

    _bucketKey(x, z) {
      return Math.floor(x / 40) + "," + Math.floor(z / 40);
    }

    _addNode(node) {
      this.nodes.push(node);
      this.nodeByIndex.set(node.i, node);
      const bk = this._bucketKey(node.x, node.z);
      if (!this.spatialBuckets.has(bk)) this.spatialBuckets.set(bk, []);
      this.spatialBuckets.get(bk).push(node.i);
    }

    _ensureNodesThrough(targetIndex, initX = 0, initZ = 0, initAngle = 0) {
      if (this.nodes.length === 0) {
        const startY = Math.max(WATER_Y + 2.4, this.getMacroHeight(initX, initZ));
        this._addNode({
          i: 0,
          x: initX,
          y: startY,
          z: initZ,
          angle: initAngle,
          da: 0,
        });
        this.headIndex = 0;
        this.tailIndex = 0;
      }

      while (this.tailIndex < targetIndex) {
        const prev = this.nodes[this.nodes.length - 1];
        const nextIdx = prev.i + 1;

        // Smooth winding curvature + gentle scenic sweeps
        const curveRaw =
          this.roadCurveNoise.fbm(nextIdx * 0.032, 0.5, 3) * 0.105 +
          Math.sin(nextIdx * 0.045) * 0.025;
        const da = clamp(curveRaw, -0.105, 0.105);
        const angle = wrapAngle(prev.angle + da);

        const nx = prev.x + Math.sin(angle) * NODE_STEP;
        const nz = prev.z + Math.cos(angle) * NODE_STEP;

        const targetTerrainY = Math.max(WATER_Y + 2.2, this.getMacroHeight(nx, nz));
        const dy = clamp(targetTerrainY - prev.y, -1.15, 1.15);
        const ny = Math.max(WATER_Y + 2.1, prev.y + dy);

        const node = {
          i: nextIdx,
          x: nx,
          y: ny,
          z: nz,
          angle,
          da,
        };
        this._addNode(node);
        this._buildRoadSegment(prev, node);
        this.tailIndex = nextIdx;
      }

      // Retire old nodes well behind player to keep memory bounded forever
      while (this.nodes.length > 165 && this.headIndex < this.vehicleNodeIndex - 40) {
        const old = this.nodes.shift();
        this.nodeByIndex.delete(old.i);
        const bk = this._bucketKey(old.x, old.z);
        const list = this.spatialBuckets.get(bk);
        if (list) {
          const pos = list.indexOf(old.i);
          if (pos >= 0) list.splice(pos, 1);
          if (list.length === 0) this.spatialBuckets.delete(bk);
        }
        const seg = this.roadSegments.get(old.i);
        if (seg) {
          this.roadGroup.remove(seg);
          seg.traverse((c) => {
            if (c.geometry) c.geometry.dispose();
          });
          this.roadSegments.delete(old.i);
        }
        this.headIndex = this.nodes[0].i;
      }
    }

    _buildRoadSegment(n0, n1) {
      const segGroup = new THREE.Group();

      const rx0 = Math.cos(n0.angle);
      const rz0 = -Math.sin(n0.angle);
      const rx1 = Math.cos(n1.angle);
      const rz1 = -Math.sin(n1.angle);

      const hw = ROAD_HALF_W;
      const sw = hw + 1.1;

      // Asphalt surface quad
      const roadPos = new Float32Array([
        n0.x - rx0 * hw, n0.y + 0.03, n0.z - rz0 * hw,
        n0.x + rx0 * hw, n0.y + 0.03, n0.z + rz0 * hw,
        n1.x - rx1 * hw, n1.y + 0.03, n1.z - rz1 * hw,
        n1.x + rx1 * hw, n1.y + 0.03, n1.z + rz1 * hw,
      ]);
      const roadUv = new Float32Array([
        0, 0,
        1, 0,
        0, 1,
        1, 1,
      ]);
      const roadGeo = new THREE.BufferGeometry();
      roadGeo.setAttribute("position", new THREE.BufferAttribute(roadPos, 3));
      roadGeo.setAttribute("uv", new THREE.BufferAttribute(roadUv, 2));
      roadGeo.setIndex([0, 2, 1, 1, 2, 3]);
      roadGeo.computeVertexNormals();
      const roadMesh = new THREE.Mesh(roadGeo, this.roadMat);
      roadMesh.receiveShadow = true;
      segGroup.add(roadMesh);

      // Gravel shoulders & embankment skirts (prevents floating edges over valleys)
      const shPos = new Float32Array([
        // Left shoulder
        n0.x - rx0 * sw, n0.y - 0.14, n0.z - rz0 * sw,
        n0.x - rx0 * hw, n0.y + 0.01, n0.z - rz0 * hw,
        n1.x - rx1 * sw, n1.y - 0.14, n1.z - rz1 * sw,
        n1.x - rx1 * hw, n1.y + 0.01, n1.z - rz1 * hw,
        // Right shoulder
        n0.x + rx0 * hw, n0.y + 0.01, n0.z + rz0 * hw,
        n0.x + rx0 * sw, n0.y - 0.14, n0.z + rz0 * sw,
        n1.x + rx1 * hw, n1.y + 0.01, n1.z + rz1 * hw,
        n1.x + rx1 * sw, n1.y - 0.14, n1.z + rz1 * sw,
        // Deep embankment drops
        n0.x - rx0 * (sw + 1.8), n0.y - 2.6, n0.z - rz0 * (sw + 1.8),
        n0.x - rx0 * sw, n0.y - 0.14, n0.z - rz0 * sw,
        n1.x - rx1 * (sw + 1.8), n1.y - 2.6, n1.z - rz1 * (sw + 1.8),
        n1.x - rx1 * sw, n1.y - 0.14, n1.z - rz1 * sw,

        n0.x + rx0 * sw, n0.y - 0.14, n0.z + rz0 * sw,
        n0.x + rx0 * (sw + 1.8), n0.y - 2.6, n0.z + rz0 * (sw + 1.8),
        n1.x + rx1 * sw, n1.y - 0.14, n1.z + rz1 * sw,
        n1.x + rx1 * (sw + 1.8), n1.y - 2.6, n1.z + rz1 * (sw + 1.8),
      ]);
      const shGeo = new THREE.BufferGeometry();
      shGeo.setAttribute("position", new THREE.BufferAttribute(shPos, 3));
      shGeo.setIndex([
        0, 2, 1, 1, 2, 3,
        4, 6, 5, 5, 6, 7,
        8, 10, 9, 9, 10, 11,
        12, 14, 13, 13, 14, 15,
      ]);
      shGeo.computeVertexNormals();
      const shMesh = new THREE.Mesh(shGeo, this.shoulderMat);
      shMesh.receiveShadow = true;
      segGroup.add(shMesh);

      // Guardrails on curves or elevated causeways
      const macroH = this.getMacroHeight(n1.x, n1.z);
      const needsRail = Math.abs(n1.da) > 0.045 || n1.y - macroH > 2.2 || n1.y < WATER_Y + 4.0;
      if (needsRail) {
        const rw = hw + 0.55;
        const railGeo = new THREE.BoxGeometry(0.14, 0.22, NODE_STEP + 0.2);
        const mx = (n0.x + n1.x) * 0.5;
        const my = (n0.y + n1.y) * 0.5 + 0.62;
        const mz = (n0.z + n1.z) * 0.5;
        const segAng = Math.atan2(n1.x - n0.x, n1.z - n0.z);
        const rRx = Math.cos(segAng);
        const rRz = -Math.sin(segAng);

        for (const side of [-1, 1]) {
          const rail = new THREE.Mesh(railGeo, this.railMat);
          rail.position.set(mx + rRx * rw * side, my, mz + rRz * rw * side);
          rail.rotation.y = segAng;
          segGroup.add(rail);

          const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.12), this.postMat);
          post.position.set(n0.x + rx0 * rw * side, n0.y + 0.32, n0.z + rz0 * rw * side);
          segGroup.add(post);
        }
      }

      this.roadGroup.add(segGroup);
      this.roadSegments.set(n0.i, segGroup);
    }

    queryNearestRoad(x, z) {
      const gx = Math.floor(x / 40);
      const gz = Math.floor(z / 40);
      let bestDistSq = Infinity;
      let bestHeight = 0;
      let bestNode = null;

      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const list = this.spatialBuckets.get((gx + ox) + "," + (gz + oz));
          if (!list) continue;
          for (let k = 0; k < list.length; k++) {
            const idx = list[k];
            const n0 = this.nodeByIndex.get(idx);
            const n1 = this.nodeByIndex.get(idx + 1);
            if (!n0 || !n1) continue;
            const res = distPointToSegSq(x, z, n0.x, n0.z, n1.x, n1.z);
            if (res.distSq < bestDistSq) {
              bestDistSq = res.distSq;
              bestHeight = lerp(n0.y, n1.y, res.t);
              bestNode = res.t < 0.5 ? n0 : n1;
            }
          }
        }
      }
      return {
        dist: Math.sqrt(bestDistSq),
        roadY: bestHeight,
        node: bestNode,
      };
    }

    sampleGround(x, z) {
      const near = this.queryNearestRoad(x, z);
      const macroY = this.getMacroHeight(x, z);
      if (near.dist <= ROAD_HALF_W + 0.35) {
        return { y: near.roadY + 0.03, onRoad: true, dist: near.dist, node: near.node };
      }
      const blend = smoothstep(ROAD_HALF_W + 0.4, ROAD_HALF_W + 16.0, near.dist);
      const groundY = lerp(near.roadY - 0.14, macroY, blend);
      return {
        y: Math.max(groundY, -6),
        onRoad: false,
        dist: near.dist,
        node: near.node,
      };
    }

    updateChunks(playerX, playerZ) {
      const cx = Math.floor(playerX / CHUNK_SIZE);
      const cz = Math.floor(playerZ / CHUNK_SIZE);

      // Update road horizon from closest node
      const nearest = this.queryNearestRoad(playerX, playerZ);
      if (nearest.node) {
        this.vehicleNodeIndex = nearest.node.i;
      }
      this._ensureNodesThrough(this.vehicleNodeIndex + 105);

      if (cx === this.lastChunkX && cz === this.lastChunkZ) return;
      this.lastChunkX = cx;
      this.lastChunkZ = cz;

      const wanted = new Set();
      for (let dx = -CHUNK_RADIUS; dx <= CHUNK_RADIUS; dx++) {
        for (let dz = -CHUNK_RADIUS; dz <= CHUNK_RADIUS; dz++) {
          const key = (cx + dx) + "," + (cz + dz);
          wanted.add(key);
          if (!this.chunks.has(key)) {
            this.chunks.set(key, this._buildChunk(cx + dx, cz + dz));
          }
        }
      }

      for (const [key, chunk] of this.chunks.entries()) {
        if (!wanted.has(key)) {
          this.chunkGroup.remove(chunk.group);
          chunk.group.traverse((c) => {
            if (c.geometry) c.geometry.dispose();
          });
          this.chunks.delete(key);
        }
      }
    }

    _buildChunk(cx, cz) {
      const group = new THREE.Group();
      const baseX = cx * CHUNK_SIZE;
      const baseZ = cz * CHUNK_SIZE;
      const vertsPerSide = CHUNK_SEGS + 1;
      const vertCount = vertsPerSide * vertsPerSide;
      const pos = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const cols = new Float32Array(vertCount * 3);

      const step = CHUNK_SIZE / CHUNK_SEGS;
      for (let gz = 0; gz < vertsPerSide; gz++) {
        for (let gx = 0; gx < vertsPerSide; gx++) {
          const idx = gz * vertsPerSide + gx;
          const wx = baseX + gx * step;
          const wz = baseZ + gz * step;

          const near = this.queryNearestRoad(wx, wz);
          const macroY = this.getMacroHeight(wx, wz);
          let wy = macroY;
          if (near.dist < ROAD_HALF_W + 17.0) {
            const blend = smoothstep(ROAD_HALF_W + 0.5, ROAD_HALF_W + 17.0, near.dist);
            wy = lerp(near.roadY - 0.45, macroY, blend);
          }

          pos[idx * 3] = wx;
          pos[idx * 3 + 1] = wy;
          pos[idx * 3 + 2] = wz;
          uvs[idx * 2] = gx / CHUNK_SEGS;
          uvs[idx * 2 + 1] = gz / CHUNK_SEGS;
        }
      }

      const indices = [];
      for (let gz = 0; gz < CHUNK_SEGS; gz++) {
        for (let gx = 0; gx < CHUNK_SEGS; gx++) {
          const a = gz * vertsPerSide + gx;
          const b = a + 1;
          const c = a + vertsPerSide;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
      geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, this.terrainMat);
      mesh.receiveShadow = true;
      group.add(mesh);

      const chunkData = { cx, cz, group, geo, mesh };
      this._recolorChunk(chunkData);
      this._populateChunkProps(chunkData);
      this.chunkGroup.add(group);
      return chunkData;
    }

    _recolorChunk(chunk) {
      const pos = chunk.geo.attributes.position.array;
      const norm = chunk.geo.attributes.normal.array;
      const cols = chunk.geo.attributes.color.array;
      const b = this.biome || BIOMES["highland-day"];
      const count = pos.length / 3;

      for (let i = 0; i < count; i++) {
        const y = pos[i * 3 + 1];
        const ny = norm[i * 3 + 1];
        let c = b.grassCol;
        if (y < WATER_Y + 2.2) {
          c = b.sandCol;
        } else if (ny < 0.78) {
          c = b.rockCol;
        } else if (y > 28) {
          const t = clamp((y - 28) / 28, 0, 1);
          cols[i * 3] = lerp(b.grassCol[0], b.highCol[0], t);
          cols[i * 3 + 1] = lerp(b.grassCol[1], b.highCol[1], t);
          cols[i * 3 + 2] = lerp(b.grassCol[2], b.highCol[2], t);
          continue;
        }
        cols[i * 3] = c[0];
        cols[i * 3 + 1] = c[1];
        cols[i * 3 + 2] = c[2];
      }
      chunk.geo.attributes.color.needsUpdate = true;
    }

    _populateChunkProps(chunk) {
      const rng = createRng(this.seed + "-props-" + chunk.cx + "," + chunk.cz);
      const baseX = chunk.cx * CHUNK_SIZE;
      const baseZ = chunk.cz * CHUNK_SIZE;

      const palms = [];
      const pines = [];
      const canopies = [];
      const boulders = [];

      for (let attempt = 0; attempt < 34; attempt++) {
        const wx = baseX + rng() * CHUNK_SIZE;
        const wz = baseZ + rng() * CHUNK_SIZE;
        const near = this.queryNearestRoad(wx, wz);
        if (near.dist < ROAD_HALF_W + 6.5) continue;

        const wy = this.getMacroHeight(wx, wz);
        if (wy < WATER_Y + 1.0) continue;

        const slope =
          Math.abs(this.getMacroHeight(wx + 2, wz) - wy) +
          Math.abs(this.getMacroHeight(wx, wz + 2) - wy);
        if (slope > 2.2) {
          if (rng() < 0.25) {
            boulders.push({ x: wx, y: wy - 0.2, z: wz, s: 0.7 + rng() * 1.4, ry: rng() * Math.PI * 2 });
          }
          continue;
        }

        const scale = 0.8 + rng() * 0.55;
        const ry = rng() * Math.PI * 2;
        if (wy < 10.5 && rng() < 0.65) {
          palms.push({ x: wx, y: wy - 0.1, z: wz, s: scale, ry });
        } else if (wy > 20 && rng() < 0.72) {
          pines.push({ x: wx, y: wy - 0.1, z: wz, s: scale, ry });
        } else {
          canopies.push({ x: wx, y: wy - 0.1, z: wz, s: scale, ry });
        }
      }

      const dummy = new THREE.Object3D();
      const addInstanced = (list, trunkGeo, trunkMat, crownGeo, crownMat) => {
        if (list.length === 0) return;
        const tInst = new THREE.InstancedMesh(trunkGeo, trunkMat, list.length);
        const cInst = crownGeo
          ? new THREE.InstancedMesh(crownGeo, crownMat, list.length)
          : null;
        tInst.castShadow = true;
        if (cInst) cInst.castShadow = true;

        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.ry, 0);
          dummy.scale.setScalar(p.s);
          dummy.updateMatrix();
          tInst.setMatrixAt(i, dummy.matrix);
          if (cInst) cInst.setMatrixAt(i, dummy.matrix);
        }
        tInst.instanceMatrix.needsUpdate = true;
        if (cInst) cInst.instanceMatrix.needsUpdate = true;
        chunk.group.add(tInst);
        if (cInst) chunk.group.add(cInst);
      };

      addInstanced(palms, this.palmTrunkGeo, this.trunkMat, this.palmCrownGeo, this.palmLeafMat);
      addInstanced(pines, this.pineTrunkGeo, this.trunkMat, this.pineCrownGeo, this.pineLeafMat);
      addInstanced(canopies, this.canopyTrunkGeo, this.trunkMat, this.canopyCrownGeo, this.canopyLeafMat);
      addInstanced(boulders, this.boulderGeo, this.rockMat, null, null);
    }

    getStartNode() {
      return this.nodes[0] || { i: 0, x: 0, y: 5, z: 0, angle: 0 };
    }

    getNode(idx) {
      return this.nodeByIndex.get(idx) || this.nodes[0];
    }

    update(dt, playerPos) {
      this.waterMesh.position.x = playerPos.x;
      this.waterMesh.position.z = playerPos.z;
      this.waterTex.offset.x = (this.waterTex.offset.x + dt * 0.03) % 1;
      this.waterTex.offset.y = (this.waterTex.offset.y + dt * 0.02) % 1;

      this.skyMesh.position.copy(playerPos);

      const b = this.biome || BIOMES["highland-day"];
      this.sunLight.position.set(
        playerPos.x + b.sunPos[0] * 0.4,
        playerPos.y + b.sunPos[1] * 0.4,
        playerPos.z + b.sunPos[2] * 0.4
      );
      this.sunLight.target.position.copy(playerPos);

      if (this.rainPoints.visible) {
        this.rainPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
        const arr = this.rainPoints.geometry.attributes.position.array;
        for (let i = 1; i < arr.length; i += 3) {
          arr[i] -= dt * 38;
          if (arr[i] < -2) arr[i] += 45;
        }
        this.rainPoints.geometry.attributes.position.needsUpdate = true;
      }

      this.updateChunks(playerPos.x, playerPos.z);
    }
  }

  global.DLKWorld = {
    BIOMES,
    WorldGenerator,
    NODE_STEP,
    ROAD_HALF_W,
  };
})(typeof window !== "undefined" ? window : globalThis);
