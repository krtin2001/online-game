import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '@/hooks';
import { newCode } from '../net/room';

/**
 * Test mode, at /raft-rumble?test=2 (or 3, or 4). Several players side by side in
 * one window, each a complete copy of the game with its own identity, joined
 * through the browser instead of the internet. Click a frame to control it.
 */
export function TestBench({ players }: { players: number }) {
  useTitle('Raft Rumble test mode');
  const code = useMemo(newCode, []);
  return (
    <div className="flex h-dvh flex-col gap-2 p-2">
      <div className="flex flex-wrap items-center gap-x-4 px-2"><h1 className="text-xl">Raft Rumble test mode</h1><p className="flex-1 text-mute">Room {code}. Click a frame to play as that person. Works without Supabase.</p><Link to="/raft-rumble" className="font-bold text-primary">Leave test mode</Link></div>
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-2">
        {Array.from({ length: players }, (_, i) => <iframe key={i} title={`Player ${i + 1}`} className="size-full rounded-2xl border-2 border-line" src={`/raft-rumble?net=local&room=${code}&as=${i + 1}${i ? '' : '&create=1'}`} />)}
      </div>
    </div>
  );
}
