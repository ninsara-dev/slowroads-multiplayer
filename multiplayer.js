/**
 * Slow Roads Multiplayer — Clean Edition (v1.0.1-MP)
 * - 60Hz 32-byte Binary WebRTC (LAN) + Compressed Base36 Delta Sync (Online)
 * - 20cm–100cm micro-warp smoothing for Online & long-distance LAN
 * - Locked Vehicle, 30s Off-Road Auto-R, Nitrous Flash & Live Distance Bars
 */
(function () {
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDsaeibCTZkZtyasQ6qXl7tr6xxLQ2zSaA",
    authDomain: "slow-23580.firebaseapp.com",
    databaseURL: "https://slow-23580-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "slow-23580"
  };

  if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
  const db = firebase.database();

  const OFFROAD_LIMIT_SEC = 30;
  const MAX_PLAYERS = 4;

  const VEHICLE_ASSETS = {
    roadster: "./static/media/roadster-07.0d45cf64.obj",
    bus: "./static/media/bus-02.07c5f9f2.obj",
    moto: "./static/media/mono_2.a6225cf4.obj"
  };

  if (localStorage.getItem("sr_mp_active_room")) {
    localStorage.setItem("config-render-scale", "1");
    localStorage.setItem("config-antialias", "false");
    localStorage.setItem("config-view-lod-index", "1");
    localStorage.setItem("config-detail-lod-index", "0");
  }

  const MP = {
    active: false,
    vehicleLocked: false,
    mode: "lan",
    isHost: false,
    roomCode: null,
    playerId: "p_" + Math.random().toString(36).substring(2, 8),
    playerName: localStorage.getItem("sr_mp_name") || "Driver_" + Math.floor(100 + Math.random() * 900),
    localVehicle: "roadster",
    ping: 0,
    roomData: null,
    localPlayer: {
      x: 0, y: 0, z: 0,
      qx: 0, qy: 0, qz: 0, qw: 1,
      nodeIndex: 0,
      offRoad: false
    },
    remotePlayers: {},
    remoteMeta: {},
    peers: {},
    sceneRef: null,
    cameraRef: null,
    vehicleRef: null,
    sceneConfig: null,
    ticker: null,
    objLoader: null,
    THREE: null
  };

  window.SR_MP = MP;

  const txBinary = new Float32Array(8);

  function encodeOnline(lp) {
    const e = (n) => Math.round(n).toString(36);
    return [
      e(lp.x * 10), e(lp.y * 10), e(lp.z * 10),
      e(lp.qx * 100), e(lp.qy * 100), e(lp.qz * 100), e(lp.qw * 100),
      e(lp.nodeIndex || 0)
    ].join(",");
  }

  function decodeOnline(str) {
    if (typeof str !== "string") return null;
    const p = str.split(",");
    if (p.length < 8) return null;
    const d = (s) => parseInt(s, 36) || 0;
    return {
      x: d(p[0]) / 10, y: d(p[1]) / 10, z: d(p[2]) / 10,
      qx: d(p[3]) / 100, qy: d(p[4]) / 100, qz: d(p[5]) / 100, qw: d(p[6]) / 100,
      ni: d(p[7])
    };
  }

  // --- 1. LOBBY MANAGEMENT ---
  MP.hostRoom = async function (settings) {
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    const seed = settings.seed || Date.now().toString(16).substring(3);
    MP.localVehicle = settings.vehicle || "roadster";
    MP.mode = settings.mode || "lan";

    const roomPayload = {
      code,
      mode: MP.mode,
      hostId: MP.playerId,
      started: false,
      createdAt: Date.now(),
      settings: {
        seed,
        terrain: settings.terrain || "normal",
        skin: settings.skin || "default",
        weather: parseInt(settings.weather || 1),
        vehicle: MP.localVehicle
      },
      players: {
        [MP.playerId]: { id: MP.playerId, name: MP.playerName, vehicle: MP.localVehicle }
      }
    };

    await db.ref(`rooms/${code}`).set(roomPayload);
    MP.roomCode = code;
    MP.isHost = true;
    MP.roomData = roomPayload;
    listenLobby(code);
    return roomPayload;
  };

  MP.joinRoom = async function (code, vehicleChoice) {
    const cleanCode = code.replace(/\D/g, "").slice(0, 4);
    if (cleanCode.length !== 4) throw new Error("Enter a valid 4-digit room code.");

    const snap = await db.ref(`rooms/${cleanCode}`).once("value");
    const room = snap.val();
    if (!room || !room.settings) throw new Error("Room not found.");
    if (room.started) throw new Error("Drive already in progress.");
    if (Object.keys(room.players || {}).length >= MAX_PLAYERS) throw new Error("Lobby is full (Max 4).");

    MP.localVehicle = vehicleChoice || room.settings.vehicle || "roadster";
    MP.mode = room.mode || "lan";
    const playerObj = { id: MP.playerId, name: MP.playerName, vehicle: MP.localVehicle };

    await db.ref(`rooms/${cleanCode}/players/${MP.playerId}`).set(playerObj);
    MP.roomCode = cleanCode;
    MP.isHost = false;
    MP.roomData = room;
    MP.roomData.players = MP.roomData.players || {};
    MP.roomData.players[MP.playerId] = playerObj;
    listenLobby(cleanCode);
    return MP.roomData;
  };

  MP.startGame = async function () {
    if (!MP.isHost || !MP.roomCode) return;
    await db.ref(`rooms/${MP.roomCode}/started`).set(true);
  };

  function listenLobby(code) {
    const roomRef = db.ref(`rooms/${code}`);
    roomRef.on("value", (snap) => {
      const room = snap.val();
      if (!room) return;
      MP.roomData = room;
      if (typeof MP.onLobbyUpdate === "function") MP.onLobbyUpdate(room);
      if (room.started) {
        roomRef.off();
        applyLockedSettingsAndLaunch(room);
      }
    });
  }

  function applyLockedSettingsAndLaunch(room) {
    const s = room.settings;
    localStorage.setItem("seed", s.seed);
    localStorage.setItem("start-node", "0");
    localStorage.setItem("config-scene-topography", s.terrain);
    localStorage.setItem("config-scene-skin", s.skin);
    localStorage.setItem("config-scene-weatherIndex", s.weather.toString());
    localStorage.removeItem(`${s.seed}?${s.terrain}`);
    localStorage.removeItem(`${s.seed}_Hills_${s.terrain}`);

    const vehMap = { roadster: "Roadster", bus: "Coach", moto: "Bike" };
    if (vehMap[MP.localVehicle]) localStorage.setItem("config-vehicle-type", vehMap[MP.localVehicle]);

    localStorage.setItem("sr_mp_active_room", JSON.stringify({
      code: MP.roomCode,
      mode: room.mode || "lan",
      playerId: MP.playerId,
      playerName: MP.playerName,
      vehicle: MP.localVehicle,
      isHost: MP.isHost,
      settings: s,
      playerIds: Object.keys(room.players || {})
    }));

    window.location.href = `${window.location.pathname}?seed=${encodeURIComponent(s.seed)}&node=0`;
  }

  // --- 2. IN-GAME INITIALIZATION ---
  MP.initInGame = function () {
    const saved = localStorage.getItem("sr_mp_active_room");
    if (!saved) return;

    const session = JSON.parse(saved);
    MP.active = true;
    MP.mode = session.mode || "lan";
    MP.roomCode = session.code;
    MP.playerId = session.playerId;
    MP.playerName = session.playerName;
    MP.localVehicle = session.vehicle || "roadster";
    MP.isHost = session.isHost;
    MP.roomData = { settings: session.settings };
    MP.knownPlayerIds = session.playerIds || [];

    setTimeout(() => { MP.vehicleLocked = true; }, 2000);
    setTimeout(() => {
      if (session.settings && typeof session.settings.weather === "number" && MP.sceneConfig) {
        MP.sceneConfig.set("weatherIndex", session.settings.weather);
      }
    }, 1800);

    initNitrousListener();

    const myMetaRef = db.ref(`rooms/${MP.roomCode}/meta/${MP.playerId}`);
    myMetaRef.onDisconnect().remove();
    myMetaRef.set({ n: MP.playerName, v: MP.localVehicle });

    const metaRef = db.ref(`rooms/${MP.roomCode}/meta`);
    metaRef.on("child_added", (snap) => { MP.remoteMeta[snap.key] = snap.val(); });
    metaRef.on("child_changed", (snap) => { MP.remoteMeta[snap.key] = snap.val(); });
    metaRef.on("child_removed", (snap) => {
      delete MP.remoteMeta[snap.key];
      removeRemotePlayer(snap.key);
    });

    if (MP.mode === "lan") initLanWebRTC();
    else initOnlineSync();

    const attachTicker = () => {
      if (MP.ticker && typeof MP.ticker.addListener === "function") {
        MP.ticker.addListener(onEngineTick);
      } else {
        setTimeout(attachTicker, 100);
      }
    };
    attachTicker();

    setInterval(updatePlayerListHUD, 350);
  };

  // --- 3A. LAN 32-BYTE BINARY WEBRTC ---
  function initLanWebRTC() {
    const otherIds = MP.knownPlayerIds.filter((id) => id !== MP.playerId);
    otherIds.forEach((remoteId) => setupLanPeer(remoteId, MP.playerId < remoteId));

    setInterval(() => {
      const pingMsg = "p|" + Math.round(performance.now());
      for (const peer of Object.values(MP.peers)) {
        if (peer.dc && peer.dc.readyState === "open") {
          peer.dc.send(pingMsg);
          break;
        }
      }
    }, 1000);
  }

  function broadcastLanBinary() {
    const v = MP.vehicleRef;
    if (!v) return;
    txBinary[0] = v.position.x;
    txBinary[1] = v.position.y;
    txBinary[2] = v.position.z;
    txBinary[3] = v.quaternion.x;
    txBinary[4] = v.quaternion.y;
    txBinary[5] = v.quaternion.z;
    txBinary[6] = v.quaternion.w;
    txBinary[7] = MP.localPlayer.nodeIndex || 0;

    for (const peer of Object.values(MP.peers)) {
      if (peer.dc && peer.dc.readyState === "open" && peer.dc.bufferedAmount < 1024) {
        peer.dc.send(txBinary.buffer);
      }
    }
  }

  async function setupLanPeer(remoteId, isInitiator) {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    const pairKey = [MP.playerId, remoteId].sort().join("_");
    const peerObj = { pc, dc: null };
    MP.peers[remoteId] = peerObj;

    function bindChannel(dc) {
      dc.binaryType = "arraybuffer";
      peerObj.dc = dc;
      dc.onmessage = (e) => {
        if (e.data instanceof ArrayBuffer) {
          const f = new Float32Array(e.data);
          if (f.length >= 8) {
            updateRemoteTarget(remoteId, f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7]);
          }
        } else if (typeof e.data === "string") {
          if (e.data.startsWith("p|")) dc.send("q|" + e.data.slice(2));
          else if (e.data.startsWith("q|")) {
            MP.ping = Math.round(performance.now() - parseInt(e.data.slice(2), 10));
            updateHudPing();
          }
        }
      };
    }

    const gatherIce = () => new Promise((resolve) => {
      if (pc.iceGatheringState === "complete") return resolve();
      pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === "complete") resolve(); };
      setTimeout(resolve, 1200);
    });

    if (isInitiator) {
      bindChannel(pc.createDataChannel("sr_lan", { ordered: false, maxRetransmits: 0 }));
      await pc.setLocalDescription(await pc.createOffer());
      await gatherIce();
      await db.ref(`rooms/${MP.roomCode}/rtc/${pairKey}/offer`).set({
        type: pc.localDescription.type,
        sdp: pc.localDescription.sdp
      });

      const ansRef = db.ref(`rooms/${MP.roomCode}/rtc/${pairKey}/answer`);
      ansRef.on("value", async (snap) => {
        const ans = snap.val();
        if (ans && ans.sdp && pc.signalingState !== "stable") {
          await pc.setRemoteDescription(new RTCSessionDescription(ans));
          ansRef.off();
        }
      });
    } else {
      pc.ondatachannel = (e) => bindChannel(e.channel);
      const offerRef = db.ref(`rooms/${MP.roomCode}/rtc/${pairKey}/offer`);
      offerRef.on("value", async (snap) => {
        const offer = snap.val();
        if (offer && offer.sdp && pc.signalingState === "stable") {
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          await pc.setLocalDescription(await pc.createAnswer());
          await gatherIce();
          await db.ref(`rooms/${MP.roomCode}/rtc/${pairKey}/answer`).set({
            type: pc.localDescription.type,
            sdp: pc.localDescription.sdp
          });
          offerRef.off();
        }
      });
    }
  }

  // --- 3B. ONLINE COMPRESSED DELTA SYNC ---
  function initOnlineSync() {
    const myPosRef = db.ref(`rooms/${MP.roomCode}/pos/${MP.playerId}`);
    myPosRef.onDisconnect().remove();

    const posRef = db.ref(`rooms/${MP.roomCode}/pos`);
    const onOnlineData = (snap) => {
      const d = decodeOnline(snap.val());
      if (d) updateRemoteTarget(snap.key, d.x, d.y, d.z, d.qx, d.qy, d.qz, d.qw, d.ni);
    };
    posRef.on("child_added", onOnlineData);
    posRef.on("child_changed", onOnlineData);
    posRef.on("child_removed", (snap) => removeRemotePlayer(snap.key));

    let lastKey = "";
    let lastSend = 0;

    async function sendLoop() {
      if (!MP.active) return;
      const t0 = performance.now();

      if (!document.hidden && MP.vehicleRef) {
        const v = MP.vehicleRef;
        const lp = MP.localPlayer;
        lp.x = v.position.x; lp.y = v.position.y; lp.z = v.position.z;
        lp.qx = v.quaternion.x; lp.qy = v.quaternion.y; lp.qz = v.quaternion.z; lp.qw = v.quaternion.w;

        const key = `${Math.round(lp.x * 10)},${Math.round(lp.y * 10)},${Math.round(lp.z * 10)},${Math.round(lp.qy * 100)}`;
        if (key !== lastKey || t0 - lastSend > 2000) {
          lastKey = key;
          lastSend = t0;
          try {
            await myPosRef.set(encodeOnline(lp));
            const rtt = Math.round(performance.now() - t0);
            MP.ping = MP.ping ? Math.round(MP.ping * 0.7 + rtt * 0.3) : rtt;
            updateHudPing();
          } catch (e) {}
        }
      }

      const target = MP.ping > 250 ? 200 : 100;
      if (MP.active) setTimeout(sendLoop, Math.max(30, target - (performance.now() - t0)));
    }
    sendLoop();
  }

  let lastHudPing = -1;
  function updateHudPing() {
    if (MP.ping === lastHudPing) return;
    lastHudPing = MP.ping;
    const pingEl = document.getElementById("mp-hud-ping");
    if (pingEl) pingEl.textContent = `${MP.ping} ms`;
  }

  // --- 4. 30-SECOND OFF-ROAD COUNTDOWN & NITROUS ---
  let offRoadTimer = 0;
  let lastCountdownShown = -1;

  function triggerResetToRoad() {
    const targets = [window, document, document.querySelector(".render-canvas")].filter(Boolean);
    targets.forEach((t) => {
      t.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyR", key: "r", keyCode: 82, bubbles: true }));
      setTimeout(() => t.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyR", key: "r", keyCode: 82, bubbles: true })), 80);
    });
  }

  function updateOffRoadCheck(dt) {
    const warnEl = document.getElementById("mp-offroad-warn");
    if (!warnEl) return;

    if (MP.localPlayer.offRoad) {
      offRoadTimer += dt;
      const remaining = Math.max(0, Math.ceil(OFFROAD_LIMIT_SEC - offRoadTimer));
      if (remaining !== lastCountdownShown) {
        lastCountdownShown = remaining;
        warnEl.textContent = `OUT OF ROAD — RETURNING IN ${remaining}s`;
        warnEl.style.display = "block";
      }
      if (offRoadTimer >= OFFROAD_LIMIT_SEC) {
        offRoadTimer = 0;
        lastCountdownShown = -1;
        warnEl.style.display = "none";
        triggerResetToRoad();
      }
    } else if (offRoadTimer > 0) {
      offRoadTimer = 0;
      lastCountdownShown = -1;
      warnEl.style.display = "none";
    }
  }

  function initNitrousListener() {
    const setNitro = (on) => {
      const el = document.getElementById("mp-nitro-flash");
      if (el) el.classList.toggle("active", on);
    };
    window.addEventListener("keydown", (e) => { if (e.code === "ShiftLeft" || e.code === "ShiftRight") setNitro(true); });
    window.addEventListener("keyup", (e) => { if (e.code === "ShiftLeft" || e.code === "ShiftRight") setNitro(false); });
    window.addEventListener("blur", () => setNitro(false));
  }

  // --- 5. VEHICLE BUILDER & TARGET UPDATER ---
  function disposeMesh(mesh) {
    if (!mesh) return;
    mesh.traverse((c) => {
      if (c.isMesh) {
        if (c.geometry) c.geometry.dispose();
        if (c.material) {
          if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
          else c.material.dispose();
        }
      }
    });
  }

  function buildRemoteVehicle(r, vehicleType) {
    const root = new r.G();
    root.frustumCulled = false;

    if (vehicleType === MP.localVehicle && MP.vehicleRef && MP.vehicleRef.geo && MP.vehicleRef.geo.children.length > 0) {
      const cloned = MP.vehicleRef.geo.clone(true);
      cloned.position.set(0, 0, 0);
      cloned.rotation.set(0, 0, 0);
      cloned.quaternion.set(0, 0, 0, 1);
      cloned.visible = true;
      cloned.traverse((obj) => { obj.frustumCulled = false; });
      root.add(cloned);
      return root;
    }

    const bodyUrl = VEHICLE_ASSETS[vehicleType] || VEHICLE_ASSETS.roadster;
    if (MP.objLoader) {
      const bodyMat = new r.F({ color: 0xeeeeee, roughness: 0.35, metalness: 0.2 });
      MP.objLoader.load(bodyUrl, (obj) => {
        obj.traverse((c) => { if (c.isMesh) { c.material = bodyMat; c.frustumCulled = false; } });
        root.add(obj);
      });
    }
    return root;
  }

  function getActiveScene() {
    return (MP.vehicleRef && MP.vehicleRef.parent) || MP.sceneRef;
  }

  function updateRemoteTarget(id, x, y, z, qx, qy, qz, qw, ni) {
    if (id === MP.playerId) return;
    const scene = getActiveScene();
    const r = MP.THREE;
    if (!scene || !r || !MP.vehicleRef || !MP.vehicleRef.geo || MP.vehicleRef.geo.children.length === 0) return;

    const meta = MP.remoteMeta[id] || { n: "Driver", v: "roadster" };
    const vehType = meta.v || "roadster";

    if (!MP.remotePlayers[id]) {
      const mesh = buildRemoteVehicle(r, vehType);
      mesh.position.set(x, y, z);
      mesh.quaternion.set(qx, qy, qz, qw);
      scene.add(mesh);

      const tagEl = document.createElement("div");
      tagEl.className = "mp-nametag";
      tagEl.innerHTML = `<strong>${meta.n}</strong> <span class="mp-dist">0m</span>`;
      document.body.appendChild(tagEl);

      MP.remotePlayers[id] = {
        mesh,
        vehicleType: vehType,
        name: meta.n,
        tagEl,
        distSpan: tagEl.querySelector(".mp-dist"),
        lastDist: -1,
        ni: ni || 0,
        targetPos: new r.U(x, y, z),
        targetQuat: mesh.quaternion.clone()
      };
    } else {
      const rp = MP.remotePlayers[id];
      rp.ni = ni || 0;
      if (meta.n && rp.name !== meta.n) {
        rp.name = meta.n;
        rp.tagEl.querySelector("strong").textContent = meta.n;
      }
      rp.targetPos.set(x, y, z);
      rp.targetQuat.set(qx, qy, qz, qw);
    }
  }

  function removeRemotePlayer(id) {
    const rp = MP.remotePlayers[id];
    if (!rp) return;
    const scene = getActiveScene();
    if (scene && rp.mesh) {
      scene.remove(rp.mesh);
      disposeMesh(rp.mesh);
    }
    if (rp.tagEl) rp.tagEl.remove();
    delete MP.remotePlayers[id];
  }

  // --- 6. LIVE DISTANCE BARS ---
  function updatePlayerListHUD() {
    const hud = document.getElementById("mp-hud");
    if (!hud) return;

    let listEl = document.getElementById("mp-hud-players");
    if (!listEl) {
      listEl = document.createElement("div");
      listEl.id = "mp-hud-players";
      hud.appendChild(listEl);
    }

    const myNode = MP.localPlayer.nodeIndex || 0;
    const myPos = MP.vehicleRef ? MP.vehicleRef.position : MP.localPlayer;
    const rows = [];

    for (const rp of Object.values(MP.remotePlayers)) {
      const dx = rp.mesh.position.x - myPos.x;
      const dz = rp.mesh.position.z - myPos.z;
      const distMeters = Math.round(Math.sqrt(dx * dx + dz * dz));
      const isAhead = (rp.ni || 0) >= myNode;
      const barPct = Math.min(100, Math.max(8, Math.round((distMeters / 500) * 100)));

      rows.push(`
        <div class="mp-p-row">
          <div class="mp-p-meta">
            <span>${rp.name}</span>
            <span class="${isAhead ? 'mp-txt-ahead' : 'mp-txt-behind'}">${isAhead ? '+' : '-'}${distMeters}m</span>
          </div>
          <div class="mp-bar-bg">
            <div class="mp-bar-fill ${isAhead ? 'mp-bar-ahead' : 'mp-bar-behind'}" style="width:${barPct}%"></div>
          </div>
        </div>
      `);
    }

    listEl.innerHTML = rows.length ? rows.join("") : `<div style="color:#888; margin-top:6px;">Waiting for drivers...</div>`;
  }

  // --- 7. 60FPS GLIDE + 20cm–100cm MICRO-WARP SMOOTHING ---
  let projVec = null;

  function onEngineTick(dt) {
    if (!MP.active) return;

    if (MP.mode === "lan" && !document.hidden) {
      broadcastLanBinary();
    }

    updateOffRoadCheck(dt);

    const r = MP.THREE;
    if (!MP.cameraRef || !r) return;
    if (!projVec) projVec = new r.U();

    const alpha = 1 - Math.exp(-(MP.mode === "lan" ? 26 : 11) * dt);

    for (const rp of Object.values(MP.remotePlayers)) {
      const distSq = rp.mesh.position.distanceToSquared(rp.targetPos);

      // Snap on >80m reset or short 20cm–100cm (0.04–1.0 m^2) micro-warp
      if (distSq > 6400 || (distSq >= 0.04 && distSq <= 1.0)) {
        rp.mesh.position.copy(rp.targetPos);
        rp.mesh.quaternion.slerp(rp.targetQuat, Math.min(1, alpha * 1.5));
      } else {
        rp.mesh.position.lerp(rp.targetPos, alpha);
        rp.mesh.quaternion.slerp(rp.targetQuat, alpha);
      }

      projVec.copy(rp.mesh.position);
      projVec.y += 2.2;
      projVec.project(MP.cameraRef);

      if (projVec.z > 1) {
        if (rp.tagEl.style.display !== "none") rp.tagEl.style.display = "none";
      } else {
        const x = Math.round((projVec.x * 0.5 + 0.5) * window.innerWidth);
        const y = Math.round((-(projVec.y * 0.5) + 0.5) * window.innerHeight);
        if (rp.tagEl.style.display !== "block") rp.tagEl.style.display = "block";
        rp.tagEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;

        const dist = Math.round(MP.cameraRef.position.distanceTo(rp.mesh.position));
        if (dist !== rp.lastDist) {
          rp.lastDist = dist;
          rp.distSpan.textContent = `${dist}m`;
        }
      }
    }
  }
})();