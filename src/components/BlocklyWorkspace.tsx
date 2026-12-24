import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as Blockly from 'blockly';
import { registerProtoFlashBlocks } from '../blockly/blocks';
import { getToolboxForTarget } from '../blockly/toolbox';
import { protoflashDarkTheme, protoflashLightTheme } from '../blockly/theme';
import { generateCppCode } from '../generators/cppGenerator';
import { generatePythonCode } from '../generators/pythonGenerator';
import type { CodeLanguage, TargetBoard, ThemeMode } from '../types/ide';

export interface BlocklyWorkspaceHandle {
  loadState: (state: Record<string, unknown>) => void;
  getState: () => Record<string, unknown>;
  clearWorkspace: () => void;
  generateCode: () => string;
}

interface BlocklyWorkspaceProps {
  theme: ThemeMode;
  targetBoard: TargetBoard;
  language: CodeLanguage;
  initialState?: Record<string, unknown>;
  onCodeChange: (code: string, state: Record<string, unknown>) => void;
}

export const BlocklyWorkspace = forwardRef<BlocklyWorkspaceHandle, BlocklyWorkspaceProps>(
  ({ theme, targetBoard, language, initialState, onCodeChange }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
    const onCodeChangeRef = useRef(onCodeChange);
    const targetBoardRef = useRef(targetBoard);
    const languageRef = useRef(language);
    onCodeChangeRef.current = onCodeChange;
    targetBoardRef.current = targetBoard;
    languageRef.current = language;

    const runGenerate = (ws: Blockly.Workspace): string => {
      return languageRef.current === 'python'
        ? generatePythonCode(ws, targetBoardRef.current)
        : generateCppCode(ws, targetBoardRef.current);
    };

    useImperativeHandle(ref, () => ({
      loadState(state: Record<string, unknown>) {
        const ws = workspaceRef.current;
        if (!ws) return;
        Blockly.Events.disable();
        try {
          ws.clear();
          if (state && Object.keys(state).length > 0) {
            Blockly.serialization.workspaces.load(state, ws);
          }
        } finally {
          Blockly.Events.enable();
        }
        const code = runGenerate(ws);
        const saved = Blockly.serialization.workspaces.save(ws);
        onCodeChangeRef.current(code, saved);
      },
      getState() {
        const ws = workspaceRef.current;
        if (!ws) return {};
        return Blockly.serialization.workspaces.save(ws);
      },
      clearWorkspace() {
        const ws = workspaceRef.current;
        if (!ws) return;
        ws.clear();
        const defaultState = {
          blocks: {
            languageVersion: 0,
            blocks: [{ type: 'esp32_program', id: 'prog_root', x: 36, y: 28 }],
          },
        };
        Blockly.serialization.workspaces.load(defaultState, ws);
        const code = runGenerate(ws);
        const saved = Blockly.serialization.workspaces.save(ws);
        onCodeChangeRef.current(code, saved);
      },
      generateCode() {
        const ws = workspaceRef.current;
        if (!ws) return '';
        return runGenerate(ws);
      },
    }));

    useEffect(() => {
      if (!containerRef.current) return;
      registerProtoFlashBlocks();

      const ws = Blockly.inject(containerRef.current, {
        toolbox: getToolboxForTarget(targetBoard),
        theme: theme === 'dark' ? protoflashDarkTheme : protoflashLightTheme,
        grid: {
          spacing: 24,
          length: 2,
          colour: theme === 'dark' ? '#1E293B' : '#CBD5E1',
          snap: true,
        },
        zoom: {
          controls: true,
          wheel: true,
          startScale: 0.95,
          maxScale: 2,
          minScale: 0.4,
          scaleSpeed: 1.15,
        },
        trashcan: true,
        renderer: 'zelos',
      });

      workspaceRef.current = ws;

      if (initialState && Object.keys(initialState).length > 0) {
        Blockly.serialization.workspaces.load(initialState, ws);
      }

      const emitUpdate = () => {
        const code = runGenerate(ws);
        const state = Blockly.serialization.workspaces.save(ws);
        onCodeChangeRef.current(code, state);
      };

      emitUpdate();

      const listener = (event: Blockly.Events.Abstract) => {
        if (event.isUiEvent) return;
        emitUpdate();
      };
      ws.addChangeListener(listener);

      const resizeObserver = new ResizeObserver(() => {
        Blockly.svgResize(ws);
      });
      resizeObserver.observe(containerRef.current);

      return () => {
        resizeObserver.disconnect();
        ws.removeChangeListener(listener);
        ws.dispose();
        workspaceRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      const ws = workspaceRef.current;
      if (!ws) return;
      ws.setTheme(theme === 'dark' ? protoflashDarkTheme : protoflashLightTheme);
    }, [theme]);

    useEffect(() => {
      const ws = workspaceRef.current;
      if (!ws) return;
      ws.updateToolbox(getToolboxForTarget(targetBoard));
      const code = runGenerate(ws);
      const saved = Blockly.serialization.workspaces.save(ws);
      onCodeChangeRef.current(code, saved);
    }, [targetBoard, language]);

    return <div ref={containerRef} className="blockly-canvas" />;
  }
);

BlocklyWorkspace.displayName = 'BlocklyWorkspace';
