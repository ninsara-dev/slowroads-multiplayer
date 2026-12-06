(function () {
  const MP_VERSION = "v1.0.1-MP";

  window.addEventListener("DOMContentLoaded", () => {
    const activeSession = localStorage.getItem("sr_mp_active_room");

    if (activeSession) {
      const data = JSON.parse(activeSession);
      renderInGameHUD(data.code, data.mode || "lan");
      window.SR_MP.initInGame();
      return;
    }

    const mpLaunchBtn = document.createElement("button");
    mpLaunchBtn.textContent = "MULTIPLAYER / LAN";
    mpLaunchBtn.className = "mp-btn";
    mpLaunchBtn.style.cssText = "position:fixed; top:20px; right:20px; width:auto; z-index:900; padding:10px 18px;";
    mpLaunchBtn.onclick = openLobbyModal;
    document.body.appendChild(mpLaunchBtn);

    const credits = document.createElement("div");
    credits.id = "mp-home-credits";
    credits.innerHTML = `
      <div class="mp-credit-main">
        Multiplayer Version Modded by <strong>ninsara.dev</strong>
        <a href="https://github.com/ninsara-dev" target="_blank" rel="noopener noreferrer" class="mp-gh-link" title="github.com/ninsara-dev">
          <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
          </svg>
          <span>github.com/ninsara-dev</span>
        </a>
      </div>
      <div class="mp-credit-sub">
        Original Slow Roads by <a href="https://slowroads.io" target="_blank" rel="noopener noreferrer">Anslo (slowroads.io)</a> &bull; ${MP_VERSION}
      </div>
    `;
    document.body.appendChild(credits);

    const hideCheck = setInterval(() => {
      const splash = document.getElementById("splash-container");
      if (!splash || splash.style.display === "none") {
        credits.style.display = "none";
        mpLaunchBtn.style.display = "none";
        clearInterval(hideCheck);
      }
    }, 500);
  });

  function openLobbyModal() {
    if (document.getElementById("mp-overlay")) return;

    const overlay = document.createElement("div");
    overlay.id = "mp-overlay";
    overlay.innerHTML = `
      <div class="mp-card" id="mp-card-body">
        <div class="mp-title">S L O W &nbsp; R O A D S &nbsp; M P</div>
        <div class="mp-field">
          <label>DRIVER TAG</label>
          <input id="mp-name" maxlength="14" value="${window.SR_MP.playerName}" />
        </div>
        <div class="mp-tabs">
          <button class="mp-tab active" id="tab-host">HOST LOBBY</button>
          <button class="mp-tab" id="tab-join">JOIN CODE</button>
        </div>

        <div id="view-host">
          <div class="mp-field">
            <label>CONNECTION MODE</label>
            <select id="mp-mode">
              <option value="lan">LAN (Same Wi-Fi P2P — Ultra Low Ping)</option>
              <option value="online">Online (Compressed Low-Bandwidth)</option>
            </select>
          </div>
          <div class="mp-field">
            <label>TERRAIN TYPE (LOCKED ON CREATE)</label>
            <select id="mp-terrain">
              <option value="normal">Normal Hills</option>
              <option value="hard">Mountain / Hard</option>
              <option value="easy">Rolling / Easy</option>
              <option value="flat">Flat Salt Flats</option>
            </select>
          </div>
          <div class="mp-field">
            <label>SEASON</label>
            <select id="mp-skin">
              <option value="default">Summer</option>
              <option value="spring">Spring</option>
              <option value="autumn">Autumn</option>
              <option value="winter">Winter</option>
            </select>
          </div>
          <div class="mp-field">
            <label>WEATHER</label>
            <select id="mp-weather">
              <option value="1">Clear Day</option>
              <option value="0">Sunrise</option>
              <option value="2">Rain / Snow</option>
              <option value="3">Sunset</option>
              <option value="4">Night</option>
            </select>
          </div>
          <div class="mp-field">
            <label>YOUR VEHICLE (LOCKED ONCE STARTED)</label>
            <select id="mp-vehicle">
              <option value="roadster">Roadster</option>
              <option value="bus">Coach Bus</option>
              <option value="moto">Bike</option>
            </select>
          </div>
          <div class="mp-field">
            <label>WORLD SEED (OPTIONAL)</label>
            <input id="mp-seed" placeholder="Auto-generated if empty" />
          </div>
          <button class="mp-btn" id="btn-create-room">CREATE ROOM</button>
        </div>

        <div id="view-join" style="display:none;">
          <div class="mp-field">
            <label>4-DIGIT ROOM CODE (LAN OR ONLINE)</label>
            <input id="mp-code-input" maxlength="4" placeholder="e.g. 4829" style="text-align:center; font-size:24px; letter-spacing:0.3em;" />
          </div>
          <div class="mp-field">
            <label>YOUR VEHICLE (LOCKED ONCE STARTED)</label>
            <select id="mp-join-vehicle">
              <option value="roadster">Roadster</option>
              <option value="bus">Coach Bus</option>
              <option value="moto">Bike</option>
            </select>
          </div>
          <button class="mp-btn" id="btn-join-room">JOIN LOBBY</button>
        </div>

        <button class="mp-btn" style="background:transparent; border:none; color:#888;" onclick="document.getElementById('mp-overlay').remove()">CANCEL</button>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById("tab-host").onclick = () => {
      document.getElementById("tab-host").classList.add("active");
      document.getElementById("tab-join").classList.remove("active");
      document.getElementById("view-host").style.display = "block";
      document.getElementById("view-join").style.display = "none";
    };

    document.getElementById("tab-join").onclick = () => {
      document.getElementById("tab-join").classList.add("active");
      document.getElementById("tab-host").classList.remove("active");
      document.getElementById("view-join").style.display = "block";
      document.getElementById("view-host").style.display = "none";
    };

    document.getElementById("btn-create-room").onclick = async () => {
      const name = document.getElementById("mp-name").value.trim() || window.SR_MP.playerName;
      window.SR_MP.playerName = name;
      localStorage.setItem("sr_mp_name", name);

      const room = await window.SR_MP.hostRoom({
        mode: document.getElementById("mp-mode").value,
        terrain: document.getElementById("mp-terrain").value,
        skin: document.getElementById("mp-skin").value,
        weather: document.getElementById("mp-weather").value,
        vehicle: document.getElementById("mp-vehicle").value,
        seed: document.getElementById("mp-seed").value.trim()
      });
      renderWaitingRoom(room);
    };

    document.getElementById("btn-join-room").onclick = async () => {
      try {
        const name = document.getElementById("mp-name").value.trim() || window.SR_MP.playerName;
        window.SR_MP.playerName = name;
        localStorage.setItem("sr_mp_name", name);

        const code = document.getElementById("mp-code-input").value.trim();
        const veh = document.getElementById("mp-join-vehicle").value;
        const room = await window.SR_MP.joinRoom(code, veh);
        renderWaitingRoom(room);
      } catch (err) {
        alert(err.message);
      }
    };
  }

  function renderWaitingRoom(room) {
    const card = document.getElementById("mp-card-body");
    const updateView = (r) => {
      const players = Object.values(r.players || {});
      const modeTag = (r.mode || "lan") === "lan" ? "LAN P2P" : "ONLINE";
      card.innerHTML = `
        <div class="mp-title">${modeTag} LOBBY</div>
        <div class="mp-code-banner">${r.code}</div>
        <div class="mp-locked-badge">
          ${r.settings.terrain.toUpperCase()} | ${r.settings.skin.toUpperCase()} | SEED: ${r.settings.seed}
        </div>
        <div style="font-size:13px; color:#aaa;">DRIVERS (${players.length}/4):</div>
        <ul class="mp-player-list">
          ${players.map(p => `<li><span>${p.name} ${p.id === r.hostId ? "(HOST)" : ""}</span><span>${p.vehicle}</span></li>`).join("")}
        </ul>
        ${window.SR_MP.isHost
          ? `<button class="mp-btn" id="btn-start-mp">START DRIVE (${players.length}/4)</button>`
          : `<div style="text-align:center; padding:12px; color:#aaa;">Waiting for host to start...</div>`
        }
      `;
      if (window.SR_MP.isHost) {
        document.getElementById("btn-start-mp").onclick = () => window.SR_MP.startGame();
      }
    };

    window.SR_MP.onLobbyUpdate = updateView;
    updateView(room);
  }

  function renderInGameHUD(code, mode) {
    const offRoadWarn = document.createElement("div");
    offRoadWarn.id = "mp-offroad-warn";
    document.body.appendChild(offRoadWarn);

    const nitro = document.createElement("div");
    nitro.id = "mp-nitro-flash";
    nitro.innerHTML = "⚡ NITRO";
    document.body.appendChild(nitro);

    const modeTag = mode === "lan" ? "LAN" : "NET";
    const hud = document.createElement("div");
    hud.id = "mp-hud";
    hud.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
        <div><strong>${modeTag} ${code}</strong> | <span id="mp-hud-ping">-- ms</span></div>
        <button id="mp-leave-btn" style="background:#933; border:none; color:#fff; padding:4px 8px; cursor:pointer; font-family:ShareTech; border-radius:3px;">LEAVE</button>
      </div>
    `;
    document.body.appendChild(hud);

    document.getElementById("mp-leave-btn").onclick = () => {
      localStorage.removeItem("sr_mp_active_room");
      window.location.href = window.location.pathname;
    };
  }
})();