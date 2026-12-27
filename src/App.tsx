import { MotionConfig, motion } from 'framer-motion';
import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { NavBar } from '@/components/layout/NavBar';
import { RewardToasts } from '@/components/layout/RewardToasts';
import { Loading } from '@/components/ui';
import { Home } from '@/pages/Home';
import { settingsStore } from '@/progress/store';

// Each game ships in its own chunk, so the front door stays light.
const Trophies = lazy(() => import('@/pages/Trophies'));
const MysteryRoom = lazy(() => import('@/games/mystery-room/MysteryRoom'));
const WordWizard = lazy(() => import('@/games/word-wizard/WordWizard'));
const PatternBreaker = lazy(() => import('@/games/pattern-breaker/PatternBreaker'));
const EscapeRoom = lazy(() => import('@/games/escape-room/EscapeRoom'));
const EndlessStory = lazy(() => import('@/games/endless-story/EndlessStory'));
const RaftRumble = lazy(() => import('@/games/raft-rumble/RaftRumble'));

export function App() {
  const settings = settingsStore.use();
  const { pathname } = useLocation();
  const inGame = pathname !== '/' && pathname !== '/trophies';

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.motion = settings.motion;
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg);
  }, [settings.theme, settings.motion]);
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would take for a cleanup.
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <MotionConfig reducedMotion={settings.motion === 'reduced' ? 'always' : 'user'}>
      {!inGame && <NavBar />}
      <ErrorBoundary key={pathname}>
        <Suspense fallback={<Loading />}>
          <motion.main key={pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/trophies" element={<Trophies />} />
              <Route path="/mystery-room" element={<MysteryRoom />} />
              <Route path="/word-wizard" element={<WordWizard />} />
              <Route path="/pattern-breaker" element={<PatternBreaker />} />
              <Route path="/escape-room" element={<EscapeRoom />} />
              <Route path="/endless-story" element={<EndlessStory />} />
              <Route path="/raft-rumble" element={<RaftRumble />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.main>
        </Suspense>
      </ErrorBoundary>
      <RewardToasts />
    </MotionConfig>
  );
}
