import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as Blockly from 'blockly';
import { registerProtoFlashBlocks, setActiveBlockTargetBoard } from '../blockly/blocks';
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
  undo: () => void;
  redo: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  getScale: () => number;
}

interface BlocklyWorkspaceProps {
  theme: ThemeMode;
  targetBoard: TargetBoard;
  language: CodeLanguage;
  initialState?: Record<string, unknown>;
  customToolbox?: Blockly.utils.toolbox.ToolboxDefinition;
  onCodeChange: (code: string, state: Record<string, unknown>) => void;
  onZoomChange?: (percent: number) => void;
}

export const BlocklyWorkspace = forwardRef<BlocklyWorkspaceHandle, BlocklyWorkspaceProps>(
  ({ theme, targetBoard, language, initialState, customToolbox, onCodeChange, onZoomChange }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
    const onCodeChangeRef = useRef(onCodeChange);
    const onZoomChangeRef = useRef(onZoomChange);
    const targetBoardRef = useRef(targetBoard);
    const languageRef = useRef(language);
    onCodeChangeRef.current = onCodeChange;
    onZoomChangeRef.current = onZoomChange;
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
        Blockly.svgResize(ws);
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
        Blockly.svgResize(ws);
        onCodeChangeRef.current(code, saved);
      },
      generateCode() {
        const ws = workspaceRef.current;
        if (!ws) return '';
        return runGenerate(ws);
      },
      undo() {
        workspaceRef.current?.undo(false);
      },
      redo() {
        workspaceRef.current?.undo(true);
      },
      zoomIn() {
        const ws = workspaceRef.current;
        if (!ws) return;
        ws.zoomCenter(1);
        onZoomChangeRef.current?.(Math.round(ws.scale * 100));
      },
      zoomOut() {
        const ws = workspaceRef.current;
        if (!ws) return;
        ws.zoomCenter(-1);
        onZoomChangeRef.current?.(Math.round(ws.scale * 100));
      },
      resetZoom() {
        const ws = workspaceRef.current;
        if (!ws) return;
        ws.setScale(1);
        onZoomChangeRef.current?.(100);
      },
      getScale() {
        return workspaceRef.current?.scale ?? 1;
      },
    }));

    useEffect(() => {
      if (!containerRef.current) return;
      setActiveBlockTargetBoard(targetBoard);
      registerProtoFlashBlocks();

      const ws = Blockly.inject(containerRef.current, {
        toolbox: customToolbox ?? getToolboxForTarget(targetBoard),
        theme: theme === 'dark' ? protoflashDarkTheme : protoflashLightTheme,
        zoom: {
          controls: false,
          wheel: true,
          startScale: 1,
          maxScale: 2,
          minScale: 0.4,
          scaleSpeed: 1.15,
        },
        trashcan: false,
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
        if (event.type === Blockly.Events.VIEWPORT_CHANGE) {
          onZoomChangeRef.current?.(Math.round(ws.scale * 100));
        }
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
      setActiveBlockTargetBoard(targetBoard);
      const ws = workspaceRef.current;
      if (!ws) return;
      ws.updateToolbox(customToolbox ?? getToolboxForTarget(targetBoard));
      const code = runGenerate(ws);
      const saved = Blockly.serialization.workspaces.save(ws);
      onCodeChangeRef.current(code, saved);
    }, [targetBoard, language, customToolbox]);

    return <div ref={containerRef} className="blockly-canvas" />;
  }
);

BlocklyWorkspace.displayName = 'BlocklyWorkspace';
