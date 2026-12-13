import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

class CallHaptics {
  private vibrationInterval: number | null = null;

  public startVibrationLoop(enabled: boolean): void {
    this.stopVibrationLoop();
    if (!enabled) return;

    const pulse = () => {
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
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
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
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

  public stopAll(): void {
    this.stopVibrationLoop();
  }
}

export const callAudio = new CallHaptics();
