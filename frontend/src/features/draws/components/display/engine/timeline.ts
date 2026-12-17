// Things to do a little later, run from the frame loop (so they stop with it, unlike setTimeout).
export class Timeline {
  private pending: { at: number; run: () => void }[] = [];

  later(ms: number, run: () => void) {
    this.pending.push({ at: performance.now() + ms, run });
  }

  step(now: number) {
    const due = this.pending.filter((item) => now >= item.at);
    this.pending = this.pending.filter((item) => now < item.at);
    due.forEach((item) => item.run());
  }

  clear() {
    this.pending = [];
  }
}
