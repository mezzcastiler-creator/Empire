// Keeps the phone's screen on while the live coach is listening, so the screen doesn't lock in the
// middle of an interview (a locked screen stops speech recognition). Uses the Screen Wake Lock API
// where the browser has it; elsewhere it does nothing. The lock is released when listening stops.

interface WakeLockSentinelLike {
  released: boolean;
  release(): Promise<void>;
}
interface WakeLockLike {
  request(type: "screen"): Promise<WakeLockSentinelLike>;
}

export class ScreenKeeper {
  private sentinel: WakeLockSentinelLike | null = null;
  private wanted = false;
  private onVisible = () => {
    if (this.wanted && document.visibilityState === "visible" && (!this.sentinel || this.sentinel.released)) void this.acquire();
  };

  constructor(private api: WakeLockLike | undefined = typeof navigator !== "undefined" ? (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock : undefined) {}

  get supported(): boolean {
    return Boolean(this.api);
  }

  /** Keep the screen on. Safe to call repeatedly. */
  keepOn() {
    if (!this.api || this.wanted) return;
    this.wanted = true;
    document.addEventListener("visibilitychange", this.onVisible);
    void this.acquire();
  }

  /** Let the screen sleep again. */
  release() {
    this.wanted = false;
    document.removeEventListener("visibilitychange", this.onVisible);
    const s = this.sentinel;
    this.sentinel = null;
    if (s && !s.released) s.release().catch(() => undefined);
  }

  private async acquire() {
    try {
      const s = await this.api!.request("screen");
      if (!this.wanted) {
        s.release().catch(() => undefined);
        return;
      }
      this.sentinel = s;
    } catch {
      // Battery saver, a hidden page or a browser policy can refuse the lock. Listening still works.
    }
  }
}
