(function () {
  "use strict";

  const MANTLE_BASE = "https://mantledb.sh/v2";
  const PUBLIC_DIR_NS = "sr_multiplayer_public_dxpopes";
  const PUBLIC_WS_BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://test.mosquitto.org:8081/mqtt",
  ];
  const MAX_PLAYERS = 4;
  const PLAYER_STALE_MS = 35000;
  const PUBLIC_STALE_MS = 45000;
  const HEARTBEAT_MS = 12000;
  const PING_INTERVAL_MS = 2000;
  const STATE_SEND_MS = 50; // ~20Hz steady over public MQTT WSS brokers
  const STATIONARY_SEND_MS = 320;
  const INTERP_BASE_MS = 95;
  const INTERP_MAX_MS = 210;
  const MAX_SNAPSHOTS = 18;
  const MAX_EXTRAP_SEC = 0.6;
  const MIXED_SECTION_NODES = 10; // 100m per section (10m per node)
  const PLAYER_COLORS = ["#4ecdc4", "#ff6b6b", "#ffe66d", "#a29bfe"];

  const WEATHER_PRESETS = [
    // Summer
    { id: "summer-day", sceneName: "Hills", skin: "default", weatherIndex: 1, weatherKey: "clear", label: "Summer • Day", skyTop: "#4d9be6", skyBot: "#cbeeff", groundCol: "#5a8f3d", sunCol: "#fff6cc", isNight: false },
    { id: "summer-sunrise", sceneName: "Hills", skin: "default", weatherIndex: 0, weatherKey: "sunrise", label: "Summer • Sunrise", skyTop: "#d5a0b7", skyBot: "#f05c5f", groundCol: "#537538", sunCol: "#ffba75", isNight: false },
    { id: "summer-rain", sceneName: "Hills", skin: "default", weatherIndex: 2, weatherKey: "rain", label: "Summer • Rain", skyTop: "#7f8f99", skyBot: "#b4beba", groundCol: "#446a34", sunCol: "#b9c5ca", isNight: false },
    { id: "summer-sunset", sceneName: "Hills", skin: "default", weatherIndex: 3, weatherKey: "sunset", label: "Summer • Sunset", skyTop: "#4f6f99", skyBot: "#ffbd78", groundCol: "#4a5c32", sunCol: "#ff9b52", isNight: false },
    { id: "summer-night", sceneName: "Hills", skin: "default", weatherIndex: 4, weatherKey: "night", label: "Summer • Night", skyTop: "#0e1222", skyBot: "#182038", groundCol: "#1a2818", sunCol: "#dce8ff", isNight: true },
    // Spring
    { id: "spring-day", sceneName: "Hills", skin: "spring", weatherIndex: 1, weatherKey: "clearSpring", label: "Spring • Day", skyTop: "#58bcea", skyBot: "#b0f4ff", groundCol: "#6eb34b", sunCol: "#ffffeb", isNight: false },
    { id: "spring-sunrise", sceneName: "Hills", skin: "spring", weatherIndex: 0, weatherKey: "springSunrise", label: "Spring • Sunrise", skyTop: "#dd85ab", skyBot: "#ff9484", groundCol: "#618c44", sunCol: "#ffd89e", isNight: false },
    { id: "spring-rain", sceneName: "Hills", skin: "spring", weatherIndex: 2, weatherKey: "springRain", label: "Spring • Rain", skyTop: "#8998a1", skyBot: "#b8c8cc", groundCol: "#548244", sunCol: "#d0dce0", isNight: false },
    { id: "spring-sunset", sceneName: "Hills", skin: "spring", weatherIndex: 3, weatherKey: "autumnSunset", label: "Spring • Sunset", skyTop: "#7363bf", skyBot: "#d0a273", groundCol: "#59753c", sunCol: "#ffb36b", isNight: false },
    { id: "spring-night", sceneName: "Hills", skin: "spring", weatherIndex: 4, weatherKey: "night", label: "Spring • Night", skyTop: "#0e1222", skyBot: "#182038", groundCol: "#1c2c1b", sunCol: "#dce8ff", isNight: true },
    // Autumn
    { id: "autumn-day", sceneName: "Hills", skin: "autumn", weatherIndex: 1, weatherKey: "clearAutumn", label: "Autumn • Day", skyTop: "#68a8de", skyBot: "#cce8f5", groundCol: "#9e7236", sunCol: "#fff4d6", isNight: false },
    { id: "autumn-sunrise", sceneName: "Hills", skin: "autumn", weatherIndex: 0, weatherKey: "autumnSunrise", label: "Autumn • Sunrise", skyTop: "#b88f9e", skyBot: "#d89c6c", groundCol: "#825b2d", sunCol: "#f0b975", isNight: false },
    { id: "autumn-rain", sceneName: "Hills", skin: "autumn", weatherIndex: 2, weatherKey: "autumnRain", label: "Autumn • Rain", skyTop: "#7c8085", skyBot: "#9da3a6", groundCol: "#70532c", sunCol: "#b5b8ba", isNight: false },
    { id: "autumn-twilight", sceneName: "Hills", skin: "autumn", weatherIndex: 3, weatherKey: "twilight", label: "Autumn • Twilight", skyTop: "#45466e", skyBot: "#9e7f94", groundCol: "#594126", sunCol: "#d6a4c2", isNight: false },
    { id: "autumn-night", sceneName: "Hills", skin: "autumn", weatherIndex: 4, weatherKey: "night", label: "Autumn • Night", skyTop: "#0e1222", skyBot: "#182038", groundCol: "#2b2014", sunCol: "#dce8ff", isNight: true },
    // Winter
    { id: "winter-day", sceneName: "Hills", skin: "winter", weatherIndex: 1, weatherKey: "clearSnow", label: "Winter • Day", skyTop: "#64a0e5", skyBot: "#92e4f7", groundCol: "#dce8f2", sunCol: "#ffffff", isNight: false },
    { id: "winter-sunrise", sceneName: "Hills", skin: "winter", weatherIndex: 0, weatherKey: "winterSunrise", label: "Winter • Sunrise", skyTop: "#777797", skyBot: "#d4d4e0", groundCol: "#c7d4e2", sunCol: "#ffe6cc", isNight: false },
    { id: "winter-snow", sceneName: "Hills", skin: "winter", weatherIndex: 2, weatherKey: "snow", label: "Winter • Snow", skyTop: "#9da9b5", skyBot: "#c4ced6", groundCol: "#cfdbe6", sunCol: "#eef4f8", isNight: false },
    { id: "winter-sunset", sceneName: "Hills", skin: "winter", weatherIndex: 3, weatherKey: "winterSunset", label: "Winter • Sunset", skyTop: "#a8889e", skyBot: "#fcceac", groundCol: "#c9b8c7", sunCol: "#ffab85", isNight: false },
    { id: "winter-night", sceneName: "Hills", skin: "winter", weatherIndex: 4, weatherKey: "night", label: "Winter • Night", skyTop: "#0c1220", skyBot: "#182238", groundCol: "#566378", sunCol: "#dce8ff", isNight: true },
    // Off-World
    { id: "mars-day", sceneName: "Planet", skin: "default", weatherIndex: 0, weatherKey: "mars", label: "Mars • Day", skyTop: "#b85f42", skyBot: "#e09a78", groundCol: "#a84c32", sunCol: "#ffe2bd", isNight: false },
    { id: "mars-rise", sceneName: "Planet", skin: "default", weatherIndex: 1, weatherKey: "marsRise", label: "Mars • Horizon", skyTop: "#52323a", skyBot: "#d9845b", groundCol: "#823924", sunCol: "#ffbd80", isNight: false },
    { id: "venus-day", sceneName: "Planet", skin: "venus", weatherIndex: 0, weatherKey: "venus", label: "Venus • Day", skyTop: "#b89b44", skyBot: "#e8d27d", groundCol: "#997d32", sunCol: "#fff2a6", isNight: false },
    { id: "moon-day", sceneName: "Planet", skin: "moon", weatherIndex: 0, weatherKey: "moon", label: "Moon • Lunar", skyTop: "#050608", skyBot: "#101218", groundCol: "#7d8085", sunCol: "#ffffff", isNight: true },
    // Mixed Terrain (BETA)
    { id: "mixed-terrain", sceneName: "Hills", skin: "default", weatherIndex: 1, weatherKey: "clear", label: "Mixed Terrain", isMixed: true, isBeta: true, skyTop: "#4ecdc4", skyBot: "#ff9b52", groundCol: "#5a8f3d", sunCol: "#ffbe0b", isNight: false },
  ];

  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder();

  function getNamespace(code) {
    return "sr_multiplayer_" + code + "_dxpopes";
  }

  function makeId(prefix) {
    return (
      prefix +
      Math.random().toString(36).slice(2, 7) +
      Date.now().toString(36).slice(-3)
    );
  }

  function encodeMqttVarInt(num) {
    const bytes = [];
    do {
      let digit = num % 128;
      num = Math.floor(num / 128);
      if (num > 0) digit |= 0x80;
      bytes.push(digit);
    } while (num > 0);
    return bytes;
  }

  function encodeMqttString(str) {
    const utf8 = textEncoder.encode(str);
    const out = new Uint8Array(2 + utf8.length);
    out[0] = (utf8.length >> 8) & 0xff;
    out[1] = utf8.length & 0xff;
    out.set(utf8, 2);
    return out;
  }

  function concatBytes(parts) {
    let total = 0;
    for (let i = 0; i < parts.length; i++) total += parts[i].length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < parts.length; i++) {
      out.set(parts[i], offset);
      offset += parts[i].length;
    }
    return out;
  }

  function buildMqttPacket(fixedHeaderByte, variableHeaderAndPayload) {
    const remLenBytes = encodeMqttVarInt(variableHeaderAndPayload.length);
    const packet = new Uint8Array(
      1 + remLenBytes.length + variableHeaderAndPayload.length
    );
    packet[0] = fixedHeaderByte;
    for (let i = 0; i < remLenBytes.length; i++) {
      packet[1 + i] = remLenBytes[i];
    }
    packet.set(variableHeaderAndPayload, 1 + remLenBytes.length);
    return packet;
  }

  class MqttWsClient {
    constructor(opts) {
      this.url = opts.url;
      this.clientId = opts.clientId;
      this.willTopic = opts.willTopic || null;
      this.willPayload = opts.willPayload || null;
      this.onConnect = opts.onConnect || (() => {});
      this.onMessage = opts.onMessage || (() => {});
      this.onClose = opts.onClose || (() => {});
      this.onError = opts.onError || (() => {});
      this.ws = null;
      this.connected = false;
      this.closedByClient = false;
      this.packetId = 1;
      this.pingTimer = null;
      this.rxBuf = new Uint8Array(0);
    }

    connect(timeoutMs = 5000) {
      return new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            this.close();
            reject(new Error("WebSocket connection timed out"));
          }
        }, timeoutMs);

        try {
          this.ws = new WebSocket(this.url, ["mqtt"]);
        } catch (err) {
          clearTimeout(timer);
          reject(err);
          return;
        }
        this.ws.binaryType = "arraybuffer";

        this.ws.onopen = () => {
          const protoName = encodeMqttString("MQTT");
          const hasWill = Boolean(this.willTopic && this.willPayload);
          const flags = hasWill ? 0x06 : 0x02;
          const varHeader = concatBytes([
            protoName,
            new Uint8Array([0x04, flags, 0x00, 0x14]),
          ]);
          const payloadParts = [encodeMqttString(this.clientId)];
          if (hasWill) {
            payloadParts.push(encodeMqttString(this.willTopic));
            payloadParts.push(encodeMqttString(this.willPayload));
          }
          const pkt = buildMqttPacket(
            0x10,
            concatBytes([varHeader, concatBytes(payloadParts)])
          );
          this.ws.send(pkt);
        };

        this.ws.onmessage = (evt) => {
          if (!evt.data || evt.data.byteLength === undefined) return;
          const chunk = new Uint8Array(evt.data);
          this.rxBuf = concatBytes([this.rxBuf, chunk]);
          this._processBuffer((code) => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              if (code === 0) {
                this.connected = true;
                this._startPing();
                this.onConnect();
                resolve();
              } else {
                this.close();
                reject(new Error("MQTT CONNACK rejected: " + code));
              }
            }
          });
        };

        this.ws.onerror = (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(new Error("WebSocket connection error"));
          }
          this.onError(err);
        };

        this.ws.onclose = () => {
          const wasConnected = this.connected;
          this.connected = false;
          this._stopPing();
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(new Error("WebSocket closed before CONNACK"));
          }
          if (wasConnected && !this.closedByClient) {
            this.onClose();
          }
        };
      });
    }

    _processBuffer(onConnack) {
      while (this.rxBuf.length >= 2) {
        let multiplier = 1;
        let remLen = 0;
        let idx = 1;
        let encodedByte = 0;
        let incomplete = false;
        do {
          if (idx >= this.rxBuf.length) {
            incomplete = true;
            break;
          }
          encodedByte = this.rxBuf[idx++];
          remLen += (encodedByte & 127) * multiplier;
          multiplier *= 128;
        } while ((encodedByte & 128) !== 0 && idx < 5);

        if (incomplete || this.rxBuf.length < idx + remLen) break;

        const headerByte = this.rxBuf[0];
        const packetType = headerByte >> 4;
        const body = this.rxBuf.slice(idx, idx + remLen);
        this.rxBuf = this.rxBuf.slice(idx + remLen);

        if (packetType === 2 && body.length >= 2) {
          if (onConnack) onConnack(body[1]);
        } else if (packetType === 3 && body.length >= 2) {
          const qos = (headerByte >> 1) & 0x03;
          const topicLen = (body[0] << 8) | body[1];
          let pos = 2 + topicLen;
          const topic = textDecoder.decode(body.slice(2, pos));
          if (qos > 0) pos += 2;
          const payload = textDecoder.decode(body.slice(pos));
          this.onMessage(topic, payload);
        }
      }
    }

    _startPing() {
      this._stopPing();
      this.pingTimer = setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(new Uint8Array([0xc0, 0x00]));
        }
      }, 14000);
    }

    _stopPing() {
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
    }

    subscribe(topicFilter) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const pid = this.packetId++;
      if (this.packetId > 65535) this.packetId = 1;
      const body = concatBytes([
        new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]),
        encodeMqttString(topicFilter),
        new Uint8Array([0x00]),
      ]);
      this.ws.send(buildMqttPacket(0x82, body));
    }

    publish(topic, payloadStr) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const body = concatBytes([
        encodeMqttString(topic),
        textEncoder.encode(payloadStr),
      ]);
      this.ws.send(buildMqttPacket(0x30, body));
    }

    close() {
      this.closedByClient = true;
      this.connected = false;
      this._stopPing();
      if (this.ws) {
        try {
          if (this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(new Uint8Array([0xe0, 0x00]));
          }
          this.ws.close();
        } catch (_) {}
        this.ws = null;
      }
    }
  }

  const MantleDB = {
    async getJson(path) {
      const res = await fetch(MANTLE_BASE + "/" + path, {
        method: "GET",
        cache: "no-store",
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("MantleDB GET failed: " + res.status);
      const raw = await res.json();
      if (raw && typeof raw === "object" && raw.data !== undefined && raw.success) {
        return raw.data;
      }
      return raw;
    },

    async postJson(path, body) {
      const res = await fetch(MANTLE_BASE + "/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("MantleDB POST failed: " + res.status);
      return res.json().catch(() => ({}));
    },

    async deletePath(path, keepalive = false) {
      try {
        await fetch(MANTLE_BASE + "/" + path, {
          method: "DELETE",
          keepalive: keepalive,
        });
      } catch (_) {}
    },

    async getRoom(code) {
      const ns = getNamespace(code);
      const data = await this.getJson(ns + "/room");
      if (!data || !data.code) return null;
      return data;
    },

    async putRoom(code, roomObj) {
      const ns = getNamespace(code);
      return this.postJson(ns + "/room", roomObj);
    },

    async putPlayer(code, playerObj) {
      const ns = getNamespace(code);
      return this.postJson(ns + "/players/" + playerObj.id, playerObj);
    },

    async deletePlayer(code, playerId, keepalive = false) {
      const ns = getNamespace(code);
      return this.deletePath(ns + "/players/" + playerId, keepalive);
    },

    async putDesign(code, playerId, designsMap) {
      const ns = getNamespace(code);
      return this.postJson(ns + "/designs/" + playerId, {
        id: playerId,
        designs: designsMap,
        updatedAt: Date.now(),
      });
    },

    async getDesign(code, playerId) {
      const ns = getNamespace(code);
      return this.getJson(ns + "/designs/" + playerId).catch(() => null);
    },

    async putPublicRoom(summary) {
      return this.postJson(PUBLIC_DIR_NS + "/rooms/" + summary.code, summary);
    },

    async deletePublicRoom(code, keepalive = false) {
      return this.deletePath(PUBLIC_DIR_NS + "/rooms/" + code, keepalive);
    },

    async listPublicRooms() {
      const now = Date.now();
      const rooms = [];
      try {
        const exported = await this.getJson("export/" + PUBLIC_DIR_NS);
        if (exported && typeof exported === "object") {
          for (const rawKey of Object.keys(exported)) {
            const key = rawKey.replace(/^\/+/, "");
            if (key.startsWith("rooms/")) {
              const r = exported[rawKey];
              if (r && r.code && now - (r.updatedAt || 0) < PUBLIC_STALE_MS) {
                rooms.push(r);
              }
            }
          }
        }
      } catch (_) {}
      rooms.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return rooms;
    },

    async getActivePlayers(code) {
      const ns = getNamespace(code);
      const now = Date.now();
      const players = [];
      try {
        const exported = await this.getJson("export/" + ns);
        if (exported && typeof exported === "object") {
          for (const rawKey of Object.keys(exported)) {
            const key = rawKey.replace(/^\/+/, "");
            if (key.startsWith("players/")) {
              const p = exported[rawKey];
              if (p && p.id && now - (p.lastSeen || 0) < PLAYER_STALE_MS) {
                players.push(p);
              }
            }
          }
          players.sort((a, b) => {
            if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
            return (a.joinedAt || 0) - (b.joinedAt || 0);
          });
          return players;
        }
      } catch (_) {}

      try {
        const list = await this.getJson("list/" + ns);
        const entries = Array.isArray(list)
          ? list
          : list && Array.isArray(list.entries)
          ? list.entries
          : list && Array.isArray(list.paths)
          ? list.paths
          : [];
        for (const entry of entries) {
          const pPath =
            typeof entry === "string"
              ? entry
              : entry && (entry.path || entry.key || "");
          const clean = String(pPath).replace(/^\/+/, "");
          if (clean.startsWith("players/")) {
            const p = await this.getJson(ns + "/" + clean);
            if (p && p.id && now - (p.lastSeen || 0) < PLAYER_STALE_MS) {
              players.push(p);
            }
          }
        }
      } catch (_) {}
      players.sort((a, b) => {
        if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
        return (a.joinedAt || 0) - (b.joinedAt || 0);
      });
      return players;
    },
  };

  function slerpQuatInto(out, a, b, t) {
    let ax = a[0], ay = a[1], az = a[2], aw = a[3];
    let bx = b[0], by = b[1], bz = b[2], bw = b[3];
    let dot = ax * bx + ay * by + az * bz + aw * bw;
    if (dot < 0) {
      dot = -dot;
      bx = -bx; by = -by; bz = -bz; bw = -bw;
    }
    let s0, s1;
    if (dot > 0.9995) {
      s0 = 1 - t;
      s1 = t;
    } else {
      const omega = Math.acos(Math.min(1, dot));
      const sinOmega = Math.sin(omega);
      s0 = Math.sin((1 - t) * omega) / sinOmega;
      s1 = Math.sin(t * omega) / sinOmega;
    }
    const rx = s0 * ax + s1 * bx;
    const ry = s0 * ay + s1 * by;
    const rz = s0 * az + s1 * bz;
    const rw = s0 * aw + s1 * bw;
    const len = Math.hypot(rx, ry, rz, rw) || 1;
    out[0] = rx / len;
    out[1] = ry / len;
    out[2] = rz / len;
    out[3] = rw / len;
  }

  // Right-multiply delta Y rotation onto quaternion a -> out
  function rotateQuatYawInto(out, a, yawDelta) {
    const half = yawDelta * 0.5;
    const sy = Math.sin(half);
    const cy = Math.cos(half);
    const ax = a[0], ay = a[1], az = a[2], aw = a[3];
    // q_yaw * a (world Y axis rotation)
    const rx = cy * ax + sy * az;
    const ry = cy * ay + sy * aw;
    const rz = cy * az - sy * ax;
    const rw = cy * aw - sy * ay;
    const len = Math.hypot(rx, ry, rz, rw) || 1;
    out[0] = rx / len;
    out[1] = ry / len;
    out[2] = rz / len;
    out[3] = rw / len;
  }

  function forwardFromQuatInto(out, q) {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    out[0] = 2 * (x * z + w * y);
    out[1] = 2 * (y * z - w * x);
    out[2] = 1 - 2 * (x * x + y * y);
  }

  class RemoteVehicleManager {
    constructor() {
      this.engine = null;
      this.vehicles = new Map();
      this.protoCache = {};
      this.nametagContainer = null;
      this.playerDesigns = new Map(); // playerId -> { Roadster: {webp}, ... }
      // Reusable scratch objects for zero-GC 60fps loop
      this._projVec = null;
      this._desiredPos = { x: 0, y: 0, z: 0 };
      this._desiredQuat = [0, 0, 0, 1];
      this._fwdVec = [0, 0, 1];
      this._groundProbePos = null;
      this._groundProbeState = { n: [0, 1, 0], insideWall: true, debug: false };
    }

    setEngine(engine) {
      this.engine = engine;
      if (engine && engine.THREE) {
        this._projVec = new engine.THREE.U();
        this._groundProbePos = new engine.THREE.U();
      }
    }

    setPlayerDesigns(playerId, designsMap) {
      this.playerDesigns.set(playerId, designsMap || {});
      const entry = this.vehicles.get(playerId);
      if (entry) {
        this._applyDesignToEntry(entry);
      }
    }

    ensureNametagContainer() {
      const uiRoot = document.getElementById("game-ui");
      if (!uiRoot) return null;
      if (this.nametagContainer && uiRoot.contains(this.nametagContainer)) {
        return this.nametagContainer;
      }
      let el = document.getElementById("mp-nametags-layer");
      if (!el) {
        el = document.createElement("div");
        el.id = "mp-nametags-layer";
      }
      uiRoot.appendChild(el);
      this.nametagContainer = el;
      return el;
    }

    _getProtos(vehicleType, cb) {
      if (!this.engine) return;
      const def =
        this.engine.vehicleDefs[vehicleType] ||
        this.engine.vehicleDefs.Roadster;
      const key = def.name;
      if (this.protoCache[key] && this.protoCache[key].ready) {
        cb(this.protoCache[key]);
        return;
      }
      if (!this.protoCache[key]) {
        this.protoCache[key] = {
          ready: false,
          body: null,
          wheel: null,
          def: def,
          waiters: [cb],
        };
        const loader = new this.engine.OBJLoader();
        const checkDone = () => {
          const entry = this.protoCache[key];
          if (entry.body && entry.wheel && !entry.ready) {
            entry.ready = true;
            const waiters = entry.waiters.splice(0);
            for (const w of waiters) w(entry);
          }
        };
        loader.load(def.bodyObj.default, (obj) => {
          this.protoCache[key].body = obj;
          checkDone();
        });
        loader.load(def.wheelObj.default, (obj) => {
          this.protoCache[key].wheel = obj;
          checkDone();
        });
      } else {
        this.protoCache[key].waiters.push(cb);
      }
    }

    _applyDesignToEntry(entry) {
      if (!this.engine || !entry.mats) return;
      const THREE = this.engine.THREE;
      const designs = this.playerDesigns.get(entry.id);
      const d = designs && designs[entry.vehicleType];
      if (d && d.webp) {
        const tex = new THREE.S().load(d.webp, () => {
          tex.needsUpdate = true;
        });
        tex.wrapS = THREE.N;
        tex.wrapT = THREE.N;
        if (entry.mats.customTex && entry.mats.customTex.dispose) {
          entry.mats.customTex.dispose();
        }
        entry.mats.customTex = tex;
        if (entry.vehicleType === "Roadster" && entry.mats.map) {
          entry.mats.map.map = tex;
          entry.mats.map.color.setHex(0xffffff);
          entry.mats.map.needsUpdate = true;
        } else if (entry.mats.body) {
          entry.mats.body.map = tex;
          entry.mats.body.color.setHex(0xffffff);
          entry.mats.body.needsUpdate = true;
        }
      }
    }

    _buildMeshForPlayer(entry, vehicleType) {
      if (!this.engine) return;
      const THREE = this.engine.THREE;
      const Cl = this.engine.materials;
      const def =
        this.engine.vehicleDefs[vehicleType] ||
        this.engine.vehicleDefs.Roadster;

      entry.vehicleType = vehicleType;
      entry.def = def;
      entry.buildVersion++;
      const buildVer = entry.buildVersion;

      this._getProtos(vehicleType, (proto) => {
        if (!this.vehicles.has(entry.id) || entry.buildVersion !== buildVer) {
          return;
        }
        while (entry.geo.children.length) {
          entry.geo.remove(entry.geo.children[entry.geo.children.length - 1]);
        }
        if (entry.mats) {
          if (entry.mats.body) entry.mats.body.dispose();
          if (entry.mats.map) entry.mats.map.dispose();
          if (entry.mats.redlight) entry.mats.redlight.dispose();
          if (entry.mats.headlight) entry.mats.headlight.dispose();
          if (entry.mats.customTex) entry.mats.customTex.dispose();
        }
        entry.wheelMeshes = [];
        entry.wheelEulers = [];

        const bodyMat = Cl.body.clone();
        bodyMat.color.set(entry.color || "#4ecdc4");
        const mapMat = Cl.map.clone();
        if (def.map) {
          mapMat.map = this.engine.loadTexture(def.map);
        }
        const redlightMat = Cl.redlight.clone();
        redlightMat.emissiveIntensity = 0;
        const headlightMat = Cl.headlight.clone();
        headlightMat.emissiveIntensity = entry.headlights ? 0.5 : 0;

        entry.mats = {
          body: bodyMat,
          map: mapMat,
          redlight: redlightMat,
          headlight: headlightMat,
          customTex: null,
        };

        const bodyClone = proto.body.clone();
        bodyClone.traverse((child) => {
          if (child.isMesh) {
            const matKey = child.name.split("_")[1];
            let mat = Cl.default;
            if (matKey === "body") mat = bodyMat;
            else if (matKey === "map") mat = mapMat;
            else if (matKey === "redlight") mat = redlightMat;
            else if (matKey === "headlight") mat = headlightMat;
            else if (matKey in Cl) mat = Cl[matKey];
            child.material = mat;
            if (matKey === "shadow") child.castShadow = true;
          }
        });
        bodyClone.rotation.y = -Math.PI / 2;
        entry.geo.add(bodyClone);

        const wheelsGroup = new THREE.G();
        const wheelProto = proto.wheel.clone();
        wheelProto.traverse((child) => {
          if (child.isMesh) {
            const matKey = child.name.split("_")[1];
            let mat = Cl.wheel;
            if (matKey in Cl) mat = Cl[matKey];
            child.material = mat;
            if (matKey === "shadow") child.castShadow = true;
            child.position.z -= def.wheels.tyreWidth;
          }
        });

        const wSpec = def.wheels;
        const isBike = !!def.bike;
        const configs = isBike
          ? [
              { x: 0, z: wSpec.length, ry: Math.PI / 2, front: true },
              { x: 0, z: 0, ry: -Math.PI / 2, front: false },
            ]
          : [
              { x: wSpec.width / 2, z: wSpec.length, ry: Math.PI / 2, front: true },
              { x: -wSpec.width / 2, z: wSpec.length, ry: -Math.PI / 2, front: true },
              { x: wSpec.width / 2, z: 0, ry: Math.PI / 2, front: false },
              { x: -wSpec.width / 2, z: 0, ry: -Math.PI / 2, front: false },
            ];

        for (let i = 0; i < configs.length; i++) {
          const c = configs[i];
          const wMesh = wheelProto.clone();
          wMesh.position.set(c.x, wSpec.radius, c.z);
          wMesh.rotation.y = c.ry;
          wMesh.userData.isFront = c.front;
          wMesh.userData.baseRy = c.ry;
          wMesh.userData.spinSign = c.ry > 0 ? 1 : -1;
          wheelsGroup.add(wMesh);
          entry.wheelMeshes.push(wMesh);
          entry.wheelEulers.push(new THREE.m(0, c.ry, 0, "YXZ"));
        }
        entry.geo.add(wheelsGroup);
        this._applyDesignToEntry(entry);
      });
    }

    upsertState(playerInfo, state) {
      if (!this.engine) return;
      const THREE = this.engine.THREE;
      let entry = this.vehicles.get(playerInfo.id);
      const vType = (state && state.v) || playerInfo.vehicle || "Roadster";

      if (!entry) {
        const group = new THREE.G();
        const geo = new THREE.G();
        group.add(geo);
        this.engine.scene.add(group);

        const tag = document.createElement("div");
        tag.className = "mp-nametag";
        tag.style.display = "none";
        const tagLayer = this.ensureNametagContainer();
        if (tagLayer) tagLayer.appendChild(tag);

        entry = {
          id: playerInfo.id,
          name: playerInfo.name || "Driver",
          color: playerInfo.color || "#4ecdc4",
          vehicleType: vType,
          def:
            this.engine.vehicleDefs[vType] || this.engine.vehicleDefs.Roadster,
          group: group,
          geo: geo,
          tagEl: tag,
          wheelMeshes: [],
          wheelEulers: [],
          mats: null,
          buildVersion: 0,
          hasPose: false,
          curPos: new THREE.U(),
          prevDesiredPos: { x: 0, y: 0, z: 0 },
          hasPrevDesired: false,
          desiredVel: { x: 0, y: 0, z: 0 },
          springErrVel: { x: 0, y: 0, z: 0 },
          curQuat: [0, 0, 0, 1],
          snapshots: [],
          playheadTs: 0,
          hasPlayhead: false,
          playheadSkew: 1,
          lastRecvAt: 0,
          jitterMs: 10,
          interpDelayMs: INTERP_BASE_MS,
          groundOffsetY: 0,
          groundTick: 0,
          speed: 0,
          steer: 0,
          braking: false,
          headlights: false,
          wheelSpin: 0,
          lastPacketAt: Date.now(),
          lastTagHtml: "",
          lastTagShown: false,
          lastTagTransform: "",
        };
        this.vehicles.set(playerInfo.id, entry);
        this._buildMeshForPlayer(entry, vType);
      } else {
        entry.name = playerInfo.name || entry.name;
        if (playerInfo.color && playerInfo.color !== entry.color) {
          entry.color = playerInfo.color;
          if (entry.mats && entry.mats.body && !entry.mats.customTex) {
            entry.mats.body.color.set(entry.color);
          }
        }
        if (vType !== entry.vehicleType) {
          this._buildMeshForPlayer(entry, vType);
        }
      }

      if (state && typeof state.x === "number" && isFinite(state.x)) {
        const now = Date.now();
        let q0 = 0, q1 = 0, q2 = 0, q3 = 1;
        if (typeof state.qx === "number" && typeof state.qw === "number") {
          q0 = state.qx;
          q1 = state.qy;
          q2 = state.qz;
          q3 = state.qw;
        } else {
          const ry = state.ry || 0;
          q1 = Math.sin(ry / 2);
          q3 = Math.cos(ry / 2);
        }

        const speed = state.s || 0;
        let vx = state.vx, vy = state.vy, vz = state.vz;
        if (typeof vx !== "number" || !isFinite(vx)) {
          forwardFromQuatInto(this._fwdVec, [q0, q1, q2, q3]);
          vx = this._fwdVec[0] * speed;
          vy = this._fwdVec[1] * speed;
          vz = this._fwdVec[2] * speed;
        }

        if (entry.lastRecvAt > 0) {
          const arrivalDelta = now - entry.lastRecvAt;
          if (arrivalDelta > 5 && arrivalDelta < 700) {
            const jErr = Math.abs(arrivalDelta - STATE_SEND_MS);
            entry.jitterMs = entry.jitterMs * 0.88 + jErr * 0.12;
            entry.interpDelayMs = Math.max(
              INTERP_BASE_MS,
              Math.min(INTERP_MAX_MS, INTERP_BASE_MS + entry.jitterMs * 1.1)
            );
          }
        }
        entry.lastRecvAt = now;
        entry.lastPacketAt = now;

        const senderTs = typeof state.t === "number" && isFinite(state.t) ? state.t : now;
        const snap = {
          ts: senderTs,
          x: state.x,
          y: state.y,
          z: state.z,
          vx: vx,
          vy: vy,
          vz: vz,
          q: [q0, q1, q2, q3],
          yr: typeof state.yr === "number" && isFinite(state.yr) ? state.yr : 0,
          s: speed,
          st: state.st || 0,
          br: !!state.br,
          hl: !!state.hl,
        };

        const snaps = entry.snapshots;
        if (snaps.length === 0 || snap.ts > snaps[snaps.length - 1].ts) {
          snaps.push(snap);
        } else {
          let inserted = false;
          for (let i = snaps.length - 1; i >= 0; i--) {
            if (snaps[i].ts === snap.ts) {
              snaps[i] = snap;
              inserted = true;
              break;
            }
            if (snaps[i].ts < snap.ts) {
              snaps.splice(i + 1, 0, snap);
              inserted = true;
              break;
            }
          }
          if (!inserted) snaps.unshift(snap);
        }
        while (snaps.length > MAX_SNAPSHOTS) snaps.shift();

        if (!entry.hasPlayhead) {
          entry.playheadTs = snap.ts;
          entry.hasPlayhead = true;
        }

        if (!entry.hasPose) {
          entry.hasPose = true;
          entry.curPos.set(snap.x, snap.y, snap.z);
          entry.prevDesiredPos.x = snap.x;
          entry.prevDesiredPos.y = snap.y;
          entry.prevDesiredPos.z = snap.z;
          entry.hasPrevDesired = true;
          entry.desiredVel.x = vx;
          entry.desiredVel.y = vy;
          entry.desiredVel.z = vz;
          entry.springErrVel.x = 0;
          entry.springErrVel.y = 0;
          entry.springErrVel.z = 0;
          entry.curQuat[0] = q0;
          entry.curQuat[1] = q1;
          entry.curQuat[2] = q2;
          entry.curQuat[3] = q3;
          entry.speed = snap.s;
          entry.steer = snap.st;
          entry.braking = snap.br;
          entry.headlights = snap.hl;
          entry.group.position.copy(entry.curPos);
          entry.group.quaternion.set(q0, q1, q2, q3);
        } else {
          const dx = entry.curPos.x - snap.x;
          const dy = entry.curPos.y - snap.y;
          const dz = entry.curPos.z - snap.z;
          if (dx * dx + dy * dy + dz * dz > 75 * 75) {
            entry.curPos.set(snap.x, snap.y, snap.z);
            entry.prevDesiredPos.x = snap.x;
            entry.prevDesiredPos.y = snap.y;
            entry.prevDesiredPos.z = snap.z;
            entry.springErrVel.x = 0;
            entry.springErrVel.y = 0;
            entry.springErrVel.z = 0;
            entry.curQuat[0] = q0;
            entry.curQuat[1] = q1;
            entry.curQuat[2] = q2;
            entry.curQuat[3] = q3;
            entry.playheadTs = snap.ts - entry.interpDelayMs;
          }
        }
      }
    }

    remove(playerId) {
      const entry = this.vehicles.get(playerId);
      if (!entry) return;
      if (this.engine && this.engine.scene) {
        this.engine.scene.remove(entry.group);
      }
      if (entry.mats) {
        if (entry.mats.body) entry.mats.body.dispose();
        if (entry.mats.map) entry.mats.map.dispose();
        if (entry.mats.redlight) entry.mats.redlight.dispose();
        if (entry.mats.headlight) entry.mats.headlight.dispose();
        if (entry.mats.customTex && entry.mats.customTex.dispose) {
          entry.mats.customTex.dispose();
        }
      }
      if (entry.tagEl && entry.tagEl.parentNode) {
        entry.tagEl.parentNode.removeChild(entry.tagEl);
      }
      this.vehicles.delete(playerId);
    }

    clear() {
      for (const id of Array.from(this.vehicles.keys())) {
        this.remove(id);
      }
      this.playerDesigns.clear();
    }

    _sampleSnapshots(entry, clampedDt) {
      const snaps = entry.snapshots;
      const len = snaps.length;
      if (!len) return false;

      const latest = snaps[len - 1];
      if (!entry.hasPlayhead) {
        entry.playheadTs = latest.ts - entry.interpDelayMs;
        entry.hasPlayhead = true;
      }

      // Advance playhead monotonically; only gentle clock skew adjustments so motion never pulses
      const leadMs = latest.ts - entry.playheadTs;
      if (leadMs > entry.interpDelayMs + 480 || leadMs < -850) {
        entry.playheadTs = latest.ts - entry.interpDelayMs;
        entry.playheadSkew = 1;
      } else {
        const bufferErr = leadMs - entry.interpDelayMs;
        const targetSkew = Math.max(0.95, Math.min(1.06, 1 + bufferErr * 0.00055));
        entry.playheadSkew += (targetSkew - entry.playheadSkew) * 0.1;
        entry.playheadTs += clampedDt * 1000 * entry.playheadSkew;
      }

      const renderTs = entry.playheadTs;
      const desiredPos = this._desiredPos;
      const desiredQuat = this._desiredQuat;

      if (len >= 2 && renderTs < latest.ts) {
        while (snaps.length > 4 && snaps[1].ts <= renderTs) {
          snaps.shift();
        }
        let s0 = snaps[0];
        let s1 = snaps[1] || s0;
        for (let i = 0; i < snaps.length - 1; i++) {
          if (snaps[i].ts <= renderTs && snaps[i + 1].ts >= renderTs) {
            s0 = snaps[i];
            s1 = snaps[i + 1];
            break;
          }
        }
        const spanMs = s1.ts - s0.ts;
        if (spanMs <= 1) {
          desiredPos.x = s1.x;
          desiredPos.y = s1.y;
          desiredPos.z = s1.z;
          desiredQuat[0] = s1.q[0];
          desiredQuat[1] = s1.q[1];
          desiredQuat[2] = s1.q[2];
          desiredQuat[3] = s1.q[3];
          entry.speed = s1.s;
          entry.steer = s1.st;
        } else {
          const u = Math.max(0, Math.min(1, (renderTs - s0.ts) / spanMs));
          const dtSec = Math.min(0.65, spanMs * 0.001);
          const dx = s1.x - s0.x;
          const dy = s1.y - s0.y;
          const dz = s1.z - s0.z;
          if (dx * dx + dy * dy + dz * dz > 50 * 50) {
            desiredPos.x = u > 0.5 ? s1.x : s0.x;
            desiredPos.y = u > 0.5 ? s1.y : s0.y;
            desiredPos.z = u > 0.5 ? s1.z : s0.z;
            const pickQ = u > 0.5 ? s1.q : s0.q;
            desiredQuat[0] = pickQ[0];
            desiredQuat[1] = pickQ[1];
            desiredQuat[2] = pickQ[2];
            desiredQuat[3] = pickQ[3];
          } else {
            // Monotonic tangent-bounded Cubic Hermite Spline (zero overshoot / rubber-banding)
            const u2 = u * u;
            const u3 = u2 * u;
            const h00 = 2 * u3 - 3 * u2 + 1;
            const h10 = (u3 - 2 * u2 + u) * dtSec;
            const h01 = -2 * u3 + 3 * u2;
            const h11 = (u3 - u2) * dtSec;

            const chordVx = dx / dtSec;
            const chordVy = dy / dtSec;
            const chordVz = dz / dtSec;
            const clampTan = (v, chord) => {
              const lim = Math.abs(chord) * 1.45 + 1.2;
              return Math.max(-lim, Math.min(lim, v));
            };
            const v0x = clampTan(s0.vx, chordVx), v1x = clampTan(s1.vx, chordVx);
            const v0y = clampTan(s0.vy, chordVy), v1y = clampTan(s1.vy, chordVy);
            const v0z = clampTan(s0.vz, chordVz), v1z = clampTan(s1.vz, chordVz);

            desiredPos.x = h00 * s0.x + h10 * v0x + h01 * s1.x + h11 * v1x;
            desiredPos.y = h00 * s0.y + h10 * v0y + h01 * s1.y + h11 * v1y;
            desiredPos.z = h00 * s0.z + h10 * v0z + h01 * s1.z + h11 * v1z;
            slerpQuatInto(desiredQuat, s0.q, s1.q, u);
          }
          entry.speed = s0.s + (s1.s - s0.s) * u;
          entry.steer = s0.st + (s1.st - s0.st) * u;
        }
        entry.braking = s1.br;
        entry.headlights = s1.hl;
        return true;
      }

      // Smooth undamped arc coasting when waiting on next packet (zero freezes!)
      const extrapSec = Math.max(0, Math.min(MAX_EXTRAP_SEC, (renderTs - latest.ts) * 0.001));
      const coastDecay = extrapSec > 0.35 ? Math.exp(-0.4 * (extrapSec - 0.35)) : 1;
      const distFactor = extrapSec * (0.5 + 0.5 * coastDecay);
      const midYaw = latest.yr * extrapSec * 0.5;
      const cosY = Math.cos(midYaw);
      const sinY = Math.sin(midYaw);
      const rx = latest.vx * cosY + latest.vz * sinY;
      const rz = -latest.vx * sinY + latest.vz * cosY;
      desiredPos.x = latest.x + rx * distFactor;
      desiredPos.y = latest.y + latest.vy * distFactor;
      desiredPos.z = latest.z + rz * distFactor;
      rotateQuatYawInto(desiredQuat, latest.q, latest.yr * distFactor);
      entry.speed = latest.s * coastDecay;
      entry.steer = latest.st;
      entry.braking = latest.br;
      entry.headlights = latest.hl;
      return true;
    }

    update(dt, camera) {
      if (!this.engine || !camera) return;
      if (!this._projVec) {
        this._projVec = new this.engine.THREE.U();
        this._groundProbePos = new this.engine.THREE.U();
      }
      const clampedDt = Math.max(0.001, Math.min(dt, 0.05));
      const blendRotAlpha = 1 - Math.exp(-20 * clampedDt);
      const localPos = this.engine.localVehicle.position;
      const projVec = this._projVec;
      const groundPos = this._groundProbePos;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const uiEl = document.getElementById("game-ui");
      const uiVisible = uiEl && uiEl.style.display !== "none";
      const tagLayer = uiVisible ? this.ensureNametagContainer() : null;
      const desiredPos = this._desiredPos;
      const desiredQuat = this._desiredQuat;

      // Critically damped spring constants (omega = 22 rad/s -> ~110ms zero-overshoot settle)
      const omega = 22.0;
      const ox = omega * clampedDt;
      const expTerm = 1 / (1 + ox + 0.48 * ox * ox + 0.235 * ox * ox * ox);

      for (const entry of this.vehicles.values()) {
        if (tagLayer && entry.tagEl && entry.tagEl.parentNode !== tagLayer) {
          tagLayer.appendChild(entry.tagEl);
        }
        if (!entry.hasPose) {
          entry.group.visible = false;
          if (entry.tagEl && entry.lastTagShown) {
            entry.tagEl.style.display = "none";
            entry.lastTagShown = false;
          }
          continue;
        }
        entry.group.visible = true;

        this._sampleSnapshots(entry, clampedDt);

        // Throttled smooth ground-clearance safeguard
        entry.groundTick = (entry.groundTick + 1) & 1;
        const distToLocalSq = entry.curPos.distanceToSquared
          ? entry.curPos.distanceToSquared(localPos)
          : Math.pow(entry.curPos.distanceTo(localPos), 2);
        if (entry.groundTick === 0 && this.engine.world && distToLocalSq < 200 * 200) {
          try {
            groundPos.set(desiredPos.x, desiredPos.y, desiredPos.z);
            const ground = this.engine.world.testGround(
              groundPos,
              this._groundProbeState
            );
            let targetGOff = 0;
            if (ground && isFinite(ground.h)) {
              if (desiredPos.y < ground.h - 0.08) {
                targetGOff = ground.h - desiredPos.y;
              } else if (
                ground.r &&
                Math.abs(entry.speed) < 0.8 &&
                desiredPos.y > ground.h + 0.16 &&
                desiredPos.y < ground.h + 1.8
              ) {
                targetGOff = ground.h - desiredPos.y;
              }
            }
            entry.groundOffsetY += (targetGOff - entry.groundOffsetY) * 0.35;
          } catch (_) {}
        } else if (distToLocalSq >= 200 * 200) {
          entry.groundOffsetY *= 0.85;
        }

        const tx = desiredPos.x;
        const ty = desiredPos.y + entry.groundOffsetY;
        const tz = desiredPos.z;

        // Track target trajectory velocity so steady driving has ZERO trailing lag
        if (entry.hasPrevDesired) {
          const dvx = (tx - entry.prevDesiredPos.x) / clampedDt;
          const dvy = (ty - entry.prevDesiredPos.y) / clampedDt;
          const dvz = (tz - entry.prevDesiredPos.z) / clampedDt;
          entry.desiredVel.x += (dvx - entry.desiredVel.x) * 0.45;
          entry.desiredVel.y += (dvy - entry.desiredVel.y) * 0.45;
          entry.desiredVel.z += (dvz - entry.desiredVel.z) * 0.45;
        }
        entry.prevDesiredPos.x = tx;
        entry.prevDesiredPos.y = ty;
        entry.prevDesiredPos.z = tz;
        entry.hasPrevDesired = true;

        const jumpSq =
          (tx - entry.curPos.x) * (tx - entry.curPos.x) +
          (ty - entry.curPos.y) * (ty - entry.curPos.y) +
          (tz - entry.curPos.z) * (tz - entry.curPos.z);

        if (jumpSq > 65 * 65) {
          entry.curPos.set(tx, ty, tz);
          entry.springErrVel.x = 0;
          entry.springErrVel.y = 0;
          entry.springErrVel.z = 0;
          entry.curQuat[0] = desiredQuat[0];
          entry.curQuat[1] = desiredQuat[1];
          entry.curQuat[2] = desiredQuat[2];
          entry.curQuat[3] = desiredQuat[3];
        } else {
          // Advance visual vehicle by target velocity, then critically damp residual position error
          const predX = entry.curPos.x + entry.desiredVel.x * clampedDt;
          const predY = entry.curPos.y + entry.desiredVel.y * clampedDt;
          const predZ = entry.curPos.z + entry.desiredVel.z * clampedDt;

          const errX = predX - tx;
          const errY = predY - ty;
          const errZ = predZ - tz;

          const tempX = (entry.springErrVel.x + omega * errX) * clampedDt;
          const tempY = (entry.springErrVel.y + omega * errY) * clampedDt;
          const tempZ = (entry.springErrVel.z + omega * errZ) * clampedDt;

          entry.springErrVel.x = (entry.springErrVel.x - omega * tempX) * expTerm;
          entry.springErrVel.y = (entry.springErrVel.y - omega * tempY) * expTerm;
          entry.springErrVel.z = (entry.springErrVel.z - omega * tempZ) * expTerm;

          entry.curPos.x = tx + (errX + tempX) * expTerm;
          entry.curPos.y = ty + (errY + tempY) * expTerm;
          entry.curPos.z = tz + (errZ + tempZ) * expTerm;

          slerpQuatInto(entry.curQuat, entry.curQuat, desiredQuat, blendRotAlpha);
        }

        entry.group.position.copy(entry.curPos);
        entry.group.quaternion.set(
          entry.curQuat[0],
          entry.curQuat[1],
          entry.curQuat[2],
          entry.curQuat[3]
        );

        if (entry.mats) {
          entry.mats.redlight.emissiveIntensity = entry.braking ? 0.5 : 0;
          entry.mats.headlight.emissiveIntensity = entry.headlights ? 0.5 : 0;
        }

        const circ = (entry.def && entry.def.wheels.circumference) || 2.1;
        entry.wheelSpin += (entry.speed * clampedDt * Math.PI * 2) / circ;
        for (let i = 0; i < entry.wheelMeshes.length; i++) {
          const wm = entry.wheelMeshes[i];
          const euler = entry.wheelEulers[i];
          if (wm.userData.isFront) {
            euler.y = wm.userData.baseRy + entry.steer;
            euler.z = entry.wheelSpin * wm.userData.spinSign;
            wm.setRotationFromEuler(euler);
          } else {
            wm.rotation.x = entry.wheelSpin;
          }
        }

        const dist = Math.round(Math.sqrt(distToLocalSq));
        if (!uiVisible || dist > 1500) {
          if (entry.lastTagShown) {
            entry.tagEl.style.display = "none";
            entry.lastTagShown = false;
          }
          continue;
        }

        const roofY = entry.vehicleType === "Coach" ? 3.2 : 1.9;
        projVec.set(entry.curPos.x, entry.curPos.y + roofY, entry.curPos.z);
        projVec.project(camera);

        if (projVec.z > 1 || projVec.z < -1) {
          if (entry.lastTagShown) {
            entry.tagEl.style.display = "none";
            entry.lastTagShown = false;
          }
        } else {
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          if (sx < -80 || sx > w + 80 || sy < -50 || sy > h + 50) {
            if (entry.lastTagShown) {
              entry.tagEl.style.display = "none";
              entry.lastTagShown = false;
            }
          } else {
            if (!entry.lastTagShown) {
              entry.tagEl.style.display = "flex";
              entry.lastTagShown = true;
            }
            const nextTransform =
              "translate(-50%, -100%) translate(" +
              sx.toFixed(1) +
              "px, " +
              sy.toFixed(1) +
              "px)";
            if (nextTransform !== entry.lastTagTransform) {
              entry.tagEl.style.transform = nextTransform;
              entry.lastTagTransform = nextTransform;
            }
            const nextHtml =
              '<span class="mp-tag-dot" style="background:' +
              entry.color +
              '"></span><span class="mp-tag-name">' +
              escapeHtml(entry.name) +
              '</span><span class="mp-tag-dist">' +
              formatDist(dist) +
              "</span>";
            if (nextHtml !== entry.lastTagHtml) {
              entry.tagEl.innerHTML = nextHtml;
              entry.lastTagHtml = nextHtml;
            }
          }
        }
      }
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDist(meters) {
    if (meters >= 1000) return (meters / 1000).toFixed(1) + " km";
    return meters + " m";
  }

  class SlowRoadsMultiplayer {
    constructor() {
      this.engine = null;
      this.sceneController = null;
      this.remoteVehicles = new RemoteVehicleManager();
      this.wsClient = null;
      this.listeners = new Set();

      const savedName = window.localStorage.getItem("sr_mp_name");
      this.playerName =
        savedName || "Driver-" + Math.floor(100 + Math.random() * 900);
      this.playerId = makeId("p_");

      this.state = {
        inRoom: false,
        isHost: false,
        localPingMs: 0,
        roomCode: "",
        namespace: "",
        broker: "",
        wsConnected: false,
        busy: false,
        error: "",
        status: "",
        modalOpen: false,
        room: null,
        players: [],
        publicRooms: [],
        loadingPublicRooms: false,
        localPlayerId: this.playerId,
        playerName: this.playerName,
        mixedTerrainActive: false,
        currentWeatherLabel: "",
        localSlot: 0,
      };

      this.remoteStates = new Map();
      this.playerRoster = new Map();
      this.lastStateSentAt = 0;
      this._prevSentPos = null;
      this._prevSentTs = 0;
      this._prevSentYaw = 0;
      this._smoothSendVel = { x: 0, y: 0, z: 0 };
      this.stateSendTimer = null;
      this.heartbeatTimer = null;
      this.distRefreshTimer = null;
      this.pingTimer = null;
      this.lastMixedSection = -1;
      this._pendingSpawnSlot = null;
      this._pendingWeatherApply = null;
      this._suppressVehicleBroadcast = false;
      this._suppressWorldBroadcast = false;

      window.addEventListener("beforeunload", () => {
        this._cleanupOnUnload();
      });
    }

    getWeatherPresets() {
      return WEATHER_PRESETS;
    }

    subscribe(fn) {
      this.listeners.add(fn);
      fn(this.getSnapshot());
      return () => this.listeners.delete(fn);
    }

    _emit() {
      const snap = this.getSnapshot();
      for (const fn of this.listeners) fn(snap);
    }

    getSnapshot() {
      return {
        ...this.state,
        players: this.state.players.slice(),
        publicRooms: this.state.publicRooms.slice(),
      };
    }

    isWeatherLocked() {
      if (!this.state.inRoom || !this.state.room) return false;
      return !!(
        this.state.room.visibility === "public" ||
        this.state.room.lockWeather ||
        this.state.room.mixedTerrain
      );
    }

    isVehicleLocked() {
      if (!this.state.inRoom || !this.state.room) return false;
      return !!this.state.room.lockVehicle;
    }

    setModalOpen(open) {
      this.state.modalOpen = !!open;
      this.state.error = "";
      if (open && !this.state.inRoom) {
        this.refreshPublicRooms();
      }
      if (this.engine && this.engine.input) {
        if (open) {
          this.engine.input.lockKeys();
        } else {
          this.engine.input.unlockKeys();
        }
      }
      this._emit();
    }

    async refreshPublicRooms() {
      this.state.loadingPublicRooms = true;
      this._emit();
      try {
        this.state.publicRooms = await MantleDB.listPublicRooms();
      } catch (_) {
        this.state.publicRooms = [];
      }
      this.state.loadingPublicRooms = false;
      this._emit();
    }

    setPlayerName(name) {
      const clean = String(name || "")
        .trim()
        .slice(0, 18);
      this.playerName = clean || "Driver";
      this.state.playerName = this.playerName;
      window.localStorage.setItem("sr_mp_name", this.playerName);
      if (this.state.inRoom && this.playerRoster.has(this.playerId)) {
        const me = this.playerRoster.get(this.playerId);
        me.name = this.playerName;
        me.lastSeen = Date.now();
        this._rebuildPlayerList();
        MantleDB.putPlayer(this.state.roomCode, me).catch(() => {});
        this._publishEvent({ type: "playerUpdate", player: me });
      }
      this._emit();
    }

    bindEngine(engine) {
      this.engine = engine;
      this.remoteVehicles.setEngine(engine);

      engine.vehicleConfig.addListener("type", (newType) => {
        if (window.SRGarage) {
          window.SRGarage.applyToLocalVehicle();
        }
        if (this._suppressVehicleBroadcast || !this.state.inRoom) return;
        const me = this.playerRoster.get(this.playerId);
        if (me) {
          me.vehicle = newType;
          me.lastSeen = Date.now();
          this._rebuildPlayerList();
          MantleDB.putPlayer(this.state.roomCode, me).catch(() => {});
          this._publishEvent({ type: "playerUpdate", player: me });
        }
        if (this.state.isHost && this.state.room) {
          this.state.room.vehicle = newType;
          this.state.room.updatedAt = Date.now();
          MantleDB.putRoom(this.state.roomCode, this.state.room).catch(() => {});
          this._publishEvent({ type: "roomUpdate", room: this.state.room });
        }
      });

      const onWorldSettingChange = () => {
        if (this._suppressWorldBroadcast || !this.state.inRoom || !this.state.isHost) {
          return;
        }
        if (!this.state.room) return;
        this.state.room.seed = engine.getSeed();
        this.state.room.sceneName = engine.sceneConfig.value.sceneName;
        this.state.room.topography = engine.sceneConfig.value.topography;
        this.state.room.skin = engine.sceneConfig.value.skin;
        this.state.room.weatherIndex = engine.sceneConfig.value.weatherIndex;
        this.state.room.updatedAt = Date.now();
        MantleDB.putRoom(this.state.roomCode, this.state.room).catch(() => {});
        this._publishEvent({ type: "roomUpdate", room: this.state.room });
      };

      engine.sceneConfig.addListener("seed", onWorldSettingChange);
      engine.sceneConfig.addListener("sceneName", onWorldSettingChange);
      engine.sceneConfig.addListener("topography", onWorldSettingChange);
      engine.sceneConfig.addListener("skin", onWorldSettingChange);
      engine.sceneConfig.addListener("weatherIndex", onWorldSettingChange);
    }

    setSceneController(sc) {
      this.sceneController = sc;
    }

    async syncLocalDesigns() {
      if (!this.state.inRoom || !this.state.roomCode || !window.SRGarage) return;
      const all = window.SRGarage.getAllDesigns();
      if (!all || !Object.keys(all).length) return;
      try {
        await MantleDB.putDesign(this.state.roomCode, this.playerId, all);
        this._publishEvent({ type: "designUpdate", id: this.playerId });
      } catch (_) {}
    }

    async _fetchRemoteDesign(playerId) {
      if (!this.state.inRoom || !this.state.roomCode) return;
      const doc = await MantleDB.getDesign(this.state.roomCode, playerId);
      if (doc && doc.designs) {
        this.remoteVehicles.setPlayerDesigns(playerId, doc.designs);
      }
    }

    async _connectWebSocket(code, preferredBroker = null) {
      if (this.wsClient) {
        this.wsClient.close();
        this.wsClient = null;
      }
      const ns = getNamespace(code);
      const brokers = preferredBroker
        ? [
            preferredBroker,
            ...PUBLIC_WS_BROKERS.filter((b) => b !== preferredBroker),
          ]
        : PUBLIC_WS_BROKERS.slice();

      let lastErr = null;
      for (const url of brokers) {
        const client = new MqttWsClient({
          url: url,
          clientId: "sr_" + code + "_" + this.playerId.slice(0, 10),
          willTopic: ns + "/events",
          willPayload: JSON.stringify({ type: "leave", id: this.playerId }),
          onMessage: (topic, payload) => this._handleWsMessage(topic, payload),
          onClose: () => {
            if (this.state.inRoom) {
              this.state.wsConnected = false;
              this.state.status = "Reconnecting WebSocket...";
              this._emit();
              setTimeout(() => {
                if (this.state.inRoom && !this.state.wsConnected) {
                  this._connectWebSocket(
                    this.state.roomCode,
                    this.state.broker
                  ).catch(() => {});
                }
              }, 2500);
            }
          },
        });
        try {
          await client.connect(5000);
          client.subscribe(ns + "/#");
          this.wsClient = client;
          this.state.broker = url;
          this.state.wsConnected = true;
          return url;
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr || new Error("Could not connect to public WebSocket broker");
    }

    async hostGame(opts = {}) {
      if (!this.engine) return;
      if (this.state.inRoom) await this.leaveGame();

      const {
        vehicle,
        lockVehicle = false,
        lockWeather = false,
        visibility = "public",
        presetId = "summer-day",
        topography,
        seed,
        randomizeSeed = false,
      } = opts;

      const preset =
        WEATHER_PRESETS.find((p) => p.id === presetId) || WEATHER_PRESETS[0];

      this.state.busy = true;
      this.state.error = "";
      this.state.status = "Creating room in MantleDB...";
      this._emit();

      try {
        let targetSeed = String(seed || this.engine.getSeed() || "")
          .trim()
          .replace(/[?\s]+/g, "");
        if (randomizeSeed || !targetSeed) {
          targetSeed = Date.now().toString(16).substring(3);
        }

        const targetScene = preset.sceneName || "Hills";
        const targetTopo =
          topography || this.engine.sceneConfig.value.topography || "normal";
        const targetSkin = preset.skin || "default";
        const targetWeatherIdx =
          typeof preset.weatherIndex === "number" ? preset.weatherIndex : 1;
        const isMixed = !!preset.isMixed;

        this._suppressWorldBroadcast = true;
        const curSeed = this.engine.getSeed();
        const curCfg = this.engine.sceneConfig.value;
        const worldChanged =
          targetSeed !== curSeed ||
          targetScene !== curCfg.sceneName ||
          targetTopo !== curCfg.topography;

        if (targetSeed !== curSeed) {
          this.engine.setSeed(targetSeed, false);
          this.engine.sceneConfig.set("seed", targetSeed, true);
        }
        this.engine.sceneConfig.set("sceneName", targetScene, true);
        this.engine.sceneConfig.set("topography", targetTopo, true);
        if (this.sceneController && worldChanged) {
          this.engine.sceneConfig.set("skin", targetSkin, true);
          this.engine.sceneConfig.set("weatherIndex", targetWeatherIdx, true);
          this._pendingWeatherApply = {
            skin: targetSkin,
            weatherIndex: targetWeatherIdx,
          };
          this.sceneController.regenerateAll();
        } else if (this.sceneController) {
          this._pendingWeatherApply = null;
          this.engine.sceneConfig.set("skin", targetSkin);
          this.engine.sceneConfig.set("weatherIndex", targetWeatherIdx);
        } else {
          this.engine.sceneConfig.set("skin", targetSkin, true);
          this.engine.sceneConfig.set("weatherIndex", targetWeatherIdx, true);
          this._pendingWeatherApply = {
            skin: targetSkin,
            weatherIndex: targetWeatherIdx,
          };
        }
        this._suppressWorldBroadcast = false;

        const selectedVehicle =
          vehicle || this.engine.vehicleConfig.value.type || "Roadster";
        this._suppressVehicleBroadcast = true;
        this.engine.vehicleConfig.set("type", selectedVehicle);
        this._suppressVehicleBroadcast = false;

        let code = "";
        for (let attempt = 0; attempt < 6; attempt++) {
          const candidate = String(Math.floor(1000 + Math.random() * 9000));
          const existing = await MantleDB.getRoom(candidate).catch(() => null);
          if (!existing) {
            code = candidate;
            break;
          }
          const existingPlayers = await MantleDB.getActivePlayers(
            candidate
          ).catch(() => []);
          if (
            existingPlayers.length === 0 &&
            Date.now() - (existing.updatedAt || 0) > 1800000
          ) {
            code = candidate;
            break;
          }
        }
        if (!code) {
          code = String(Math.floor(1000 + Math.random() * 9000));
        }

        const ns = getNamespace(code);
        this.state.status = "Connecting to public WebSocket...";
        this._emit();
        const brokerUrl = await this._connectWebSocket(code);

        const now = Date.now();
        const hostNode =
          (this.engine.worldState && this.engine.worldState.vehicleIndex) || 0;
        const roomObj = {
          code: code,
          namespace: ns,
          hostId: this.playerId,
          hostName: this.playerName,
          visibility: visibility === "private" ? "private" : "public",
          vehicle: selectedVehicle,
          lockVehicle: !!lockVehicle,
          lockWeather: visibility === "public" || !!lockWeather || isMixed,
          mixedTerrain: isMixed,
          presetId: preset.id,
          weatherLabel: preset.label,
          seed: targetSeed,
          sceneName: targetScene,
          topography: targetTopo,
          skin: targetSkin,
          weatherIndex: targetWeatherIdx,
          hostNode: hostNode,
          broker: brokerUrl,
          maxPlayers: MAX_PLAYERS,
          createdAt: now,
          updatedAt: now,
        };

        const hostPlayer = {
          id: this.playerId,
          name: this.playerName,
          isHost: true,
          slot: 0,
          pingMs: 0,
          vehicle: selectedVehicle,
          color: PLAYER_COLORS[0],
          joinedAt: now,
          lastSeen: now,
        };

        await MantleDB.putRoom(code, roomObj);
        await MantleDB.putPlayer(code, hostPlayer);
        if (roomObj.visibility === "public") {
          await MantleDB.putPublicRoom(this._makePublicSummary(roomObj, 1)).catch(
            () => {}
          );
        }

        this.playerRoster.clear();
        this.remoteStates.clear();
        this.playerRoster.set(this.playerId, hostPlayer);
        this.lastMixedSection = Math.floor(hostNode / MIXED_SECTION_NODES);
        this.state.localSlot = 0;

        this.state.inRoom = true;
        this.state.isHost = true;
        this.state.roomCode = code;
        this.state.namespace = ns;
        this.state.room = roomObj;
        this.state.mixedTerrainActive = isMixed;
        this.state.currentWeatherLabel = preset.label;
        this.state.busy = false;
        this.state.status = "Room " + code + " active";
        this._queueLaneSpawn(hostNode, 0);
        this._rebuildPlayerList();
        this._startLoops();
        this._publishEvent({ type: "join", player: hostPlayer });
        this.syncLocalDesigns();
        this._emit();
        return true;
      } catch (err) {
        if (this.wsClient) {
          this.wsClient.close();
          this.wsClient = null;
        }
        this.state.busy = false;
        this.state.wsConnected = false;
        this.state.error = err.message || "Failed to host room";
        this.state.status = "";
        this._emit();
        return false;
      }
    }

    _makePublicSummary(roomObj, playerCount) {
      return {
        code: roomObj.code,
        hostName: roomObj.hostName,
        vehicle: roomObj.vehicle,
        sceneName: roomObj.sceneName,
        topography: roomObj.topography,
        weatherLabel: roomObj.weatherLabel || "Summer • Day",
        mixedTerrain: !!roomObj.mixedTerrain,
        lockVehicle: !!roomObj.lockVehicle,
        playerCount: playerCount,
        maxPlayers: MAX_PLAYERS,
        updatedAt: Date.now(),
      };
    }

    async setRoomVisibility(vis) {
      if (!this.state.inRoom || !this.state.isHost || !this.state.room) return;
      const nextVis = vis === "private" ? "private" : "public";
      this.state.room.visibility = nextVis;
      if (nextVis === "public") this.state.room.lockWeather = true;
      this.state.room.updatedAt = Date.now();
      await MantleDB.putRoom(this.state.roomCode, this.state.room).catch(() => {});
      if (nextVis === "public") {
        await MantleDB.putPublicRoom(
          this._makePublicSummary(this.state.room, this.state.players.length || 1)
        ).catch(() => {});
      } else {
        await MantleDB.deletePublicRoom(this.state.roomCode).catch(() => {});
      }
      this._publishEvent({ type: "roomUpdate", room: this.state.room });
      this._emit();
    }

    async joinGame(rawCode) {
      if (!this.engine) return false;
      const code = String(rawCode || "").trim();
      if (!/^\d{4}$/.test(code)) {
        this.state.error = "Enter a valid 4-digit room code";
        this._emit();
        return false;
      }

      if (this.state.inRoom) await this.leaveGame();

      this.state.busy = true;
      this.state.error = "";
      this.state.status = "Retrieving room " + code + " from MantleDB...";
      this._emit();

      try {
        const room = await MantleDB.getRoom(code);
        if (!room) {
          throw new Error("Room " + code + " not found");
        }

        const activePlayers = await MantleDB.getActivePlayers(code);
        const alreadyIn = activePlayers.some((p) => p.id === this.playerId);
        if (!alreadyIn && activePlayers.length >= MAX_PLAYERS) {
          throw new Error("Room is full (max " + MAX_PLAYERS + " players)");
        }

        this.state.status = "Connecting to public WebSocket...";
        this._emit();
        const brokerUrl = await this._connectWebSocket(code, room.broker);

        const usedColors = new Set(activePlayers.map((p) => p.color));
        const usedSlots = new Set(
          activePlayers.map((p) => (typeof p.slot === "number" ? p.slot : 0))
        );
        let assignedSlot = 1;
        while (usedSlots.has(assignedSlot) && assignedSlot < MAX_PLAYERS) {
          assignedSlot++;
        }
        if (assignedSlot >= MAX_PLAYERS) assignedSlot = activePlayers.length % MAX_PLAYERS;

        const assignedColor =
          PLAYER_COLORS.find((c) => !usedColors.has(c)) ||
          PLAYER_COLORS[activePlayers.length % PLAYER_COLORS.length];

        const now = Date.now();
        const joinPlayer = {
          id: this.playerId,
          name: this.playerName,
          isHost: false,
          slot: assignedSlot,
          pingMs: 0,
          vehicle: room.vehicle || "Roadster",
          color: assignedColor,
          joinedAt: now,
          lastSeen: now,
        };

        await MantleDB.putPlayer(code, joinPlayer);

        this.playerRoster.clear();
        this.remoteStates.clear();
        for (const p of activePlayers) {
          this.playerRoster.set(p.id, p);
          if (p.id !== this.playerId) {
            this._fetchRemoteDesign(p.id);
          }
        }
        this.playerRoster.set(this.playerId, joinPlayer);

        this.state.inRoom = true;
        this.state.isHost = false;
        this.state.localSlot = assignedSlot;
        this.state.roomCode = code;
        this.state.namespace = getNamespace(code);
        this.state.broker = brokerUrl;
        this.state.room = room;
        this.state.mixedTerrainActive = !!room.mixedTerrain;
        this.state.currentWeatherLabel = room.weatherLabel || "";
        this.state.busy = false;
        this.state.status = "Joined room " + code;

        this._applyRoomSettings(room, true, assignedSlot);
        this._rebuildPlayerList();
        this._startLoops();
        this._publishEvent({ type: "join", player: joinPlayer });
        this.syncLocalDesigns();
        this._sendVehicleState(true);
        this._emit();
        return true;
      } catch (err) {
        if (this.wsClient) {
          this.wsClient.close();
          this.wsClient = null;
        }
        this.state.busy = false;
        this.state.wsConnected = false;
        this.state.error = err.message || "Failed to join room";
        this.state.status = "";
        this._emit();
        return false;
      }
    }

    _isWorldReady() {
      const sc = this.sceneController;
      if (!sc || !sc.initialised) return false;
      if (sc.loadStages && sc.loadStages.length > 0) return false;
      return true;
    }

    _tryApplyPendingWeather() {
      if (!this._pendingWeatherApply || !this._isWorldReady() || !this.engine) {
        return;
      }
      const { skin, weatherIndex } = this._pendingWeatherApply;
      this._pendingWeatherApply = null;
      this._suppressWorldBroadcast = true;
      try {
        if (skin) {
          this.engine.sceneConfig.set("skin", skin, true);
          if (this.engine.world && this.engine.world.setSceneSkin) {
            this.engine.world.setSceneSkin(skin);
          }
        }
        if (typeof weatherIndex === "number") {
          this.engine.sceneConfig.set("weatherIndex", weatherIndex, true);
          if (this.engine.world && this.engine.world.setSceneWeatherIndex) {
            this.engine.world.setSceneWeatherIndex(weatherIndex);
          }
        }
      } catch (_) {}
      this._suppressWorldBroadcast = false;
    }

    _queueLaneSpawn(nodeIndex, slot) {
      this._pendingSpawnSlot = {
        nodeIndex: typeof nodeIndex === "number" ? nodeIndex : 0,
        slot: typeof slot === "number" ? slot : 0,
      };
      this._tryApplyPendingLaneSpawn();
    }

    _tryApplyPendingLaneSpawn() {
      if (!this._pendingSpawnSlot) return;
      if (!this._isWorldReady() || !this.engine || !this.sceneController) {
        return;
      }
      const vc = this.sceneController.vehicleController;
      const lv = this.engine.localVehicle;
      if (!vc || !vc.hasInit || !lv) return;
      if (vc.update === vc.updatePass) return;
      const needWheels = lv.bike ? 2 : 4;
      if (!vc.wheels || !vc.wheels.children || vc.wheels.children.length < needWheels) {
        return;
      }
      const ws = this.engine.worldState;
      const curNode = ws && ws.vehicleNode;
      if (!curNode || !curNode.p || !curNode.next) return;

      const { nodeIndex, slot } = this._pendingSpawnSlot;
      // If world is still regenerating toward target node, wait unless already close
      if (nodeIndex > 5 && Math.abs(curNode.i - nodeIndex) > 14) return;

      let targetNode = curNode;
      while (targetNode.i < nodeIndex && targetNode.next && targetNode.next.next) {
        targetNode = targetNode.next;
      }
      while (targetNode.i > nodeIndex && targetNode.prev) {
        targetNode = targetNode.prev;
      }

      // Slots 0 (host) & 1: front row; Slots 2 & 3: back row (1 node = 10m behind)
      if (slot >= 2 && targetNode.prev) {
        targetNode = targetNode.prev;
      }
      if (!targetNode.next && targetNode.prev) {
        targetNode = targetNode.prev;
      }
      if (!targetNode.p || !targetNode.next) return;

      const da = targetNode.next.da / 2;
      const yaw = Math.PI / 2 - (targetNode.a - da);
      // Local +X is LEFT lane (+1.55m), -X is RIGHT lane (-1.55m)
      const isLeftLane = slot % 2 === 0;
      const latOffset = isLeftLane ? 1.55 : -1.55;
      const px = targetNode.p.x + Math.cos(yaw) * latOffset;
      const pz = targetNode.p.z - Math.sin(yaw) * latOffset;

      vc.resetToNode(targetNode);
      vc.setPose(px, targetNode.p.y + 0.15, pz, yaw, true);
      if (vc.pPos && lv.position) vc.pPos.copy(lv.position);
      this._pendingSpawnSlot = null;
      this._sendVehicleState(true);
    }

    _applyRoomSettings(room, isInitialJoin = false, slot = 0) {
      if (!this.engine || !room) return;

      this._suppressVehicleBroadcast = true;
      if (room.vehicle && (isInitialJoin || room.lockVehicle)) {
        this.engine.vehicleConfig.set("type", room.vehicle);
        const me = this.playerRoster.get(this.playerId);
        if (me) me.vehicle = room.vehicle;
      }
      this._suppressVehicleBroadcast = false;

      const curSeed = this.engine.getSeed();
      const curCfg = this.engine.sceneConfig.value;
      const worldChanged =
        (room.seed && room.seed !== curSeed) ||
        (room.sceneName && room.sceneName !== curCfg.sceneName) ||
        (room.topography && room.topography !== curCfg.topography);

      this._suppressWorldBroadcast = true;
      if (worldChanged) {
        if (room.seed) {
          this.engine.setSeed(room.seed, false);
          this.engine.sceneConfig.set("seed", room.seed, true);
        }
        if (room.sceneName) {
          this.engine.sceneConfig.set("sceneName", room.sceneName, true);
        }
        if (room.topography) {
          this.engine.sceneConfig.set("topography", room.topography, true);
        }
        if (room.skin) {
          this.engine.sceneConfig.set("skin", room.skin, true);
        }
        if (typeof room.weatherIndex === "number") {
          this.engine.sceneConfig.set("weatherIndex", room.weatherIndex, true);
        }
        if (typeof room.hostNode === "number" && room.hostNode > 5) {
          const key = this.engine.sceneConfig.getConfigKey() + "_node";
          window.localStorage.setItem(key, String(room.hostNode));
          this.engine.sceneConfig.initialNode = room.hostNode;
          this.engine.sceneConfig.accumulatedProgress = 0;
        } else {
          const key = this.engine.sceneConfig.getConfigKey() + "_node";
          window.localStorage.setItem(key, "0");
          this.engine.sceneConfig.initialNode = 0;
          this.engine.sceneConfig.accumulatedProgress = 0;
        }
        this._pendingWeatherApply = {
          skin: room.skin || "default",
          weatherIndex:
            typeof room.weatherIndex === "number" ? room.weatherIndex : 1,
        };
        if (this.sceneController) {
          this.sceneController.regenerateAll();
        }
        this._queueLaneSpawn(room.hostNode || 0, slot);
      } else if (isInitialJoin) {
        if (room.skin && room.skin !== curCfg.skin) {
          this.engine.sceneConfig.set("skin", room.skin);
        }
        if (
          typeof room.weatherIndex === "number" &&
          room.weatherIndex !== curCfg.weatherIndex
        ) {
          this.engine.sceneConfig.set("weatherIndex", room.weatherIndex);
        }
        if (
          this.sceneController &&
          this.sceneController.vehicleController
        ) {
          const targetIdx = typeof room.hostNode === "number" ? room.hostNode : 0;
          this._warpToNode(targetIdx);
          this._queueLaneSpawn(targetIdx, slot);
        }
      }
      this._suppressWorldBroadcast = false;
    }

    _warpToNode(targetNodeIndex) {
      if (
        !this.engine ||
        !this.sceneController ||
        !this.sceneController.vehicleController
      ) {
        return;
      }
      const ws = this.engine.worldState;
      let node = ws.head;
      while (node && node.i < targetNodeIndex && node.next && node.next.next) {
        node = node.next;
      }
      if (!node.next && node.prev) node = node.prev;
      if (node && node.next && Math.abs(node.i - targetNodeIndex) <= 10) {
        this.sceneController.vehicleController.resetToNode(node);
      } else {
        const key = this.engine.sceneConfig.getConfigKey() + "_node";
        window.localStorage.setItem(key, String(Math.max(0, targetNodeIndex)));
        this.sceneController.regenerateAll();
      }
    }

    warpToPlayer(playerId) {
      const remoteState = this.remoteStates.get(playerId);
      if (remoteState && typeof remoteState.node === "number") {
        this._warpToNode(remoteState.node);
        return;
      }
      if (
        remoteState &&
        typeof remoteState.x === "number" &&
        this.sceneController &&
        this.sceneController.vehicleController
      ) {
        this.sceneController.vehicleController.setPose(
          remoteState.x,
          remoteState.y + 0.5,
          remoteState.z,
          remoteState.ry || 0,
          true
        );
      }
    }

    setHostVehicle(vehicleType, lockVehicle) {
      if (!this.state.inRoom || !this.state.isHost || !this.engine) return;
      this._suppressVehicleBroadcast = true;
      this.engine.vehicleConfig.set("type", vehicleType);
      this._suppressVehicleBroadcast = false;

      const me = this.playerRoster.get(this.playerId);
      if (me) {
        me.vehicle = vehicleType;
        me.lastSeen = Date.now();
        this._rebuildPlayerList();
        MantleDB.putPlayer(this.state.roomCode, me).catch(() => {});
        this._publishEvent({ type: "playerUpdate", player: me });
      }
      if (this.state.room) {
        this.state.room.vehicle = vehicleType;
        if (typeof lockVehicle === "boolean") {
          this.state.room.lockVehicle = lockVehicle;
        }
        this.state.room.updatedAt = Date.now();
        MantleDB.putRoom(this.state.roomCode, this.state.room).catch(() => {});
        if (this.state.room.visibility === "public") {
          MantleDB.putPublicRoom(
            this._makePublicSummary(
              this.state.room,
              this.state.players.length || 1
            )
          ).catch(() => {});
        }
        this._publishEvent({ type: "roomUpdate", room: this.state.room });
      }
      this._emit();
    }

    async leaveGame() {
      const code = this.state.roomCode;
      const wasHost = this.state.isHost;
      this._stopLoops();
      this._pendingSpawnSlot = null;
      this._pendingWeatherApply = null;
      if (this.wsClient && code) {
        this._publishEvent({ type: "leave", id: this.playerId });
        this.wsClient.close();
        this.wsClient = null;
      }
      if (code) {
        MantleDB.deletePlayer(code, this.playerId, false);
        if (wasHost) {
          MantleDB.deletePublicRoom(code, false);
        }
      }
      this.remoteVehicles.clear();
      this.playerRoster.clear();
      this.remoteStates.clear();

      this.state.inRoom = false;
      this.state.isHost = false;
      this.state.roomCode = "";
      this.state.namespace = "";
      this.state.broker = "";
      this.state.wsConnected = false;
      this.state.room = null;
      this.state.players = [];
      this.state.mixedTerrainActive = false;
      this.state.currentWeatherLabel = "";
      this.state.status = "";
      this.state.error = "";
      this._emit();
    }

    _cleanupOnUnload() {
      if (!this.state.inRoom || !this.state.roomCode) return;
      try {
        this._publishEvent({ type: "leave", id: this.playerId });
        if (this.wsClient) this.wsClient.close();
      } catch (_) {}
      MantleDB.deletePlayer(this.state.roomCode, this.playerId, true);
      if (this.state.isHost) {
        MantleDB.deletePublicRoom(this.state.roomCode, true);
      }
    }

    _publishEvent(obj) {
      if (!this.wsClient || !this.wsClient.connected || !this.state.namespace) {
        return;
      }
      this.wsClient.publish(
        this.state.namespace + "/events",
        JSON.stringify(obj)
      );
    }

    _handleWsMessage(topic, payloadStr) {
      let msg;
      try {
        msg = JSON.parse(payloadStr);
      } catch (_) {
        return;
      }
      if (!msg || !this.state.inRoom) return;

      if (topic.endsWith("/state")) {
        if (!msg.id || msg.id === this.playerId) return;
        this.remoteStates.set(msg.id, msg);
        let p = this.playerRoster.get(msg.id);
        if (!p && this.playerRoster.size < MAX_PLAYERS) {
          p = {
            id: msg.id,
            name: msg.n || "Driver",
            isHost: this.state.room && this.state.room.hostId === msg.id,
            vehicle: msg.v || "Roadster",
            color:
              PLAYER_COLORS[this.playerRoster.size % PLAYER_COLORS.length],
            joinedAt: Date.now(),
            lastSeen: Date.now(),
          };
          this.playerRoster.set(msg.id, p);
          this._fetchRemoteDesign(msg.id);
          this._rebuildPlayerList();
        } else if (p) {
          p.lastSeen = Date.now();
          if (msg.v && p.vehicle !== msg.v) {
            p.vehicle = msg.v;
            this._rebuildPlayerList();
          }
          if (msg.n && p.name !== msg.n) {
            p.name = msg.n;
            this._rebuildPlayerList();
          }
        }
        if (p) {
          if (typeof msg.ping === "number") p.pingMs = msg.ping;
          this.remoteVehicles.upsertState(p, msg);
        }
      } else if (topic.endsWith("/events")) {
        if (msg.type === "ping" && msg.from && msg.from !== this.playerId) {
          this._publishEvent({
            type: "pong",
            to: msg.from,
            from: this.playerId,
            t: msg.t,
          });
          return;
        }
        if (msg.type === "pong" && msg.to === this.playerId && typeof msg.t === "number") {
          const rtt = Math.max(1, Date.now() - msg.t);
          const peer = this.playerRoster.get(msg.from);
          if (peer) {
            peer.pingMs = peer.pingMs ? Math.round(peer.pingMs * 0.6 + rtt * 0.4) : rtt;
          }
          // Self ping in P2P MQTT mode reflects RTT to fastest/host responder
          const me = this.playerRoster.get(this.playerId);
          this.state.localPingMs = this.state.localPingMs
            ? Math.round(this.state.localPingMs * 0.65 + rtt * 0.35)
            : rtt;
          if (me) me.pingMs = this.state.localPingMs;
          return;
        }
        if (msg.type === "join" && msg.player) {
          if (msg.player.id === this.playerId) return;
          if (
            this.playerRoster.has(msg.player.id) ||
            this.playerRoster.size < MAX_PLAYERS
          ) {
            msg.player.lastSeen = Date.now();
            this.playerRoster.set(msg.player.id, msg.player);
            this._fetchRemoteDesign(msg.player.id);
            this._rebuildPlayerList();
            this._sendVehicleState(true);
          }
        } else if (msg.type === "playerUpdate" && msg.player) {
          if (msg.player.id === this.playerId) return;
          if (this.playerRoster.has(msg.player.id)) {
            msg.player.lastSeen = Date.now();
            this.playerRoster.set(msg.player.id, msg.player);
            const st = this.remoteStates.get(msg.player.id);
            this.remoteVehicles.upsertState(msg.player, st);
            this._rebuildPlayerList();
          }
        } else if (msg.type === "designUpdate" && msg.id) {
          if (msg.id === this.playerId) return;
          this._fetchRemoteDesign(msg.id);
        } else if (msg.type === "mixedTransition") {
          if (this.state.isHost) return;
          this._applyMixedTransition(msg);
        } else if (msg.type === "leave" && msg.id) {
          if (msg.id === this.playerId) return;
          this.playerRoster.delete(msg.id);
          this.remoteStates.delete(msg.id);
          this.remoteVehicles.remove(msg.id);
          this._rebuildPlayerList();
        } else if (msg.type === "roomUpdate" && msg.room) {
          if (this.state.isHost) return;
          this.state.room = msg.room;
          if (msg.room.lockVehicle && msg.room.vehicle) {
            this._suppressVehicleBroadcast = true;
            this.engine.vehicleConfig.set("type", msg.room.vehicle);
            const me = this.playerRoster.get(this.playerId);
            if (me) {
              me.vehicle = msg.room.vehicle;
              MantleDB.putPlayer(this.state.roomCode, me).catch(() => {});
            }
            this._suppressVehicleBroadcast = false;
          }
          this._emit();
        }
      }
    }

    _pickRandomMixedPreset() {
      const hillsPresets = WEATHER_PRESETS.filter(
        (p) => p.sceneName === "Hills" && !p.isMixed
      );
      const curSkin = this.engine.sceneConfig.value.skin;
      const curW = this.engine.sceneConfig.value.weatherIndex;
      const candidates = hillsPresets.filter(
        (p) => p.skin !== curSkin || p.weatherIndex !== curW
      );
      const pool = candidates.length ? candidates : hillsPresets;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    _applyMixedTransition(msg) {
      if (!this.engine || !msg) return;
      this.state.currentWeatherLabel = "Mixed • " + (msg.label || msg.skin);
      this._emit();
      if (this.engine.triggerMixedTerrainTransition) {
        this.engine.triggerMixedTerrainTransition(
          msg.skin,
          msg.weatherKey,
          msg.weatherIndex
        );
      }
    }

    _checkMixedTerrainSection() {
      if (
        !this.state.inRoom ||
        !this.state.room ||
        !this.state.room.mixedTerrain ||
        !this.state.isHost ||
        !this._isWorldReady() ||
        !this.engine ||
        !this.engine.worldState
      ) {
        return;
      }
      const idx = this.engine.worldState.vehicleIndex || 0;
      const section = Math.floor(idx / MIXED_SECTION_NODES);
      if (this.lastMixedSection < 0) {
        this.lastMixedSection = section;
        return;
      }
      if (section > this.lastMixedSection) {
        this.lastMixedSection = section;
        const nextPreset = this._pickRandomMixedPreset();
        const msg = {
          type: "mixedTransition",
          skin: nextPreset.skin,
          weatherKey: nextPreset.weatherKey,
          weatherIndex: nextPreset.weatherIndex,
          label: nextPreset.label,
          section: section,
        };
        this._applyMixedTransition(msg);
        this._publishEvent(msg);
        if (this.state.room) {
          this.state.room.skin = nextPreset.skin;
          this.state.room.weatherIndex = nextPreset.weatherIndex;
          this.state.room.weatherLabel = "Mixed • " + nextPreset.label;
          this.state.room.updatedAt = Date.now();
          MantleDB.putRoom(this.state.roomCode, this.state.room).catch(() => {});
        }
      }
    }

    _startLoops() {
      this._stopLoops();
      this.stateSendTimer = setInterval(() => {
        if (!this.state.inRoom || !this.engine) return;
        const speed = this.engine.localVehicle.speed || 0;
        const now = Date.now();
        const interval = speed > 0.2 ? STATE_SEND_MS : STATIONARY_SEND_MS;
        if (now - this.lastStateSentAt >= interval) {
          this._sendVehicleState(false);
        }
      }, 30);

      this.heartbeatTimer = setInterval(() => {
        this._syncMantleHeartbeat();
      }, HEARTBEAT_MS);

      this.pingTimer = setInterval(() => {
        if (!this.state.inRoom || !this.wsClient || !this.wsClient.connected) return;
        this._publishEvent({ type: "ping", from: this.playerId, t: Date.now() });
      }, PING_INTERVAL_MS);

      this.distRefreshTimer = setInterval(() => {
        if (this.state.inRoom) this._rebuildPlayerList();
      }, 350);
    }

    _stopLoops() {
      if (this.stateSendTimer) {
        clearInterval(this.stateSendTimer);
        this.stateSendTimer = null;
      }
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (this.distRefreshTimer) {
        clearInterval(this.distRefreshTimer);
        this.distRefreshTimer = null;
      }
    }

    _sendVehicleState(force) {
      if (
        !this.state.inRoom ||
        !this.wsClient ||
        !this.wsClient.connected ||
        !this.engine
      ) {
        return;
      }
      const v = this.engine.localVehicle;
      if (!v || !v.position || !v.quaternion) return;
      const now = Date.now();
      const speed = v.speed || 0;
      const gate = speed > 0.2 ? STATE_SEND_MS : STATIONARY_SEND_MS;
      if (!force && now - this.lastStateSentAt < gate - 2) return;
      this.lastStateSentAt = now;

      let rawVx = 0, rawVy = 0, rawVz = 0, yr = 0;
      const curYaw = v.heading || 0;
      if (this._prevSentPos && this._prevSentTs > 0) {
        const dtSec = (now - this._prevSentTs) * 0.001;
        if (dtSec > 0.008 && dtSec < 0.5) {
          rawVx = (v.position.x - this._prevSentPos.x) / dtSec;
          rawVy = (v.position.y - this._prevSentPos.y) / dtSec;
          rawVz = (v.position.z - this._prevSentPos.z) / dtSec;
          let dYaw = curYaw - this._prevSentYaw;
          while (dYaw > Math.PI) dYaw -= Math.PI * 2;
          while (dYaw < -Math.PI) dYaw += Math.PI * 2;
          yr = dYaw / dtSec;
        }
      }
      if (!this._prevSentPos) {
        this._prevSentPos = { x: v.position.x, y: v.position.y, z: v.position.z };
        this._smoothSendVel.x = rawVx;
        this._smoothSendVel.y = rawVy;
        this._smoothSendVel.z = rawVz;
      } else {
        this._prevSentPos.x = v.position.x;
        this._prevSentPos.y = v.position.y;
        this._prevSentPos.z = v.position.z;
        this._smoothSendVel.x += (rawVx - this._smoothSendVel.x) * 0.72;
        this._smoothSendVel.y += (rawVy - this._smoothSendVel.y) * 0.6;
        this._smoothSendVel.z += (rawVz - this._smoothSendVel.z) * 0.72;
      }
      this._prevSentTs = now;
      this._prevSentYaw = curYaw;

      const payload = {
        id: this.playerId,
        n: this.playerName,
        v: this.engine.vehicleConfig.value.type,
        t: now,
        x: Math.round(v.position.x * 1000) / 1000,
        y: Math.round(v.position.y * 1000) / 1000,
        z: Math.round(v.position.z * 1000) / 1000,
        vx: Math.round(this._smoothSendVel.x * 100) / 100,
        vy: Math.round(this._smoothSendVel.y * 100) / 100,
        vz: Math.round(this._smoothSendVel.z * 100) / 100,
        qx: Math.round(v.quaternion.x * 10000) / 10000,
        qy: Math.round(v.quaternion.y * 10000) / 10000,
        qz: Math.round(v.quaternion.z * 10000) / 10000,
        qw: Math.round(v.quaternion.w * 10000) / 10000,
        ry: Math.round(curYaw * 1000) / 1000,
        yr: Math.round(yr * 1000) / 1000,
        s: Math.round(speed * 100) / 100,
        st: Math.round((v.steer || 0) * 1000) / 1000,
        br: v.braking ? 1 : 0,
        hl: v.headlights ? 1 : 0,
        ping: this.state.localPingMs || 0,
        node:
          (this.engine.worldState && this.engine.worldState.vehicleIndex) || 0,
      };
      this.wsClient.publish(
        this.state.namespace + "/state",
        JSON.stringify(payload)
      );
    }

    async _syncMantleHeartbeat() {
      if (!this.state.inRoom || !this.state.roomCode) return;
      const code = this.state.roomCode;
      const now = Date.now();
      const me = this.playerRoster.get(this.playerId);
      if (me) {
        me.lastSeen = now;
        me.vehicle =
          (this.engine && this.engine.vehicleConfig.value.type) || me.vehicle;
        await MantleDB.putPlayer(code, me).catch(() => {});
      }
      if (this.state.isHost && this.state.room && this.engine) {
        this.state.room.hostNode =
          (this.engine.worldState && this.engine.worldState.vehicleIndex) || 0;
        this.state.room.updatedAt = now;
        await MantleDB.putRoom(code, this.state.room).catch(() => {});
        if (this.state.room.visibility === "public") {
          await MantleDB.putPublicRoom(
            this._makePublicSummary(
              this.state.room,
              Math.max(1, this.playerRoster.size)
            )
          ).catch(() => {});
        }
      }
      try {
        const dbPlayers = await MantleDB.getActivePlayers(code);
        const seenIds = new Set();
        for (const p of dbPlayers.slice(0, MAX_PLAYERS)) {
          seenIds.add(p.id);
          if (p.id === this.playerId) continue;
          const existing = this.playerRoster.get(p.id);
          if (!existing) {
            this.playerRoster.set(p.id, p);
            this._fetchRemoteDesign(p.id);
          } else {
            existing.name = p.name;
            existing.vehicle = p.vehicle;
            existing.isHost = p.isHost;
            existing.color = p.color || existing.color;
            existing.lastSeen = Math.max(
              existing.lastSeen || 0,
              p.lastSeen || 0
            );
          }
        }
        for (const [id, p] of Array.from(this.playerRoster.entries())) {
          if (id === this.playerId) continue;
          if (!seenIds.has(id) && now - (p.lastSeen || 0) > PLAYER_STALE_MS) {
            this.playerRoster.delete(id);
            this.remoteStates.delete(id);
            this.remoteVehicles.remove(id);
          }
        }
        this._rebuildPlayerList();
      } catch (_) {}
    }

    _rebuildPlayerList() {
      const localPos =
        this.engine &&
        this.engine.localVehicle &&
        this.engine.localVehicle.position;
      const list = Array.from(this.playerRoster.values())
        .slice(0, MAX_PLAYERS)
        .map((p) => {
          let dist = null;
          if (p.id !== this.playerId && localPos) {
            const rv = this.remoteVehicles.vehicles.get(p.id);
            if (rv && rv.hasPose) {
              dist = Math.round(rv.curPos.distanceTo(localPos));
            }
          }
          return {
            ...p,
            isLocal: p.id === this.playerId,
            distanceMeters: dist,
          };
        });
      list.sort((a, b) => {
        if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
        return (a.joinedAt || 0) - (b.joinedAt || 0);
      });
      this.state.players = list;
      this._emit();
    }

    update(dt, camera) {
      if (!this.state.inRoom) return;
      try {
        this._tryApplyPendingWeather();
        this._tryApplyPendingLaneSpawn();
        this._sendVehicleState(false);
        this._checkMixedTerrainSection();
        this.remoteVehicles.update(dt, camera);
      } catch (_) {}
    }
  }

  window.SRMultiplayer = new SlowRoadsMultiplayer();
})();
