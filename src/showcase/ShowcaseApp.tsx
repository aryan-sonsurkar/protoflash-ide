import { useEffect, useState } from 'react';
import { HomeScreen } from './HomeScreen';
import { BoardSelectModal } from './BoardSelectModal';
import { SettingsModal, type ThemePref } from './SettingsModal';
import { HardwareWorkspace } from './HardwareWorkspace';
import { SoftwareWorkspace } from './SoftwareWorkspace';
import { BOARDS, type Board, type HardwareMode, type SoftwareLang } from './data';
import { ToastProvider } from './ui';

type Screen =
  | { kind: 'home' }
  | { kind: 'hardware'; mode: HardwareMode }
  | { kind: 'software'; lang: SoftwareLang };

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function ShowcaseRoot() {
  const [screen, setScreen] = useState<Screen>({ kind: 'home' });
  const [pendingMode, setPendingMode] = useState<HardwareMode | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [board, setBoard] = useState<Board>(BOARDS[0]);
  const [port, setPort] = useState('');
  const [themePref, setThemePref] = useState<ThemePref>('System');
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    themePref === 'System' ? systemTheme : themePref === 'Dark' ? 'dark' : 'light';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolvedTheme);
  }, [resolvedTheme]);

  return (
    <>
      {screen.kind === 'home' && (
        <HomeScreen
          theme={resolvedTheme}
          onHardwareTile={(mode) => setPendingMode(mode)}
          onSoftwareTile={(lang) => setScreen({ kind: 'software', lang })}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen.kind === 'hardware' && (
        <HardwareWorkspace
          mode={screen.mode}
          theme={resolvedTheme}
          board={board}
          port={port}
          boards={BOARDS}
          onBack={() => setScreen({ kind: 'home' })}
          onBoardChange={setBoard}
          onPortChange={setPort}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen.kind === 'software' && (
        <SoftwareWorkspace
          lang={screen.lang}
          onBack={() => setScreen({ kind: 'home' })}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* Board selection opens BEFORE any hardware workspace */}
      {pendingMode !== null && (
        <BoardSelectModal
          mode={pendingMode}
          onCancel={() => setPendingMode(null)}
          onContinue={(selectedBoard, selectedPort) => {
            setBoard(selectedBoard);
            setPort(selectedPort);
            setScreen({ kind: 'hardware', mode: pendingMode });
            setPendingMode(null);
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          themePref={themePref}
          onThemeChange={setThemePref}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
}

export function ShowcaseApp() {
  return (
    <ToastProvider>
      <ShowcaseRoot />
    </ToastProvider>
  );
}
