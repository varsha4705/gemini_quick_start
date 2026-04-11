"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Cpu, Lightbulb, ToggleLeft, RectangleHorizontal, Grid3X3,
  Zap, ChevronRight, ChevronLeft, ArrowRight, Clock, Monitor,
  CircuitBoard, Sparkles, Play, BookOpen,
} from "lucide-react";
import Link from "next/link";

// ── Board diagram (SVG) ─────────────────────────────────────────────

function Basys3Diagram({ activeHighlight }: { activeHighlight: string | null }) {
  const hl = (id: string) =>
    activeHighlight === id ? "opacity-100" : activeHighlight ? "opacity-30" : "opacity-100";

  return (
    <svg viewBox="0 0 520 340" className="w-full h-auto" style={{ maxWidth: 520 }}>
      {/* PCB Board */}
      <rect x="10" y="10" width="500" height="320" rx="12" fill="#1a5c2a" stroke="#0e3d1a" strokeWidth="2" />
      {/* Board edge silkscreen lines */}
      <rect x="18" y="18" width="484" height="304" rx="8" fill="none" stroke="#2a7d3f" strokeWidth="1" strokeDasharray="4 3" />

      {/* FPGA chip (center) */}
      <g className={`transition-opacity duration-300 ${hl("fpga")}`}>
        <rect x="185" y="110" width="150" height="120" rx="4" fill="#1a1a2e" stroke="#4a4a6a" strokeWidth="1.5" />
        {/* Pins on all 4 sides */}
        {Array.from({ length: 12 }).map((_, i) => (
          <g key={`pin-${i}`}>
            <rect x={192 + i * 11.5} y="104" width="4" height="8" fill="#c0c0c0" rx="0.5" />
            <rect x={192 + i * 11.5} y="228" width="4" height="8" fill="#c0c0c0" rx="0.5" />
            <rect x="179" y={117 + i * 8.5} width="8" height="3.5" fill="#c0c0c0" rx="0.5" />
            <rect x="333" y={117 + i * 8.5} width="8" height="3.5" fill="#c0c0c0" rx="0.5" />
          </g>
        ))}
        <text x="260" y="160" textAnchor="middle" fill="#8888cc" fontSize="9" fontFamily="monospace" fontWeight="bold">
          ARTIX-7
        </text>
        <text x="260" y="174" textAnchor="middle" fill="#6666aa" fontSize="7.5" fontFamily="monospace">
          XC7A35T
        </text>
        <text x="260" y="188" textAnchor="middle" fill="#555588" fontSize="6.5" fontFamily="monospace">
          33,280 Logic Cells
        </text>
      </g>

      {/* 16 LEDs (top row) */}
      <g className={`transition-opacity duration-300 ${hl("leds")}`}>
        {Array.from({ length: 16 }).map((_, i) => (
          <g key={`led-${i}`}>
            <circle
              cx={60 + i * 26}
              cy="42"
              r="5.5"
              fill={i < 3 ? "#4ade80" : "#1a3a1a"}
              stroke="#2d5a2d"
              strokeWidth="1"
            />
            {i < 3 && (
              <circle cx={60 + i * 26} cy="42" r="8" fill="#4ade80" opacity="0.2" />
            )}
            <text x={60 + i * 26} y="58" textAnchor="middle" fill="#5a8a5a" fontSize="5" fontFamily="monospace">
              {i}
            </text>
          </g>
        ))}
        <text x="30" y="45" textAnchor="middle" fill="#7ab87a" fontSize="6" fontFamily="monospace" fontWeight="bold">
          LED
        </text>
      </g>

      {/* 16 Switches (bottom row) */}
      <g className={`transition-opacity duration-300 ${hl("switches")}`}>
        {Array.from({ length: 16 }).map((_, i) => (
          <g key={`sw-${i}`}>
            <rect
              x={53 + i * 26}
              y="282"
              width="12"
              height="20"
              rx="2"
              fill="#2a2a2a"
              stroke="#4a4a4a"
              strokeWidth="0.8"
            />
            <rect
              x={54.5 + i * 26}
              y={i < 4 ? 283 : 292}
              width="9"
              height="9"
              rx="1.5"
              fill={i < 4 ? "#e0e0e0" : "#555"}
            />
            <text x={59 + i * 26} y="312" textAnchor="middle" fill="#5a8a5a" fontSize="5" fontFamily="monospace">
              {i}
            </text>
          </g>
        ))}
        <text x="30" y="295" textAnchor="middle" fill="#7ab87a" fontSize="6" fontFamily="monospace" fontWeight="bold">
          SW
        </text>
      </g>

      {/* 5 Push Buttons (right side, cross layout) */}
      <g className={`transition-opacity duration-300 ${hl("buttons")}`}>
        {/* BTNU */}
        <rect x="420" y="115" width="22" height="16" rx="3" fill="#333" stroke="#555" strokeWidth="0.8" />
        <text x="431" y="126" textAnchor="middle" fill="#aaa" fontSize="5.5" fontFamily="monospace">U</text>
        {/* BTNC */}
        <rect x="420" y="143" width="22" height="16" rx="3" fill="#333" stroke="#555" strokeWidth="0.8" />
        <text x="431" y="154" textAnchor="middle" fill="#aaa" fontSize="5.5" fontFamily="monospace">C</text>
        {/* BTND */}
        <rect x="420" y="171" width="22" height="16" rx="3" fill="#333" stroke="#555" strokeWidth="0.8" />
        <text x="431" y="182" textAnchor="middle" fill="#aaa" fontSize="5.5" fontFamily="monospace">D</text>
        {/* BTNL */}
        <rect x="392" y="143" width="22" height="16" rx="3" fill="#333" stroke="#555" strokeWidth="0.8" />
        <text x="403" y="154" textAnchor="middle" fill="#aaa" fontSize="5.5" fontFamily="monospace">L</text>
        {/* BTNR */}
        <rect x="448" y="143" width="22" height="16" rx="3" fill="#333" stroke="#555" strokeWidth="0.8" />
        <text x="459" y="154" textAnchor="middle" fill="#aaa" fontSize="5.5" fontFamily="monospace">R</text>
        {/* Cross lines */}
        <line x1="431" y1="131" x2="431" y2="143" stroke="#444" strokeWidth="0.5" />
        <line x1="431" y1="159" x2="431" y2="171" stroke="#444" strokeWidth="0.5" />
        <line x1="414" y1="151" x2="420" y2="151" stroke="#444" strokeWidth="0.5" />
        <line x1="442" y1="151" x2="448" y2="151" stroke="#444" strokeWidth="0.5" />
        <text x="431" y="200" textAnchor="middle" fill="#7ab87a" fontSize="6" fontFamily="monospace" fontWeight="bold">
          BUTTONS
        </text>
      </g>

      {/* 7-Segment Displays (4 digits, left-center area) */}
      <g className={`transition-opacity duration-300 ${hl("seven_seg")}`}>
        {Array.from({ length: 4 }).map((_, i) => (
          <g key={`seg-${i}`} transform={`translate(${60 + i * 38}, 85)`}>
            <rect x="0" y="0" width="30" height="42" rx="3" fill="#111" stroke="#333" strokeWidth="0.8" />
            {/* Horizontal segments */}
            <rect x="7" y="4" width="16" height="2.5" rx="1" fill="#3a1a1a" />
            <rect x="7" y="18" width="16" height="2.5" rx="1" fill="#3a1a1a" />
            <rect x="7" y="32" width="16" height="2.5" rx="1" fill="#3a1a1a" />
            {/* Vertical segments */}
            <rect x="5" y="6" width="2.5" height="13" rx="1" fill="#3a1a1a" />
            <rect x="23" y="6" width="2.5" height="13" rx="1" fill="#3a1a1a" />
            <rect x="5" y="20" width="2.5" height="13" rx="1" fill="#3a1a1a" />
            <rect x="23" y="20" width="2.5" height="13" rx="1" fill="#3a1a1a" />
            {/* Dot */}
            <circle cx="28" cy="36" r="1.5" fill="#3a1a1a" />
          </g>
        ))}
        <text x="60" y="140" fill="#7ab87a" fontSize="6" fontFamily="monospace" fontWeight="bold">
          7-SEG DISPLAY
        </text>
        <text x="60" y="149" fill="#5a7a5a" fontSize="5" fontFamily="monospace">
          seg[6:0] + an[3:0]
        </text>
      </g>

      {/* Clock oscillator */}
      <g className={`transition-opacity duration-300 ${hl("clock")}`}>
        <rect x="380" y="240" width="40" height="24" rx="3" fill="#222" stroke="#555" strokeWidth="0.8" />
        <text x="400" y="255" textAnchor="middle" fill="#aaa" fontSize="6" fontFamily="monospace" fontWeight="bold">
          100MHz
        </text>
        <text x="400" y="275" textAnchor="middle" fill="#5a8a5a" fontSize="5.5" fontFamily="monospace">
          CLK
        </text>
      </g>

      {/* USB port */}
      <g className={`transition-opacity duration-300 ${hl("usb")}`}>
        <rect x="15" y="200" width="30" height="16" rx="2" fill="#444" stroke="#666" strokeWidth="0.8" />
        <text x="30" y="228" textAnchor="middle" fill="#5a8a5a" fontSize="5" fontFamily="monospace">
          USB
        </text>
      </g>

      {/* Pmod headers */}
      <g className={`transition-opacity duration-300 ${hl("pmod")}`}>
        {[0, 1, 2, 3].map((i) => (
          <g key={`pmod-${i}`}>
            <rect x={460} y={40 + i * 32} width="35" height="22" rx="2" fill="#222" stroke="#555" strokeWidth="0.8" />
            {Array.from({ length: 6 }).map((_, j) => (
              <circle key={j} cx={467 + j * 4.5} cy={48 + i * 32} r="1.5" fill="#c0c0c0" />
            ))}
            {Array.from({ length: 6 }).map((_, j) => (
              <circle key={`b-${j}`} cx={467 + j * 4.5} cy={55 + i * 32} r="1.5" fill="#c0c0c0" />
            ))}
          </g>
        ))}
        <text x="477" y="178" textAnchor="middle" fill="#7ab87a" fontSize="5.5" fontFamily="monospace" fontWeight="bold">
          PMOD
        </text>
      </g>

      {/* VGA port */}
      <g className={`transition-opacity duration-300 ${hl("vga")}`}>
        <rect x="15" y="150" width="30" height="20" rx="2" fill="#0044aa" stroke="#0066dd" strokeWidth="0.8" />
        <text x="30" y="182" textAnchor="middle" fill="#5a8a5a" fontSize="5" fontFamily="monospace">
          VGA
        </text>
      </g>

      {/* Board label */}
      <text x="260" y="260" textAnchor="middle" fill="#3d6d3d" fontSize="10" fontFamily="monospace" fontWeight="bold" letterSpacing="2">
        BASYS 3
      </text>
      <text x="260" y="272" textAnchor="middle" fill="#2d5d2d" fontSize="6.5" fontFamily="monospace">
        Digilent / Xilinx Artix-7 FPGA
      </text>

      {/* Reset button */}
      <g className={`transition-opacity duration-300 ${hl("buttons")}`}>
        <rect x="448" y="230" width="20" height="14" rx="2" fill="#8b0000" stroke="#aa2222" strokeWidth="0.8" />
        <text x="458" y="240" textAnchor="middle" fill="#ffaaaa" fontSize="5" fontFamily="monospace" fontWeight="bold">
          RST
        </text>
      </g>
    </svg>
  );
}

