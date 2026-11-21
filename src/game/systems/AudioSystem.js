/**
 * AudioSystem provides lightweight procedural Web Audio API sound effects
 * and time-of-day ambient soundscapes:
 * - Soft outdoor & indoor footsteps synced to Rocky's stride
 * - Cozy retro dialogue open, advance blip, and close cues
 * - Door transition cue when entering/exiting campus buildings
 * - Soft phone notification chime for NightLine messages
 * - Procedural time-of-day ambience:
 *     - Morning: soft birdsong & gentle breeze
 *     - Afternoon: light campus ambience & distant activity
 *     - Evening: gentle cricket chirps
 *
 * Uses zero external audio downloads, respects [N] mute toggle,
 * keeps volumes low, and cleans up cleanly on scene changes.
 */
export class AudioSystem {
  constructor(options = {}) {
    this.ctx = options.context || null;
    this.muted = false;
    this.unlocked = Boolean(options.context);

    // Ambient soundscape state
    this.desiredAmbience = null; // { period, mode } | null
    this.activeAmbience = null;  // { period, mode, timerId, bedSource, masterGain } | null
  }

  /**
   * Lazily initializes and unlocks Web AudioContext after user interaction.
   */
  ensureContext() {
    if (this.muted) return null;

    if (!this.ctx) {
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }

    const wasUnlocked = this.unlocked;
    this.unlocked = true;

    // If a scene requested ambience before the first user gesture, activate it now
    if (!wasUnlocked && this.desiredAmbience && !this.activeAmbience) {
      this.activateAmbienceNodes(this.desiredAmbience.period, this.desiredAmbience.mode);
    }

    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopAmbienceNodes();
    } else if (this.desiredAmbience) {
      this.activateAmbienceNodes(this.desiredAmbience.period, this.desiredAmbience.mode);
    }
    return this.muted;
  }

  setMuted(isMuted) {
    const next = Boolean(isMuted);
    if (this.muted === next) return this.muted;
    return this.toggleMute();
  }

  // =========================================================================
  // Procedural Time-of-Day Ambient Soundscapes
  // =========================================================================

  /**
   * Starts or switches the procedural time-of-day ambient soundscape.
   * Safe to call repeatedly; stops any previous ambient loop first.
   * @param {'morning'|'afternoon'|'evening'} period
   * @param {{ mode?: 'outdoor'|'indoor' }} [options]
   */
  startAmbience(period = 'morning', options = {}) {
    const normalized = period === 'afternoon' || period === 'evening' ? period : 'morning';
    const mode = options.mode === 'indoor' ? 'indoor' : 'outdoor';

    this.desiredAmbience = { period: normalized, mode };

    if (this.muted) {
      this.stopAmbienceNodes();
      return false;
    }

    return this.activateAmbienceNodes(normalized, mode);
  }

  /**
   * Stops and clears all active ambient audio nodes and timers (called on scene shutdown).
   */
  stopAmbience() {
    this.desiredAmbience = null;
    this.stopAmbienceNodes();
  }

  isAmbiencePlaying() {
    return Boolean(this.activeAmbience);
  }

  stopAmbienceNodes() {
    if (!this.activeAmbience) return;

    const { timerId, bedSource, masterGain } = this.activeAmbience;
    if (timerId) {
      clearTimeout(timerId);
    }
    if (bedSource) {
      try {
        bedSource.stop();
        bedSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
    }
    if (masterGain) {
      try {
        masterGain.disconnect();
      } catch {
        // Ignore already-disconnected gain
      }
    }
    this.activeAmbience = null;
  }

  activateAmbienceNodes(period, mode) {
    this.stopAmbienceNodes();
    if (this.muted) return false;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const masterGain = ctx.createGain();
    const levelScale = mode === 'indoor' ? 0.42 : 1.0;
    masterGain.gain.setValueAtTime(levelScale, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Subtle filtered noise bed for morning breeze & afternoon campus air
    let bedSource = null;
    if (period === 'morning' || period === 'afternoon') {
      bedSource = this.createSoftNoiseBed(
        ctx,
        masterGain,
        period === 'morning' ? 'lowpass' : 'bandpass',
        period === 'morning' ? 420 : 620,
        period === 'morning' ? 0.0075 : 0.0055
      );
    }

    const state = {
      period,
      mode,
      timerId: null,
      bedSource,
      masterGain,
    };
    this.activeAmbience = state;

    // Schedule periodic lightweight procedural cues (birdsong / campus activity / crickets)
    const scheduleNextCue = () => {
      if (this.activeAmbience !== state || this.muted) return;

      const baseDelay =
        period === 'evening' ? 2500 : period === 'morning' ? 3600 : 4400;
      const jitter = Math.floor(Math.random() * 2000);

      state.timerId = setTimeout(() => {
        if (this.activeAmbience !== state || this.muted) return;
        if (this.ctx && this.ctx.state !== 'suspended') {
          if (period === 'morning') {
            this.playSoftBirdChirp(this.ctx, masterGain);
          } else if (period === 'afternoon') {
            this.playSoftCampusBreezeSwell(this.ctx, masterGain);
          } else {
            this.playSoftCricketChirp(this.ctx, masterGain);
          }
        }
        scheduleNextCue();
      }, baseDelay + jitter);
    };

    scheduleNextCue();
    return true;
  }

  createSoftNoiseBed(ctx, targetNode, filterType, filterFreq, volume) {
    if (typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') {
      return null;
    }

    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.min(sampleRate * 2, 88200);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Soft pink-ish filtered random noise
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.2;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(targetNode);
    source.start(ctx.currentTime);

    return source;
  }

  /**
   * Morning: gentle 2-3 note procedural birdsong chirp at very low volume.
   */
  playSoftBirdChirp(ctx, targetNode) {
    const now = ctx.currentTime;
    const base = 2150 + Math.random() * 550;
    const notes = Math.random() > 0.45 ? 2 : 3;

    for (let i = 0; i < notes; i++) {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(base + i * 160, t);
      osc.frequency.exponentialRampToValueAtTime(base + 380 + i * 110, t + 0.055);
      osc.frequency.exponentialRampToValueAtTime(base + 120, t + 0.095);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.exponentialRampToValueAtTime(0.011, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.098);

      osc.connect(gain);
      gain.connect(targetNode);
      osc.start(t);
      osc.stop(t + 0.105);
    }
  }

  /**
   * Afternoon: light campus air swell & distant activity hum.
   */
  playSoftCampusBreezeSwell(ctx, targetNode) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const baseFreq = 260 + Math.random() * 90;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, now + 0.72);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(0.0055, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.75);

    osc.connect(gain);
    gain.connect(targetNode);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  /**
   * Evening: soft rhythmic cricket chirp (3 quick quiet pulses).
   */
  playSoftCricketChirp(ctx, targetNode) {
    const now = ctx.currentTime;
    const freq = 4050 + Math.random() * 320;
    const pulses = 3;

    for (let i = 0; i < pulses; i++) {
      const t = now + i * 0.068;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq + 90, t + 0.045);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.exponentialRampToValueAtTime(0.0085, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.052);

      osc.connect(gain);
      gain.connect(targetNode);
      osc.start(t);
      osc.stop(t + 0.056);
    }
  }

  // =========================================================================
  // Core Interaction & UI Sound Effects
  // =========================================================================

  /**
   * Plays a gentle footstep sound matched to outdoor or indoor surface.
   * @param {'outdoor'|'indoor'} surface
   */
  playFootstep(surface = 'outdoor') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (surface === 'indoor') {
      osc.type = 'triangle';
      const baseFreq = 190 + Math.random() * 30;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.045);

      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    } else {
      osc.type = 'sine';
      const baseFreq = 120 + Math.random() * 20;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);

      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /**
   * Plays a soft warm notification chime for incoming phone messages (NightLine).
   */
  playPhoneNotification() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.playTone(ctx, 784, 800, now, 0.09, 0.028, 'sine');
    this.playTone(ctx, 1046.5, 1060, now + 0.085, 0.14, 0.025, 'sine');
  }

  /**
   * Plays a warm two-note chime when opening a dialogue window.
   */
  playDialogueOpen() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.playTone(ctx, 440, 520, now, 0.07, 0.045, 'triangle');
    this.playTone(ctx, 554, 620, now + 0.055, 0.08, 0.04, 'triangle');
  }

  /**
   * Plays a gentle retro blip when advancing dialogue text.
   */
  playDialogueBlip() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freq = 480 + Math.random() * 45;
    this.playTone(ctx, freq, freq + 40, now, 0.055, 0.038, 'triangle');
  }

  /**
   * Plays a soft descending chime when closing a dialogue window.
   */
  playDialogueClose() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.playTone(ctx, 420, 310, now, 0.075, 0.035, 'sine');
  }

  /**
   * Plays a subtle door transition sound when entering/exiting buildings.
   */
  playDoorTransition() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.playTone(ctx, 220, 140, now, 0.06, 0.05, 'triangle');
    this.playTone(ctx, 330, 392, now + 0.07, 0.12, 0.04, 'sine');
  }

  /**
   * Plays a delicate magical chime when fireflies gather or guidance is toggled.
   */
  playFireflyChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Harmonious shimmering chord: E6 (1318.5 Hz) -> G#6 (1661.2 Hz) -> B6 (1975.5 Hz)
    this.playTone(ctx, 1318, 1325, now, 0.16, 0.035, 'sine');
    this.playTone(ctx, 1661, 1670, now + 0.05, 0.20, 0.032, 'sine');
    this.playTone(ctx, 1975, 1985, now + 0.10, 0.25, 0.028, 'sine');
  }

  playTone(ctx, startFreq, endFreq, startTime, duration, volume, type = 'sine') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }
}

export const audioSystem = new AudioSystem();
export default audioSystem;
