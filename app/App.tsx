import React, { useState, useCallback, useEffect, useRef } from 'react';
import { AppState, TerminalLine, TerminalLineType, MCPServer, MCPServerStatus, PulsePackage, PulseCard } from './types';
import { DirectorySelector } from './components/DirectorySelector';
import { Chat } from '@google/genai';
import { startChat, runAgent } from './services/geminiService';
import { mcpService } from './services/mcpService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { SettingsModal } from './components/SettingsModal';
import './styles.css';
import CommandPalette, { Command } from './components/CommandPalette';


type IconName = "ThumbsUp" | "ThumbsDown" | "Share2" | "Info" | "Plus" | "ChevronDown" | "Check" | "X" | "FileCode" | "MessageSquare" | "ChevronLeft" | "ChevronRight" | "Settings" | "Edit" | "Trash" | "RotateCcw" | "Copy" | "Paperclip" | "Image" | "Mic" | "AtSign" | "MoreHorizontal" | "User";

const Icon: React.FC<{ name: IconName; size?: number; className?: string }> = ({ name, size = 18, className }) => {
  const icons: Record<IconName, React.ReactNode> = {
    ThumbsUp: <><path d="M7 10v12" /><path d="M17 10l-4.5 9.5-2-4.5-2.5 2-2.5-7.5V10h14z" /></>,
    ThumbsDown: <><path d="M17 14V2" /><path d="M7 14l4.5-9.5 2 4.5 2.5-2 2.5 7.5V14H7z" /></>,
    Share2: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" /></>,
    Info: <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>,
    Plus: <><path d="M5 12h14" /><path d="M12 5v14" /></>,
    ChevronDown: <><path d="m6 9 6 6 6-6" /></>,
    ChevronLeft: <><path d="m15 18-6-6 6-6" /></>,
    ChevronRight: <><path d="m9 18 6-6-6-6" /></>,
    Check: <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />,
    X: <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />,
    FileCode: <><path d="M4 22h14a2 2 0 0 0 2-2V7.5L14.5 2H6a2 2 0 0 0-2 2v4" /><polyline points="14 2 14 8 20 8" /><path d="M9 18.12H5" /><path d="m10 14-2 2 2 2" /><path d="m7 12 2 2-2 2" /></>,
    MessageSquare: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
    Settings: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 0 2l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1 0-2l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>,
    Edit: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z" /></>,
    Trash: <><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
    RotateCcw: <><path d="M3 2v6h6" /><path d="M3 13a9 9 0 1 0 3-7.7L3 8" /></>,
    Copy: <><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
    Paperclip: <><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66L9.64 16.2a2 2 0 0 1-2.83-2.83l8.49-8.49" /></>,
    Image: <><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></>,
    Mic: <><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" /></>,
    AtSign: <><circle cx="12" cy="12" r="4" /><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" /></>,
    MoreHorizontal: <><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></>,
    User: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
  };
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {icons[name]}
    </svg>
  );
};

// Reusable code block with copy button for Markdown rendering
const CodeBlock: React.FC<{ className?: string; children?: React.ReactNode }> = ({ className = '', children }) => {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const language = match ? match[1] : '';
  const code = String(children || '');

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };

  return (
    <div className="codeblock-container">
      <button className="codeblock-copy" onClick={onCopy} title="Copy code">
        {copied ? 'Copied' : 'Copy'}
      </button>
      <SyntaxHighlighter language={language} style={vscDarkPlus as any} customStyle={{ margin: 0, background: '#111' }}>
        {code.replace(/\n$/, '')}
      </SyntaxHighlighter>
    </div>
  );
};

const MarkdownRenderer: React.FC<{ children: string }> = ({ children }) => {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code: (props: any) => {
            const { inline, className, children, ...rest } = props || {};
            if (inline) return <code className={`inline-code ${className || ''}`} {...rest}>{children}</code>;
            return <CodeBlock className={className}>{children}</CodeBlock>;
          },
          a: (props: any) => {
            const { children, href } = props || {};
            return <a className="md-link" href={href} target="_blank" rel="noreferrer">{children}</a>;
          },
          pre: (props: any) => <>{props.children}</>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
};

