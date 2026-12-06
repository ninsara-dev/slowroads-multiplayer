# Slow Roads — Multiplayer Mod (`v1.0.1-MP`)

A lightweight, serverless **Multiplayer & LAN Mod** for [Slow Roads](https://slowroads.io), modded by **[ninsara.dev](https://github.com/ninsara-dev)**. Drive endless procedurally generated roads together with up to **4 players** over local Wi-Fi (LAN) or online.

---

## Features

- **Dual Connection Modes:**
  - **LAN Mode (Same Wi-Fi P2P):** Uses direct WebRTC DataChannels streaming 32-byte raw binary `Float32Array` packets at **60Hz** for ultra-low ping (~1–15ms).
  - **Online Mode (Low-Bandwidth):** Uses Firebase Realtime Database WebSockets with Base36-encoded delta packets (~35 bytes) and adaptive throttling for smooth play even on slower connections.
- **4-Player Synchronized Lobbies:**
  - Create a room with a 4-digit code or join an existing lobby.
  - World seed, terrain complexity, season, and starting weather are locked on lobby creation so all players generate the exact same deterministic road and spawn at Node `0`.
- **3D Remote Vehicles & Floating Nametags:**
  - Renders each player's chosen vehicle (**Roadster**, **Coach Bus**, or **Bike**) with exact quaternion orientation and 60fps engine-synced interpolation + micro-warp smoothing.
  - Real-time GPU-accelerated floating nametags with live distance readouts.
- **In-Game Multiplayer HUD:**
  - Live room code and real-time ping display.
  - **Player Distance Bars:** Shows every driver's relative position with a **green bar (`+m`)** when ahead and a **red bar (`-m`)** when behind.
  - **Nitrous Indicator:** Flashing yellow `⚡ NITRO` indicator when boost (`Shift`) is active.
- **30-Second Off-Road Auto-Reset:**
  - Displays a 30-second countdown warning when driving off-road and automatically resets your vehicle back onto the road (`R`) if you don't return in time.
- **60fps Performance Optimization:**
  - Automatically applies a low-RAM, high-FPS render preset during multiplayer sessions and disables heavy `backdrop-filter` blurs over the WebGL canvas.

---

## Project Structure

```text
├── index.html                    # Entry point with Firebase SDK & MP scripts
├── alea.min.js                   # Deterministic PRNG for world generation
├── multiplayer.js                # Core LAN (WebRTC) & Online (Firebase) sync engine
├── multiplayer-ui.js             # Lobby modal, in-game HUD & home screen credits
├── multiplayer.css               # UI styling, distance bars & performance overrides
└── static/
    ├── css/                      # Base Slow Roads stylesheets
    ├── js/                       # Patched Slow Roads Webpack bundles
    └── media/                    # 3D .obj models, textures & audio assets
```

---

## Getting Started

### 1. Clone the Repository
```bash
git clone https://github.com/ninsara-dev/slowroads-multiplayer.git
cd slowroads-multiplayer
```

### 2. Configure Firebase (Optional)
If you want to use your own Firebase Realtime Database for signaling and Online mode, update `FIREBASE_CONFIG` at the top of `multiplayer.js` with your project credentials:
```javascript
const FIREBASE_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT"
};
```
*(Make sure your Realtime Database rules allow read/write access for your demo/testing environment.)*

### 3. Run Locally
Serve the root directory using any static HTTP server (e.g., VS Code **Live Server**, Python, or Node):

```bash
# Using Python
python -m http.server 5500

# Or using npx serve
npx serve .
```

Open `http://127.0.0.1:5500` in your browser, click **MULTIPLAYER / LAN**, and either **Host** a 4-digit room or **Join** one from another PC/tab.

---

## Controls

| Key | Action |
| :--- | :--- |
| `W` `A` `S` `D` / `Arrow Keys` | Drive & Steer |
| `Shift` (Hold) | Boost / Nitrous (`⚡ NITRO`) |
| `Space` | Handbrake |
| `R` | Reset Vehicle to Road |
| `C` | Change Camera |
| `F` | Toggle Autodrive |
| `H` / `L` | Toggle Headlights |
| `Q` / `E` | Previous / Next Weather |
| `U` | Toggle UI |

---

## Credits

- **Multiplayer Mod:** Created & modded by **[ninsara.dev](https://github.com/ninsara-dev)** (`v1.0.1-MP`)
- **Original Game:** **Slow Roads** by **Anslo** ([slowroads.io](https://slowroads.io)) — *All original game assets, procedural generation engine, and physics belong to the original creator.*
