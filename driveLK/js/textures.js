(function (global) {
  "use strict";

  const { createRng } = global.DLKMath;

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function createAsphaltTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext("2d");
    const rng = createRng("asphalt-lk-v1");

    // Rich charcoal tarmac base
    ctx.fillStyle = "#343940";
    ctx.fillRect(0, 0, 256, 256);

    // Subtle aggregate grain + longitudinal tire wear
    for (let i = 0; i < 6500; i++) {
      const x = Math.floor(rng() * 256);
      const y = Math.floor(rng() * 256);
      const shade = 42 + Math.floor(rng() * 28);
      ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
      ctx.fillRect(x, y, rng() > 0.7 ? 2 : 1, rng() > 0.7 ? 2 : 1);
    }

    // Subtle wheel track darkening
    ctx.fillStyle = "rgba(18, 22, 26, 0.22)";
    ctx.fillRect(48, 0, 34, 256);
    ctx.fillRect(174, 0, 34, 256);

    // Crisp outer edge white lines
    ctx.fillStyle = "#e6ecee";
    ctx.fillRect(10, 0, 6, 256);
    ctx.fillRect(240, 0, 6, 256);

    // Amber dashed center divider (distinct Sri Lankan highway touch)
    ctx.fillStyle = "#f2b838";
    ctx.fillRect(125, 16, 6, 92);
    ctx.fillRect(125, 144, 6, 92);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createTerrainTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext("2d");
    const rng = createRng("terrain-lk-v1");

    // Neutral light base so vertex colors drive biome/elevation shading smoothly
    ctx.fillStyle = "#dcdcdc";
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 9000; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = 1 + rng() * 3.5;
      const v = Math.floor(196 + rng() * 54);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(x, y, r, r);
    }

    // Fine diagonal geological striations
    ctx.strokeStyle = "rgba(155, 165, 160, 0.14)";
    ctx.lineWidth = 1;
    for (let i = -256; i < 512; i += 12) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 80, 256);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    tex.anisotropy = 4;
    return tex;
  }

  function createWaterTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext("2d");
    const rng = createRng("water-lk-v1");

    ctx.fillStyle = "#2b789b";
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 420; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const w = 14 + rng() * 34;
      ctx.fillStyle = rng() > 0.5 ? "rgba(180,235,255,0.16)" : "rgba(14,58,82,0.18)";
      ctx.fillRect(x, y, w, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(45, 45);
    return tex;
  }

  function createSkyTexture(topHex, botHex, hasClouds) {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext("2d");
    const rng = createRng("sky-lk-" + topHex + "-" + botHex);

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.65, botHex);
    grad.addColorStop(1, botHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    if (hasClouds) {
      for (let i = 0; i < 65; i++) {
        const cx = rng() * 512;
        const cy = 26 + rng() * 115;
        const rx = 24 + rng() * 58;
        const ry = 7 + rng() * 16;
        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function createBusLiveryTexture() {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#e84a3c";
    ctx.fillRect(0, 0, 256, 128);
    // Warm cream & gold horizontal express stripe
    ctx.fillStyle = "#f9f6ee";
    ctx.fillRect(0, 58, 256, 22);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(0, 54, 256, 5);
    ctx.fillRect(0, 80, 256, 5);
    // Lower skirt
    ctx.fillStyle = "#263038";
    ctx.fillRect(0, 102, 256, 26);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createCarLiveryTexture() {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2b7a78";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(0, 60, 256, 8);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  global.DLKTextures = {
    createAsphaltTexture,
    createTerrainTexture,
    createWaterTexture,
    createSkyTexture,
    createBusLiveryTexture,
    createCarLiveryTexture,
  };
})(typeof window !== "undefined" ? window : globalThis);
