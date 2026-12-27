import { Crown, LogOut, RotateCcw, Users } from 'lucide-react';
import { lazy, Suspense, useEffect } from 'react';
import { RewardSummary } from '@/components/GameParts';
import { cx } from '@/components/ui';
import { clock } from '@/utils/dates';
import { celebrate } from '@/utils/confetti';
import type { Race, Room } from '../net/room';
import type { Recorded } from '../record';
import { RULES } from '../sim/config';
import type { Results } from '../sim/score';
import { Face } from './Face';

const CritterStage = lazy(() => import('../scene/World').then((m) => ({ default: m.CritterStage })));
const precise = (s: number) => `${clock(s)}.${Math.floor((s % 1) * 10)}`;

export function ResultsScreen({ race, results: r, me, recorded, room, onAgain, onLeave }: { race: Race; results: Results; me: number; recorded: Recorded | null; room: Room | null; onAgain: () => void; onLeave: () => void }) {
  useEffect(() => { if (r.won) void celebrate('big'); }, [r]);
  const star = race.seats[r.rows[0].slot];
  const falls = r.rows.reduce((a, x) => a + x.falls, 0);
  const survival = race.rules === 'survival';
  const tiles: [string, string | number][] = [
    [survival ? 'time afloat' : r.won ? 'finish time' : 'time', precise(r.time)], ['distance', `${r.distance} m`], ['checkpoints', r.checks],
    ['falls', falls], ['clean sections', `${r.clean}/${r.passed}`], survival ? ['rafts', '1'] : ['aboard at the end', `${r.survivors}/${r.rows.length}`],
  ];
  const host = room?.state?.crew.find((m) => m.id === room.state?.host);
  return (
    <div className="card overflow-hidden" data-testid="results">
      <div className="relative h-56 bg-[linear-gradient(#d7f6fb,#6fdcd6)]">
        <Suspense fallback={null}><CritterStage profile={star.profile} party={r.won} /></Suspense>
        {r.rows.length > 1 && <p className="absolute inset-x-0 bottom-3 text-center"><span className="inline-flex items-center gap-2 rounded-full bg-[#35204d]/85 px-4 py-1.5 font-bold text-white"><Crown size={18} fill="#ffd24d" className="text-[#ffd24d]" />{star.profile.name}</span></p>}
      </div>
      <div className="p-5 sm:p-7">
        <h2 className="text-center text-4xl">{r.won ? (r.survivors === r.rows.length && falls === 0 ? 'A perfect run!' : 'You made it!') : survival ? `${r.distance} metres!` : race.rules === 'timetrial' ? 'Out of time' : 'Washed out'}</h2>
        <p className="mt-2 text-center text-mute">{r.won ? (r.time < r.par ? `${(r.par - r.time).toFixed(1)} seconds under the target time.` : `The target was ${clock(r.par)}. Fewer bumps, more speed.`) : survival ? 'The river always wins in the end.' : 'So close. The river will be different next time.'}</p>
        <dl className="num my-6 grid grid-cols-2 gap-3 text-center sm:grid-cols-3">{tiles.map(([label, v]) => <div key={label} className="flex flex-col-reverse rounded-2xl bg-tint p-3"><dt className="text-sm text-mute">{label}</dt><dd className="font-display text-2xl">{v}</dd></div>)}</dl>
        {r.rows.length > 1 && (
          <ol className="mb-6 space-y-2" aria-label="Crew ranking">
            {r.rows.map((row, i) => { const seat = race.seats[row.slot]; return (
              <li key={row.slot} className={cx('flex items-center gap-3 rounded-2xl p-2 pr-4', row.slot === me ? 'bg-tint2' : 'bg-tint')} data-testid="rank">
                <span className="num w-6 text-center font-display text-xl">{i + 1}</span><Face profile={seat.profile} className="size-12 shrink-0 rounded-xl" />
                <span className="min-w-0 flex-1"><span className="block truncate font-bold">{seat.profile.name}{row.slot === me && ' (you)'}</span><span className="block text-sm text-mute">{row.falls === 0 ? 'stayed dry' : `${row.falls} ${row.falls === 1 ? 'fall' : 'falls'}`}, {row.farts} {row.farts === 1 ? 'fart' : 'farts'}</span></span>
                <span className="num font-display text-xl">{row.score}</span>
              </li>
            ); })}
          </ol>
        )}
        {recorded && (
          <>
            <RewardSummary reward={recorded.reward} score={r.score} scoreLabel={r.rows.length > 1 ? 'Crew score' : 'Score'} />
            {recorded.best !== null && <p className="num mt-3 text-center font-semibold">{recorded.newTime ? (recorded.before === null ? `First time on record for level ${race.difficulty}: ${precise(recorded.best)}` : `New personal best! ${(recorded.before - recorded.best).toFixed(1)} seconds quicker.`) : `Your best on level ${race.difficulty}: ${precise(recorded.best)}`}</p>}
          </>
        )}
        {room && !room.isHost && <p className="mt-6 text-center font-semibold" role="status">Waiting for {host?.profile.name ?? 'the host'} to start the next race.</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {(!room || room.isHost) && <button className="btn" onClick={onAgain}><RotateCcw size={18} />{room ? 'Race again' : 'Play again'}</button>}
          {room?.isHost && <button className="btn btn-soft" onClick={() => room.toLobby()}><Users size={18} />Back to the lobby</button>}
          <button className={cx('btn btn-soft', room?.isHost && 'sm:col-span-2')} onClick={onLeave}><LogOut size={18} />{room ? 'Leave the room' : `Leave ${RULES[race.rules].name.toLowerCase()}`}</button>
        </div>
      </div>
    </div>
  );
}
