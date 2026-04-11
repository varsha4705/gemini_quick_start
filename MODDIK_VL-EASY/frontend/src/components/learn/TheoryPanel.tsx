"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import {
  BookOpen,
  Code2,
  Info,
  AlertTriangle,
  Cpu,
  ImageIcon,
  Copy,
  Check,
  Hash,
  List,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────────

interface TheoryBlock {
  type: "text" | "code" | "note" | "warning" | "diagram" | "image";
  value: string;
}

interface TheoryPanelProps {
  title: string;
  content: TheoryBlock[];
}

// ── Verilog keyword syntax highlighter ────────────────────────────────────────

const VERILOG_KEYWORDS = new Set([
  "module", "endmodule", "input", "output", "inout", "wire", "reg",
  "always", "assign", "begin", "end", "if", "else", "case", "endcase",
  "posedge", "negedge", "parameter", "localparam", "integer", "logic",
  "initial", "for", "while", "repeat", "fork", "join", "task", "endtask",
  "function", "endfunction", "generate", "endgenerate", "genvar",
  "default", "include", "define", "timescale",
]);

const VERILOG_TYPES = new Set(["wire", "reg", "logic", "integer", "parameter", "localparam", "genvar"]);

type TokenType = "keyword" | "type" | "number" | "string" | "comment" | "operator" | "plain";

interface Token {
  text: string;
  kind: TokenType;
}

