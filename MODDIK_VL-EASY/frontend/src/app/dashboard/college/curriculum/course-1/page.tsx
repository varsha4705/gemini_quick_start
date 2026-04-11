"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import {
  BookOpen, Code2, Info, AlertTriangle, Cpu, ImageIcon,
  Copy, Check, Clock, Award, Zap, GraduationCap,
  ChevronRight, Layers, Wrench,
} from "lucide-react";
import { course1, type TheoryBlock, type ModuleData } from "@/data/course1-content";
import "../curriculum.css";

// ── Verilog tokenizer (reused from TheoryPanel) ────────────────
const VERILOG_KW = new Set([
  "module","endmodule","input","output","inout","wire","reg",
  "always","assign","begin","end","if","else","case","endcase",
  "posedge","negedge","parameter","localparam","integer","logic",
  "initial","for","while","repeat","fork","join","task","endtask",
  "function","endfunction","generate","endgenerate","genvar",
  "default","include","define","timescale",
]);
const VERILOG_TY = new Set(["wire","reg","logic","integer","parameter","localparam","genvar"]);

type TokKind = "keyword"|"type"|"number"|"string"|"comment"|"operator"|"plain";
interface Tok { text: string; kind: TokKind }

function tokenize(line: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] === "/" && line[i+1] === "/") { toks.push({ text: line.slice(i), kind: "comment" }); break; }
    if (line[i] === '"') { let j=i+1; while(j<line.length&&line[j]!=='"')j++; toks.push({text:line.slice(i,j+1),kind:"string"}); i=j+1; continue; }
    if (/[a-zA-Z_]/.test(line[i])) {
      let j=i; while(j<line.length&&/[a-zA-Z0-9_$]/.test(line[j]))j++;
      const w=line.slice(i,j); let k:TokKind="plain";
      if(VERILOG_KW.has(w)) k=VERILOG_TY.has(w)?"type":"keyword";
      toks.push({text:w,kind:k}); i=j; continue;
    }
    if (/[0-9]/.test(line[i])||(line[i]==="'"&&/[bhdo]/i.test(line[i+1]??""))) {
      let j=i; while(j<line.length&&/[0-9a-fA-FxXzZbBhHoO_']/.test(line[j]))j++;
      toks.push({text:line.slice(i,j),kind:"number"}); i=j; continue;
    }
    if (/[^\w\s]/.test(line[i])) { toks.push({text:line[i],kind:"operator"}); i++; continue; }
    let j=i; while(j<line.length&&/\s/.test(line[j]))j++;
    toks.push({text:line.slice(i,j),kind:"plain"}); i=j;
  }
  return toks;
}

const tokCls: Record<TokKind,string> = {
  keyword:"tok-keyword",type:"tok-type",number:"tok-number",
  string:"tok-string",comment:"tok-comment",operator:"tok-operator",plain:"tok-plain",
};

