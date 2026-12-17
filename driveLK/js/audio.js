(function (global) {
  "use strict";

  const { clamp } = global.DLKMath;

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.started = false;
      this.masterGain = null;
      this.engineOsc = null;
      this.engineSubOsc = null;
      this.engineGain = null;
      this.windGain = null;
    }

    init() {
      if (this.started) {
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;

      try {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? 0.25 : 0;
        this.masterGain.connect(this.ctx.destination);

        // Soft low-passed engine oscillator pair
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 260;
        filter.connect(this.masterGain);

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.14;
        this.engineGain.connect(filter);

        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = "sawtooth";
        this.engineOsc.frequency.value = 54;
        this.engineOsc.connect(this.engineGain);
        this.engineOsc.start();

        this.engineSubOsc = this.ctx.createOscillator();
        this.engineSubOsc.type = "triangle";
        this.engineSubOsc.frequency.value = 27;
        this.engineSubOsc.connect(this.engineGain);
        this.engineSubOsc.start();

        // Ambient wind rush buffer
        const bufSize = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < bufSize; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.04 * white) / 1.04;
          data[i] = last * 2.5;
        }
        const noiseSrc = this.ctx.createBufferSource();
        noiseSrc.buffer = buf;
        noiseSrc.loop = true;

        const windFilter = this.ctx.createBiquadFilter();
        windFilter.type = "bandpass";
        windFilter.frequency.value = 420;
        windFilter.Q.value = 0.7;

        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0.02;
        noiseSrc.connect(windFilter);
        windFilter.connect(this.windGain);
        this.windGain.connect(this.masterGain);
        noiseSrc.start();

        this.started = true;
      } catch (_) {}
    }

    setEnabled(flag) {
      this.enabled = !!flag;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.enabled ? 0.25 : 0,
          this.ctx.currentTime,
          0.08
        );
      }
    }

    update(speed, vehicleType) {
      if (!this.started || !this.ctx || !this.enabled) return;
      const ratio = clamp(speed / (vehicleType === "bus" ? 30 : 42), 0, 1.2);
      const baseFreq = vehicleType === "bus" ? 38 : 54;
      const freq = baseFreq + ratio * (vehicleType === "bus" ? 55 : 95);
      const t = this.ctx.currentTime;
      this.engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
      this.engineSubOsc.frequency.setTargetAtTime(freq * 0.5, t, 0.06);
      this.engineGain.gain.setTargetAtTime(0.08 + ratio * 0.12, t, 0.08);
      this.windGain.gain.setTargetAtTime(0.015 + ratio * ratio * 0.22, t, 0.1);
    }
  }

  global.DLKAudio = { SoundEngine };
})(typeof window !== "undefined" ? window : globalThis);
