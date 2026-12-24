import React, { useState } from 'react';
import { Code2, Copy, Check, Lock, Pencil } from 'lucide-react';
import type { CodeLanguage } from '../types/ide';

interface CppPreviewPanelProps {
  language: CodeLanguage;
  generatedCode: string;
  overrideEnabled: boolean;
  overrideCode: string;
  onToggleOverride: () => void;
  onChangeOverrideCode: (code: string) => void;
}

const CPP_KEYWORDS = new Set([
  'void',
  'int',
  'long',
  'float',
  'double',
  'bool',
  'char',
  'unsigned',
  'const',
  'if',
  'else',
  'for',
  'while',
  'return',
  'break',
  'continue',
  'true',
  'false',
  'HIGH',
  'LOW',
  'INPUT',
  'OUTPUT',
  'INPUT_PULLUP',
  'WL_CONNECTED',
  'String',
]);

const PYTHON_KEYWORDS = new Set([
  'import',
  'from',
  'def',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'while',
  'in',
  'range',
  'and',
  'or',
  'not',
  'True',
  'False',
  'None',
  'pass',
  'break',
  'continue',
  'int',
  'str',
  'max',
  'min',
]);

function highlightLine(line: string, language: CodeLanguage): React.ReactNode {
  const trimmed = line.trimStart();
  if (language === 'cpp' && trimmed.startsWith('#')) {
    return <span className="tok-preproc">{line}</span>;
  }
  if (
    (language === 'cpp' && trimmed.startsWith('//')) ||
    (language === 'python' && trimmed.startsWith('#'))
  ) {
    return <span className="tok-comment">{line}</span>;
  }

  const keywords = language === 'python' ? PYTHON_KEYWORDS : CPP_KEYWORDS;
  const commentPattern = language === 'python' ? '#.*$' : '//.*$';
  const regex = new RegExp(
    `("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|${commentPattern}|\\b[A-Za-z_]\\w*\\b|\\b\\d+(?:\\.\\d+)?f?\\b)`,
    'g'
  );

  const tokens: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(line.slice(lastIdx, match.index));
    }
    const tok = match[0];
    if (
      (language === 'cpp' && tok.startsWith('//')) ||
      (language === 'python' && tok.startsWith('#'))
    ) {
      tokens.push(
        <span key={key++} className="tok-comment">
          {tok}
        </span>
      );
    } else if (tok.startsWith('"') || tok.startsWith("'")) {
      tokens.push(
        <span key={key++} className="tok-string">
          {tok}
        </span>
      );
    } else if (/^\d/.test(tok)) {
      tokens.push(
        <span key={key++} className="tok-number">
          {tok}
        </span>
      );
    } else if (keywords.has(tok)) {
      tokens.push(
        <span key={key++} className="tok-keyword">
          {tok}
        </span>
      );
    } else {
      tokens.push(tok);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    tokens.push(line.slice(lastIdx));
  }

  return tokens.length > 0 ? tokens : ' ';
}

export const CppPreviewPanel: React.FC<CppPreviewPanelProps> = ({
  language,
  generatedCode,
  overrideEnabled,
  overrideCode,
  onToggleOverride,
  onChangeOverrideCode,
}) => {
  const [copied, setCopied] = useState(false);
  const displayCode = overrideEnabled ? overrideCode : generatedCode;
  const lines = displayCode.split('\n');
  const langLabel = language === 'python' ? 'Python' : 'C++';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  return (
    <aside className="cpp-panel">
      <div className="panel-header">
        <div className="panel-title-group">
          <Code2 size={15} className="accent-icon" />
          <span className="panel-title">
            {overrideEnabled
              ? `Mode B · Manual ${langLabel} Override`
              : `Mode B · Live ${langLabel} Preview`}
          </span>
        </div>
        <div className="panel-actions">
          <button
            type="button"
            className="mini-btn"
            onClick={handleCopy}
            title={`Copy ${langLabel} Code`}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            className={`mini-btn ${overrideEnabled ? 'mini-btn-active' : ''}`}
            onClick={onToggleOverride}
            title={
              overrideEnabled
                ? 'Return to read-only Blockly sync'
                : `Edit ${langLabel} manually`
            }
          >
            {overrideEnabled ? <Lock size={13} /> : <Pencil size={13} />}
            <span>{overrideEnabled ? 'Sync Blocks' : `Edit ${langLabel}`}</span>
          </button>
        </div>
      </div>

      {overrideEnabled && (
        <div className="override-banner">
          Manual {langLabel} override active. Block changes will not overwrite your edits until you
          click <strong>Sync Blocks</strong>.
        </div>
      )}

      <div className="code-body">
        {overrideEnabled ? (
          <textarea
            className="cpp-editor"
            value={overrideCode}
            onChange={(e) => onChangeOverrideCode(e.target.value)}
            spellCheck={false}
            aria-label={`Manual ${langLabel} Code Editor`}
          />
        ) : (
          <pre className="cpp-readonly" aria-label={`Generated ${langLabel} Code`}>
            {lines.map((line, idx) => (
              <div key={idx} className="code-line">
                <span className="line-num">{idx + 1}</span>
                <span className="line-code">{highlightLine(line, language)}</span>
              </div>
            ))}
          </pre>
        )}
      </div>
    </aside>
  );
};
