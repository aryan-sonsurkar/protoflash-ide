import { useMemo, useRef } from 'react';

// Minimal VS Code-ish tokenizer for Python / C++ — good enough for a mock
// editor without pulling in a syntax-highlighting dependency.

type Lang = 'python' | 'cpp' | 'ml';

const KEYWORDS: Record<Lang, string[]> = {
  python: [
    'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'import',
    'from', 'as', 'in', 'not', 'and', 'or', 'True', 'False', 'None', 'print',
    'range', 'len', 'with', 'try', 'except', 'lambda', 'yield', 'pass', 'break',
    'continue', 'global', 'async', 'await',
  ],
  cpp: [
    'void', 'int', 'float', 'double', 'bool', 'char', 'const', 'auto', 'if',
    'else', 'for', 'while', 'return', 'true', 'false', 'include', 'define',
    'class', 'struct', 'public', 'private', 'protected', 'static', 'unsigned',
    'long', 'short', 'using', 'namespace', 'new', 'delete', 'nullptr', 'sizeof',
    'switch', 'case', 'break', 'continue', 'do', 'enum', 'template', 'typename',
  ],
  ml: [
    'void', 'int', 'float', 'double', 'bool', 'const', 'auto', 'if', 'else',
    'for', 'while', 'return', 'true', 'false', 'include', 'define', 'class',
    'struct', 'public', 'private', 'static', 'switch', 'case', 'break',
    'continue', 'nullptr', 'sizeof',
  ],
};

interface Token {
  text: string;
  cls: string;
}

const TOKEN_RE =
  /(\/\/[^\n]*|#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;

function tokenizeLine(line: string, lang: Lang): Token[] {
  const kw = new Set(KEYWORDS[lang]);
  const tokens: Token[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(line)) !== null) {
    if (m.index > last) tokens.push({ text: line.slice(last, m.index), cls: '' });
    if (m[1]) tokens.push({ text: m[1], cls: 'text-slate-500 italic' });
    else if (m[2]) tokens.push({ text: m[2], cls: 'text-emerald-400' });
    else if (m[3]) tokens.push({ text: m[3], cls: 'text-amber-300' });
    else if (m[4]) {
      const isKw = kw.has(m[4]);
      const next = line[m.index + m[4].length];
      if (isKw) tokens.push({ text: m[4], cls: 'text-[#C792EA]' });
      else if (next === '(') tokens.push({ text: m[4], cls: 'text-[#82AAFF]' });
      else tokens.push({ text: m[4], cls: 'text-slate-200' });
    }
    last = m.index + m[0].length;
  }
  if (last < line.length) tokens.push({ text: line.slice(last), cls: '' });
  return tokens;
}

interface CodeEditorProps {
  code: string;
  lang: Lang;
  onChange?: (code: string) => void;
}

export function CodeEditor({ code, lang, onChange }: CodeEditorProps) {
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const lines = useMemo(() => code.split('\n'), [code]);

  // Keep the highlight layer scrolled in sync with the textarea.
  const syncScroll = () => {
    const ta = taRef.current;
    const layer = document.getElementById('pf-highlight-layer');
    if (ta && layer) {
      layer.scrollTop = ta.scrollTop;
      layer.scrollLeft = ta.scrollLeft;
    }
  };

  return (
    <div className="relative h-full overflow-hidden bg-ink font-mono text-[13px] leading-[20px]">
      {/* line numbers */}
      <div className="absolute inset-y-0 left-0 z-10 w-12 select-none overflow-hidden border-r border-edge bg-panel pt-3 text-right text-slate-600">
        {lines.map((_, i) => (
          <div key={i} className="pr-2">
            {i + 1}
          </div>
        ))}
      </div>

      {/* highlight layer (behind the textarea) */}
      <div
        id="pf-highlight-layer"
        className="pointer-events-none absolute inset-0 overflow-hidden pl-12 pr-4 pt-3"
        aria-hidden
      >
        {lines.map((line, i) => (
          <div key={i} className="whitespace-pre">
            {line.length === 0 ? (
              <span>&nbsp;</span>
            ) : (
              tokenizeLine(line, lang).map((t, j) => (
                <span key={j} className={t.cls}>
                  {t.text}
                </span>
              ))
            )}
          </div>
        ))}
      </div>

      {/* editable text (transparent, sits above the highlight layer) */}
      <textarea
        ref={taRef}
        value={code}
        onChange={(e) => onChange?.(e.target.value)}
        onScroll={syncScroll}
        spellCheck={false}
        className="absolute inset-0 h-full w-full resize-none bg-transparent pl-12 pr-4 pt-3 text-transparent caret-flame outline-none selection:bg-flame/30"
      />
    </div>
  );
}
