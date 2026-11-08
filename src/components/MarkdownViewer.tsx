'use client';

import React, { useState } from 'react';
import { Copy, Check, Terminal, Zap, ChevronDown, ChevronRight, Sparkles, ShieldCheck, Network, TrendingUp, ExternalLink } from 'lucide-react';

interface MarkdownViewerProps {
  content: string;
  className?: string;
  onActionClick?: (actionLabel: string, rowContext: string) => void;
}

export default function MarkdownViewer({ content, className = '', onActionClick }: MarkdownViewerProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [expandedCodeBlocks, setExpandedCodeBlocks] = useState<Record<number, boolean>>({});

  const handleCopy = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Helper to render inline formatting: **bold**, `code`, and [links](url)
  const renderInlineText = (text: string, rowContext?: string): React.ReactNode => {
    const parts = [];
    let keyIdx = 0;

    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
    let match: RegExpExecArray | null;
    let lastIndex = 0;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <span key={`txt-${keyIdx++}`}>
            {text.substring(lastIndex, match.index)}
          </span>
        );
      }

      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`b-${keyIdx++}`} className="font-semibold text-white">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code
            key={`code-${keyIdx++}`}
            className="px-1.5 py-0.5 mx-0.5 rounded text-[11px] font-mono bg-slate-800 text-cyan-300 border border-slate-700/60"
          >
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith('[') && token.includes('](')) {
        const linkText = token.slice(1, token.indexOf(']('));
        const linkHref = token.slice(token.indexOf('](') + 2, -1);

        // Check for 1-Click Action Link pattern: [Action: Label]
        if (linkText.startsWith('Action: ') || linkText.startsWith('1-Click: ')) {
          const actionClean = linkText.replace(/^(?:Action:\s*|1-Click:\s*)/, '');
          parts.push(
            <button
              key={`act-${keyIdx++}`}
              type="button"
              onClick={() => onActionClick && onActionClick(actionClean, rowContext || linkHref)}
              className="inline-flex items-center gap-1 px-2 py-0.5 mx-1 rounded text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all transform hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              <Zap className="w-3 h-3 text-amber-300" />
              <span>{actionClean}</span>
            </button>
          );
        } else {
          parts.push(
            <a
              key={`a-${keyIdx++}`}
              href={linkHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 underline font-medium"
            >
              {linkText}
            </a>
          );
        }
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(
        <span key={`txt-${keyIdx++}`}>
          {text.substring(lastIndex)}
        </span>
      );
    }

    return parts.length > 0 ? parts : text;
  };

  // Parse lines into structured blocks
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLang = '';
  let listBuffer: Array<{ type: 'ul' | 'ol'; text: string; num?: string }> = [];
  let blockIdx = 0;

  const flushList = () => {
    if (listBuffer.length === 0) return;

    const isOrdered = listBuffer[0].type === 'ol';
    elements.push(
      <ul key={`list-${blockIdx++}`} className="my-2 space-y-1.5 pl-1">
        {listBuffer.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2 leading-relaxed text-slate-200">
            {isOrdered ? (
              <span className="flex-shrink-0 w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center text-[10px] font-bold mt-0.5">
                {item.num || idx + 1}
              </span>
            ) : (
              <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-blue-400 mt-2" />
            )}
            <div className="flex-1 min-w-0">{renderInlineText(item.text)}</div>
          </li>
        ))}
      </ul>
    );
    listBuffer = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Check for fenced code blocks
    if (trimmed.startsWith('```')) {
      flushList();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLang = trimmed.replace('```', '').trim() || 'bash';
        codeBuffer = [];
      } else {
        inCodeBlock = false;
        const codeString = codeBuffer.join('\n');
        const currentCodeIdx = blockIdx;
        const isMermaid = codeLang.toLowerCase() === 'mermaid';
        const isCliBlock = ['bash', 'sh', 'shell', 'zsh'].includes(codeLang.toLowerCase());
        const isExpanded = expandedCodeBlocks[currentCodeIdx] ?? true;

        if (isMermaid) {
          // Render Mermaid Architecture Diagram Card
          elements.push(
            <div
              key={`mermaid-block-${blockIdx++}`}
              className="my-3 rounded-xl overflow-hidden border border-purple-500/30 bg-[#0d0d1f] shadow-lg shadow-purple-950/20"
            >
              <div className="flex items-center justify-between px-3.5 py-2 bg-purple-950/40 border-b border-purple-500/20 text-xs text-purple-300 font-mono">
                <div className="flex items-center gap-2 font-bold text-purple-200">
                  <Network className="w-3.5 h-3.5 text-purple-400" />
                  <span>ARCHITECTURE DIAGRAM (MERMAID)</span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://mermaid.live/edit#pako:${typeof window !== 'undefined' ? '' : ''}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[11px] text-purple-400 hover:text-purple-200 transition-colors"
                  >
                    <span>mermaid.live</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(codeString, currentCodeIdx)}
                    className="flex items-center gap-1 text-purple-300 hover:text-white px-2 py-0.5 rounded bg-purple-900/40 border border-purple-700/50 transition-colors text-[10px]"
                  >
                    {copiedIndex === currentCodeIdx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="p-3 bg-slate-950/70 border-b border-slate-900">
                <pre className="text-[11px] font-mono text-purple-200 overflow-x-auto leading-relaxed bg-[#0a0718] p-3 rounded-lg border border-purple-900/30">
                  <code>{codeString}</code>
                </pre>
              </div>
            </div>
          );
        } else {
          elements.push(
            <div
              key={`code-block-${blockIdx++}`}
              className="my-2 rounded-xl overflow-hidden border border-slate-800 bg-[#080d1a] shadow-inner"
            >
              <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/90 border-b border-slate-800/80 text-[10px] text-slate-400 font-mono">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedCodeBlocks((prev) => ({
                      ...prev,
                      [currentCodeIdx]: !isExpanded,
                    }))
                  }
                  className="flex items-center gap-1.5 font-bold text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  <Terminal className="w-3 h-3 text-blue-400" />
                  <span className="uppercase">{codeLang}</span>
                  {!isExpanded && (
                    <span className="text-[9.5px] font-sans font-normal text-slate-500 ml-1">
                      (Click to expand code)
                    </span>
                  )}
                </button>
                {isExpanded && (
                  <button
                    type="button"
                    onClick={() => handleCopy(codeString, currentCodeIdx)}
                    className="flex items-center gap-1 text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800/60 transition-colors"
                  >
                    {copiedIndex === currentCodeIdx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              {isExpanded && (
                <pre className="p-3 text-[11px] font-mono text-cyan-200 overflow-x-auto leading-relaxed">
                  <code>{codeString}</code>
                </pre>
              )}
            </div>
          );
        }
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(rawLine);
      continue;
    }

    // Empty line
    if (!trimmed) {
      flushList();
      continue;
    }

    // ─── Rule Framework 05: Strict Guardrail Section Headers ───
    if (trimmed.startsWith('[SUMMARY DESIGN]')) {
      flushList();
      elements.push(
        <div key={`section-summary-${blockIdx++}`} className="mt-4 mb-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <Sparkles className="w-3 h-3 text-indigo-400" />
            SUMMARY DESIGN
          </span>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith('[ARCHITECTURAL REASONING]')) {
      flushList();
      elements.push(
        <div key={`section-reasoning-${blockIdx++}`} className="mt-4 mb-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            <ShieldCheck className="w-3 h-3 text-cyan-400" />
            ARCHITECTURAL REASONING
          </span>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith('[DIAGRAM BLOCK]')) {
      flushList();
      elements.push(
        <div key={`section-diagram-${blockIdx++}`} className="mt-4 mb-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-purple-500/15 text-purple-400 border border-purple-500/30">
            <Network className="w-3 h-3 text-purple-400" />
            DIAGRAM BLOCK
          </span>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith('[INFRASTRUCTURE CODE / CHECKS]')) {
      flushList();
      elements.push(
        <div key={`section-infra-${blockIdx++}`} className="mt-4 mb-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <Terminal className="w-3 h-3 text-emerald-400" />
            INFRASTRUCTURE CODE / CHECKS
          </span>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith('[FINANCIAL IMPACT ROI]')) {
      flushList();
      elements.push(
        <div key={`section-roi-${blockIdx++}`} className="mt-4 mb-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <TrendingUp className="w-3 h-3 text-amber-400" />
            FINANCIAL IMPACT ROI
          </span>
        </div>
      );
      continue;
    }

    // Markdown Table Row
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      flushList();
      const tableRows: string[] = [];
      let rowIdx = i;
      while (rowIdx < lines.length && lines[rowIdx].trim().startsWith('|') && lines[rowIdx].trim().endsWith('|')) {
        tableRows.push(lines[rowIdx].trim());
        rowIdx++;
      }
      i = rowIdx - 1;

      if (tableRows.length >= 2) {
        const headerCols = tableRows[0].split('|').map((c) => c.trim()).filter(Boolean);
        const bodyRows = tableRows.slice(2).map((r) => r.split('|').map((c) => c.trim()).filter(Boolean));

        elements.push(
          <div key={`table-${blockIdx++}`} className="my-2.5 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/60">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/80">
                  {headerCols.map((col, cIdx) => (
                    <th key={cIdx} className="px-3 py-2 font-semibold text-slate-200">
                      {renderInlineText(col)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {bodyRows.map((row, rIdx) => {
                  const fullRowContext = row.join(' | ');
                  return (
                    <tr key={rIdx} className="hover:bg-slate-900/40 transition-colors">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-1.5 text-slate-300">
                          {renderInlineText(cell, fullRowContext)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      flushList();
      const quoteText = trimmed.replace(/^>\s+/, '');
      elements.push(
        <div
          key={`quote-${blockIdx++}`}
          className="my-2 border-l-2 border-cyan-500/80 bg-cyan-500/5 px-3 py-1.5 rounded-r-lg text-slate-300 italic"
        >
          {renderInlineText(quoteText)}
        </div>
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h3
          key={`h3-${blockIdx++}`}
          className="text-sm font-bold text-white mt-3 mb-1.5 flex items-center gap-1.5 border-b border-slate-800/60 pb-1"
        >
          {renderInlineText(trimmed.replace(/^###\s+/, ''))}
        </h3>
      );
      continue;
    }

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h2
          key={`h2-${blockIdx++}`}
          className="text-base font-extrabold text-white mt-4 mb-2 flex items-center gap-1.5 border-b border-slate-800 pb-1"
        >
          {renderInlineText(trimmed.replace(/^##\s+/, ''))}
        </h2>
      );
      continue;
    }

    if (trimmed.startsWith('# ')) {
      flushList();
      elements.push(
        <h1
          key={`h1-${blockIdx++}`}
          className="text-lg font-black text-white mt-4 mb-2"
        >
          {renderInlineText(trimmed.replace(/^#\s+/, ''))}
        </h1>
      );
      continue;
    }

    // Unordered List Items: `* ` or `- `
    if (/^(\*|-)\s+/.test(trimmed)) {
      const itemText = trimmed.replace(/^(\*|-)\s+/, '');
      listBuffer.push({ type: 'ul', text: itemText });
      continue;
    }

    // Ordered List Items: `1. ` or `2. `
    const olMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (olMatch) {
      listBuffer.push({ type: 'ol', text: olMatch[2], num: olMatch[1] });
      continue;
    }

    // Regular paragraph
    flushList();
    elements.push(
      <p key={`p-${blockIdx++}`} className="my-1.5 leading-relaxed text-slate-300">
        {renderInlineText(rawLine)}
      </p>
    );
  }

  flushList();

  return <div className={`text-xs space-y-1 ${className}`}>{elements}</div>;
}
