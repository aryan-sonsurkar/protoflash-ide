import { useState } from 'react';
import { HomeScreen } from './HomeScreen';
import { BoardSelectModal } from './BoardSelectModal';
import { SettingsModal } from './SettingsModal';
import { HardwareWorkspace } from './HardwareWorkspace';
import { SoftwareWorkspace } from './SoftwareWorkspace';
import { BOARDS, type Board, type HardwareMode, type SoftwareLang } from './data';
import { ToastProvider } from './ui';

type Screen =
  | { kind: 'home' }
  | { kind: 'hardware'; mode: HardwareMode }
  | { kind: 'software'; lang: SoftwareLang };

function ShowcaseRoot() {
  const [screen, setScreen] = useState<Screen>({ kind: 'home' });
  const [pendingMode, setPendingMode] = useState<HardwareMode | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [board, setBoard] = useState<Board>(BOARDS[0]);
  const [port, setPort] = useState('COM3 (USB-SERIAL)');

  return (
    <>
      {screen.kind === 'home' && (
        <HomeScreen
          onHardwareTile={(mode) => setPendingMode(mode)}
          onSoftwareTile={(lang) => setScreen({ kind: 'software', lang })}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen.kind === 'hardware' && (
        <HardwareWorkspace
          mode={screen.mode}
          board={board}
          port={port}
          boards={BOARDS}
          onBack={() => setScreen({ kind: 'home' })}
          onBoardChange={setBoard}
          onPortChange={setPort}
        />
      )}

      {screen.kind === 'software' && (
        <SoftwareWorkspace lang={screen.lang} onBack={() => setScreen({ kind: 'home' })} />
      )}

      {/* Board selection opens BEFORE any hardware workspace */}
      {pendingMode !== null && (
        <BoardSelectModal
          onCancel={() => setPendingMode(null)}
          onContinue={(selectedBoard, selectedPort) => {
            setBoard(selectedBoard);
            setPort(selectedPort);
            setScreen({ kind: 'hardware', mode: pendingMode });
            setPendingMode(null);
          }}
        />
      )}

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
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
