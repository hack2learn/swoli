/**
 * A small in-memory cache for work that is the same for everyone (searches, place lookups). Entries expire,
 * the oldest are dropped past a size limit, and two requests for the same thing at once share one lookup.
 * Nothing is written to disk or logged, and a failed lookup is never kept.
 */
export class TtlCache<T> {
  private readonly entries = new Map<string, { at: number; value: T }>();
  private readonly pending = new Map<string, Promise<T>>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries: number,
    private readonly now: () => number = Date.now,
  ) {}

  async getOrLoad(key: string, load: () => Promise<T>): Promise<T> {
    const hit = this.entries.get(key);
    if (hit && this.now() - hit.at < this.ttlMs) return hit.value;

    const running = this.pending.get(key);
    if (running) return running;

    const promise = load()
      .then((value) => {
        this.entries.delete(key);
        this.entries.set(key, { at: this.now(), value });
        while (this.entries.size > this.maxEntries) {
          const oldest = this.entries.keys().next().value;
          if (oldest === undefined) break;
          this.entries.delete(oldest);
        }
        return value;
      })
      .finally(() => this.pending.delete(key));
    this.pending.set(key, promise);
    return promise;
  }

  get size(): number {
    return this.entries.size;
  }
}