// ── Guide content sections ──────────────────────────────────────────

const GUIDE_SECTIONS = [
  {
    id: "overview",
    title: "Meet the Basys 3 Board",
    subtitle: "Your virtual FPGA development platform",
    highlight: null,
    icon: CircuitBoard,
    color: "from-emerald-500 to-teal-600",
    content: (
      <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
        <p>
          The <strong className="text-gray-800">Basys 3</strong> is one of the most popular FPGA development boards used in universities worldwide.
          It features a <strong className="text-gray-800">Xilinx Artix-7 (XC7A35T)</strong> FPGA with 33,280 logic cells — enough to build
          anything from simple logic gates to complete processors.
        </p>
        <p>
          VL-EASY gives you a <strong className="text-gray-800">pixel-perfect 3D digital twin</strong> of this board. Write Verilog code,
          simulate it, and watch LEDs light up, switches toggle, and 7-segment displays count — all in your browser.
        </p>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mt-3">
          <p className="text-emerald-800 text-xs font-medium">
            No physical board needed. Your code runs on a real simulation engine (Icarus Verilog + VPI bridge)
            with nanosecond-accurate timing — identical to a real board.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "leds",
    title: "16 LEDs",
    subtitle: "led[15:0] — Your primary output",
    highlight: "leds",
    icon: Lightbulb,
    color: "from-green-500 to-emerald-600",
    content: (
      <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
        <p>
          The board has <strong className="text-gray-800">16 green LEDs</strong> along the top edge, directly above the switches.
          Each LED maps to one bit of the <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono text-indigo-700">led[15:0]</code> output.
        </p>
        <div className="bg-gray-50 rounded-xl p-3 font-mono text-xs space-y-1">
          <p className="text-gray-500">// Turn on LED 0</p>
          <p className="text-gray-800">assign led[0] = 1&apos;b1;</p>
          <p className="text-gray-500 mt-2">// Connect switches to LEDs</p>
          <p className="text-gray-800">assign led = sw;</p>
        </div>
        <p className="text-xs text-gray-500">
          LED[0] is on the right, LED[15] is on the left — matching standard binary notation.
        </p>
      </div>
    ),
  },
  {
    id: "switches",
    title: "16 Slide Switches",
    subtitle: "sw[15:0] — User input",
    highlight: "switches",
    icon: ToggleLeft,
    color: "from-blue-500 to-indigo-600",
    content: (
      <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
        <p>
          <strong className="text-gray-800">16 slide switches</strong> along the bottom edge. Each switch is a single-bit input:
          <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono text-indigo-700">sw[15:0]</code>.
          Up = 1, Down = 0.
        </p>
        <p>
          In the 3D digital twin, <strong className="text-gray-800">click any switch to toggle it</strong>. Your Verilog code reads the
          switch state in real time during live simulation.
        </p>
        <div className="bg-gray-50 rounded-xl p-3 font-mono text-xs space-y-1">
          <p className="text-gray-500">// Read switch 0 to control LED 0</p>
          <p className="text-gray-800">assign led[0] = sw[0];</p>
          <p className="text-gray-500 mt-2">// 4-bit adder from switches</p>
          <p className="text-gray-800">assign led[4:0] = sw[3:0] + sw[7:4];</p>
        </div>
      </div>
    ),
  },
  {
    id: "buttons",
    title: "5 Push Buttons + Reset",
    subtitle: "btnU, btnC, btnD, btnL, btnR, btnReset",
    highlight: "buttons",
    icon: RectangleHorizontal,
    color: "from-violet-500 to-purple-600",
    content: (
      <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
        <p>
          Five momentary push buttons in a <strong className="text-gray-800">cross pattern</strong> (Up, Center, Down, Left, Right)
          plus a dedicated <strong className="text-red-600">Reset</strong> button. Each is active-high (pressed = 1).
        </p>
        <p>
          In the 3D twin, <strong className="text-gray-800">click a button</strong> to press it. It auto-releases after a brief pulse — just like the real board.
        </p>
        <div className="bg-gray-50 rounded-xl p-3 font-mono text-xs space-y-1">
          <p className="text-gray-500">// Use center button as enable</p>
          <p className="text-gray-800">always @(posedge clk)</p>
          <p className="text-gray-800 pl-4">if (btnC) counter &lt;= counter + 1;</p>
        </div>
        <div className="flex items-center gap-2 mt-2">
          <div className="flex flex-col items-center gap-1">
            <div className="w-7 h-5 bg-gray-200 rounded text-[8px] flex items-center justify-center font-bold text-gray-600">U</div>
            <div className="flex gap-1">
              <div className="w-7 h-5 bg-gray-200 rounded text-[8px] flex items-center justify-center font-bold text-gray-600">L</div>
              <div className="w-7 h-5 bg-gray-300 rounded text-[8px] flex items-center justify-center font-bold text-gray-700">C</div>
              <div className="w-7 h-5 bg-gray-200 rounded text-[8px] flex items-center justify-center font-bold text-gray-600">R</div>
            </div>
            <div className="w-7 h-5 bg-gray-200 rounded text-[8px] flex items-center justify-center font-bold text-gray-600">D</div>
          </div>
          <span className="text-xs text-gray-400 ml-2">Cross layout on the board</span>
        </div>
      </div>
    ),
  },
  {
    id: "seven_seg",
    title: "4-Digit 7-Segment Display",
    subtitle: "seg[6:0] + an[3:0] — Multiplexed output",
    highlight: "seven_seg",
    icon: Grid3X3,
    color: "from-amber-500 to-orange-600",
    content: (
      <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
        <p>
          Four 7-segment digits share a common <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono text-indigo-700">seg[6:0]</code> bus.
          The <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono text-indigo-700">an[3:0]</code> (anode) signal selects which digit
          is active. The display is <strong className="text-gray-800">time-multiplexed</strong> — your design rapidly cycles through
          each digit (typically at ~1 kHz) faster than the eye can see.
        </p>
        <div className="bg-gray-50 rounded-xl p-3 font-mono text-xs space-y-1">
          <p className="text-gray-500">// Segments: gfedcba (active low)</p>
          <p className="text-gray-500">// Display &quot;1&quot; → segments b,c on</p>
          <p className="text-gray-800">assign seg = 7&apos;b1111001;</p>
          <p className="text-gray-500 mt-1">// Activate digit 0 only (active low)</p>
          <p className="text-gray-800">assign an = 4&apos;b1110;</p>
        </div>
        <p className="text-xs text-gray-500">
          Both seg and an are <strong>active-low</strong> on the real Basys 3. VL-EASY&apos;s driver handles this automatically so your 3D twin shows the correct output.
        </p>
      </div>
    ),
  },
  {
    id: "clock",
    title: "100 MHz Clock",
    subtitle: "clk — The heartbeat of your design",
    highlight: "clock",
    icon: Clock,
    color: "from-rose-500 to-pink-600",
    content: (
      <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
        <p>
          The board has a <strong className="text-gray-800">100 MHz crystal oscillator</strong>, giving you a 10ns clock period.
          In simulation, VL-EASY runs a continuous clock — your design sees thousands of clock edges per tick,
          just like the real hardware.
        </p>
        <div className="bg-gray-50 rounded-xl p-3 font-mono text-xs space-y-1">
          <p className="text-gray-500">// Simple counter</p>
          <p className="text-gray-800">reg [25:0] counter;</p>
          <p className="text-gray-800">always @(posedge clk)</p>
          <p className="text-gray-800 pl-4">counter &lt;= counter + 1;</p>
          <p className="text-gray-500 mt-1">// LED blinks at ~1.5 Hz</p>
          <p className="text-gray-800">assign led[0] = counter[25];</p>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 mt-2">
          <p className="text-rose-800 text-xs font-medium">
            Tip: Use counter bits to divide the 100 MHz clock. Bit 25 toggles at ~1.5 Hz, bit 23 at ~6 Hz — perfect for visible LED effects.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "workflow",
    title: "Your Workflow",
    subtitle: "Write → Lint → Simulate → Interact",
    highlight: null,
    icon: Play,
    color: "from-indigo-500 to-blue-600",
    content: (
      <div className="space-y-4 text-sm text-gray-600 leading-relaxed">
        {[
          {
            step: "1",
            title: "Write Verilog",
            desc: "Use the built-in Monaco editor with syntax highlighting. Define your module with the standard Basys 3 port map.",
            color: "bg-indigo-500",
          },
          {
            step: "2",
            title: "Lint Check",
            desc: "Click 'Lint' in the Flow Navigator to catch syntax errors instantly. Fix any issues before simulating.",
            color: "bg-violet-500",
          },
          {
            step: "3",
            title: "Simulate",
            desc: "Run 'Simulate' to generate a VCD waveform. Watch signal transitions on the 3D board in playback mode.",
            color: "bg-purple-500",
          },
          {
            step: "4",
            title: "Program Board",
            desc: "Click 'Program Board' to launch a live interactive session. Toggle switches, press buttons, and see LEDs respond in real time.",
            color: "bg-pink-500",
          },
        ].map((item) => (
          <div key={item.step} className="flex gap-3">
            <div className={`w-7 h-7 ${item.color} rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
              {item.step}
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">{item.title}</p>
              <p className="text-xs text-gray-500">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    ),
  },
];

// ── Main component ──────────────────────────────────────────────────

export default function BoardGuide() {
  const [currentSection, setCurrentSection] = useState(0);
  const section = GUIDE_SECTIONS[currentSection];
  const SectionIcon = section.icon;

  const next = () => setCurrentSection((prev) => Math.min(prev + 1, GUIDE_SECTIONS.length - 1));
  const prev = () => setCurrentSection((prev) => Math.max(prev - 1, 0));
  const isFirst = currentSection === 0;
  const isLast = currentSection === GUIDE_SECTIONS.length - 1;

  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border border-gray-700/50 shadow-xl">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIvPjwvc3ZnPg==')] opacity-60" />
        <div className="relative px-8 py-8 flex flex-col lg:flex-row items-center gap-8">
          {/* Left — text */}
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1 mb-4">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-semibold text-emerald-400">New to FPGA?</span>
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold text-white mb-2">
              Basys 3 Board Guide
            </h2>
            <p className="text-sm text-gray-400 max-w-md">
              Learn every pin, peripheral, and signal on the Basys 3 FPGA board before you start designing.
              Interactive diagrams + code examples included.
            </p>
            <div className="flex items-center gap-3 mt-5 justify-center lg:justify-start">
              <Link href="/dashboard/college/workspace/setup">
                <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-lg shadow-emerald-500/20">
                  Create Your First Project
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>
          {/* Right — mini board preview */}
          <div className="w-full lg:w-[340px] flex-shrink-0 opacity-80">
            <Basys3Diagram activeHighlight={null} />
          </div>
        </div>
      </div>

      {/* Interactive guide card */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
        {/* Section nav dots */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-gray-400" />
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Board Reference</span>
          </div>
          <div className="flex items-center gap-1.5">
            {GUIDE_SECTIONS.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setCurrentSection(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === currentSection
                    ? "bg-indigo-500 w-5"
                    : "bg-gray-300 hover:bg-gray-400"
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-gray-400">
            {currentSection + 1} / {GUIDE_SECTIONS.length}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row">
          {/* Left — Interactive board diagram */}
          <div className="lg:w-[52%] p-6 bg-gray-50/30 border-b lg:border-b-0 lg:border-r border-gray-100 flex items-center justify-center">
            <div className="w-full max-w-[460px]">
              <Basys3Diagram activeHighlight={section.highlight} />
              {section.highlight && (
                <motion.p
                  key={section.highlight}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center text-xs text-gray-400 mt-3"
                >
                  Highlighted: <span className="font-semibold text-indigo-500">{section.title}</span>
                </motion.p>
              )}
            </div>
          </div>

          {/* Right — Content */}
          <div className="lg:w-[48%] p-6 flex flex-col">
            <AnimatePresence mode="wait">
              <motion.div
                key={section.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="flex-1"
              >
                {/* Section header */}
                <div className="flex items-start gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${section.color} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                    <SectionIcon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{section.title}</h3>
                    <p className="text-xs text-gray-500 font-mono">{section.subtitle}</p>
                  </div>
                </div>

                {/* Section body */}
                {section.content}
              </motion.div>
            </AnimatePresence>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
              <button
                onClick={prev}
                disabled={isFirst}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              {isLast ? (
                <Link href="/dashboard/college/workspace/setup">
                  <button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm">
                    Start Building
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              ) : (
                <button
                  onClick={next}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-indigo-600 hover:bg-indigo-50 transition-all"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
