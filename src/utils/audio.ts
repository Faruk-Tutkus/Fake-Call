import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type { AudioRoute, RingtoneId, VoiceScenarioId } from '../types/call';
import { VOICE_SCENARIOS } from '../data/presets';

class ProceduralCallAudio {
  private ctx: AudioContext | null = null;
  private ringInterval: number | null = null;
  private voiceInterval: number | null = null;
  private vibrationInterval: number | null = null;
  private previewTimeout: number | null = null;
  private activeNodes: Set<AudioNode> = new Set();
  private voiceGain: GainNode | null = null;
  private currentRoute: AudioRoute = 'earpiece';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    startOffsetSec = 0,
    type: OscillatorType = 'sine',
    volume = 0.14
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    this.activeNodes.add(osc);
    osc.onended = () => {
      this.activeNodes.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playRingPattern(ringtoneId: RingtoneId): number {
    if (ringtoneId === 'silent') return 2000;

    if (ringtoneId === 'classic') {
      // Classic European/Turkish dual-frequency ring cadence
      this.playTone(440, 0.38, 0.0, 'triangle', 0.12);
      this.playTone(480, 0.38, 0.0, 'triangle', 0.1);
      this.playTone(440, 0.38, 0.5, 'triangle', 0.12);
      this.playTone(480, 0.38, 0.5, 'triangle', 0.1);
      return 2200;
    }

    if (ringtoneId === 'digital') {
      const notes = [659.25, 783.99, 987.77, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        this.playTone(freq, 0.14, i * 0.13, 'sine', 0.14);
      });
      return 1900;
    }

    // Marimba-style iOS chord arpeggio
    const chord = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.22, i * 0.14, 'sine', 0.13);
    });
    return 2100;
  }

  public startRingtone(ringtoneId: RingtoneId): void {
    this.stopRingtone();
    if (ringtoneId === 'silent') return;

    const cycleMs = this.playRingPattern(ringtoneId);
    this.ringInterval = window.setInterval(() => {
      this.playRingPattern(ringtoneId);
    }, cycleMs);
  }

  public previewRingtone(
    ringtoneId: RingtoneId,
    onDone?: () => void
  ): void {
    this.stopPreview();
    if (ringtoneId === 'silent') {
      onDone?.();
      return;
    }
    const duration = this.playRingPattern(ringtoneId);
    this.previewTimeout = window.setTimeout(() => {
      this.previewTimeout = null;
      onDone?.();
    }, Math.min(duration, 1600));
  }

  public stopPreview(): void {
    if (this.previewTimeout !== null) {
      window.clearTimeout(this.previewTimeout);
      this.previewTimeout = null;
    }
    this.stopActiveOscillators();
  }

  public stopRingtone(): void {
    if (this.ringInterval !== null) {
      window.clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
    this.stopPreview();
    this.stopActiveOscillators();
  }

  private stopActiveOscillators(): void {
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
      } catch {
        // Ignore already stopped oscillators
      }
    });
    this.activeNodes.clear();
  }

  public startVibrationLoop(enabled: boolean): void {
    this.stopVibrationLoop();
    if (!enabled) return;

    const pulse = () => {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([380, 180, 380]);
      }
      if (Capacitor.isNativePlatform()) {
        void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
      }
    };

    pulse();
    this.vibrationInterval = window.setInterval(pulse, 1600);
  }

  public stopVibrationLoop(): void {
    if (this.vibrationInterval !== null) {
      window.clearInterval(this.vibrationInterval);
      this.vibrationInterval = null;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(0);
    }
  }

  public triggerTapHaptic(): void {
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    } else if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(15);
    }
  }

  public setAudioRoute(route: AudioRoute): void {
    this.currentRoute = route;
    if (this.voiceGain && this.ctx) {
      const targetGain =
        route === 'mute' ? 0.08 : route === 'speaker' ? 0.18 : 0.09;
      this.voiceGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
    }
  }

  /**
   * Simulates realistic earpiece speech cadence using Web Audio formant syllables
   * plus optional Web Speech synthesis when available.
   */
  public startVoiceScenario(
    scenarioId: VoiceScenarioId,
    onLineChange?: (line: string | null) => void,
    onAmplitude?: (level: number) => void
  ): void {
    this.stopVoiceScenario();
    if (scenarioId === 'none') {
      onLineChange?.(null);
      onAmplitude?.(0);
      return;
    }

    const scenario = VOICE_SCENARIOS.find((s) => s.id === scenarioId);
    const lines = scenario?.transcript ?? [];
    let lineIndex = 0;

    const ctx = this.ensureContext();
    if (ctx) {
      this.voiceGain = ctx.createGain();
      this.voiceGain.gain.value =
        this.currentRoute === 'speaker' ? 0.16 : 0.08;
      this.voiceGain.connect(ctx.destination);
    }

    const speakNextLine = () => {
      if (lines.length === 0) return;
      const line = lines[lineIndex % lines.length];
      lineIndex += 1;
      onLineChange?.(line);

      // Synthesize subtle cadence pulse in Web Audio so every browser hears realistic earpiece tone
      this.playSpeechCadenceBurst(onAmplitude);

      // Also attempt Turkish TTS if supported and not headless
      if (
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        typeof SpeechSynthesisUtterance !== 'undefined'
      ) {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(line);
          utterance.lang = 'tr-TR';
          utterance.rate = 1.02;
          utterance.volume = this.currentRoute === 'speaker' ? 0.85 : 0.4;
          window.speechSynthesis.speak(utterance);
        } catch {
          // Ignore speech synthesis restrictions in headless or muted browsers
        }
      }
    };

    speakNextLine();
    this.voiceInterval = window.setInterval(speakNextLine, 5200);
  }

  private playSpeechCadenceBurst(onAmplitude?: (level: number) => void): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceGain) return;

    const syllables = [165, 192, 178, 210, 170, 185, 158];
    syllables.forEach((baseFreq, idx) => {
      const start = ctx.currentTime + idx * 0.18;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq, start);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(850, start);
      filter.Q.setValueAtTime(3.2, start);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.06, start + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.voiceGain!);

      this.activeNodes.add(osc);
      osc.onended = () => {
        this.activeNodes.delete(osc);
        osc.disconnect();
        filter.disconnect();
        env.disconnect();
      };

      osc.start(start);
      osc.stop(start + 0.16);
    });

    if (onAmplitude) {
      let step = 0;
      const meterTimer = window.setInterval(() => {
        step += 1;
        if (step > 12) {
          window.clearInterval(meterTimer);
          onAmplitude(0.12);
          return;
        }
        onAmplitude(0.35 + ((step * 37) % 60) / 100);
      }, 140);
    }
  }

  public stopVoiceScenario(): void {
    if (this.voiceInterval !== null) {
      window.clearInterval(this.voiceInterval);
      this.voiceInterval = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    this.stopActiveOscillators();
    if (this.voiceGain) {
      this.voiceGain.disconnect();
      this.voiceGain = null;
    }
  }

  /**
   * Plays authentic dual-tone multi-frequency (DTMF) keypad tones during active calls.
   */
  public playDtmfTone(digit: string): void {
    const dtmfMap: Record<string, [number, number]> = {
      '1': [697, 1209],
      '2': [697, 1336],
      '3': [697, 1477],
      '4': [770, 1209],
      '5': [770, 1336],
      '6': [770, 1477],
      '7': [852, 1209],
      '8': [852, 1336],
      '9': [852, 1477],
      '*': [941, 1209],
      '0': [941, 1336],
      '#': [941, 1477],
    };

    const pair = dtmfMap[digit];
    if (!pair) return;
    this.playTone(pair[0], 0.14, 0, 'sine', 0.09);
    this.playTone(pair[1], 0.14, 0, 'sine', 0.09);
  }

  public stopAll(): void {
    this.stopRingtone();
    this.stopVibrationLoop();
    this.stopVoiceScenario();
  }
}

export const callAudio = new ProceduralCallAudio();
