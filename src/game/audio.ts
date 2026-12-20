import { GameSettings } from './types';

export type SoundSurface = 'wet' | 'wood' | 'concrete' | 'tile' | 'marble' | 'steel';

class NoirAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private ventGain: GainNode | null = null;
  private buzzGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private focusOsc: OscillatorNode | null = null;
  private focusGain: GainNode | null = null;
  private initialized = false;
  private settings: GameSettings = {
    masterVolume: 0.78,
    musicVolume: 0.58,
    ambienceVolume: 0.65,
    sfxVolume: 0.85,
    muted: false,
    mouseSensitivity: 1.0,
    quality: 'high',
    adaptiveQuality: true,
    filmGrain: true,
    invertY: false,
    cameraMode: 'third',
  };
  private currentSurface: SoundSurface = 'wet';
  private noiseBuffer: AudioBuffer | null = null;
  private thunderTimer = 0;
  private suspendedByApp = false;
  private musicOscillators: OscillatorNode[] = [];
  private musicInterval = 0;

  public unlock() {
    this.suspendedByApp = false;
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.thunderTimer) this.scheduleThunder();
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.ambienceGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.masterGain.connect(this.ctx.destination);
    this.musicGain.connect(this.masterGain);
    this.ambienceGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);

    // 3s pink-brown noise buffer
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 3;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    // Rain bed
    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = this.noiseBuffer;
    rainSource.loop = true;
    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 1350;
    this.rainFilter.Q.value = 0.55;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.24;
    rainSource.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambienceGain);
    rainSource.start();

    // High-altitude rooftop storm wind
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 2.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.02;
    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.ambienceGain);
    windSource.start();

    // Industrial ventilation rumble
    const ventSource = this.ctx.createBufferSource();
    ventSource.buffer = this.noiseBuffer;
    ventSource.loop = true;
    const ventFilter = this.ctx.createBiquadFilter();
    ventFilter.type = 'lowpass';
    ventFilter.frequency.value = 140;
    this.ventGain = this.ctx.createGain();
    this.ventGain.gain.value = 0.05;
    ventSource.connect(ventFilter);
    ventFilter.connect(this.ventGain);
    this.ventGain.connect(this.ambienceGain);
    ventSource.start();

    // 50Hz fluorescent hum (transit & corporate labs)
    const buzzOsc = this.ctx.createOscillator();
    buzzOsc.type = 'sawtooth';
    buzzOsc.frequency.value = 50;
    const buzzFilter = this.ctx.createBiquadFilter();
    buzzFilter.type = 'bandpass';
    buzzFilter.frequency.value = 150;
    buzzFilter.Q.value = 4.0;
    this.buzzGain = this.ctx.createGain();
    this.buzzGain.gain.value = 0;
    buzzOsc.connect(buzzFilter);
    buzzFilter.connect(this.buzzGain);
    this.buzzGain.connect(this.ambienceGain);
    buzzOsc.start();

    // Brooding monochrome synth bed (C2 + G2 + Eb3)
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.045;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 230;
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 65.41;
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 98.0;
    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.value = 155.56;
    const osc3Gain = this.ctx.createGain();
    osc3Gain.gain.value = 0.18;
    osc1.connect(droneFilter);
    osc2.connect(droneFilter);
    osc3.connect(osc3Gain);
    osc3Gain.connect(droneFilter);
    droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.musicGain);
    osc1.start();
    osc2.start();
    osc3.start();

    // Original, generated Renaissance-inspired drone bed. It uses restrained harmonic
    // movement rather than downloaded or copyrighted game music.
    const musicFilter = this.ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 520;
    musicFilter.Q.value = 1.2;
    musicFilter.connect(this.musicGain);
    const chords = [
      [65.41, 98.0, 155.56, 196.0],
      [58.27, 87.31, 146.83, 174.61],
      [69.30, 103.83, 155.56, 207.65],
      [61.74, 92.50, 138.59, 184.99],
    ];
    let chordIndex = 0;
    const startChord = () => {
      if (!this.ctx || this.suspendedByApp) return;
      const now = this.ctx.currentTime;
      chords[chordIndex % chords.length].forEach((frequency, i) => {
        let oscillator = this.musicOscillators[i];
        if (!oscillator) {
          oscillator = this.ctx!.createOscillator();
          oscillator.type = i === 0 ? 'sine' : i === 1 ? 'triangle' : 'sine';
          oscillator.start();
          this.musicOscillators[i] = oscillator;
          const voiceGain = this.ctx!.createGain();
          voiceGain.gain.value = i === 0 ? 0.055 : i === 1 ? 0.035 : 0.018;
          oscillator.connect(voiceGain);
          voiceGain.connect(musicFilter);
        }
        oscillator.frequency.cancelScheduledValues(now);
        oscillator.frequency.setTargetAtTime(frequency, now, 2.8);
      });
      chordIndex += 1;
    };
    startChord();
    this.musicInterval = window.setInterval(startChord, 22000);

    // Forensic Focus hum
    this.focusOsc = this.ctx.createOscillator();
    this.focusOsc.type = 'sine';
    this.focusOsc.frequency.value = 110;
    this.focusGain = this.ctx.createGain();
    this.focusGain.gain.value = 0;
    this.focusOsc.connect(this.focusGain);
    this.focusGain.connect(this.sfxGain);
    this.focusOsc.start();

    this.initialized = true;
    this.applySettings(this.settings);
    this.setSurface(this.currentSurface);
    this.scheduleThunder();
  }

  private scheduleThunder() {
    if (this.thunderTimer) {
      window.clearTimeout(this.thunderTimer);
      this.thunderTimer = 0;
    }
    if (this.suspendedByApp || !this.initialized) return;
    const delay = 14000 + Math.random() * 18000;
    this.thunderTimer = window.setTimeout(() => {
      this.thunderTimer = 0;
      if (
        !this.suspendedByApp &&
        this.ctx?.state === 'running' &&
        (this.currentSurface === 'wet' || this.currentSurface === 'steel')
      ) {
        this.playDistantThunder();
      }
      this.scheduleThunder();
    }, delay);
  }

  public suspend() {
    this.suspendedByApp = true;
    if (this.thunderTimer) {
      window.clearTimeout(this.thunderTimer);
      this.thunderTimer = 0;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resume() {
    this.suspendedByApp = false;
    if (!this.initialized || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.thunderTimer) this.scheduleThunder();
  }

  public dispose() {
    this.suspendedByApp = true;
    if (this.musicInterval) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = 0;
    }
    this.musicOscillators.forEach((oscillator) => {
      try {
        oscillator.stop();
      } catch {
        // already stopped
      }
    });
    this.musicOscillators = [];
    if (this.thunderTimer) {
      window.clearTimeout(this.thunderTimer);
      this.thunderTimer = 0;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.musicGain = null;
    this.ambienceGain = null;
    this.sfxGain = null;
    this.rainFilter = null;
    this.rainGain = null;
    this.ventGain = null;
    this.buzzGain = null;
    this.windGain = null;
    this.droneGain = null;
    this.focusOsc = null;
    this.focusGain = null;
    this.noiseBuffer = null;
    this.initialized = false;
  }

  public playDistantThunder() {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(52, now + 3.2);
    const gain = this.ctx.createGain();
    const peak = this.currentSurface === 'steel' ? 0.34 : 0.24;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.6);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    src.start(now, Math.random() * 1.0, 3.8);
  }

  public playMonorailPass() {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    if (this.currentSurface !== 'wet' && this.currentSurface !== 'tile') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const isSubway = this.currentSurface === 'tile';
    filter.frequency.setValueAtTime(isSubway ? 180 : 240, now);
    filter.frequency.linearRampToValueAtTime(isSubway ? 520 : 460, now + 1.4);
    filter.frequency.linearRampToValueAtTime(160, now + 3.2);
    filter.Q.value = isSubway ? 0.9 : 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isSubway ? 0.28 : 0.14, now + 1.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    src.start(now, Math.random() * 0.8, 3.6);
  }

  public playElevator() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(82, now);
    osc.frequency.linearRampToValueAtTime(118, now + 0.55);
    osc.frequency.linearRampToValueAtTime(76, now + 1.0);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.1);
  }

  public applySettings(settings: GameSettings) {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambienceGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = settings.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.08);
    this.ambienceGain.gain.setTargetAtTime(settings.ambienceVolume, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.05);
  }

  public setSurface(surface: SoundSurface) {
    this.currentSurface = surface;
    if (!this.ctx || !this.rainFilter || !this.rainGain || !this.ventGain || !this.buzzGain || !this.windGain) return;
    const now = this.ctx.currentTime;
    const rainFreq =
      surface === 'wet' ? 1400 : surface === 'steel' ? 1650 : surface === 'wood' ? 500 : surface === 'marble' ? 380 : 210;
    const rainVol =
      surface === 'wet' ? 0.24 : surface === 'steel' ? 0.28 : surface === 'wood' ? 0.11 : surface === 'marble' ? 0.07 : 0.03;
    const ventVol =
      surface === 'concrete' ? 0.2 : surface === 'tile' ? 0.24 : surface === 'steel' ? 0.08 : 0.04;
    const buzzVol = surface === 'concrete' || surface === 'tile' ? 0.034 : 0;
    const windVol = surface === 'steel' ? 0.24 : surface === 'wet' ? 0.05 : 0.01;

    this.rainFilter.frequency.setTargetAtTime(rainFreq, now, 0.3);
    this.rainGain.gain.setTargetAtTime(rainVol, now, 0.3);
    this.ventGain.gain.setTargetAtTime(ventVol, now, 0.3);
    this.buzzGain.gain.setTargetAtTime(buzzVol, now, 0.3);
    this.windGain.gain.setTargetAtTime(windVol, now, 0.3);
  }

  public setFocusActive(active: boolean) {
    if (!this.ctx || !this.focusGain || !this.focusOsc) return;
    const now = this.ctx.currentTime;
    this.focusGain.gain.setTargetAtTime(active ? 0.078 : 0, now, 0.08);
    this.focusOsc.frequency.setTargetAtTime(active ? 136 : 92, now, 0.12);
  }

  public playTerminalClick() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.04);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playRelaySwitch(on: boolean) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 320 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 520 : 90, now + 0.06);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playJumpLand(land = false) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = land ? 260 : 480;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(land ? 0.19 : 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (land ? 0.12 : 0.07));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 1.2, 0.14);
  }

  public playFootstep(running = false) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const vol = running ? 0.2 : 0.12;

    switch (this.currentSurface) {
      case 'wet':
        filter.type = 'bandpass';
        filter.frequency.value = 950 + Math.random() * 420;
        filter.Q.value = 0.82;
        break;
      case 'wood':
        filter.type = 'lowpass';
        filter.frequency.value = 340 + Math.random() * 90;
        break;
      case 'marble':
        filter.type = 'bandpass';
        filter.frequency.value = 780 + Math.random() * 220;
        filter.Q.value = 2.4;
        break;
      case 'tile':
        filter.type = 'bandpass';
        filter.frequency.value = 1120 + Math.random() * 260;
        filter.Q.value = 2.0;
        break;
      case 'steel':
        filter.type = 'bandpass';
        filter.frequency.value = 640 + Math.random() * 160;
        filter.Q.value = 3.2;
        break;
      default:
        filter.type = 'bandpass';
        filter.frequency.value = 540 + Math.random() * 140;
        filter.Q.value = 1.65;
    }

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 1.5, 0.13);
  }

  public playTypeTick(pitch = 180) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch + (Math.random() - 0.5) * 28, now);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public playPickup() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [392.0, 523.25].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.001, now + i * 0.075);
      gain.gain.linearRampToValueAtTime(0.11, now + i * 0.075 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.4);
    });
  }

  public playDustSweep() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.linearRampToValueAtTime(3600, now + 0.14);
    filter.Q.value = 1.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 1.2, 0.17);
  }

  public playKeypadBeep(success = false, error = false) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (error) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.2);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (success) {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const o = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.1, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.28);
        o.connect(g);
        g.connect(this.sfxGain!);
        o.start(now + i * 0.06);
        o.stop(now + i * 0.06 + 0.3);
      });
    } else {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 680;
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.075);
    }
  }

  public playDeductionChord() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [130.81, 155.56, 196.0, 246.94, 293.66].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      gain.gain.setValueAtTime(0.001, now + idx * 0.03);
      gain.gain.linearRampToValueAtTime(0.075, now + idx * 0.03 + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.03);
      osc.stop(now + 1.6);
    });
  }

  public playDoor() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, 0.1, 0.3);
  }
}

export const noirAudio = new NoirAudioEngine();
