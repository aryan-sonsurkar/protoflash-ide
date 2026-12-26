import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TopToolbar } from './components/TopToolbar';
import {
  BlocklyWorkspace,
  type BlocklyWorkspaceHandle,
} from './components/BlocklyWorkspace';
import { CppPreviewPanel } from './components/CppPreviewPanel';
import { AiAgentDrawer } from './components/AiAgentDrawer';
import { BottomDrawer } from './components/BottomDrawer';
import { SettingsModal } from './components/SettingsModal';
import { STARTER_TEMPLATES } from './templates/starterTemplates';
import {
  AI_PROVIDER_PRESETS,
  requestAiCodePatch,
} from './services/aiAgentBridge';
import {
  TARGET_BOARDS,
  checkArduinoCli,
  connectSerialMonitor,
  disconnectSerialMonitor,
  fetchSerialPorts,
  formatSerialConnectError,
  isTauriRuntime,
  openProjectFromDisk,
  runCompile,
  runRemoteOtaFlash,
  runUpload,
  saveProjectToDisk,
  sendSerialMonitorLine,
  subscribeCliEvents,
} from './services/ideBridge';
import { EMPTY_XIAOZHI_CONFIG } from './services/xiaozhiBridge';
import type {
  AiAgentConfig,
  CliLogEvent,
  CliStatus,
  CodeLanguage,
  ConsoleLine,
  DrawerTab,
  FlashStatus,
  FlashTransport,
  OtaConfig,
  ProjectFile,
  SerialPortInfo,
  StarterTemplate,
  TargetBoard,
  ThemeMode,
  XiaozhiConfig,
} from './types/ide';

function makeTimestamp(): string {
  return new Date().toTimeString().slice(0, 8);
}

