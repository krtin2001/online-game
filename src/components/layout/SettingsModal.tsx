import { useState } from 'react';
import { Modal, Segmented } from '@/components/ui';
import { resetEverything, settingsStore } from '@/progress/store';
import { play } from '@/utils/sound';

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = settingsStore.use();
  const [confirming, setConfirming] = useState(false);
  const close = () => { setConfirming(false); onClose(); };
  return (
    <Modal open={open} onClose={close} title="Settings">
      <div className="space-y-5">
        <div>
          <p className="mb-2 font-bold">Sound effects</p>
          <Segmented label="Sound effects" value={s.sound ? 'on' : 'off'} options={[{ id: 'off', label: 'Off' }, { id: 'on', label: 'On' }]} onChange={(v) => { settingsStore.set({ sound: v === 'on' }); play('correct'); }} />
        </div>
        <div>
          <p className="mb-2 font-bold">Animation</p>
          <Segmented label="Animation" value={s.motion} options={[{ id: 'system', label: 'Match my device' }, { id: 'reduced', label: 'Reduced' }]} onChange={(motion) => settingsStore.set({ motion })} />
        </div>
        <div className="rounded-2xl bg-tint p-4">
          <p className="font-bold">Your progress lives on this device</p>
          <p className="mt-1 text-[0.9375rem] text-mute">There’s no account, so scores don’t follow you to other phones or browsers. Clearing your browser data clears them too.</p>
          {confirming ? (
            <div className="mt-3">
              <p className="mb-3 font-semibold text-bad">This erases your XP, trophies and saved games. It can’t be undone.</p>
              <div className="flex gap-3"><button className="btn btn-soft flex-1" onClick={() => setConfirming(false)}>Keep it all</button><button className="btn flex-1" onClick={() => { resetEverything(); close(); location.assign('/'); }}>Erase everything</button></div>
            </div>
          ) : <button className="mt-3 min-h-11 font-bold text-bad underline underline-offset-4" onClick={() => setConfirming(true)}>Erase my progress</button>}
        </div>
      </div>
    </Modal>
  );
}