function tokenizeVerilog(line: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < line.length) {
    // Single-line comment
    if (line[i] === "/" && line[i + 1] === "/") {
      tokens.push({ text: line.slice(i), kind: "comment" });
      break;
    }

    // String literal
    if (line[i] === '"') {
      let j = i + 1;
      while (j < line.length && line[j] !== '"') j++;
      tokens.push({ text: line.slice(i, j + 1), kind: "string" });
      i = j + 1;
      continue;
    }

    // Identifier or keyword
    if (/[a-zA-Z_]/.test(line[i])) {
      let j = i;
      while (j < line.length && /[a-zA-Z0-9_$]/.test(line[j])) j++;
      const word = line.slice(i, j);
      let kind: TokenType = "plain";
      if (VERILOG_KEYWORDS.has(word)) {
        kind = VERILOG_TYPES.has(word) ? "type" : "keyword";
      }
      tokens.push({ text: word, kind });
      i = j;
      continue;
    }

    // Number (decimal, hex, binary, octal Verilog literals)
    if (/[0-9]/.test(line[i]) || (line[i] === "'" && /[bhdo]/i.test(line[i + 1] ?? ""))) {
      let j = i;
      while (j < line.length && /[0-9a-fA-FxXzZbBhHoO_']/.test(line[j])) j++;
      tokens.push({ text: line.slice(i, j), kind: "number" });
      i = j;
      continue;
    }

    // Operator / punctuation — collect run of non-alphanumeric, non-space
    if (/[^\w\s]/.test(line[i])) {
      tokens.push({ text: line[i], kind: "operator" });
      i++;
      continue;
    }

    // Whitespace — preserve exactly
    let j = i;
    while (j < line.length && /\s/.test(line[j])) j++;
    tokens.push({ text: line.slice(i, j), kind: "plain" });
    i = j;
  }

  return tokens;
}

const tokenColor: Record<TokenType, string> = {
  keyword:  "text-violet-400",
  type:     "text-cyan-400",
  number:   "text-amber-400",
  string:   "text-emerald-400",
  comment:  "text-gray-500 italic",
  operator: "text-gray-400",
  plain:    "text-gray-200",
};

// ── Inline markdown-lite parser (bold, inline code) ───────────────────────────

type InlineSegment = { text: string; bold?: boolean; code?: boolean };

function parseInline(raw: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  // Matches **bold** or `code`
  const re = /(\*\*(.+?)\*\*|`([^`]+)`)/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(raw)) !== null) {
    if (match.index > last) {
      segments.push({ text: raw.slice(last, match.index) });
    }
    if (match[0].startsWith("**")) {
      segments.push({ text: match[2], bold: true });
    } else {
      segments.push({ text: match[3], code: true });
    }
    last = match.index + match[0].length;
  }

  if (last < raw.length) segments.push({ text: raw.slice(last) });
  return segments;
}

function InlineText({ raw }: { raw: string }) {
  const segments = parseInline(raw);
  return (
    <>
      {segments.map((seg, i) =>
        seg.bold ? (
          <strong key={i} className="font-semibold text-gray-900">
            {seg.text}
          </strong>
        ) : seg.code ? (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 font-mono text-[0.8em] text-violet-700"
          >
            {seg.text}
          </code>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}

// ── Detect heading inside text blocks ─────────────────────────────────────────

function TextBlock({ value }: { value: string }) {
  const h3Match = value.match(/^###\s+(.+)/);
  const h2Match = value.match(/^##\s+(.+)/);

  if (h2Match) {
    return (
      <h2 className="text-xl font-bold text-gray-900 mt-2 mb-1 flex items-center gap-2">
        <Hash className="w-4 h-4 text-violet-400 flex-shrink-0" />
        <InlineText raw={h2Match[1]} />
      </h2>
    );
  }

  if (h3Match) {
    return (
      <h3 className="text-base font-semibold text-gray-800 mt-1 flex items-center gap-2">
        <Hash className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
        <InlineText raw={h3Match[1]} />
      </h3>
    );
  }

  return (
    <p className="text-base text-gray-700 leading-[1.85] tracking-[-0.01em]">
      <InlineText raw={value} />
    </p>
  );
}

// ── Code block with copy + line numbers + syntax highlight ────────────────────

function CodeBlock({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const lines = value.split("\n");

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [value]);

  return (
    <div className="rounded-xl overflow-hidden border border-gray-700/60 shadow-lg shadow-black/20">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-gray-800/90 border-b border-gray-700/60 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          {/* Traffic lights */}
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
          </div>
          <div className="flex items-center gap-1.5 ml-2">
            <Code2 className="w-3 h-3 text-violet-400" />
            <span className="text-[11px] font-semibold text-gray-400 tracking-widest uppercase">
              Verilog
            </span>
          </div>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all
                     text-gray-400 hover:text-gray-200 hover:bg-gray-700/60 active:scale-95"
        >
          {copied ? (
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
      </div>

      {/* Code area */}
      <div className="bg-gray-950 overflow-x-auto">
        <table className="w-full border-collapse text-xs font-mono leading-6">
          <tbody>
            {lines.map((line, lineIdx) => {
              const tokens = tokenizeVerilog(line);
              return (
                <tr key={lineIdx} className="group hover:bg-white/[0.02] transition-colors">
                  {/* Line number */}
                  <td className="select-none w-10 pl-4 pr-3 text-right text-gray-600 group-hover:text-gray-500 border-r border-gray-800 align-top py-0">
                    {lineIdx + 1}
                  </td>
                  {/* Code */}
                  <td className="pl-4 pr-6 align-top py-0 whitespace-pre">
                    {tokens.length === 0 ? (
                      <span>&nbsp;</span>
                    ) : (
                      tokens.map((tok, ti) => (
                        <span key={ti} className={tokenColor[tok.kind]}>
                          {tok.text}
                        </span>
                      ))
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Note block ─────────────────────────────────────────────────────────────────

function NoteBlock({ value }: { value: string }) {
  return (
    <div className="flex gap-4 p-4 rounded-xl bg-blue-50 border-l-4 border-blue-500 border border-blue-100 shadow-sm">
      <div className="flex-shrink-0 mt-0.5">
        <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center">
          <Info className="w-4 h-4 text-blue-600" />
        </div>
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-600 mb-1">
          Note
        </p>
        <p className="text-sm text-blue-800 leading-relaxed">
          <InlineText raw={value} />
        </p>
      </div>
    </div>
  );
}

// ── Warning block ──────────────────────────────────────────────────────────────

function WarningBlock({ value }: { value: string }) {
  return (
    <div className="flex gap-4 p-4 rounded-xl bg-amber-50 border-l-4 border-amber-500 border border-amber-100 shadow-sm">
      <div className="flex-shrink-0 mt-0.5">
        <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
        </div>
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-600 mb-1">
          Warning
        </p>
        <p className="text-sm text-amber-800 leading-relaxed">
          <InlineText raw={value} />
        </p>
      </div>
    </div>
  );
}

// ── Diagram block ──────────────────────────────────────────────────────────────

function DiagramBlock({ value }: { value: string }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 overflow-hidden">
      <div className="flex flex-col items-center justify-center gap-4 py-10 px-6">
        <div className="w-14 h-14 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-center">
          <Cpu className="w-7 h-7 text-violet-500" />
        </div>
        {/* Decorative circuit nodes */}
        <div className="flex items-center gap-3">
          {[
            { label: "IN A", color: "border-blue-300 bg-blue-50 text-blue-600" },
            { label: "LOGIC", color: "border-violet-300 bg-violet-50 text-violet-600" },
            { label: "OUT", color: "border-emerald-300 bg-emerald-50 text-emerald-600" },
          ].map((node, i, arr) => (
            <div key={i} className="flex items-center gap-3">
              <div
                className={`px-3 py-1.5 rounded-lg border text-[10px] font-mono font-semibold ${node.color}`}
              >
                {node.label}
              </div>
              {i < arr.length - 1 && (
                <div className="flex items-center gap-0.5">
                  <div className="w-4 h-px bg-gray-400" />
                  <div className="w-1 h-1 rounded-full bg-gray-400" />
                  <div className="w-4 h-px bg-gray-400" />
                </div>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-500 text-center max-w-xs leading-relaxed">{value}</p>
      </div>
    </div>
  );
}

// ── Image block ────────────────────────────────────────────────────────────────

function ImageBlock({ value }: { value: string }) {
  return (
    <figure className="rounded-xl overflow-hidden border border-gray-200 shadow-sm">
      {/* 16:9 gradient placeholder */}
      <div
        className="w-full relative bg-gradient-to-br from-blue-50 via-violet-50 to-indigo-100 flex flex-col items-center justify-center gap-3"
        style={{ aspectRatio: "16/9" }}
      >
        {/* Subtle grid overlay */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(99,102,241,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.3) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div className="relative z-10 flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-white/80 backdrop-blur border border-white shadow-md flex items-center justify-center">
            <ImageIcon className="w-8 h-8 text-indigo-400" />
          </div>
          <p className="text-xs text-indigo-400/80 font-medium tracking-wide">Image placeholder</p>
        </div>
      </div>
      {/* Caption */}
      {value && (
        <figcaption className="px-4 py-2.5 bg-white border-t border-gray-100 text-xs text-gray-500 text-center italic">
          {value}
        </figcaption>
      )}
    </figure>
  );
}

// ── TOC helpers ────────────────────────────────────────────────────────────────

interface TocEntry {
  label: string;
  blockIndex: number;
  level: 2 | 3;
}

function buildToc(content: TheoryBlock[]): TocEntry[] {
  const entries: TocEntry[] = [];
  for (let i = 0; i < content.length; i++) {
    const b = content[i];
    if (b.type !== "text") continue;
    const h2 = b.value.match(/^##\s+(.+)/);
    const h3 = b.value.match(/^###\s+(.+)/);
    if (h2) entries.push({ label: h2[1], blockIndex: i, level: 2 });
    else if (h3) entries.push({ label: h3[1], blockIndex: i, level: 3 });
  }
  return entries;
}

// ── Animated block wrapper ─────────────────────────────────────────────────────

function AnimatedBlock({ children, delay }: { children: React.ReactNode; delay: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {children}
    </motion.div>
  );
}

// ── Section divider ────────────────────────────────────────────────────────────

function SectionDivider({ index }: { index: number }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
      <span className="text-[10px] text-gray-300 font-mono select-none">{String(index).padStart(2, "0")}</span>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function TheoryPanel({ title, content }: TheoryPanelProps) {
  const [activeSection, setActiveSection] = useState<number | null>(null);
  const blockRefs = useRef<(HTMLDivElement | null)[]>([]);
  const toc = buildToc(content);
  const hasToc = toc.length > 0;

  // Scroll spy
  useEffect(() => {
    if (!hasToc) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-block-idx"));
            const tocEntry = toc.find((t) => t.blockIndex === idx);
            if (tocEntry) setActiveSection(tocEntry.blockIndex);
          }
        }
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );

    blockRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [toc, hasToc]);

  const scrollToBlock = (blockIndex: number) => {
    blockRefs.current[blockIndex]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!content || content.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-gray-400 gap-3">
        <BookOpen className="w-8 h-8 text-gray-300" />
        <p className="text-sm">No theory content available for this module yet.</p>
      </div>
    );
  }

  return (
    <div className="flex gap-8 w-full">
      {/* ── Main content ── */}
      <div className="flex-1 min-w-0 max-w-3xl space-y-0">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mb-8"
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center shadow-sm">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="text-[11px] font-semibold text-violet-500 uppercase tracking-widest">
              Theory
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 leading-tight tracking-tight">
            {title}
          </h1>
          {/* Decorative underline */}
          <div className="mt-3 h-0.5 w-16 rounded-full bg-gradient-to-r from-violet-500 to-blue-500" />
        </motion.div>

        {/* Blocks */}
        <div className="space-y-5">
          {content.map((block, i) => {
            const isHeading =
              block.type === "text" &&
              (block.value.startsWith("## ") || block.value.startsWith("### "));

            return (
              <div
                key={i}
                ref={(el) => { blockRefs.current[i] = el; }}
                data-block-idx={i}
              >
                {/* Section divider before non-heading blocks (except first) */}
                {i > 0 && !isHeading && block.type !== "text" && (
                  <SectionDivider index={i} />
                )}

                <AnimatedBlock delay={Math.min(i * 0.04, 0.3)}>
                  {block.type === "text" && <TextBlock value={block.value} />}
                  {block.type === "code" && <CodeBlock value={block.value} />}
                  {block.type === "note" && <NoteBlock value={block.value} />}
                  {block.type === "warning" && <WarningBlock value={block.value} />}
                  {block.type === "diagram" && <DiagramBlock value={block.value} />}
                  {block.type === "image" && <ImageBlock value={block.value} />}
                </AnimatedBlock>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── TOC sidebar ── */}
      {hasToc && (
        <motion.aside
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="hidden xl:block w-52 flex-shrink-0"
        >
          <div className="sticky top-6">
            <div className="flex items-center gap-1.5 mb-3">
              <List className="w-3.5 h-3.5 text-gray-400" />
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">
                On this page
              </span>
            </div>
            <nav className="space-y-0.5">
              {toc.map((entry, ti) => {
                const isActive = activeSection === entry.blockIndex;
                return (
                  <button
                    key={ti}
                    onClick={() => scrollToBlock(entry.blockIndex)}
                    className={`w-full text-left flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs leading-snug transition-all duration-200 group
                      ${entry.level === 3 ? "pl-5" : ""}
                      ${
                        isActive
                          ? "bg-violet-50 text-violet-700 font-semibold"
                          : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                      }`}
                  >
                    {isActive && (
                      <div className="w-1 h-1 rounded-full bg-violet-500 mt-1.5 flex-shrink-0" />
                    )}
                    <span className={isActive ? "" : "pl-3"}>{entry.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Decorative progress line */}
            <div className="mt-6 ml-2.5 w-px h-24 bg-gradient-to-b from-gray-200 to-transparent" />
          </div>
        </motion.aside>
      )}
    </div>
  );
}