// ── Inline markdown parser (bold, code) ────────────────────────
function InlineText({ raw }: { raw: string }) {
  const parts: React.ReactNode[] = [];
  const re = /(\*\*(.+?)\*\*|`([^`]+)`)/g;
  let last = 0, m: RegExpExecArray|null;
  while ((m = re.exec(raw)) !== null) {
    if (m.index > last) parts.push(<span key={`t${last}`}>{raw.slice(last, m.index)}</span>);
    if (m[0].startsWith("**")) parts.push(<strong key={`b${m.index}`} className="font-semibold text-gray-900">{m[2]}</strong>);
    else parts.push(<code key={`c${m.index}`} className="doc-text" style={{display:'inline'}}>{m[3]}</code>);
    last = m.index + m[0].length;
  }
  if (last < raw.length) parts.push(<span key={`e${last}`}>{raw.slice(last)}</span>);
  return <>{parts}</>;
}

// ── Code Block ─────────────────────────────────────────────────
function DocCodeBlock({ value, language }: { value: string; language?: string }) {
  const [copied, setCopied] = useState(false);
  const lines = value.split("\n");
  const lang = language || "verilog";
  const isVerilog = lang === "verilog";

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }, [value]);

  return (
    <div className="doc-code-wrap">
      <div className="doc-code-header">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="doc-code-dots">
            <div className="doc-code-dot" style={{ background: "#ef4444" }} />
            <div className="doc-code-dot" style={{ background: "#f59e0b" }} />
            <div className="doc-code-dot" style={{ background: "#22c55e" }} />
          </div>
          <div className="doc-code-lang">
            <Code2 style={{ width: 12, height: 12 }} />
            {lang.toUpperCase()}
          </div>
        </div>
        <button onClick={handleCopy} className="doc-code-copy">
          {copied ? <><Check style={{width:12,height:12,color:"#22c55e"}}/><span style={{color:"#22c55e"}}>Copied</span></> : <><Copy style={{width:12,height:12}}/><span>Copy</span></>}
        </button>
      </div>
      <div className="doc-code-body">
        <table className="doc-code-table"><tbody>
          {lines.map((line, li) => {
            const toks = isVerilog ? tokenize(line) : [{ text: line, kind: "plain" as TokKind }];
            return (
              <tr key={li} className="doc-code-line">
                <td className="doc-code-line-num">{li + 1}</td>
                <td className="doc-code-line-content">
                  {toks.map((t, ti) => <span key={ti} className={tokCls[t.kind]}>{t.text}</span>)}
                </td>
              </tr>
            );
          })}
        </tbody></table>
      </div>
    </div>
  );
}

// ── Table Block ────────────────────────────────────────────────
function DocTable({ value }: { value: string }) {
  const rows = value.split("\n").map(r => r.split("|"));
  if (rows.length < 2) return null;
  const headers = rows[0];
  const body = rows.slice(1);
  return (
    <div className="doc-table-wrap">
      <table className="doc-table">
        <thead><tr>{headers.map((h, i) => <th key={i}>{h.trim()}</th>)}</tr></thead>
        <tbody>{body.map((row, ri) => (
          <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{cell.trim()}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

// ── Callout Blocks ─────────────────────────────────────────────
function DocCallout({ type, value }: { type: "note" | "warning"; value: string }) {
  const isNote = type === "note";
  return (
    <div className={`doc-callout ${isNote ? "doc-callout-note" : "doc-callout-warning"}`}>
      <div className="doc-callout-icon">
        {isNote ? <Info style={{width:16,height:16}} /> : <AlertTriangle style={{width:16,height:16}} />}
      </div>
      <div>
        <div className="doc-callout-label">{isNote ? "Note" : "Warning"}</div>
        <div className="doc-callout-text"><InlineText raw={value} /></div>
      </div>
    </div>
  );
}

// ── Diagram/Image Placeholder ──────────────────────────────────
function DocDiagram({ value, type }: { value: string; type: "diagram" | "image" }) {
  return (
    <div className="doc-diagram">
      <div className="doc-diagram-icon">
        {type === "diagram" ? <Cpu style={{width:24,height:24,color:"#7c3aed"}} /> : <ImageIcon style={{width:24,height:24,color:"#6366f1"}} />}
      </div>
      <div className="doc-diagram-caption">{value}</div>
    </div>
  );
}

// ── Animated block ─────────────────────────────────────────────
function AnimBlock({ children, delay }: { children: React.ReactNode; delay: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 14 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.35, delay, ease: [0.25, 0.46, 0.45, 0.94] }}>
      {children}
    </motion.div>
  );
}

// ── Text Block (with heading detection) ────────────────────────
function DocTextBlock({ value }: { value: string }) {
  const h2 = value.match(/^##\s+(.+)/);
  if (h2) return <h2 className="doc-h2"><span className="doc-h2-dot" /><InlineText raw={h2[1]} /></h2>;
  return <p className="doc-text"><InlineText raw={value} /></p>;
}

// ── Practice Exercise Block ────────────────────────────────────
function DocPractice({ title, description, starterCode }: { title: string; description: string; starterCode: string }) {
  return (
    <div className="doc-practice">
      <div className="doc-practice-header">
        <div className="doc-practice-icon"><Wrench style={{width:16,height:16}} /></div>
        <div className="doc-practice-title">Practice: {title}</div>
      </div>
      <div className="doc-practice-body">
        <p className="doc-practice-desc">{description}</p>
        <DocCodeBlock value={starterCode} />
      </div>
    </div>
  );
}

// ── Render a single block ──────────────────────────────────────
function RenderBlock({ block, idx }: { block: TheoryBlock; idx: number }) {
  return (
    <AnimBlock delay={Math.min(idx * 0.03, 0.2)}>
      {block.type === "text" && <DocTextBlock value={block.value} />}
      {block.type === "code" && <DocCodeBlock value={block.value} language={block.language} />}
      {block.type === "note" && <DocCallout type="note" value={block.value} />}
      {block.type === "warning" && <DocCallout type="warning" value={block.value} />}
      {block.type === "diagram" && <DocDiagram type="diagram" value={block.value} />}
      {block.type === "image" && <DocDiagram type="image" value={block.value} />}
      {block.type === "table" && <DocTable value={block.value} />}
    </AnimBlock>
  );
}

// ════════════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ════════════════════════════════════════════════════════════════

export default function Course1DocPage() {
  const [activeModule, setActiveModule] = useState(0);
  const moduleRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Scroll spy
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-mod-idx"));
            if (!isNaN(idx)) setActiveModule(idx);
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    moduleRefs.current.forEach(el => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToModule = (idx: number) => {
    moduleRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const c = course1;

  return (
    <div className="doc-page">
      {/* ── Sidebar ── */}
      <aside className="doc-sidebar">
        <div className="doc-sidebar-inner">
          <div className="doc-sidebar-logo">
            <div className="doc-sidebar-logo-icon">
              <Layers style={{ width: 18, height: 18, color: "white" }} />
            </div>
            <div>
              <div className="doc-sidebar-title">VL-EASY</div>
              <div className="doc-sidebar-subtitle">Curriculum Docs</div>
            </div>
          </div>

          {/* Module navigation */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.1em", padding: "0 10px", marginBottom: 8 }}>
              Course 1 · {c.moduleCount} Modules
            </div>
          </div>

          {c.modules.map((mod, i) => (
            <div key={mod.id} className="doc-nav-section">
              <button onClick={() => scrollToModule(i)} className={`doc-nav-module${activeModule === i ? " active" : ""}`} style={{ width: "100%", textAlign: "left", border: activeModule === i ? undefined : "1px solid transparent" }}>
                <div className="doc-nav-num">{i + 1}</div>
                <div>
                  <div className="doc-nav-label">{mod.title}</div>
                  <div className="doc-nav-meta">
                    <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <Clock style={{ width: 10, height: 10 }} /> {mod.duration}
                    </span>
                    <span className="doc-nav-xp">
                      <Zap style={{ width: 9, height: 9 }} /> {mod.xp} XP
                    </span>
                  </div>
                </div>
              </button>
            </div>
          ))}

          {/* Total XP */}
          <div style={{ marginTop: 20, padding: "12px 14px", borderRadius: 10, background: "linear-gradient(135deg, rgba(124,58,237,0.06), rgba(37,99,235,0.04))", border: "1px solid rgba(124,58,237,0.12)" }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#7c3aed", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Total Course XP</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#7c3aed", display: "flex", alignItems: "center", gap: 6 }}>
              <Award style={{ width: 18, height: 18 }} /> {c.totalXp}
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="doc-main">
        {/* Hero */}
        <motion.div className="doc-hero" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="doc-hero-badge">
            <GraduationCap style={{ width: 14, height: 14 }} />
            Course 1 · {c.level}
          </div>
          <h1>{c.title}</h1>
          <p className="doc-hero-desc">{c.description}</p>

          <div className="doc-hero-stats">
            <div className="doc-stat">
              <div className="doc-stat-icon" style={{ background: "#eff6ff" }}><Clock style={{ width: 14, height: 14, color: "#2563eb" }} /></div>
              {c.duration}
            </div>
            <div className="doc-stat">
              <div className="doc-stat-icon" style={{ background: "#faf5ff" }}><Layers style={{ width: 14, height: 14, color: "#7c3aed" }} /></div>
              {c.moduleCount} Modules
            </div>
            <div className="doc-stat">
              <div className="doc-stat-icon" style={{ background: "#fefce8" }}><Award style={{ width: 14, height: 14, color: "#ca8a04" }} /></div>
              {c.totalXp} XP
            </div>
            <div className="doc-stat">
              <div className="doc-stat-icon" style={{ background: "#ecfdf5" }}><ChevronRight style={{ width: 14, height: 14, color: "#059669" }} /></div>
              No prerequisites
            </div>
          </div>
        </motion.div>

        {/* Learning Outcomes */}
        <motion.div className="doc-outcomes" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.1 }}>
          <div className="doc-outcomes-title">
            <GraduationCap style={{ width: 16, height: 16, color: "#059669" }} />
            Learning Outcomes
          </div>
          <ul className="doc-outcomes-list">
            {c.learningOutcomes.map((lo, i) => (
              <li key={i}>
                <div className="doc-outcomes-check">
                  <Check style={{ width: 10, height: 10, color: "#059669" }} />
                </div>
                <span>{lo}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Module Sections */}
        {c.modules.map((mod, modIdx) => (
          <div key={mod.id} ref={el => { moduleRefs.current[modIdx] = el; }} data-mod-idx={modIdx} className="doc-module-section">
            {/* Module header */}
            <motion.div className="doc-module-header" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: modIdx * 0.05 }}>
              <div className="doc-module-num-lg">1.{mod.order}</div>
              <div>
                <h2 className="doc-module-title">{mod.title}</h2>
                <div className="doc-module-meta-row">
                  <span className="doc-module-meta-item"><Clock style={{ width: 13, height: 13 }} /> {mod.duration}</span>
                  <span className="doc-module-meta-item"><BookOpen style={{ width: 13, height: 13 }} /> {mod.theoryBlockCount} Theory Blocks</span>
                  <span className="doc-module-xp-badge"><Zap style={{ width: 12, height: 12 }} /> {mod.xp} XP</span>
                  {mod.practiceTitle && <span className="doc-module-meta-item"><Wrench style={{ width: 13, height: 13 }} /> {mod.practiceTitle}</span>}
                </div>
              </div>
            </motion.div>

            {/* Theory content */}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {mod.theory.map((block, bi) => <RenderBlock key={bi} block={block} idx={bi} />)}
            </div>

            {/* Practice exercise */}
            {mod.practice && (
              <AnimBlock delay={0.15}>
                <DocPractice title={mod.practice.title} description={mod.practice.description} starterCode={mod.practice.starterCode} />
              </AnimBlock>
            )}
          </div>
        ))}

        {/* Footer */}
        <div style={{ marginTop: 60, padding: "24px 0", borderTop: "1px solid #e2e8f0", textAlign: "center" }}>
          <p style={{ fontSize: 13, color: "#94a3b8" }}>
            VL-EASY Curriculum Blueprint v1.0 · Team MODDIK | AMD Slingshot · March 2026
          </p>
        </div>
      </main>
    </div>
  );
}