const ToolCallView: React.FC<{ line: TerminalLine }> = ({ line }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const { status, name, args, result } = line.payload;
    const isFinished = status === 'success' || status === 'error';
    const isError = status === 'error';

  const formattedArgs = Object.entries(args || {}).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' ');

    const StatusIcon = () => {
        switch (status) {
            case 'loading': return <div className="w-4 h-4 border-2 border-yellow-400/80 rounded-full border-t-transparent animate-spin" />;
            case 'success': return (
                <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                    <Icon name="Check" className="text-white" size={10} />
                </div>
            );
            case 'error': return (
                <div className="w-4 h-4 rounded-full bg-red-500 flex items-center justify-center">
                    <Icon name="X" className="text-white" size={10} />
                </div>
            );
            default: return null;
        }
    };

    return (
        <div className={`text-sm border rounded-md transition-colors ${isError ? 'border-red-500/30 bg-red-500/10' : 'border-[#333333] bg-[#222222]'}`}>
      <div
        className={`flex items-center gap-3 p-2 ${isFinished ? 'cursor-pointer' : 'cursor-default'}`}
        onClick={() => isFinished && setIsExpanded(!isExpanded)}
        role={isFinished ? 'button' : undefined}
        aria-expanded={isExpanded}
        title={isFinished ? (isExpanded ? 'Hide details' : 'Show details') : 'Running'}
      >
                <div className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                    <StatusIcon />
                </div>
                <div className="flex-1 font-mono text-[#d0d0d0] truncate">
          <span className="font-bold">{name}</span>
                    <span className="text-gray-500 ml-2">{formattedArgs}</span>
                </div>
                {isFinished && (
                    <Icon name="ChevronDown" size={16} className={`text-gray-500 transform transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                )}
            </div>
            {isExpanded && isFinished && (
                <div className="border-t border-[#333333] p-2 max-h-60 overflow-y-auto">
                    <pre className="text-xs whitespace-pre-wrap text-gray-400 font-mono">{result}</pre>
                </div>
            )}
        </div>
    );
};

const ThinkingBlock: React.FC<{ line: TerminalLine }> = ({ line }) => {
    const [expanded, setExpanded] = useState(false);
    const rawLines = (line.text || '').split('\n').filter(Boolean);
    const clean = (s: string) => {
      // Remove leading timer glyph and whitespace
      let t = s.replace(/^⏱\s*/, '');
      // If the line is just a bracketed phase, drop it entirely
      if (/^\s*\[[^\]]+\]\s*$/i.test(t)) return '';
      // Remove leading [phase] + optional separators like –, —, :, -
      t = t.replace(/^\s*\[[^\]]+\]\s*[–—:\-]?\s*/i, '');

      // Also remove common non-bracketed phase prefixes like: anchor=, context:, success -, etc.
      const escapeRegExp = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const phases = [
        'anchor', 'context', 'verification plan', 'verification_plan', 'micro plan', 'micro-plan',
        'micro plan + branches', 'micro-plan + branches', 'cycle event', 'cycle', 'success',
        'fallback', 'requirements', 'contract', 'notes', 'assumptions', 'next steps', 'todos', 'plan',
        'preamble', 'summary'
      ];
      const prefix = new RegExp(
        `^\\s*(?:[-*•]\\s*)?(?:\\(?\\s*(?:${phases.map(escapeRegExp).join('|')})\\s*\\)?\\s*)(?:=|:|[–—-])\\s*`,
        'i'
      );
      t = t.replace(prefix, '');

      // Trim residual leading separators (defensive)
      t = t.replace(/^\s*[:=\-–—]\s*/, '');
      return t;
    };
    const cleanedLines = rawLines.map(clean).filter(l => l.trim() !== '');
    const summary = cleanedLines[0] || 'Thinking';
    const cleanedText = cleanedLines.join('\n');
    return (
      <div className="thinking-block">
        <div className="thinking-header" onClick={() => setExpanded(v => !v)} role="button" title={expanded ? 'Hide thinking' : 'Show thinking'}>
          <div className="status-dot" />
          <span className="thinking-title">Thinking</span>
          <span className="thinking-summary">{summary}</span>
          <span className="spacer" />
          <span className="thinking-toggle">{expanded ? 'Hide' : `Show (${cleanedLines.length})`}</span>
        </div>
        {expanded && (
          <div className="thinking-body">
            <pre className="thinking-text">{cleanedText}</pre>
            <div className="thinking-actions">
              <button
                className="thinking-copy"
                onClick={() => navigator.clipboard.writeText(cleanedText)}
                title="Copy thinking"
              >Copy</button>
            </div>
          </div>
        )}
      </div>
    );
};

// Consolidated thinking group that merges multiple consecutive MONOLOGUE lines
const ThinkingGroup: React.FC<{ lines: TerminalLine[]; calls?: TerminalLine[] }> = ({ lines, calls }) => {
  const [expanded, setExpanded] = useState(false);
  // Parse phase and label from first raw monologue line like: "⏱ [P1 Analyze] – <label>"
  const rawFirst = (lines[0]?.text || '').split('\n')[0];
  let phaseTitle = '';
  let phaseLabel = '';
  {
    const m = /^⏱\s*\[(.*?)\]\s*[–—:\-]\s*(.*)$/i.exec(rawFirst || '');
    if (m) { phaseTitle = m[1] || ''; phaseLabel = m[2] || ''; }
  }
  const clean = (s: string) => {
    let t = (s || '').replace(/^⏱\s*/, '');
    if (/^\s*\[[^\]]+\]\s*$/i.test(t)) return '';
    t = t.replace(/^\s*\[[^\]]+\]\s*[–—:\-]?\s*/i, '');
    const escapeRegExp = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const phases = [
      'anchor', 'context', 'verification plan', 'verification_plan', 'micro plan', 'micro-plan',
      'micro plan + branches', 'micro-plan + branches', 'cycle event', 'cycle', 'success',
      'fallback', 'requirements', 'contract', 'notes', 'assumptions', 'next steps', 'todos', 'plan',
      'preamble', 'summary'
    ];
    const prefix = new RegExp(
      `^\\s*(?:[-*•]\\s*)?(?:\\(?\\s*(?:${phases.map(escapeRegExp).join('|')})\\s*\\)?\\s*)(?:=|:|[–—-])\\s*`,
      'i'
    );
    t = t.replace(prefix, '');
    t = t.replace(/^\s*[:=\-–—]\s*/, '');
    return t;
  };
  const cleanedRaw = lines
    .flatMap(l => (l.text || '').split('\n'))
    .map(s => s.trimEnd())
    .filter(Boolean)
    .map(clean)
    .filter(l => l.trim() !== '');

  // Filter out internal meta-instructions (agent self-guidance), but keep bullets (treated as plan)
  const bulletLead = /^\s*(?:[-*•]|\d+[.)]|\[ ?\])\s+/;
  const internalLead = /^\s*(?:clearly|ensure|describe|construct|simulate|prepare|verify|draft|refine|create|provide|return|if|when|use)\b/i;
  const containsToolListing = /(available tools|GOOGLE_SEARCH|READ_FILE|LIST_DIRECTORY|WRITE_FILE|DELETE_FILE|RUN_COMMAND|OSASCRIPT)/i;
  const cleaned = cleanedRaw.filter(line => {
    if (bulletLead.test(line)) return true; // keep as plan
    if (internalLead.test(line)) return false;
    if (containsToolListing.test(line)) return false;
    return true;
  });

  const summary = phaseLabel || cleaned[0] || 'Thinking';
  const cleanedText = cleaned.join('\n');

  // Extract simple plan bullets to render as a todo list
  const bulletRe = /^\s*(?:[-*•]|\d+[.)]|\[ ?\])\s+(.*)$/;
  const planItems = cleaned
    .map(line => {
      const m = bulletRe.exec(line);
      return m ? m[1] : null;
    })
    .filter(Boolean) as string[];

  // Map plan items to call outcomes (best-effort heuristic: name or args appear in text)
  const outcomes: ('pending'|'success'|'error')[] = planItems.map(item => {
    if (!calls || !calls.length) return 'pending';
    // prefer first matching call in sequence
    const match = calls.find(c => {
      const n = (c.payload?.name || '').toString().toLowerCase();
      const a = JSON.stringify(c.payload?.args || {}).toLowerCase();
      const t = item.toLowerCase();
      return t.includes(n) || n.includes(t.split(' ')[0]) || a.includes(t);
    });
    if (!match) return 'pending';
    return match.payload?.status === 'error' ? 'error' : (match.payload?.status === 'success' ? 'success' : 'pending');
  });

  return (
  <div className="thinking-block">
      <div className="thinking-header" onClick={() => setExpanded(v => !v)} role="button" title={expanded ? 'Hide thinking' : 'Show thinking'}>
        <div className="status-dot" />
    <span className="thinking-title">{`Thinking${phaseTitle ? ` ${phaseTitle}` : ''}`}</span>
        <span className="thinking-summary">{summary}</span>
        <span className="spacer" />
        <span className="thinking-toggle">{expanded ? 'Hide' : `Show (${cleaned.length})`}</span>
      </div>
      {expanded && (
        <div className="thinking-body">
          {planItems.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontWeight: 600, color: '#cfcfcf', marginBottom: 6 }}>Plan</div>
              <ul style={{ listStyle: 'none', paddingLeft: 0, margin: 0 }}>
                {planItems.map((p, idx) => {
                  const state = outcomes[idx] || 'pending';
                  const color = state === 'success' ? '#35c46a' : state === 'error' ? '#ff6b6b' : '#c0c0c0';
                  return (
                    <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
                      <input type="checkbox" disabled checked={state==='success'} aria-label="planned step" />
                      <span style={{ color }}>{p}</span>
                    </li>
                  );
                })}
              </ul>
              {/* Summary footer: done/failed/time */}
              {Array.isArray(calls) && calls.length > 0 && (
                (() => {
                  const succ = calls.filter(c => c.payload?.status === 'success').length;
                  const err = calls.filter(c => c.payload?.status === 'error').length;
                  const tot = calls.length;
                  const startTs = Math.min(
                    ...lines.map(l => l.payload?._ts).filter((x: any) => typeof x === 'number')
                  );
                  const endTs = Math.max(
                    ...calls.map(c => c.payload?._ts).filter((x: any) => typeof x === 'number')
                  );
                  const dur = isFinite(startTs) && isFinite(endTs) && endTs > startTs
                    ? `${((endTs - startTs) / 1000).toFixed(1)}s`
                    : '';
                  return (
                    <div style={{ color: '#9aa0a6', fontSize: 12, marginTop: 6 }}>
                      {succ}/{tot} done{err ? ` · ${err} failed` : ''}{dur ? ` · ${dur}` : ''}
                    </div>
                  );
                })()
              )}
              <hr style={{ borderColor: '#333', margin: '8px 0' }} />
            </div>
          )}
          <pre className="thinking-text">{cleanedText}</pre>
          <div className="thinking-actions">
            <button
              className="thinking-copy"
              onClick={() => navigator.clipboard.writeText(cleanedText)}
              title="Copy thinking"
            >Copy</button>
          </div>
        </div>
      )}
    </div>
  );
};

const MessageContent: React.FC<{ line: TerminalLine }> = ({ line }) => {
    switch (line.type) {
        case TerminalLineType.INPUT:
            return <div className="text-sm leading-relaxed text-[#d0d0d0] whitespace-pre-wrap">{line.text}</div>;
        case TerminalLineType.OUTPUT: {
            const isDryRun = /\[DRY-RUN\]/.test(line.text || '');
            return (
              <div className="output-container">
                {isDryRun && (
                  <div className="mb-2 text-xs px-2 py-1 rounded border border-yellow-700 bg-yellow-900/20 text-yellow-200" role="status">
                    Simulated by host policy (dry-run)
                  </div>
                )}
                <OutputLineView text={line.text} />
              </div>
            );
        }
        case TerminalLineType.ERROR:
            return <div className="text-sm leading-relaxed text-[#ff5f57] whitespace-pre-wrap">Error: {line.text}</div>;
        case TerminalLineType.MONOLOGUE:
            return <ThinkingBlock line={line} />;
        case TerminalLineType.TOOL_CALL: {
             return <ToolCallView line={line} />;
        }
        default:
            return null;
    }
}

// Collapsible output with hover toolbar and copy action
const OutputLineView: React.FC<{ text: string }> = ({ text }) => {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const MAX_LINES = 12;
  const lines = (text || '').split('\n');
  const isLong = lines.length > MAX_LINES;
  const visible = expanded || !isLong ? text : lines.slice(0, MAX_LINES).join('\n');

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };

  return (
    <div className="output-container group relative">
      <div className="output-toolbar opacity-0 group-hover:opacity-100">
        <button className="toolbar-btn" onClick={onCopy} title="Copy answer">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <MarkdownRenderer>{visible}</MarkdownRenderer>
      {!expanded && isLong && <div className="output-fade" aria-hidden />}
      {isLong && (
        <div className="mt-2">
          <button className="toggle-btn" onClick={() => setExpanded(v => !v)}>
            {expanded ? 'Show less' : `Show more (${lines.length - MAX_LINES} more lines)`}
          </button>
        </div>
      )}
    </div>
  );
};

interface OpenFile {
  path: string;
  content: string;
}

interface AttachedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  content: string | ArrayBuffer;
  url?: string;
}

interface Session {
  id: string;
  name: string;
  lines: TerminalLine[];
  commandHistory: string[];
}

const getLanguageFromPath = (path: string) => {
    const extension = path.split('.').pop()?.toLowerCase();
    switch (extension) {
        case 'js': return 'javascript';
        case 'jsx': return 'jsx';
        case 'ts': return 'typescript';
        case 'tsx': return 'tsx';
        case 'py': return 'python';
        case 'json': return 'json';
        case 'html': return 'html';
        case 'css': return 'css';
        case 'md': return 'markdown';
        case 'rb': return 'ruby';
        case 'go': return 'go';
        case 'java': return 'java';
        case 'php': return 'php';
        case 'sh':
        case 'bash': return 'bash';
        case 'yml':
        case 'yaml': return 'yaml';
        case 'dockerfile': return 'dockerfile';
        case 'sql': return 'sql';
        case 'c':
        case 'h': return 'c';
        case 'cpp':
        case 'hpp': return 'cpp';
        case 'cs': return 'csharp';
        case 'rs': return 'rust';
        default: return 'plaintext';
    }
};

interface FindReplaceBarProps {
    onFind: (query: string) => void;
    onReplace: (find: string, replace: string) => void;
    onReplaceAll: (find: string, replace: string) => void;
    onNavigate: (direction: 'next' | 'prev') => void;
    onClose: () => void;
    matchCount: number;
    currentIndex: number;
}

const FindReplaceBar: React.FC<FindReplaceBarProps> = ({ onFind, onReplace, onReplaceAll, onNavigate, onClose, matchCount, currentIndex }) => {
    const [findValue, setFindValue] = useState('');
    const [replaceValue, setReplaceValue] = useState('');
    const findInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        findInputRef.current?.focus();
    }, []);

    const handleFindChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFindValue(e.target.value);
        onFind(e.target.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            onNavigate('next');
        }
    };

    return (
        <div className="absolute top-2 right-2 z-10 bg-[#2a2a2a] p-2 rounded-md shadow-lg border border-[#333333] w-96 text-sm animate-fadeIn">
            <div className="flex items-center gap-2">
                <input
                    ref={findInputRef}
                    type="text"
                    placeholder="Find"
                    value={findValue}
                    onChange={handleFindChange}
                    onKeyDown={handleKeyDown}
                    className="flex-1 bg-[#1a1a1a] px-2 py-1 rounded-md outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <span className="text-xs text-gray-500 w-16 text-center">
                    {matchCount > 0 ? `${currentIndex + 1} / ${matchCount}` : 'No results'}
                </span>
                <button onClick={() => onNavigate('prev')} disabled={matchCount === 0} className="p-1 hover:bg-[#333333] rounded-md disabled:opacity-50"><Icon name="ChevronLeft" size={16} /></button>
                <button onClick={() => onNavigate('next')} disabled={matchCount === 0} className="p-1 hover:bg-[#333333] rounded-md disabled:opacity-50"><Icon name="ChevronRight" size={16} /></button>
            </div>
            <div className="flex items-center gap-2 mt-2">
                <input
                    type="text"
                    placeholder="Replace"
                    value={replaceValue}
                    onChange={(e) => setReplaceValue(e.target.value)}
                    className="flex-1 bg-[#1a1a1a] px-2 py-1 rounded-md outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <button onClick={() => onReplace(findValue, replaceValue)} disabled={matchCount === 0} className="px-2 py-1 bg-[#333333] hover:bg-[#444444] rounded-md text-xs disabled:opacity-50">Replace</button>
                <button onClick={() => onReplaceAll(findValue, replaceValue)} disabled={matchCount === 0} className="px-2 py-1 bg-[#333333] hover:bg-[#444444] rounded-md text-xs disabled:opacity-50">Replace All</button>
            </div>
            <button onClick={onClose} className="absolute top-1 right-1 p-1 text-gray-500 hover:text-white"><Icon name="X" size={14} /></button>
        </div>
    );
};


const FileViewer: React.FC<{ file: OpenFile, onContentChange: (path: string, newContent: string) => void }> = ({ file, onContentChange }) => {
    const [showFind, setShowFind] = useState(false);
    const [findQuery, setFindQuery] = useState('');
    const [matches, setMatches] = useState<{ lineNumber: number }[]>([]);
    const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);
    
    const language = getLanguageFromPath(file.path);
    const codeStyle = { ...vscDarkPlus,
        'pre[class*="language-"]': { ...vscDarkPlus['pre[class*="language-"]'], backgroundColor: '#1a1a1a', fontFamily: "'Geist Mono', 'JetBrains Mono', monospace", },
        'code[class*="language-"]': { ...vscDarkPlus['code[class*="language-"]'], fontFamily: "'Geist Mono', 'JetBrains Mono', monospace", }
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
                e.preventDefault();
                setShowFind(true);
            }
            if (e.key === 'Escape') {
                setShowFind(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        if (findQuery) {
            const lines = file.content.split('\n');
            const newMatches: { lineNumber: number }[] = [];
            lines.forEach((line, index) => {
                if (line.toLowerCase().includes(findQuery.toLowerCase())) {
                    newMatches.push({ lineNumber: index + 1 });
                }
            });
            setMatches(newMatches);
            setCurrentMatchIndex(newMatches.length > 0 ? 0 : -1);
        } else {
            setMatches([]);
            setCurrentMatchIndex(-1);
        }
    }, [findQuery, file.content]);

    useEffect(() => {
        if (currentMatchIndex !== -1 && matches[currentMatchIndex]) {
            const { lineNumber } = matches[currentMatchIndex];
            const element = document.getElementById(`line-${lineNumber}`);
            element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [currentMatchIndex, matches]);

    const handleNavigate = (direction: 'next' | 'prev') => {
        if (matches.length === 0) return;
        let nextIndex = direction === 'next' ? currentMatchIndex + 1 : currentMatchIndex - 1;
        if (nextIndex >= matches.length) nextIndex = 0;
        if (nextIndex < 0) nextIndex = matches.length - 1;
        setCurrentMatchIndex(nextIndex);
    };

    const handleReplace = (find: string, replace: string) => {
        if (!find || matches.length === 0) return;
        
        const currentMatch = matches[currentMatchIndex];
        if (!currentMatch) return;
        
        const lines = file.content.split('\n');
        const lineIndex = currentMatch.lineNumber - 1;
        const lineContent = lines[lineIndex];

        // This is a simple replace-first-occurrence-on-line logic
        const regex = new RegExp(find, 'i');
        const updatedLine = lineContent.replace(regex, replace);

        lines[lineIndex] = updatedLine;
        onContentChange(file.path, lines.join('\n'));
    };

    const handleReplaceAll = (find: string, replace: string) => {
        if (!find) return;
        const regex = new RegExp(find, 'gi');
        const newContent = file.content.replace(regex, replace);
        onContentChange(file.path, newContent);
    };

    const getLineProps = (lineNumber: number) => {
        const isMatch = matches.some(m => m.lineNumber === lineNumber);
        const isCurrentMatch = isMatch && matches[currentMatchIndex]?.lineNumber === lineNumber;
        return {
            id: `line-${lineNumber}`,
            className: isCurrentMatch ? 'current-match-line' : '',
            style: { display: 'block' }
        };
    };

    return (
        <div className="relative h-full">
            {showFind && (
                <FindReplaceBar
                    onFind={setFindQuery}
                    onNavigate={handleNavigate}
                    onReplace={handleReplace}
                    onReplaceAll={handleReplaceAll}
                    onClose={() => setShowFind(false)}
                    matchCount={matches.length}
                    currentIndex={currentMatchIndex}
                />
            )}
            <SyntaxHighlighter
                language={language}
                style={codeStyle}
                showLineNumbers
                wrapLines
                lineProps={getLineProps}
                customStyle={{ margin: 0, height: '100%', overflow: 'auto' }}
                lineNumberStyle={{ color: '#666', minWidth: '2.5em' }}
            >
                {file.content}
            </SyntaxHighlighter>
        </div>
    );
};

const FileTabs: React.FC<{
    openFiles: OpenFile[];
    activeTab: string;
    onSelectTab: (path: string) => void;
    onCloseTab: (path: string) => void;
}> = ({ openFiles, activeTab, onSelectTab, onCloseTab }) => {
    return (
    <div className="flex-shrink-0 flex items-center border-b border-t border-[#333333] bg-[#222222]">
            <button
                className={`flex items-center gap-2 px-4 py-2 text-sm border-r border-[#333333] ${activeTab === 'shell' ? 'bg-[#1a1a1a] text-white' : 'text-gray-400 hover:bg-[#2a2a2a]'}`}
                onClick={() => onSelectTab('shell')}
            >
                <Icon name="MessageSquare" size={14} /> Shell
            </button>
      <button
        className={`flex items-center gap-2 px-4 py-2 text-sm border-r border-[#333333] ${activeTab === 'pulse' ? 'bg-[#1a1a1a] text-white' : 'text-gray-400 hover:bg-[#2a2a2a]'}`}
        onClick={() => onSelectTab('pulse')}
        title="Mentor Pulse"
      >
        <Icon name="Info" size={14} /> Pulse
      </button>
            <div className="flex-1 flex items-center overflow-x-auto">
                {openFiles.map(file => (
                    <div
                        key={file.path}
                        className={`flex items-center justify-between gap-3 px-4 py-2 text-sm border-r border-[#333333] cursor-pointer ${activeTab === file.path ? 'bg-[#1a1a1a] text-white' : 'text-gray-400 hover:bg-[#2a2a2a]'}`}
                        onClick={() => onSelectTab(file.path)}
                    >
                        <div className="flex items-center gap-2">
                            <Icon name="FileCode" size={14} />
                            <span>{file.path.split('/').pop()}</span>
                        </div>
                        <button
                            className="p-0.5 rounded-full hover:bg-gray-600"
                            onClick={(e) => {
                                e.stopPropagation();
                                onCloseTab(file.path);
                            }}
                        >
                            <Icon name="X" size={12} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};


const ServerStatusIndicator: React.FC<{ online: boolean; mismatch: boolean }> = ({ online, mismatch }) => {
  const color = !online ? 'bg-red-500' : mismatch ? 'bg-yellow-400' : 'bg-green-500';
  const title = !online
    ? 'Server Offline'
    : mismatch
    ? 'Server Online · Working directory mismatch'
    : 'Server Online';
  return (
    <div className="flex items-center gap-2" title={title}>
      <div className={`w-2 h-2 rounded-full ${color}`} />
    </div>
  );
};

const WarpChatInterface: React.FC<{ workingDirectory: string }> = ({ workingDirectory }) => {
  const initialLines: TerminalLine[] = [
    {
      id: 0,
      type: TerminalLineType.OUTPUT,
      text: "```text\n✅ **Ω-HYPERCORE v4.0.1 BOOT COMPLETE**\n\n- **SPEC_VERSION**: 4.0.1 (Live)\n- **MODEL**: openai-o3-pro-2025-10 (Verified)\n- **CONSTANTS**: Loaded and resolved for context 'day'/'high_priority'.\n- **VETTING RULES**: 50 rules loaded and active.\n- **EXECUTION GRAPH**: DAG loaded; `RequestClassifier` and `Guard & Remediate Layer` are online.\n- **CORE FEEDBACK LOOP**: K4 Meta-Learner hooks are active.\n\n**STATUS**: Awaiting first user directive.\n```",
    },
    {
      id: 1,
      type: TerminalLineType.OUTPUT,
      text: `Hello! I'm Agent Mode, an AI assistant running in your Warp terminal. I'm here to help you with software development tasks, terminal commands, coding questions, and other technical work.\n\nI can help you with things like:\n• Running terminal commands and navigating your system\n• Reading, editing, and creating code files\n• Working with version control (git)\n• Debugging issues\n• Setting up development environments\n• And much more!\n\nWhat would you like to work on today?`,
    },
  ];
  
  const [sessions, setSessions] = useState<Session[]>(() => {
    const saved = localStorage.getItem('O-HyperCore-Sessions');
    return saved ? JSON.parse(saved) : [{ id: '1', name: 'Session 1', lines: initialLines, commandHistory: [] }];
  });
  const [activeSessionId, setActiveSessionId] = useState(() => {
    return localStorage.getItem('O-HyperCore-ActiveSession') || '1';
  });
  
  useEffect(() => {
    localStorage.setItem('O-HyperCore-Sessions', JSON.stringify(sessions));
  }, [sessions]);
  
  useEffect(() => {
    localStorage.setItem('O-HyperCore-ActiveSession', activeSessionId);
  }, [activeSessionId]);
  
  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];
  const lines = activeSession.lines;
  const setLines = (newLines: TerminalLine[] | ((prev: TerminalLine[]) => TerminalLine[])) => {
    setSessions(prev => prev.map(s => 
      s.id === activeSessionId 
        ? { ...s, lines: typeof newLines === 'function' ? newLines(s.lines) : newLines }
        : s
    ));
  };
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [chat, setChat] = useState<Chat | null>(null);
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([]);
  const [activeTab, setActiveTab] = useState('shell');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [density, setDensity] = useState<string>(() => localStorage.getItem('O-HyperCore-Density') || 'cozy');
  const [customInstructions, setCustomInstructions] = useState('');
  const [mcpServers, setMcpServers] = useState<MCPServer[]>([]);
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{x: number, y: number, lineId: number} | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [autocompleteSuggestion, setAutocompleteSuggestion] = useState('');
  const commandHistory = activeSession.commandHistory;
  const setCommandHistory = (newHistory: string[] | ((prev: string[]) => string[])) => {
    setSessions(prev => prev.map(s => 
      s.id === activeSessionId 
        ? { ...s, commandHistory: typeof newHistory === 'function' ? newHistory(s.commandHistory) : newHistory }
        : s
    ));
  };
  const [historyIndex, setHistoryIndex] = useState(-1);
  const cancelRef = useRef(false);
  const lastBatchIdRef = useRef<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isCmdkOpen, setIsCmdkOpen] = useState(false);
  const [devAuditMode, setDevAuditMode] = useState<'dev'|'audit'>('dev');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lineCounter = useRef(1);
  // inputRef no longer used; keeping placeholder to avoid broader changes
  const inputRef = useRef<HTMLInputElement>(null);

  // Server/Gemini health
  const [serverOnline, setServerOnline] = useState(false);
  const [serverCwd, setServerCwd] = useState<string | null>(null);
  const hasGeminiKey = Boolean((import.meta as any)?.env?.VITE_GEMINI_API_KEY || localStorage.getItem('O-HyperCore-GeminiKey'));

  const formatTime = (ts?: number) => {
    if (!ts) return '';
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  };

  useEffect(() => {
    const savedInstructions = localStorage.getItem('O-HyperCore-Instructions');
    if (savedInstructions) {
      setCustomInstructions(savedInstructions);
    }
    const savedServers = mcpService.getMCPServers();
    setMcpServers(savedServers);
    textAreaRef.current?.focus();
    
    // Fetch available models
    const apiKey = (import.meta as any)?.env?.VITE_GEMINI_API_KEY || localStorage.getItem('O-HyperCore-GeminiKey');
    if (!apiKey) {
      setAvailableModels(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-preview']);
      return;
    }
    fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`)
      .then(res => res.json())
      .then(data => {
        const models = data.models
          ?.filter((m: any) => m.name.includes('gemini') && m.supportedGenerationMethods?.includes('generateContent'))
          .map((m: any) => m.name.replace('models/', '')) || [];
        setAvailableModels(models.length > 0 ? models : ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-preview']);
      })
      .catch(() => setAvailableModels(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-preview']));
  }, []);

  // Keyboard shortcuts for quick nav: '/' to focus session search, 'n' to create new session
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || el.isContentEditable;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      // Cmd/Ctrl+K opens palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCmdkOpen(true);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/' && !isTypingTarget(e.target)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.key === 'n' || e.key === 'N') && !isTypingTarget(e.target)) {
        e.preventDefault();
        const newId = Date.now().toString();
        const newSession: Session = { id: newId, name: `Session ${sessions.length + 1}`, lines: initialLines, commandHistory: [] };
        setSessions(prev => [...prev, newSession]);
        setActiveSessionId(newId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sessions.length]);
  // Command palette commands
  const commands: Command[] = [
    { id: 'new-session', label: 'New Session', hint: 'Start a fresh conversation', shortcut: 'N' },
    { id: 'focus-search', label: 'Focus Session Search', hint: 'Jump to the left search box', shortcut: '/' },
    { id: 'toggle-density', label: 'Toggle Density', hint: 'Compact ↔ Cozy' },
    { id: 'toggle-dev-audit', label: 'Toggle Dev/Audit Mode', hint: 'Switch runtime mode' },
    { id: 'open-settings', label: 'Open Settings', hint: 'API keys and directories', shortcut: '⌘,' },
  ];

  const runCommand = (id: string) => {
    switch (id) {
      case 'new-session': {
        const newId = Date.now().toString();
        const newSession: Session = { id: newId, name: `Session ${sessions.length + 1}`, lines: initialLines, commandHistory: [] };
        setSessions(prev => [...prev, newSession]);
        setActiveSessionId(newId);
        break;
      }
      case 'focus-search':
        searchInputRef.current?.focus();
        break;
      case 'toggle-density': {
        const next = density === 'compact' ? 'cozy' : 'compact';
        setDensity(next); localStorage.setItem('O-HyperCore-Density', next);
        break;
      }
      case 'toggle-dev-audit':
        setDevAuditMode(m => (m === 'dev' ? 'audit' : 'dev'));
        break;
      case 'open-settings':
        setIsSettingsOpen(true);
        break;
    }
  };


  // Derive reasoning progress from THINK phase monologues (max 5 phases)
  const getReasoningProgress = (ls: TerminalLine[]): number => {
    try {
      const phases = ls.filter(l => l.type === TerminalLineType.MONOLOGUE && l.text.startsWith('⏱ [phase]'));
      const count = Math.min(5, phases.length);
      return Math.round((count / 5) * 100);
    } catch { return 0; }
  };

  // Poll local execution server health and working directory
  useEffect(() => {
    let mounted = true;
    const check = async () => {
      try {
        const res = await fetch('http://localhost:3001/ping');
        const ok = res.ok;
        if (!mounted) return;
        setServerOnline(ok);
        if (ok) {
          try {
            const cwdRes = await fetch('http://localhost:3001/get-cwd');
            const json = await cwdRes.json();
            if (!mounted) return;
            setServerCwd(json?.cwd || null);
          } catch {
            if (!mounted) return;
            setServerCwd(null);
          }
        } else {
          setServerCwd(null);
        }
      } catch {
        if (!mounted) return;
        setServerOnline(false);
        setServerCwd(null);
      }
    };
    check();
    const id = setInterval(check, 5000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  const handleMcpServersChange = useCallback((servers: MCPServer[]) => {
      setMcpServers(servers);
      mcpService.saveMCPServers(servers);
  }, []);

  useEffect(() => {
    const initializeChat = async () => {
        setIsLoading(true);
        const connectedServers = mcpServers.filter(s => s.status === MCPServerStatus.CONNECTED);
        const chatSession = await startChat(workingDirectory, customInstructions, connectedServers, selectedModel);
        setChat(chatSession);
        setIsLoading(false);
    };
    initializeChat();
  }, [workingDirectory, customInstructions, mcpServers, selectedModel]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (autoScroll || nearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [lines, autoScroll]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const onScroll = () => {
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      setShowScrollToBottom(!nearBottom);
      if (!nearBottom) setAutoScroll(false);
    };
    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = () => {
      setContextMenu(null);
      setShowModelDropdown(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleSelectTab = (path: string) => {
    setActiveTab(path);
  };

  const handleCloseTab = (path: string) => {
    setOpenFiles(files => files.filter(f => f.path !== path));
    if (activeTab === path) {
        setActiveTab('shell');
    }
  };

  const handleContentChange = (path: string, newContent: string) => {
    setOpenFiles(files => files.map(f => f.path === path ? { ...f, content: newContent } : f));
  };

  const handleSaveInstructions = (instructions: string) => {
    setCustomInstructions(instructions);
    localStorage.setItem('O-HyperCore-Instructions', instructions);
  };

  const handleFileAttachment = (files: FileList) => {
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const attachedFile: AttachedFile = {
          id: Date.now().toString() + Math.random(),
          name: file.name,
          type: file.type,
          size: file.size,
          content: e.target?.result || '',
          url: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
        };
        setAttachedFiles(prev => [...prev, attachedFile]);
      };
      
      // Determine how to read the file based on type
      const isBinary = file.name.endsWith('.zip') || 
                       file.name.endsWith('.pdf') || 
                       file.name.endsWith('.exe') || 
                       file.name.endsWith('.bin') ||
                       file.type === 'application/zip' ||
                       file.type === 'application/x-zip-compressed' ||
                       file.type === 'application/pdf' ||
                       file.type === 'application/octet-stream';
      
      if (file.type.startsWith('image/')) {
        reader.readAsDataURL(file);
      } else if (isBinary) {
        // Read binary files as base64 data URL
        reader.readAsDataURL(file);
      } else {
        // Read text files as text
        reader.readAsText(file);
      }
    });
  };

  const removeAttachment = (id: string) => {
    setAttachedFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      handleFileAttachment(e.dataTransfer.files);
    }
  };

  const handleSubmit = useCallback(async () => {
    if (isLoading || !inputValue.trim() || !chat) return;
  
    setIsLoading(true);
    cancelRef.current = false;
    let userPrompt = inputValue;
    
    // Add to command history
    setCommandHistory(prev => [...prev, inputValue]);
    setHistoryIndex(-1);
    
    // Add file attachments to prompt
    if (attachedFiles.length > 0) {
      const fileContexts = attachedFiles.map(file => {
        if (file.type.startsWith('image/')) {
          return `[Image: ${file.name}]`;
        } else if (file.content && typeof file.content === 'string' && file.content.startsWith('data:')) {
          // Binary file (zip, pdf, etc.) - provide detailed context
          const sizeKB = (file.size / 1024).toFixed(2);
          const fileExt = file.name.split('.').pop()?.toLowerCase();
          
          if (fileExt === 'zip') {
            return `[ZIP Archive Attached: "${file.name}" (${sizeKB} KB)]
The user has attached a zip file. You should:
1. Use the file path/name: ${file.name}
2. If analyzing: Extract and examine contents
3. If deploying: Use as-is or extract as needed
The file is available in the working directory: ${workingDirectory}`;
          } else {
            return `[Binary File: ${file.name} (${sizeKB} KB) - ${fileExt?.toUpperCase() || 'Unknown'} format]
The user has attached a binary file. The file path is: ${file.name}`;
          }
        } else {
          // Text file - include full content
          return `[Text File: ${file.name}]\n\`\`\`\n${file.content}\n\`\`\``;
        }
      }).join('\n\n');
      userPrompt = `${userPrompt}\n\n📎 Attached Files:\n${fileContexts}`;
    }
  
  const inputLine: TerminalLine = {
        id: lineCounter.current++,
        type: TerminalLineType.INPUT,
    text: inputValue, // Show original input without file content
    payload: { _ts: Date.now() }
    };
    const currentHistory = [...lines, inputLine];
    setLines(currentHistory);
    setActiveTab('shell');
    setInputValue('');
    setAttachedFiles([]);
  
    try {
      const connectedServers = mcpServers.filter(s => s.status === MCPServerStatus.CONNECTED);
      const agentStream = runAgent(chat, userPrompt, workingDirectory, currentHistory, connectedServers);
      for await (const result of agentStream) {
    if (cancelRef.current) break;
    if (
      result.type === TerminalLineType.TOOL_OUTPUT &&
      result.payload.name === 'READ_FILE' &&
      !result.payload.result.startsWith('Error') &&
      !result.payload.result.startsWith('[DRY-RUN]')
    ) {
            const path = (result.payload as any).args.path;
            const content = result.payload.result;
            setOpenFiles(prev => {
                const existingFile = prev.find(f => f.path === path);
                if (existingFile) {
                    existingFile.content = content;
                    return [...prev];
                }
                return [...prev, { path, content }];
            });
            setActiveTab(path);
        }

        setLines(prev => {
            const newLines = [...prev];
            if (result.type === TerminalLineType.TOOL_CALL) {
        const toolCalls = result.payload;
        const batchId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        lastBatchIdRef.current = batchId;
    toolCalls.forEach((fc: any, idx: number) => {
                    newLines.push({
                        id: lineCounter.current++,
                        type: TerminalLineType.TOOL_CALL,
                        text: `Tool call: ${fc.name}`,
      payload: { ...fc, status: 'loading', args: fc.args || {}, _batchId: batchId, _seq: idx, _ts: Date.now() }
                    });
                });
            } else if (result.type === TerminalLineType.TOOL_OUTPUT) {
        let lineToUpdate = newLines.find(l => 
          l.type === TerminalLineType.TOOL_CALL && 
          l.payload.name === result.payload.name &&
          l.payload.status === 'loading' &&
          (!!lastBatchIdRef.current ? l.payload._batchId === lastBatchIdRef.current : true)
        );
        // Fallback if not found in current batch
        if (!lineToUpdate) {
          lineToUpdate = newLines.find(l => 
            l.type === TerminalLineType.TOOL_CALL && 
            l.payload.name === result.payload.name &&
            l.payload.status === 'loading'
          );
        }
                if (lineToUpdate) {
                    const isError = (result.payload.result as string).startsWith('Error');
                    lineToUpdate.payload = {
                        ...lineToUpdate.payload,
                        status: isError ? 'error' : 'success',
                        result: result.payload.result,
                        args: lineToUpdate.payload.args || result.payload.args || {}
                    };
                }
            } else {
// FIX: Conditionally add payload to the new line object to avoid type errors.
                const newLine: TerminalLine = {
                    id: lineCounter.current++,
                    type: result.type,
          text: result.text,
                };
                newLine.payload = { _ts: Date.now() };
                newLines.push(newLine);
            }
            return newLines;
        });
      }
    } catch (error) {
      setLines(prev => [...prev, {
        id: lineCounter.current++,
        type: TerminalLineType.ERROR,
        text: (error as Error).message
      }]);
    } finally {
      if (cancelRef.current) {
        setLines(prev => [...prev, { id: lineCounter.current++, type: TerminalLineType.OUTPUT, text: '_Generation stopped._' }]);
      }
      cancelRef.current = false;
  setIsLoading(false);
    }
  }, [isLoading, inputValue, chat, workingDirectory, lines, mcpServers, attachedFiles, selectedModel]);

  const activeFile = openFiles.find(f => f.path === activeTab);

  const ToolTimeline: React.FC<{ items: TerminalLine[] }> = ({ items }) => {
    const [collapsed, setCollapsed] = useState(false);
    const [argDrafts, setArgDrafts] = useState<Record<number, any>>({});
    useEffect(() => {
      setArgDrafts(prev => {
        const next = { ...prev };
        for (const it of items) {
          if (it.payload?.args && next[it.id] == null) next[it.id] = { ...it.payload.args };
        }
        return next;
      });
    }, [items]);
    const updateArg = (id: number, key: string, value: string) => {
      setArgDrafts(prev => ({ ...prev, [id]: { ...(prev[id] || {}), [key]: value } }));
    };
    const canRerun = (name: string) => ['READ_FILE', 'LIST_DIRECTORY'].includes(name);
    const rerun = async (it: TerminalLine) => {
      const name = (it.payload?.name || '').toString();
      if (!canRerun(name)) {
        setLines(prev => [...prev, { id: lineCounter.current++, type: TerminalLineType.OUTPUT, text: '[DRY-RUN] Re-run not available for this tool. Only READ_FILE and LIST_DIRECTORY are supported inline.' }]);
        return;
      }
      const args = argDrafts[it.id] || {};
      try {
        let verb = name;
        let target = args.path || args.dir || '.';
        const isAdminMode = localStorage.getItem('O-HyperCore-AdminMode') === 'true';
        const response = await fetch('http://localhost:3001/execute', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: { verb, target }, workingDirectory, adminMode: isAdminMode })
        });
        const result = await response.json();
        const ok = response.ok && result.success;
        setLines(prev => [...prev, {
          id: lineCounter.current++, type: TerminalLineType.OUTPUT,
          text: ok ? String(result.output || '') : `Error: ${result.error || response.statusText}`,
          payload: { _ts: Date.now() }
        }]);
      } catch (e) {
        setLines(prev => [...prev, { id: lineCounter.current++, type: TerminalLineType.ERROR, text: (e as Error).message }]);
      }
    };
    const visible = items.filter(i => (i.payload?.name || '').toUpperCase() !== 'THINK');
    const completed = visible.filter(i => i.payload?.status === 'success').length;
    const failed = visible.filter(i => i.payload?.status === 'error').length;
    const total = visible.length;
    return (
      <div className="thinking-block">
        <div className="thinking-header" onClick={() => setCollapsed(c => !c)} role="button" title={collapsed ? 'Expand' : 'Collapse'}>
          <div className="status-dot" />
          <span className="thinking-title">Tool execution</span>
          <span className="thinking-summary">{summary}</span>
          <span className="spacer" />
          <span className="thinking-toggle">{collapsed ? 'Show' : 'Hide'}</span>
        </div>
        {!collapsed && (
          <div className="thinking-body">
            {visible.sort((a,b) => (a.payload?._seq ?? 0) - (b.payload?._seq ?? 0)).map((line) => (
              <div key={line.id} className="timeline-item">
                <div className={`timeline-bullet ${line.payload?.status}`}></div>
                <div className="timeline-content">
                  <div className="timeline-row">
                    <span className="timeline-name">{line.payload?.name}</span>
                    <span className={`timeline-status ${line.payload?.status}`}>{line.payload?.status}</span>
                    {line.payload?.name === 'RUN_COMMAND' && line.payload?.args?.command && (
                      <button
                        className="toolbar-chip"
                        onClick={() => navigator.clipboard.writeText(String(line.payload.args.command))}
                        title="Copy command"
                      >Copy command</button>
                    )}
                  </div>
                  {line.payload?.args && (
                    <div className="timeline-args">
                      {Object.entries(line.payload.args).map(([k,v]) => (
                        <span key={k} className="arg-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <b>{k}</b>=
                          <input
                            value={String(argDrafts[line.id]?.[k] ?? (typeof v === 'string' ? v : JSON.stringify(v)))}
                            onChange={e => updateArg(line.id, k, e.target.value)}
                            className="bg-[#141414] border border-[#333] rounded px-2 py-0.5 text-xs text-[#cbd5e1]"
                            style={{ minWidth: 100 }}
                            aria-label={`arg ${k}`}
                          />
                        </span>
                      ))}
                      <button
                        className="toolbar-btn"
                        title="Re-run tool"
                        onClick={() => rerun(line)}
                      >Re-run</button>
                    </div>
                  )}
                  {line.payload?.result && (
                    <details className="timeline-details">
                      <summary>Details</summary>
                      <pre className="timeline-pre">{line.payload.result}</pre>
                    </details>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`flex flex-col h-screen bg-[#1a1a1a] text-[#e0e0e0] font-mono relative ${density === 'compact' ? 'density-compact' : ''}`}>
      {/* Drag Overlay */}
      {isDragOver && (
        <div className="absolute inset-0 bg-[#4a9eff]/20 border-2 border-dashed border-[#4a9eff] z-50 flex items-center justify-center">
          <div className="text-center">
            <Icon name="Paperclip" size={48} className="text-[#4a9eff] mx-auto mb-4" />
            <p className="text-[#4a9eff] text-lg font-semibold">Drop files to attach</p>
            <p className="text-[#888888] text-sm">Supports images, documents, and code files</p>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#333333] bg-[#1a1a1a] flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
            <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
            <div className="w-3 h-3 rounded-full bg-[#28c940]" />
          </div>
          <div className="flex items-center gap-2 ml-4">
            <div className="w-4 h-4 bg-[#333333] rounded-sm flex items-center justify-center">
              <div className="w-2 h-2 bg-[#666666] rounded-sm" />
            </div>
          </div>
          <div className="ml-4 text-xs text-[#9aa0a6] truncate max-w-[40vw]" title={workingDirectory || ''}>
            {workingDirectory ? `~/${(workingDirectory.split('/').slice(-1)[0])}` : 'No directory'}
          </div>
        </div>
  <div className="flex items-center gap-2" aria-label="Window Controls Right Area"></div>
    <div className="flex items-center gap-3">
          <ServerStatusIndicator online={serverOnline} mismatch={Boolean(serverOnline && serverCwd && serverCwd !== workingDirectory)} />
          <div className="flex items-center gap-1" title="Toggle density">
            <button
              onClick={() => {
                const next = density === 'compact' ? 'cozy' : 'compact';
                setDensity(next);
                localStorage.setItem('O-HyperCore-Density', next);
              }}
              className="text-xs px-2 py-0.5 rounded border border-[#444] text-[#cbd5e1] bg-[#2a2a2a] hover:bg-[#333]"
            >{density === 'compact' ? 'Density: Compact' : 'Density: Cozy'}</button>
          </div>
          <div className="flex items-center gap-2" title="Toggle dev/audit mode">
            <button
              onClick={() => setDevAuditMode(m => (m === 'dev' ? 'audit' : 'dev'))}
              className={`text-xs px-2 py-0.5 rounded border ${devAuditMode === 'dev' ? 'border-sky-700 text-sky-300 bg-sky-900/20' : 'border-amber-700 text-amber-300 bg-amber-900/20'}`}
              aria-pressed={devAuditMode === 'audit'}
              aria-label="Toggle dev/audit mode"
            >{devAuditMode === 'dev' ? 'Mode: Dev' : 'Mode: Audit'}</button>
          </div>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className={`text-xs px-2 py-0.5 rounded border ${hasGeminiKey ? 'border-green-700 text-green-300 bg-green-900/20' : 'border-yellow-700 text-yellow-300 bg-yellow-900/20'} hover:opacity-90`}
            title={hasGeminiKey ? 'Gemini API key set' : 'Set Gemini API key'}
          >
            {hasGeminiKey ? 'Gemini ✓' : 'Gemini key?'}
          </button>
          <div className="w-6 h-6 bg-[#4a9eff] rounded-full flex items-center justify-center">
            <Icon name="User" size={14} className="text-white" />
          </div>
          <button onClick={() => setIsSettingsOpen(true)} className="text-[#666666] hover:text-[#e0e0e0] p-1">
            <Icon name="MoreHorizontal" size={16} />
          </button>
        </div>
      </div>

      {/* Server working directory mismatch banner */}
      {serverOnline && serverCwd && serverCwd !== workingDirectory && (
        <div className="flex items-center justify-between px-4 py-2 bg-yellow-900/30 border-b border-yellow-700 text-yellow-200 text-xs">
          <div className="truncate">
            Working directory mismatch. UI: <span className="font-semibold">{workingDirectory}</span> · Server: <span className="font-semibold">{serverCwd}</span>
          </div>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="ml-3 px-2 py-1 rounded bg-yellow-800/50 border border-yellow-700 hover:bg-yellow-800"
          >Fix</button>
        </div>
      )}
      
      {/* Main 3-panel layout */}
      <div className="flex flex-1 min-h-0">
        {/* Left Navigation */}
        <aside className="left-nav flex-shrink-0 hidden md:flex flex-col p-3 gap-3" aria-label="Sessions Navigation">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs uppercase tracking-wide text-[#9aa0a6]">Sessions</span>
          </div>
          <input
            ref={searchInputRef}
            className="left-nav__search"
            placeholder="Search sessions (/)"
            aria-label="Search sessions"
          />
          <button
            className="btn btn-primary w-full"
            aria-label="New Session"
            title="Start a new agent session (N)"
            onClick={() => {
              const newId = Date.now().toString();
              const newSession: Session = {
                id: newId,
                name: `Session ${sessions.length + 1}`,
                lines: initialLines,
                commandHistory: []
              };
              setSessions(prev => [...prev, newSession]);
              setActiveSessionId(newId);
            }}
          >
            New Session
          </button>
          <div className="mt-1 space-y-1 overflow-y-auto pr-1" style={{maxHeight: 'calc(100% - 120px)'}}>
            {sessions.map(s => (
              <button
                key={s.id}
                className={`session-item w-full ${activeSessionId === s.id ? 'session-item--active' : ''}`}
                onClick={() => setActiveSessionId(s.id)}
                aria-current={activeSessionId === s.id ? 'page' : undefined}
              >
                <span className="truncate text-left">{s.name}</span>
                {sessions.length > 1 && (
                  <span
                    role="button"
                    className="text-[#666] hover:text-[#e0e0e0]"
                    title="Close session"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (sessions.length > 1) {
                        const next = sessions.filter(x => x.id !== s.id);
                        setSessions(next);
                        if (activeSessionId === s.id) setActiveSessionId(next[0]?.id);
                      }
                    }}
                  >
                    ×
                  </span>
                )}
              </button>
            ))}
          </div>
        </aside>

        {/* Center column */}
        <div className="flex-1 flex flex-col min-w-0">
          <FileTabs openFiles={openFiles} activeTab={activeTab} onSelectTab={handleSelectTab} onCloseTab={handleCloseTab} />

          {/* Main Content Area */}
          <div ref={contentRef} className="flex-1 overflow-y-auto relative">
            {activeTab === 'shell' ? (
              <div className="px-8 py-4 space-y-3 relative">
                {(() => {
                  const rendered: React.ReactNode[] = [];
                  for (let i = 0; i < lines.length; i++) {
                    const line = lines[i];
                    const isUser = line.type === TerminalLineType.INPUT;
                    // Group a batch of TOOL_CALL lines by _batchId
                    if (line.type === TerminalLineType.TOOL_CALL && line.payload?._batchId) {
                      const batchId = line.payload._batchId;
                      const group: TerminalLine[] = [line];
                      let j = i + 1;
                      while (j < lines.length && lines[j].type === TerminalLineType.TOOL_CALL && lines[j].payload?._batchId === batchId) {
                        group.push(lines[j]);
                        j++;
                      }
                      rendered.push(
                        <div key={`batch-${batchId}`} className="ml-11 my-2">
                          <ToolTimeline items={group} />
                        </div>
                      );
                      i = j - 1;
                      continue;
                    }

                    // Group consecutive MONOLOGUE lines into a single ThinkingGroup
                    if (line.type === TerminalLineType.MONOLOGUE) {
                      const group: TerminalLine[] = [line];
                      let j = i + 1;
                      while (j < lines.length && lines[j].type === TerminalLineType.MONOLOGUE) {
                        group.push(lines[j]);
                        j++;
                      }
                      // Peek the next tool batch to connect plan -> execution status
                      let nextBatch: TerminalLine[] | undefined;
                      if (j < lines.length && lines[j].type === TerminalLineType.TOOL_CALL) {
                        const collect: TerminalLine[] = [];
                        let k = j;
                        while (k < lines.length && lines[k].type === TerminalLineType.TOOL_CALL) {
                          const tc = lines[k];
                          if ((tc.payload?.name || '').toUpperCase() !== 'THINK') collect.push(tc);
                          k++;
                        }
                        if (collect.length) nextBatch = collect;
                      }
                      rendered.push(
                        <div key={`think-${line.id}`} className="response-card group">
                          <div className="response-card__header">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 bg-[#4a9eff] text-[#1a1a1a]">A</div>
                            <div className="response-card__title">Agent Mode</div>
                            <div className="response-card__meta">{formatTime(line.payload?._ts)}</div>
                          </div>
                          {/* Thinking progress hint */}
                          {isLoading && (
                            <div className="thinking-progress mb-2" aria-label="Thinking progress">
                              <div className="thinking-progress__bar" style={{ width: `${getReasoningProgress(group)}%` }} />
                            </div>
                          )}
                          <ThinkingGroup lines={group} calls={nextBatch} />
                        </div>
                      );
                      i = j - 1;
                      continue;
                    }

                    if (line.type === TerminalLineType.TOOL_CALL && (line.payload?.name || '').toUpperCase() === 'THINK') {
                      continue;
                    }
                    rendered.push(
                      <div key={line.id} className="response-card group" onContextMenu={(e) => {
                          if (line.type === TerminalLineType.TOOL_CALL || (line.type === TerminalLineType.OUTPUT && line.text.includes('cat ') || line.text.includes('ls '))) {
                            e.preventDefault();
                            setContextMenu({x: e.clientX, y: e.clientY, lineId: line.id});
                          }
                        }}>
                        <div className="response-card__header">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                              isUser ? 'bg-[#666666] text-[#e0e0e0]' : 'bg-[#4a9eff] text-[#1a1a1a]'
                            }`}
                          >
                            {isUser ? <Icon name="User" size={16} className="text-white" /> : 'A'}
                          </div>
                          <div className="response-card__title">{isUser ? 'User' : 'Agent'}</div>
                          <div className="response-card__meta">{formatTime(line.payload?._ts)}</div>
                          {!isUser && line.type !== TerminalLineType.INPUT && (
                            <div className="spacer" />
                          )}
                          {!isUser && line.type !== TerminalLineType.INPUT && (
                            <div className="prov-badges" aria-label="Provenance">
                              {/* Basic provenance heuristics */}
                              {line.type === TerminalLineType.TOOL_CALL && (line.payload?.name === 'GOOGLE_SEARCH') && (
                                <span className="prov-badge external" title="External web info">external</span>
                              )}
                              {line.type === TerminalLineType.TOOL_CALL && (String(line.payload?.name || '')).startsWith('MCP:') && (
                                <span className="prov-badge mcp" title="MCP tool">mcp</span>
                              )}
                              {line.type === TerminalLineType.OUTPUT && line.text?.includes('[DRY-RUN]') && (
                                <span className="prov-badge local" title="Simulated by host policy">dry-run</span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="mt-1">
                          <MessageContent line={line} />
                        </div>
                        {/* In-card Actions */}
                        <div className="response-card__actions">
                          {!isUser && line.type === TerminalLineType.OUTPUT && (
                            <>
                              <button 
                                className="btn-icon" 
                                title="Good response"
                                aria-label="Good response"
                              >
                                <Icon name="ThumbsUp" size={14} />
                              </button>
                              <button 
                                className="btn-icon" 
                                title="Bad response"
                                aria-label="Bad response"
                              >
                                <Icon name="ThumbsDown" size={14} />
                              </button>
                              <button 
                                className="btn-icon" 
                                title="Copy"
                                aria-label="Copy response"
                                onClick={() => navigator.clipboard.writeText(line.text)}
                              >
                                <Icon name="Copy" size={14} />
                              </button>
                              <button 
                                className="btn-icon" 
                                title="Retry"
                                aria-label="Retry"
                                onClick={() => {
                                  const lastUserMessage = lines.slice(0, lines.findIndex(l => l.id === line.id)).reverse().find(l => l.type === TerminalLineType.INPUT);
                                  if (lastUserMessage) {
                                    setInputValue(lastUserMessage.text);
                                  }
                                }}
                              >
                                <Icon name="RotateCcw" size={14} />
                              </button>
                            </>
                          )}
                          {isUser && (
                            <>
                              <button 
                                className="btn-icon" 
                                title="Edit"
                                aria-label="Edit message"
                                onClick={() => {
                                  setEditingMessageId(line.id);
                                  setInputValue(line.text);
                                }}
                              >
                                <Icon name="Edit" size={14} />
                              </button>
                              <button 
                                className="btn-icon" 
                                title="Copy"
                                aria-label="Copy message"
                                onClick={() => navigator.clipboard.writeText(line.text)}
                              >
                                <Icon name="Copy" size={14} />
                              </button>
                              <button 
                                className="btn-icon" 
                                title="Delete"
                                aria-label="Delete message"
                                onClick={() => setLines(prev => prev.filter(l => l.id !== line.id))}
                              >
                                <Icon name="Trash" size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return rendered;
                })()}
    {isLoading && (
                    <div className="response-card">
                      <div className="response-card__header">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 bg-[#4a9eff] text-[#1a1a1a]">A</div>
                        <div className="response-card__title">Agent Mode</div>
                        <div className="response-card__meta">Thinking…</div>
                      </div>
                      <div className="thinking-progress" aria-label="Thinking progress">
      <div className="thinking-progress__bar" style={{ width: `${getReasoningProgress(lines)}%` }} />
                      </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
                
                {/* Context Menu */}
                {contextMenu && (
                  <div 
                    className="fixed bg-[#2a2a2a] border border-[#333333] rounded-md shadow-lg py-1 z-40 context-menu"
                    style={{left: contextMenu.x, top: contextMenu.y}}
                    onMouseLeave={() => setContextMenu(null)}
                  >
                    <button className="w-full px-3 py-1 text-left text-sm text-[#e0e0e0] hover:bg-[#333333] flex items-center gap-2">
                      <Icon name="Copy" size={14} /> Copy Command
                    </button>
                    <button className="w-full px-3 py-1 text-left text-sm text-[#e0e0e0] hover:bg-[#333333] flex items-center gap-2">
                      <Icon name="Copy" size={14} /> Copy Output
                    </button>
                    <button className="w-full px-3 py-1 text-left text-sm text-[#e0e0e0] hover:bg-[#333333] flex items-center gap-2">
                      <Icon name="Copy" size={14} /> Copy Both
                    </button>
                    <hr className="border-[#333333] my-1" />
                    <button className="w-full px-3 py-1 text-left text-sm text-[#e0e0e0] hover:bg-[#333333] flex items-center gap-2">
                      <Icon name="Share2" size={14} /> Share
                    </button>
                    <button className="w-full px-3 py-1 text-left text-sm text-[#e0e0e0] hover:bg-[#333333] flex items-center gap-2">
                      <Icon name="RotateCcw" size={14} /> Re-input Command
                    </button>
                  </div>
                )}
                {showScrollToBottom && (
                  <button
                    className="fixed right-6 bottom-24 bg-[#2a2a2a] border border-[#333] text-[#e0e0e0] rounded-full p-2 shadow-lg hover:bg-[#333333]"
                    title="Jump to latest"
                    onClick={() => {
                      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                      setAutoScroll(true);
                    }}
                  >
                    <Icon name="ChevronDown" />
                  </button>
                )}
              </div>
            ) : activeTab === 'pulse' ? (
              <PulseView />
            ) : (
              activeFile && <FileViewer file={activeFile} onContentChange={handleContentChange} />
            )}
          </div>

          {/* Input Area (center column) */}
          <div className="bg-[#1a1a1a] flex-shrink-0 border-t-2 border-[#444444] shadow-[0_-4px_12px_rgba(0,0,0,0.3)]">
            {/* Attached Files */}
            {attachedFiles.length > 0 && (
              <div className="px-4 py-2 border-b border-[#333333]">
                <div className="flex flex-wrap gap-2">
                  {attachedFiles.map(file => (
                    <div key={file.id} className="flex items-center gap-2 bg-[#333333] px-3 py-1 rounded-full text-xs">
                      <Icon name={file.type.startsWith('image/') ? 'Image' : 'FileCode'} size={12} />
                      <span className="text-[#e0e0e0] max-w-[100px] truncate">{file.name}</span>
                      <button 
                        onClick={() => removeAttachment(file.id)}
                        className="text-[#666666] hover:text-[#e0e0e0]"
                        aria-label="Remove attachment"
                        title="Remove attachment"
                      >
                        <Icon name="X" size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Working Directory */}
            <div className="flex items-center gap-2 px-4 py-2 text-xs text-[#666666] border-b border-[#333333]">
              <Icon name="FileCode" size={12} />
              <span className="font-mono">{workingDirectory?.split('/').pop() || 'No directory'}</span>
              <span className="text-[#444444]">⌘ Y</span>
            </div>

            {/* Input */}
            <div className="px-4" style={{height: '120px', display: 'flex', alignItems: 'center'}}>
              <div className="flex items-center gap-3 w-full">
            <div className="text-[#4a9eff] font-mono text-sm flex-shrink-0">➤</div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Icon name="User" size={16} className="text-[#4a9eff]" />
              <Icon name="AtSign" size={16} className="text-[#666666]" />
            </div>
            <div className="flex-1 relative min-w-0">
              <textarea
                ref={textAreaRef}
                value={inputValue}
                rows={1}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  const ta = e.currentTarget;
                  ta.style.height = 'auto';
                  ta.style.height = Math.min(200, ta.scrollHeight) + 'px';
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                    return;
                  }
                  if (e.key === 'Tab' && autocompleteSuggestion) {
                    e.preventDefault();
                    setInputValue(autocompleteSuggestion);
                    setAutocompleteSuggestion('');
                    return;
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (commandHistory.length > 0) {
                      const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
                      setHistoryIndex(newIndex);
                      setInputValue(commandHistory[newIndex]);
                    }
                    return;
                  }
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (historyIndex !== -1) {
                      const newIndex = historyIndex + 1;
                      if (newIndex >= commandHistory.length) {
                        setHistoryIndex(-1);
                        setInputValue('');
                      } else {
                        setHistoryIndex(newIndex);
                        setInputValue(commandHistory[newIndex]);
                      }
                    }
                    return;
                  }
                }}
                className="w-full bg-transparent text-[#e0e0e0] outline-none text-sm font-mono resize-none leading-6"
                placeholder={isLoading ? "Agent is working..." : "Type a message (Shift+Enter for newline)"}
                disabled={isLoading}
                style={{ maxHeight: 200, overflow: 'auto' }}
              />
              {autocompleteSuggestion && inputValue && autocompleteSuggestion.startsWith(inputValue) && (
                <div className="absolute top-1 left-2 text-sm font-mono text-[#666666] pointer-events-none">
                  <span className="invisible">{inputValue}</span>{autocompleteSuggestion.slice(inputValue.length)}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="file"
                multiple
                onChange={(e) => e.target.files && handleFileAttachment(e.target.files)}
                className="hidden"
                id="file-input"
                accept=".txt,.md,.pdf,.doc,.docx,.json,.js,.ts,.py,.html,.css,.jpg,.jpeg,.png,.gif,.webp"
              />
                  <label htmlFor="file-input" className="btn-icon cursor-pointer" title="Attach files" aria-label="Attach files">
                <Icon name="Paperclip" size={16} />
              </label>
                  <button className="btn-icon" title="Record voice" aria-label="Record voice">
                <Icon name="Mic" size={16} />
              </button>
                  <button className="btn-icon" title="Mention" aria-label="Mention">
                <Icon name="AtSign" size={16} />
              </button>
              <input
                type="file"
                onChange={(e) => e.target.files && handleFileAttachment(e.target.files)}
                className="hidden"
                id="image-input"
                accept="image/*"
              />
                  <label htmlFor="image-input" className="btn-icon cursor-pointer" title="Attach image" aria-label="Attach image">
                <Icon name="Image" size={16} />
              </label>
              {isLoading ? (
                <button
                  className="btn btn-secondary text-white border-[#aa2e2e]"
                  title="Stop generation"
                  onClick={() => { cancelRef.current = true; }}
                >Stop</button>
              ) : (
                <button
                  className="btn btn-primary"
                  title="Send (Enter)"
                  onClick={() => handleSubmit()}
                >Send</button>
              )}
              <div className="relative">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowModelDropdown(!showModelDropdown);
                  }}
                      className="btn btn-secondary text-xs px-2 py-1"
                      aria-label="Select model"
                >
                  {selectedModel} <Icon name="ChevronDown" size={12} />
                </button>
                {showModelDropdown && (
                  <div className="absolute bottom-full right-0 mb-2 bg-[#2a2a2a] border border-[#333333] rounded-md shadow-lg py-1 max-h-60 overflow-y-auto z-50">
                    {availableModels.map(model => (
                      <button
                        key={model}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedModel(model);
                          setShowModelDropdown(false);
                        }}
                        className={`w-full px-3 py-2 text-left text-xs hover:bg-[#333333] whitespace-nowrap ${
                          selectedModel === model ? 'text-[#4a9eff]' : 'text-[#e0e0e0]'
                        }`}
                      >
                        {model}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
            </div>
          </div>
        </div>

        {/* Right Tools Panel */}
        <aside className="side-panel flex-shrink-0 hidden lg:flex flex-col p-3 gap-3" aria-label="Tools and Settings">
          <div className="text-xs uppercase tracking-wide text-[#9aa0a6]">Status</div>
          <div className="flex items-center gap-2">
            <ServerStatusIndicator online={serverOnline} mismatch={Boolean(serverOnline && serverCwd && serverCwd !== workingDirectory)} />
          </div>
          <hr className="border-[#2a2a2a]" />
          <div>
            <div className="text-xs uppercase tracking-wide text-[#9aa0a6] mb-1">Model</div>
            <div className="relative">
              <button 
                onClick={(e) => { e.stopPropagation(); setShowModelDropdown(!showModelDropdown); }}
                className="btn btn-secondary w-full text-left flex items-center justify-between"
                aria-label="Select model"
              >
                <span className="truncate">{selectedModel}</span>
                <Icon name="ChevronDown" size={12} />
              </button>
              {showModelDropdown && (
                <div className="absolute z-50 mt-1 right-0 left-0 bg-[#2a2a2a] border border-[#333333] rounded-md shadow-lg py-1 max-h-60 overflow-y-auto">
                  {availableModels.map(model => (
                    <button
                      key={model}
                      onClick={(e) => { e.stopPropagation(); setSelectedModel(model); setShowModelDropdown(false); }}
                      className={`w-full px-3 py-2 text-left text-xs hover:bg-[#333333] whitespace-nowrap ${selectedModel === model ? 'text-[#4a9eff]' : 'text-[#e0e0e0]'}`}
                    >
                      {model}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-[#9aa0a6] mb-1">Density</div>
            <button
              onClick={() => {
                const next = density === 'compact' ? 'cozy' : 'compact';
                setDensity(next);
                localStorage.setItem('O-HyperCore-Density', next);
              }}
              className="btn btn-secondary w-full"
              aria-label="Toggle density"
            >
              {density === 'compact' ? 'Compact' : 'Cozy'}
            </button>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-[#9aa0a6] mb-1">API</div>
            <button onClick={() => setIsSettingsOpen(true)} className={`btn btn-secondary w-full ${hasGeminiKey ? 'border-green-700 text-green-300 bg-green-900/20' : 'border-yellow-700 text-yellow-300 bg-yellow-900/20'}`}>
              {hasGeminiKey ? 'Gemini ✓' : 'Set Gemini key'}
            </button>
          </div>
        </aside>
      </div>
  <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        initialInstructions={customInstructions}
        onSaveInstructions={handleSaveInstructions}
        mcpServers={mcpServers}
        onMcpServersChange={handleMcpServersChange}
      />
  <CommandPalette open={isCmdkOpen} onClose={() => setIsCmdkOpen(false)} commands={commands} onRun={runCommand} />
    </div>
  )
}


// --- Mentor Pulse preview UI ---
const samplePulse = (): PulsePackage => ({
  pulse_id: 'p_demo',
  run_id: 'r_demo',
  user_id: 'u_demo',
  delivered_at: new Date().toISOString(),
  header: "Good morning. Here's what will move you forward today:",
  cards: [
    {
      id: 'card_1',
      priority: 1,
      type: 'timely_action',
      title: 'Pre-Meeting Strategy: Your Q4 Stakeholder Presentation',
      body: "Your presentation is in 48 hours. Lead with your 23% savings metric and prep a phased rollout slide to pre-empt timeline objections.",
      bullets: [
        'Open with savings impact → CFO priority',
        'Anticipate timeline question → phased plan slide'
      ],
      meta: {
        goal_link: { goal_id: 'g1', goal_name: 'Advance to Director role', alignment_score: 0.94 },
        quality_score: 0.92,
        explainability: { why_chosen: { primary: 'Calendar event in 48h + top goal link' }, confidence: 0.94, sources: ['Calendar','Memory','Chat'] },
        read_time_sec: 40,
        urgency_score: 0.9,
        impact_score: 0.85,
      },
      actions: ['save','thumb_up','thumb_down','open_chat']
    },
    {
      id: 'card_2',
      priority: 2,
      type: 'skill_development',
      title: 'Your Running Plateau: Zone 2 Training Science',
      body: 'Swap one weekly tempo run for 50min Zone 2 to build aerobic base; recreational runners see 8–12% improvement in 6 weeks.',
      bullets: ['This Thu: 50min easy Zone 2', 'Target HR: 120–140 bpm'],
      meta: { goal_link: { goal_id: 'g8', goal_name: 'Run sub-45 10K', alignment_score: 0.91 }, quality_score: 0.89, read_time_sec: 45 },
      actions: ['save','thumb_up','thumb_down','open_chat']
    },
    {
      id: 'card_3',
      priority: 3,
      type: 'discovery_adjacent',
      title: "[Discovery] 'Learning in Public' Movement",
      body: 'Build authority by documenting your learning journey. Your Python automation project is a perfect weekly update candidate.',
      bullets: ['Doc weekly progress in README', 'Consider 1 LinkedIn post/week'],
      meta: { type: 'discovery', quality_score: 0.86 },
      actions: ['save','thumb_up','thumb_down','open_chat']
    }
  ],
  footer: "That’s your pulse. Tap any card to go deeper, or tell me what to focus on tomorrow. 🎯",
  meta: { lifecycle_stage: 'established', capacity_state: 'moderate', cards_considered: 6, cards_delivered: 3, avg_quality_score: 0.89 }
});

const PulseView: React.FC = () => {
  const [pkg] = useState<PulsePackage>(() => samplePulse());
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggle = (id: string) => setExpanded(s => ({...s, [id]: !s[id]}));

  const Badge: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span className="text-[10px] px-2 py-0.5 rounded bg-[#0f0f0f] border border-[#2a2a2a] text-[#9ca3af]">{children}</span>
  );

  const Card: React.FC<{ c: PulseCard }> = ({ c }) => (
    <div className="rounded-xl border border-[#2a2a2a] bg-[#151515] p-4 hover:border-[#3a3a3a] transition-colors">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-[#4a9eff] text-[#0f141a] flex items-center justify-center text-xs font-bold">{c.priority}</div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge>{c.type.replace('_',' ')}</Badge>
            {typeof c.meta?.quality_score === 'number' && <Badge>Q {c.meta.quality_score.toFixed(2)}</Badge>}
            {c.meta?.goal_link && <Badge>Goal: {c.meta.goal_link.goal_name}</Badge>}
          </div>
          <div className="text-[#e5e7eb] font-semibold mb-1">{c.title}</div>
          <div className="text-[#cbd5e1] text-sm whitespace-pre-wrap">{c.body}</div>
          {Array.isArray(c.bullets) && c.bullets.length > 0 && (
            <ul className="mt-2 text-sm text-[#9aa0a6] list-disc pl-5">
              {c.bullets.map((b, i) => <li key={i}>{b}</li>)}
            </ul>
          )}
          {c.meta?.explainability && (
            <details className="mt-2">
              <summary className="text-xs text-[#8a8a8a] cursor-pointer">Why this</summary>
              <div className="text-xs text-[#9aa0a6] mt-1">
                <div>{c.meta.explainability.why_chosen?.primary}</div>
                {Array.isArray(c.meta.explainability.why_chosen?.supporting) && (
                  <ul className="list-disc pl-4 mt-1">
                    {c.meta.explainability.why_chosen!.supporting!.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                )}
              </div>
            </details>
          )}
          <div className="flex items-center gap-2 mt-3">
            {(c.actions || []).map(a => (
              <button key={a} className="text-xs px-2 py-1 rounded bg-[#202020] hover:bg-[#2a2a2a] border border-[#333] text-[#cbd5e1]">
                {a.replace('_',' ')}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="px-8 py-4 space-y-4">
      <div className="text-[#e5e7eb] text-base font-semibold">{pkg.header}</div>
      {pkg.cards.sort((a,b) => a.priority - b.priority).map(c => <Card key={c.id} c={c} />)}
      {pkg.footer && <div className="text-[#9aa0a6] text-sm">{pkg.footer}</div>}
    </div>
  );
};


import { WarpChat } from './components/WarpChat';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.WORKING_DIRECTORY_SELECTION);
  const [workingDirectory, setWorkingDirectory] = useState<string | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]); // ADD THIS LINE

  const handleDirectorySet = useCallback((path: string) => {
    setWorkingDirectory(path);
    setAppState(AppState.AGENT_ACTIVE);
  }, []);

  useEffect(() => {
    // Fetch available models from Gemini API
    const apiKey = (import.meta as any)?.env?.VITE_GEMINI_API_KEY || localStorage.getItem('O-HyperCore-GeminiKey');
    
    if (!apiKey) {
      // Fallback models if no API key
      setAvailableModels(['gemini-2.5-flash-exp', 'gemini-1.5-pro', 'gemini-1.5-flash']);
      return;
    }

    fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`)
      .then(res => res.json())
      .then(data => {
        const models = data.models
          ?.filter((m: any) => 
            m.name.includes('gemini') && 
            m.supportedGenerationMethods?.includes('generateContent')
          )
          .map((m: any) => m.name.replace('models/', '')) || [];
        
        setAvailableModels(
          models.length > 0 
            ? models 
            : ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-preview']
        );
      })
      .catch(() => {
        // Fallback on error
        setAvailableModels(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-preview']);
      });
  }, []);

  return (
  <div className="app-container" style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#0d1117' }}>
    {!workingDirectory ? (
      <DirectorySelector onDirectorySet={setWorkingDirectory} />
    ) : (
      <WarpChat 
        workingDirectory={workingDirectory} 
        availableModels={availableModels}
      />
    )}
  </div>
  );
};

export default App;