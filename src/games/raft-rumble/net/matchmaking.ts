import { MAX_PLAYERS } from '../sim/config';
import { newCode, tabId } from './room';
import type { Link, LinkStatus, Present, Transport } from './transport';

export interface QueueView { status: LinkStatus; waiting: number }

/**
 * Quick Play. Everyone looking for a game is present on one channel. Whoever has
 * waited longest picks a room code and calls out who's in it. No server needed.
 */
export class Queue {
  private link: Link;
  private line: Present[] = [];
  private since = 0;
  private done = false;
  private timer: ReturnType<typeof setInterval>;
  private readonly me: Present = { id: tabId(), conn: Math.random().toString(36).slice(2, 10), at: Date.now() };

  constructor(transport: Transport, private onView: (v: QueueView) => void, private onMatch: (code: string, host: boolean) => void) {
    this.link = transport.open('raft-queue', this.me, {
      onStatus: () => this.tell(),
      onPresence: (list) => {
        const seen = new Set<string>();
        this.line = list.sort((a, b) => a.at - b.at || (a.conn < b.conn ? -1 : 1)).filter((p) => !seen.has(p.id) && seen.add(p.id));
        this.tell();
      },
      onMessage: (type, d) => { if (type === 'match' && !this.done && Array.isArray(d?.conns) && d.conns.includes(this.me.conn) && /^[A-Z0-9]{6}$/.test(d.code)) this.finish(d.code, false); },
    });
    this.timer = setInterval(() => this.tick(), 500);
  }
  private tell() { if (!this.done) this.onView({ status: this.link?.status ?? 'connecting', waiting: this.line.length }); }
  private tick() {
    if (this.done || this.link.status !== 'online') return;
    const lead = this.line[0]?.conn === this.me.conn;
    if (!lead || this.line.length < 2) { this.since = 0; return; }
    this.since ||= Date.now();
    // Give a third and fourth player a moment to turn up.
    if (this.line.length < MAX_PLAYERS && Date.now() - this.since < 3500) return;
    const code = newCode();
    this.link.send('match', { code, conns: this.line.slice(0, MAX_PLAYERS).map((p) => p.conn) });
    this.finish(code, true);
  }
  private finish(code: string, host: boolean) { this.close(); this.onMatch(code, host); }
  close() { if (this.done) return; this.done = true; clearInterval(this.timer); setTimeout(() => this.link.close(), 80); }
}