export const App: React.FC = () => {
  const workspaceRef = useRef<BlocklyWorkspaceHandle | null>(null);

  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [projectName, setProjectName] = useState<string>('Weather_Station');
  const [selectedBoardId, setSelectedBoardId] = useState<TargetBoard>('esp32');
  const [language, setLanguage] = useState<CodeLanguage>('cpp');
  const [ports, setPorts] = useState<SerialPortInfo[]>([]);
  const [selectedPort, setSelectedPort] = useState<string>('');

  const [dryRun, setDryRun] = useState<boolean>(() => !isTauriRuntime());
  const [customCliPath, setCustomCliPath] = useState<string>(
    () => localStorage.getItem('protoflash_cli_path') || ''
  );
  const [cliStatus, setCliStatus] = useState<CliStatus | null>(null);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const [codeOpen, setCodeOpen] = useState<boolean>(false);
  const [aiOpen, setAiOpen] = useState<boolean>(false);
  const [flashTransport, setFlashTransport] = useState<FlashTransport>('usb');
  const [pipelineBusy, setPipelineBusy] = useState<boolean>(false);
  const [aiConfig, setAiConfig] = useState<AiAgentConfig>(() => {
    const fallback: AiAgentConfig = {
      provider: 'openrouter',
      baseUrl: AI_PROVIDER_PRESETS.openrouter.defaultBaseUrl,
      model: AI_PROVIDER_PRESETS.openrouter.defaultModel,
      apiKey: '',
    };
    try {
      const raw = localStorage.getItem('protoflash_ai_config');
      if (raw) return { ...fallback, ...(JSON.parse(raw) as Partial<AiAgentConfig>) };
    } catch {
      // corrupted storage - fall through to defaults
    }
    return fallback;
  });
  const [otaConfig, setOtaConfig] = useState<OtaConfig>({
    endpoint: 'https://ota-broker.example.com/api/v1',
    deviceId: '',
    authToken: '',
    verifySha256: true,
  });
  // Persisted locally (same WebView localStorage as the CLI path) so the
  // user enters their API key once. Stored plaintext in the app-data
  // profile - fine on a personal machine, avoid shared lab PCs.
  const [xiaozhiConfig, setXiaozhiConfig] = useState<XiaozhiConfig>(() => {
    try {
      const raw = localStorage.getItem('protoflash_xiaozhi_config');
      if (raw) return { ...EMPTY_XIAOZHI_CONFIG, ...(JSON.parse(raw) as Partial<XiaozhiConfig>) };
    } catch {
      // corrupted storage - fall through to defaults
    }
    return EMPTY_XIAOZHI_CONFIG;
  });
  const [generatedCode, setGeneratedCode] = useState<string>('');
  const [workspaceState, setWorkspaceState] = useState<Record<string, unknown>>(
    STARTER_TEMPLATES[0].workspaceState
  );
  const [overrideEnabled, setOverrideEnabled] = useState<boolean>(false);
  const [overrideCode, setOverrideCode] = useState<string>('');

  const [status, setStatus] = useState<FlashStatus>('Idle');
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('console');
  const [drawerCollapsed, setDrawerCollapsed] = useState<boolean>(true);
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);

  const [baudRate, setBaudRate] = useState<number>(115200);
  const [serialConnected, setSerialConnected] = useState<boolean>(false);
  const [serialOutput, setSerialOutput] = useState<string>('');

  const [codePanelWidth, setCodePanelWidth] = useState<number>(400);
  const resizingRef = useRef<boolean>(false);

  // Batch log lines: arduino-cli can emit many lines per second, and a
  // setState per line re-renders the whole App tree each time. Buffer for
  // 100ms, then flush once (order preserved, still capped at 500 lines).
  const consoleBufferRef = useRef<ConsoleLine[]>([]);
  const consoleTimerRef = useRef<number | null>(null);
  const appendConsole = useCallback((ev: CliLogEvent) => {
    consoleBufferRef.current.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: makeTimestamp(),
      stream: ev.stream,
      text: ev.line,
    });
    if (consoleTimerRef.current === null) {
      consoleTimerRef.current = window.setTimeout(() => {
        consoleTimerRef.current = null;
        const pending = consoleBufferRef.current;
        consoleBufferRef.current = [];
        setConsoleLines((prev) => [...prev, ...pending].slice(-500));
      }, 100);
    }
  }, []);

  const clearConsole = useCallback(() => {
    consoleBufferRef.current = [];
    if (consoleTimerRef.current !== null) {
      window.clearTimeout(consoleTimerRef.current);
      consoleTimerRef.current = null;
    }
    setConsoleLines([]);
  }, []);

  const refreshPorts = useCallback(async () => {
    try {
      const list = await fetchSerialPorts(dryRun);
      setPorts(list);
      setSelectedPort((prev) => {
        if (prev && list.some((p) => p.portName === prev)) return prev;
        const preferred = list.find((p) => p.isEsp32Likely) || list[0];
        return preferred ? preferred.portName : '';
      });
    } catch (err) {
      appendConsole({
        stream: 'stderr',
        line: `Failed to list serial ports: ${String(err)}`,
      });
    }
  }, [dryRun, appendConsole]);

  const refreshCliStatus = useCallback(async () => {
    const res = await checkArduinoCli(customCliPath);
    setCliStatus(res);
  }, [customCliPath]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('protoflash_cli_path', customCliPath);
  }, [customCliPath]);

  useEffect(() => {
    try {
      localStorage.setItem('protoflash_ai_config', JSON.stringify(aiConfig));
    } catch {
      // storage unavailable/full - key stays in memory for this session
    }
  }, [aiConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('protoflash_xiaozhi_config', JSON.stringify(xiaozhiConfig));
    } catch {
      // storage unavailable/full - key stays in memory for this session
    }
  }, [xiaozhiConfig]);

  useEffect(() => {
    refreshPorts();
    refreshCliStatus();
  }, [refreshPorts, refreshCliStatus]);

  useEffect(() => {
    // StrictMode-safe subscription: if this effect is cleaned up before the
    // async `listen()` calls resolve (dev double-mount), unsubscribe as soon
    // as the listeners arrive instead of leaking a duplicate set — the
    // duplicate `serial-data` listeners caused interleaved/duplicated
    // Serial Monitor output. `subscribeCliEvents` is also idempotent
    // (module-level singleton), so a remount can never stack listeners.
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    subscribeCliEvents(
      (ev) => appendConsole(ev),
      (st) => setStatus(st),
      (ser) => setSerialOutput((prev) => (prev + ser.data).slice(-25000))
    ).then((fn) => {
      if (cancelled) {
        fn();
      } else {
        unlisten = fn;
      }
    });
    return () => {
      cancelled = true;
      if (unlisten) unlisten();
    };
  }, [appendConsole]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!resizingRef.current) return;
      const newWidth = Math.min(720, Math.max(280, window.innerWidth - e.clientX));
      setCodePanelWidth(newWidth);
    };
    const onUp = () => {
      resizingRef.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const currentBoard =
    TARGET_BOARDS.find((b) => b.id === selectedBoardId) || TARGET_BOARDS[0];
  const activeCode = overrideEnabled ? overrideCode : generatedCode;

  const handleSelectBoard = (boardId: TargetBoard) => {
    const nextBoard = TARGET_BOARDS.find((b) => b.id === boardId) || TARGET_BOARDS[0];
    setSelectedBoardId(boardId);
    setOverrideEnabled(false);
    if (!nextBoard.otaCapable && flashTransport === 'ota') {
      setFlashTransport('usb');
    }
    if (!nextBoard.supportedLanguages.includes(language)) {
      setLanguage(nextBoard.defaultLanguage);
    }
  };

  const handleSelectLanguage = (lang: CodeLanguage) => {
    if (!currentBoard.supportedLanguages.includes(lang)) return;
    setOverrideEnabled(false);
    setLanguage(lang);
  };

  const handleCodeChange = useCallback((code: string, state: Record<string, unknown>) => {
    setGeneratedCode(code);
    setWorkspaceState(state);
  }, []);

  const handleToggleOverride = () => {
    if (!overrideEnabled) {
      setOverrideCode(generatedCode);
      setOverrideEnabled(true);
    } else {
      setOverrideEnabled(false);
    }
  };

  const handleCompile = async () => {
    setDrawerTab('console');
    setDrawerCollapsed(false);
    clearConsole();
    try {
      await runCompile(
        activeCode,
        currentBoard.fqbn,
        dryRun,
        customCliPath,
        appendConsole,
        setStatus
      );
    } catch (err) {
      appendConsole({ stream: 'stderr', line: String(err) });
      setStatus('Error');
    }
  };

  const handleUpload = async () => {
    setDrawerTab('console');
    setDrawerCollapsed(false);
    clearConsole();

    if (flashTransport === 'ota') {
      try {
        appendConsole({
          stream: 'system',
          line: '[Stage: Compile] Compiling sketch before Remote OTA...',
        });
        const compileRes = await runCompile(
          activeCode,
          currentBoard.fqbn,
          dryRun,
          customCliPath,
          appendConsole,
          setStatus
        );
        if (!compileRes.success) return;

        await runRemoteOtaFlash({
          code: activeCode,
          fqbn: currentBoard.fqbn,
          ota: otaConfig,
          dryRun,
          onLog: appendConsole,
          onStatus: setStatus,
        });
      } catch (err) {
        appendConsole({ stream: 'stderr', line: String(err) });
        setStatus('Error');
      }
      return;
    }

    if (serialConnected) {
      appendConsole({
        stream: 'system',
        line: `Closing Serial Monitor on ${selectedPort} before flashing...`,
      });
      await disconnectSerialMonitor(dryRun);
      setSerialConnected(false);
    }

    try {
      await runUpload(
        activeCode,
        currentBoard.fqbn,
        selectedPort,
        dryRun,
        customCliPath,
        appendConsole,
        setStatus
      );
    } catch (err) {
      appendConsole({ stream: 'stderr', line: String(err) });
      setStatus('Error');
    }
  };

  const handleApplyAiCode = (nextCode: string) => {
    setOverrideCode(nextCode);
    setOverrideEnabled(true);
    setCodeOpen(true);
    appendConsole({
      stream: 'system',
      line: `Applied AI-generated ${language.toUpperCase()} patch to Mode B editor.`,
    });
  };

  const handleRunAgentOtaPipeline = async (prompt: string) => {
    setDrawerTab('console');
    setDrawerCollapsed(false);
    clearConsole();
    setPipelineBusy(true);
    setStatus('Compiling');

    try {
      appendConsole({
        stream: 'system',
        line: '[Stage: Agent Code] Requesting code patch from AI agent...',
      });
      const patchedCode = await requestAiCodePatch({
        config: aiConfig,
        prompt,
        currentCode: activeCode,
        board: selectedBoardId,
        language,
        dryRun,
      });

      setOverrideCode(patchedCode);
      setOverrideEnabled(true);
      setCodeOpen(true);
      appendConsole({
        stream: 'stdout',
        line: `[Stage: Agent Code] Generated ${patchedCode.split('\n').length} lines.`,
      });

      appendConsole({
        stream: 'system',
        line: `[Stage: Compile] Compiling for ${currentBoard.fqbn}...`,
      });
      const compileRes = await runCompile(
        patchedCode,
        currentBoard.fqbn,
        dryRun,
        customCliPath,
        appendConsole,
        setStatus
      );
      if (!compileRes.success) {
        setStatus('Error');
        return;
      }

      await runRemoteOtaFlash({
        code: patchedCode,
        fqbn: currentBoard.fqbn,
        ota: otaConfig,
        dryRun,
        onLog: appendConsole,
        onStatus: setStatus,
      });
    } catch (err) {
      appendConsole({
        stream: 'stderr',
        line: `[Pipeline Error] ${err instanceof Error ? err.message : String(err)}`,
      });
      setStatus('Error');
    } finally {
      setPipelineBusy(false);
    }
  };

  const handleToggleSerialConnect = async () => {
    if (serialConnected) {
      await disconnectSerialMonitor(dryRun);
      setSerialConnected(false);
      return;
    }
    if (!selectedPort) return;
    try {
      await connectSerialMonitor(selectedPort, baudRate, dryRun, (ev) => {
        setSerialOutput((prev) => (prev + ev.data).slice(-25000));
      });
      setSerialConnected(true);
    } catch (err) {
      // Exclusive-port handling stays in the Rust backend; surface a clear
      // busy-port explanation in the Serial Monitor pane.
      setSerialOutput(
        (prev) =>
          prev +
          `\n[Connection Error: ${formatSerialConnectError(err, selectedPort)}]\n`
      );
    }
  };

  const handleSendSerialLine = async (line: string) => {
    try {
      await sendSerialMonitorLine(line, dryRun, selectedPort, (ev) => {
        setSerialOutput((prev) => (prev + ev.data).slice(-25000));
      });
    } catch (err) {
      setSerialOutput((prev) => prev + `\n[Send Error: ${String(err)}]\n`);
    }
  };

  const handleLoadTemplate = (tpl: StarterTemplate) => {
    setOverrideEnabled(false);
    setSelectedBoardId(tpl.boardId);
    setLanguage(tpl.language);
    setProjectName(tpl.title.replace(/[^a-zA-Z0-9]+/g, '_'));
    setTimeout(() => {
      workspaceRef.current?.loadState(tpl.workspaceState);
    }, 0);
    appendConsole({
      stream: 'system',
      line: `Loaded example (${tpl.boardId.toUpperCase()} · ${tpl.language.toUpperCase()}): ${tpl.title}`,
    });
  };

  const handleNewProject = () => {
    setOverrideEnabled(false);
    setProjectName(`Untitled_${selectedBoardId}`);
    workspaceRef.current?.clearWorkspace();
    setStatus('Idle');
  };

  const handleSaveProject = async () => {
    const state = workspaceRef.current?.getState() || workspaceState;
    const project: ProjectFile = {
      schemaVersion: 1,
      metadata: {
        name: projectName,
        boardId: selectedBoardId,
        language,
        fqbn: currentBoard.fqbn,
        port: selectedPort,
        baudRate,
        updatedAt: new Date().toISOString(),
      },
      workspaceState: state,
      cppOverride: overrideEnabled
        ? { enabled: true, code: overrideCode }
        : undefined,
    };

    const savedPath = await saveProjectToDisk(project);
    if (savedPath) {
      appendConsole({ stream: 'system', line: `Saved project to ${savedPath}` });
    }
  };

  const handleOpenProject = async () => {
    const res = await openProjectFromDisk();
    if (!res) return;
    const { path, project } = res;
    setProjectName(project.metadata?.name || 'Loaded_Project');
    const loadedBoard = (project.metadata?.boardId as TargetBoard) || 'esp32';
    if (TARGET_BOARDS.some((b) => b.id === loadedBoard)) {
      setSelectedBoardId(loadedBoard);
    }
    if (project.metadata?.language) {
      setLanguage(project.metadata.language);
    }
    if (project.metadata?.baudRate) setBaudRate(project.metadata.baudRate);
    setTimeout(() => {
      workspaceRef.current?.loadState(project.workspaceState || {});
    }, 0);
    if (project.cppOverride?.enabled) {
      setOverrideCode(project.cppOverride.code);
      setOverrideEnabled(true);
    } else {
      setOverrideEnabled(false);
    }
    appendConsole({ stream: 'system', line: `Opened project: ${path}` });
  };

  return (
    <div className="ide-shell">
      <TopToolbar
        boards={TARGET_BOARDS}
        selectedBoardId={selectedBoardId}
        onSelectBoard={handleSelectBoard}
        language={language}
        onSelectLanguage={handleSelectLanguage}
        ports={ports}
        selectedPort={selectedPort}
        onSelectPort={setSelectedPort}
        onRefreshPorts={refreshPorts}
        flashTransport={flashTransport}
        onSelectFlashTransport={setFlashTransport}
        otaDeviceId={otaConfig.deviceId}
        status={status}
        onCompile={handleCompile}
        onUpload={handleUpload}
        onNewProject={handleNewProject}
        onOpenProject={handleOpenProject}
        onSaveProject={handleSaveProject}
        templates={STARTER_TEMPLATES}
        onLoadTemplate={handleLoadTemplate}
        aiOpen={aiOpen}
        onToggleAi={() => setAiOpen((prev) => !prev)}
        codeOpen={codeOpen}
        onToggleCode={() => setCodeOpen((prev) => !prev)}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenSettings={() => {
          refreshCliStatus();
          setSettingsOpen(true);
        }}
      />

      <main className="ide-workspace">
        <div className="blockly-pane">
          <BlocklyWorkspace
            ref={workspaceRef}
            theme={theme}
            targetBoard={selectedBoardId}
            language={language}
            initialState={STARTER_TEMPLATES[0].workspaceState}
            onCodeChange={handleCodeChange}
          />
        </div>

        {aiOpen && (
          <AiAgentDrawer
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            targetBoard={selectedBoardId}
            language={language}
            currentCode={activeCode}
            dryRun={dryRun}
            aiConfig={aiConfig}
            onAiConfigChange={setAiConfig}
            otaConfig={otaConfig}
            onOtaConfigChange={setOtaConfig}
            onApplyCode={handleApplyAiCode}
            onRunAgentOtaPipeline={handleRunAgentOtaPipeline}
            pipelineBusy={pipelineBusy}
          />
        )}

        {codeOpen && (
          <>
            <div
              className="pane-resizer"
              onMouseDown={() => {
                resizingRef.current = true;
                document.body.style.cursor = 'col-resize';
              }}
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize Code panel"
            />
            <div className="code-pane" style={{ width: `${codePanelWidth}px` }}>
              <CppPreviewPanel
                language={language}
                generatedCode={generatedCode}
                overrideEnabled={overrideEnabled}
                overrideCode={overrideCode}
                onToggleOverride={handleToggleOverride}
                onChangeOverrideCode={setOverrideCode}
              />
            </div>
          </>
        )}
      </main>

      <BottomDrawer
        activeTab={drawerTab}
        onSelectTab={setDrawerTab}
        collapsed={drawerCollapsed}
        onToggleCollapse={() => setDrawerCollapsed((prev) => !prev)}
        consoleLines={consoleLines}
        onClearConsole={clearConsole}
        status={status}
        dryRun={dryRun}
        serialOutput={serialOutput}
        serialConnected={serialConnected}
        baudRate={baudRate}
        onBaudRateChange={setBaudRate}
        selectedPort={selectedPort}
        onToggleSerialConnect={handleToggleSerialConnect}
        onClearSerial={() => setSerialOutput('')}
        onSendSerialLine={handleSendSerialLine}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        customCliPath={customCliPath}
        onCustomCliPathChange={setCustomCliPath}
        cliStatus={cliStatus}
        onRecheckCli={refreshCliStatus}
        dryRun={dryRun}
        onToggleDryRun={() => setDryRun((prev) => !prev)}
        xiaozhiConfig={xiaozhiConfig}
        onXiaozhiConfigChange={setXiaozhiConfig}
      />
    </div>
  );
};

export default App;
