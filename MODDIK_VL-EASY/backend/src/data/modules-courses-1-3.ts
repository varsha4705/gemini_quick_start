// Module content for Courses 1–3
// Basys 3 (Artix-7 XC7A35T): 16 switches, 16 LEDs, 5 buttons, 4-digit 7-seg, VGA, USB-UART

interface TheoryBlock {
  type: "text" | "code" | "note" | "warning" | "diagram";
  value: string;
}

interface PracticeData {
  title: string;
  description: string;
  skills: string[];
  starterCode: string;
  estimatedTime: string;
}

interface ModuleData {
  id: string;
  title: string;
  duration: string;
  xp: number;
  order: number;
  theory: TheoryBlock[];
  practice?: PracticeData;
}

// ─────────────────────────────────────────────
// COURSE 1: Digital Logic Fundamentals
// courseId: "digital-fundamentals"
// ─────────────────────────────────────────────

export const course1Modules: ModuleData[] = [
  // ── Module 1.1 ──────────────────────────────
  {
    id: "intro-digital",
    title: "Introduction to Digital Systems",
    duration: "60 min",
    xp: 75,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "Digital systems represent information using two discrete voltage levels: logic HIGH (1) and logic LOW (0). Nearly every modern electronic device — from a microwave to a GPU — is built on this binary foundation. The simplicity of two states makes circuits reliable, noise-tolerant, and easy to manufacture at scale.",
      },
      {
        type: "text",
        value:
          "An FPGA (Field-Programmable Gate Array) is a chip whose internal logic can be reconfigured after manufacturing. Instead of fixed hardware, an FPGA contains thousands of lookup tables (LUTs) and flip-flops that you wire together using a hardware description language (HDL). The Basys 3 board you will use houses a Xilinx Artix-7 FPGA with 33,280 logic cells.",
      },
      {
        type: "note",
        value:
          "Key Basys 3 I/O you will use throughout this course: 16 slide switches (SW0–SW15), 16 LEDs (LD0–LD15), 5 push-buttons (BTNC/U/D/L/R), a 4-digit 7-segment display, VGA output, and a USB-UART bridge.",
      },
      {
        type: "text",
        value:
          "The design flow for an FPGA project is: write RTL in Verilog → synthesize (convert to gates) → implement (place and route on the FPGA fabric) → generate a bitstream → program the board. Vivado handles all these steps and is the toolchain used in this platform.",
      },
      {
        type: "note",
        value:
          "Analogue vs Digital: analogue signals are continuous (any voltage); digital signals are quantised to two levels. Noise margins in CMOS logic ensure a signal slightly below VDD still reads as '1', giving digital systems strong noise immunity.",
      },
    ],
    // No practice for purely introductory module
  },

  // ── Module 1.2 ──────────────────────────────
  {
    id: "logic-gates",
    title: "Logic Gates & Truth Tables",
    duration: "75 min",
    xp: 100,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "The seven fundamental logic gates are AND, OR, NOT, NAND, NOR, XOR, and XNOR. Each gate accepts one or more binary inputs and produces a single binary output defined by its truth table. NAND and NOR are 'universal' gates — any other gate or circuit can be built from them alone.",
      },
      {
        type: "code",
        value:
          "// Basic gate examples in Verilog\nwire a, b;\nwire y_and  = a & b;   // AND\nwire y_or   = a | b;   // OR\nwire y_not  = ~a;      // NOT\nwire y_nand = ~(a & b);// NAND\nwire y_xor  = a ^ b;   // XOR",
      },
      {
        type: "text",
        value:
          "A truth table enumerates all possible input combinations and the corresponding output. For N inputs there are 2^N rows. Truth tables are the ground truth when verifying whether your Verilog implementation matches the intended logic.",
      },
      {
        type: "note",
        value:
          "XOR is especially useful: it outputs 1 only when inputs differ. It appears in adders, parity generators, and error-detection circuits throughout digital design.",
      },
      {
        type: "warning",
        value:
          "In Verilog, '&' is bitwise AND and '&&' is logical AND. For single-bit wires they are equivalent, but for bus signals they behave differently. Always use the correct operator.",
      },
    ],
    practice: {
      title: "Gate Explorer on Basys 3",
      description:
        "Implement all seven basic gates. Use SW1 and SW0 as inputs A and B. Display AND on LD0, OR on LD1, NOT(A) on LD2, NAND on LD3, NOR on LD4, XOR on LD5, XNOR on LD6. Verify each output against the truth table.",
      skills: ["Verilog continuous assignment", "Truth table verification", "Basys 3 I/O mapping"],
      starterCode: `module gate_explorer(
  input  [15:0] sw,   // SW0=A, SW1=B
  output [15:0] led
);

  wire a = sw[0];
  wire b = sw[1];

  // TODO: implement all seven gates below
  assign led[0] = 1'b0; // AND  — replace with correct expression
  assign led[1] = 1'b0; // OR
  assign led[2] = 1'b0; // NOT(A)
  assign led[3] = 1'b0; // NAND
  assign led[4] = 1'b0; // NOR
  assign led[5] = 1'b0; // XOR
  assign led[6] = 1'b0; // XNOR
  assign led[15:7] = 9'b0; // unused LEDs off

endmodule`,
      estimatedTime: "20 min",
    },
  },

  // ── Module 1.3 ──────────────────────────────
  {
    id: "boolean-algebra",
    title: "Boolean Algebra & Simplification",
    duration: "80 min",
    xp: 110,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "Boolean algebra provides the mathematical rules to manipulate logic expressions. Key laws include: Commutative (A·B = B·A), Associative, Distributive, Identity (A·1 = A, A+0 = A), Complement (A·A' = 0, A+A' = 1), and De Morgan's theorems. Mastering these lets you simplify circuits before implementation.",
      },
      {
        type: "text",
        value:
          "A Karnaugh Map (K-map) is a graphical method for minimising Boolean expressions. Group adjacent 1-cells in powers of two (1, 2, 4, 8…). Larger groups yield simpler expressions. K-maps handle up to 4–5 variables easily; beyond that, Quine–McCluskey or EDA tools are preferred.",
      },
      {
        type: "code",
        value:
          "// Before simplification: F = A'B'C + A'BC + AB'C + ABC\n// After K-map: F = C  (all minterms share C=1)\nassign F = C;",
      },
      {
        type: "note",
        value:
          "De Morgan's Theorem: ~(A & B) == (~A | ~B) and ~(A | B) == (~A & ~B). This is how NAND gates can implement OR logic and vice versa — very useful when only one gate type is available.",
      },
      {
        type: "text",
        value:
          "Sum-of-Products (SOP) and Product-of-Sums (POS) are the two standard canonical forms. SOP is a series of AND terms OR-ed together; POS is OR terms AND-ed together. Synthesisers handle both, but SOP is more common in practice.",
      },
    ],
    practice: {
      title: "Boolean Simplification Checker",
      description:
        "Implement both the unsimplified (4-gate) and simplified (1-gate) versions of F = A'B + AB + B (which simplifies to F = B). Use SW2=A, SW1=B. Show unsimplified result on LD1 and simplified result on LD0. Both LEDs should always match — verify this across all switch combinations.",
      skills: ["Boolean simplification", "SOP implementation", "Logic equivalence testing"],
      starterCode: `module bool_simplify(
  input  [15:0] sw,
  output [15:0] led
);

  wire a = sw[2];
  wire b = sw[1];

  // TODO: implement unsimplified form using gates
  // F_unsimplified = A'B + AB + B
  wire f_unsim = 1'b0; // replace with full expression

  // TODO: implement simplified form
  // F_simplified  = ?
  wire f_sim = 1'b0;   // replace with simplified expression

  assign led[0]  = f_sim;
  assign led[1]  = f_unsim;
  assign led[15:2] = 14'b0;

endmodule`,
      estimatedTime: "25 min",
    },
  },

  // ── Module 1.4 ──────────────────────────────
  {
    id: "number-representations",
    title: "Number Representations",
    duration: "70 min",
    xp: 100,
    order: 4,
    theory: [
      {
        type: "text",
        value:
          "Digital systems use several number bases. Binary (base-2) is native to hardware. Hexadecimal (base-16) is a compact shorthand — each hex digit represents exactly 4 bits. Octal (base-8) is less common today but still appears in legacy systems and Unix permissions.",
      },
      {
        type: "code",
        value:
          "// Verilog number literals\nwire [7:0] dec_val = 8'd42;    // decimal 42\nwire [7:0] hex_val = 8'hAB;    // hex AB = 171\nwire [7:0] bin_val = 8'b1010_1011; // binary",
      },
      {
        type: "text",
        value:
          "Negative numbers in hardware use Two's Complement. To negate: invert all bits, then add 1. An 8-bit signed range is -128 to +127. Two's complement lets the same addition circuit handle both signed and unsigned numbers — no extra hardware needed.",
      },
      {
        type: "note",
        value:
          "Sign extension: when widening a signed value (e.g., 8-bit to 16-bit), copy the MSB into all new upper bits. Verilog's $signed() cast handles this automatically when mixing signed/unsigned arithmetic.",
      },
      {
        type: "text",
        value:
          "BCD (Binary-Coded Decimal) encodes each decimal digit in 4 bits (0–9). It is used in 7-segment display drivers and calculators where human-readable output is critical. BCD wastes some bit patterns (1010–1111 are unused) but simplifies decimal I/O.",
      },
    ],
    practice: {
      title: "Binary-to-Hex Display",
      description:
        "Read an 8-bit value from SW7–SW0. Display its upper nibble as a hex digit on the leftmost 7-segment digit and its lower nibble on the next digit. Also light up LEDs LD7–LD0 to mirror the switch state. This requires a 4-bit to 7-segment decoder.",
      skills: ["Number base conversion", "7-segment encoding", "Nibble extraction"],
      starterCode: `module bin_to_hex_display(
  input  [15:0] sw,
  output [15:0] led,
  output [6:0]  seg,    // segment cathodes (active-low on Basys 3)
  output [3:0]  an      // digit anodes (active-low)
);

  wire [7:0] value = sw[7:0];
  assign led[7:0]  = value;
  assign led[15:8] = 8'b0;

  // Drive only the two rightmost digits
  assign an = 4'b1100; // enable digits 1 and 0

  // TODO: decode lower nibble to 7-segment
  // Hint: use a case statement on value[3:0]
  reg [6:0] seg_out;
  always @(*) begin
    case (value[3:0])
      4'h0: seg_out = 7'b100_0000;
      4'h1: seg_out = 7'b111_1001;
      // TODO: add cases 2–F
      default: seg_out = 7'b111_1111;
    endcase
  end

  assign seg = seg_out;

endmodule`,
      estimatedTime: "30 min",
    },
  },

  // ── Module 1.5 ──────────────────────────────
  {
    id: "intro-verilog",
    title: "Introduction to Verilog HDL",
    duration: "75 min",
    xp: 115,
    order: 5,
    theory: [
      {
        type: "text",
        value:
          "Verilog is a Hardware Description Language — you describe the structure or behaviour of hardware, not a sequence of instructions. A Verilog design consists of modules. Each module has ports (inputs/outputs), internal signals (wire/reg), and logic that runs concurrently, not sequentially.",
      },
      {
        type: "code",
        value:
          "module my_module(\n  input  wire a,\n  input  wire b,\n  output wire y\n);\n  assign y = a & b; // continuous assignment\nendmodule",
      },
      {
        type: "text",
        value:
          "Verilog has two main modelling styles. Structural: instantiate gates or sub-modules and wire them together. Behavioural: use always blocks to describe what the circuit does. Synthesisable RTL (Register-Transfer Level) is a subset of behavioural Verilog that maps directly to real hardware.",
      },
      {
        type: "code",
        value:
          "// Behavioural always block\nreg y;\nalways @(*) begin   // combinational — re-evaluate on any input change\n  if (a)\n    y = b;\n  else\n    y = 1'b0;\nend",
      },
      {
        type: "warning",
        value:
          "In a combinational always block, every output register must be assigned in every possible branch. If a branch is missing, Verilog infers a latch — unintentional latches cause timing and functional bugs. Always provide a default assignment.",
      },
    ],
    practice: {
      title: "My First Verilog Module",
      description:
        "Write a module that reads SW3–SW0 as a 4-bit input and computes: (1) the bitwise NOT on LD3–LD0, (2) whether all four switches are ON — show this on LD4, and (3) whether any switch is ON — show this on LD5. Use both assign and an always block.",
      skills: ["Module ports", "Continuous assignment", "Combinational always block", "Reduction operators"],
      starterCode: `module first_verilog(
  input  [15:0] sw,
  output [15:0] led
);

  wire [3:0] nibble = sw[3:0];

  // TODO 1: bitwise NOT on LD3-LD0
  assign led[3:0] = 4'b0; // replace

  // TODO 2: all-ON detector → LD4
  assign led[4] = 1'b0;   // hint: reduction AND (&nibble)

  // TODO 3: any-ON detector → LD5
  assign led[5] = 1'b0;   // hint: reduction OR  (|nibble)

  assign led[15:6] = 10'b0;

endmodule`,
      estimatedTime: "25 min",
    },
  },
];

// ─────────────────────────────────────────────
// COURSE 2: Combinational Circuit Design
// courseId: "combinational-circuits"
// ─────────────────────────────────────────────

export const course2Modules: ModuleData[] = [
  // ── Module 2.1 ──────────────────────────────
  {
    id: "mux-demux",
    title: "Multiplexers and Demultiplexers",
    duration: "70 min",
    xp: 140,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "A multiplexer (MUX) selects one of N data inputs and forwards it to a single output, controlled by log2(N) select lines. A 2:1 MUX needs 1 select bit; a 4:1 MUX needs 2; an 8:1 MUX needs 3. MUXes are fundamental building blocks — they implement any Boolean function and form the core of FPGA lookup tables (LUTs).",
      },
      {
        type: "code",
        value:
          "// 4:1 MUX in Verilog\nmodule mux4(\n  input  [3:0] d,   // data inputs\n  input  [1:0] sel, // select\n  output reg   y\n);\n  always @(*)\n    case (sel)\n      2'b00: y = d[0];\n      2'b01: y = d[1];\n      2'b10: y = d[2];\n      2'b11: y = d[3];\n    endcase\nendmodule",
      },
      {
        type: "text",
        value:
          "A demultiplexer (DEMUX) does the reverse — it routes a single input to one of N outputs based on select lines. DEMUXes are used in address decoding, data routing, and display scanning (e.g., the Basys 3 7-segment controller scans through digits using a DEMUX-like circuit).",
      },
      {
        type: "note",
        value:
          "A MUX tree lets you build larger MUXes from smaller ones. Two 4:1 MUXes plus one 2:1 MUX give you an 8:1 MUX. Synthesisers automatically infer efficient MUX trees from case statements.",
      },
      {
        type: "text",
        value:
          "MUXes implement any Boolean function: connect the truth table output column to the data inputs and the input variables to the select lines. A 2^N:1 MUX can implement any N-variable function without simplification.",
      },
    ],
    practice: {
      title: "8:1 MUX and 1:4 DEMUX on Basys 3",
      description:
        "Build an 8:1 MUX: SW7–SW0 are data inputs, SW10–SW8 are select lines, LD0 shows the selected input. Also build a 1:4 DEMUX: SW11 is the data input, SW13–SW12 are select lines, LD5–LD4 show the routed output on the selected channel.",
      skills: ["MUX design", "DEMUX design", "Case statements", "Bus slicing"],
      starterCode: `module mux_demux_top(
  input  [15:0] sw,
  output [15:0] led
);

  // ── 8:1 MUX ──────────────────────────────
  wire [7:0] mux_data = sw[7:0];
  wire [2:0] mux_sel  = sw[10:8];
  reg        mux_out;

  always @(*) begin
    case (mux_sel)
      // TODO: route mux_data[sel] to mux_out
      default: mux_out = 1'b0;
    endcase
  end

  assign led[0] = mux_out;

  // ── 1:4 DEMUX ────────────────────────────
  wire       dmx_in  = sw[11];
  wire [1:0] dmx_sel = sw[13:12];
  reg  [3:0] dmx_out;

  always @(*) begin
    dmx_out = 4'b0; // default all off
    // TODO: set dmx_out[dmx_sel] = dmx_in
  end

  assign led[5:4]  = dmx_out[1:0]; // show lower 2 channels
  assign led[15:6] = 10'b0;
  assign led[3:1]  = 3'b0;

endmodule`,
      estimatedTime: "30 min",
    },
  },

  // ── Module 2.2 ──────────────────────────────
  {
    id: "encoders-decoders",
    title: "Encoders, Decoders, and Priority Logic",
    duration: "75 min",
    xp: 150,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "A decoder takes a binary code of N bits and activates exactly one of 2^N output lines. A 2:4 decoder has 2 select inputs and 4 outputs; only the output matching the binary input goes high. Decoders are used for memory address decoding and 7-segment display control.",
      },
      {
        type: "code",
        value:
          "// 2:4 decoder\nmodule dec2to4(\n  input  [1:0] sel,\n  output reg [3:0] y\n);\n  always @(*) begin\n    y = 4'b0;\n    y[sel] = 1'b1;\n  end\nendmodule",
      },
      {
        type: "text",
        value:
          "An encoder converts one of N active inputs into a binary code. A priority encoder handles the case where multiple inputs are active simultaneously — it outputs the code for the highest-priority (usually highest-indexed) active input and sets a 'valid' flag when any input is active.",
      },
      {
        type: "code",
        value:
          "// 4:2 priority encoder\nmodule pri_enc(\n  input  [3:0] req,\n  output reg [1:0] code,\n  output reg       valid\n);\n  always @(*) begin\n    valid = |req;\n    casez (req)\n      4'b1???: code = 2'd3;\n      4'b01??: code = 2'd2;\n      4'b001?: code = 2'd1;\n      default: code = 2'd0;\n    endcase\n  end\nendmodule",
      },
      {
        type: "note",
        value:
          "The casez statement treats '?' as a don't-care bit, making priority encoding concise. Alternatively, use nested if–else if chains — the synthesiser produces the same priority hardware either way.",
      },
    ],
    practice: {
      title: "7-Segment Decoder and Priority Encoder",
      description:
        "Part A: Build a BCD-to-7-segment decoder. SW3–SW0 drive a 4-bit BCD digit (0–9); display it on the rightmost digit of the Basys 3 7-segment display. Part B: Build a 4-to-2 priority encoder using SW3–SW0 as requests; show the 2-bit code on LD1–LD0 and a valid flag on LD2.",
      skills: ["Decoder design", "7-segment encoding", "Priority encoder", "casez"],
      starterCode: `module enc_dec_top(
  input  [15:0] sw,
  output [15:0] led,
  output [6:0]  seg,
  output [3:0]  an
);

  // ── BCD → 7-Segment decoder ───────────────
  // seg bits: {G,F,E,D,C,B,A} active-LOW
  reg [6:0] seg_r;
  always @(*) begin
    case (sw[3:0])
      4'd0: seg_r = 7'b100_0000;
      4'd1: seg_r = 7'b111_1001;
      4'd2: seg_r = 7'b010_0100;
      4'd3: seg_r = 7'b011_0000;
      4'd4: seg_r = 7'b001_1001;
      // TODO: add digits 5–9
      default: seg_r = 7'b111_1111; // blank
    endcase
  end
  assign seg = seg_r;
  assign an  = 4'b1110; // enable digit 0 only

  // ── 4:2 Priority Encoder ─────────────────
  wire [3:0] req = sw[7:4];
  reg  [1:0] code;
  reg        valid;

  always @(*) begin
    valid = |req;
    casez (req)
      // TODO: fill in priority cases
      default: code = 2'd0;
    endcase
  end

  assign led[1:0]  = code;
  assign led[2]    = valid;
  assign led[15:3] = 13'b0;

endmodule`,
      estimatedTime: "35 min",
    },
  },

  // ── Module 2.3 ──────────────────────────────
  {
    id: "adders-alu",
    title: "Adders, Subtractors, and ALUs",
    duration: "80 min",
    xp: 160,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "A half adder adds two 1-bit inputs and produces a Sum and a Carry-out. A full adder also accepts a Carry-in, allowing adders to be chained into a Ripple-Carry Adder (RCA). An N-bit RCA chains N full adders; the carry ripples from LSB to MSB, so delay grows linearly with width.",
      },
      {
        type: "code",
        value:
          "// 4-bit ripple carry adder\nmodule rca4(\n  input  [3:0] a, b,\n  input        cin,\n  output [3:0] sum,\n  output       cout\n);\n  assign {cout, sum} = a + b + cin;\nendmodule",
      },
      {
        type: "text",
        value:
          "Subtraction uses Two's Complement: A - B = A + (~B) + 1. By passing a 'subtract' control bit as Carry-in and inverting B with XOR gates, a single adder circuit handles both addition and subtraction. This is the foundation of every ALU.",
      },
      {
        type: "text",
        value:
          "An ALU (Arithmetic Logic Unit) performs multiple operations selected by a control code — typically addition, subtraction, AND, OR, XOR, and shifts. In Verilog, a case statement on the opcode selects the operation. Real CPUs contain multi-stage pipelined ALUs, but the combinational core is the same principle.",
      },
      {
        type: "warning",
        value:
          "Watch for overflow: adding two positive 4-bit numbers can exceed 4 bits. Always size your output wide enough (e.g., 5 bits for a 4-bit adder) or detect overflow explicitly with the carry-out flag.",
      },
    ],
    practice: {
      title: "4-bit ALU on Basys 3",
      description:
        "Build a 4-bit ALU. SW3–SW0 = operand A, SW7–SW4 = operand B, SW9–SW8 = opcode (00=ADD, 01=SUB, 10=AND, 11=OR). Show the 4-bit result on LD3–LD0 and a carry/borrow flag on LD4. Display the result in hex on the 7-segment display's rightmost digit.",
      skills: ["Full adder", "Two's complement subtraction", "ALU opcode selection", "Overflow/carry detection"],
      starterCode: `module alu4(
  input  [15:0] sw,
  output [15:0] led,
  output [6:0]  seg,
  output [3:0]  an
);

  wire [3:0] a   = sw[3:0];
  wire [3:0] b   = sw[7:4];
  wire [1:0] op  = sw[9:8];

  reg [4:0] result; // 5 bits to capture carry/borrow

  always @(*) begin
    case (op)
      2'b00: result = {1'b0, a} + {1'b0, b};       // ADD
      2'b01: result = {1'b0, a} - {1'b0, b};       // SUB
      2'b10: result = {1'b0, a  & b};              // AND
      2'b11: result = {1'b0, a  | b};              // OR
      // TODO: add XOR and shift operations for bonus marks
      default: result = 5'b0;
    endcase
  end

  assign led[3:0]  = result[3:0];
  assign led[4]    = result[4]; // carry/borrow
  assign led[15:5] = 11'b0;

  // TODO: connect result[3:0] to 7-segment display
  assign seg = 7'b111_1111;
  assign an  = 4'b1111;

endmodule`,
      estimatedTime: "40 min",
    },
  },

  // ── Module 2.4 ──────────────────────────────
  {
    id: "comparators",
    title: "Comparators and Magnitude Detection",
    duration: "75 min",
    xp: 150,
    order: 4,
    theory: [
      {
        type: "text",
        value:
          "A digital comparator checks the relationship between two binary numbers and outputs flags: Equal (A==B), Greater-Than (A>B), and Less-Than (A<B). A 1-bit equality comparator is just XNOR. Multi-bit comparators chain 1-bit stages from MSB to LSB, since the most significant differing bit determines the result.",
      },
      {
        type: "code",
        value:
          "// 4-bit magnitude comparator\nmodule cmp4(\n  input  [3:0] a, b,\n  output       eq, gt, lt\n);\n  assign eq = (a == b);\n  assign gt = (a >  b);\n  assign lt = (a <  b);\nendmodule",
      },
      {
        type: "text",
        value:
          "Comparators are used in branch logic (CPUs), sorting networks, and range detectors. A range detector checks whether an input falls within [MIN, MAX] by combining two comparators with an AND gate. This appears in sensor threshold detection and ADC window comparators.",
      },
      {
        type: "note",
        value:
          "Verilog's relational operators (==, !=, <, >, <=, >=) synthesise directly to comparator hardware. For unsigned comparisons use standard types; for signed comparisons declare signals as 'signed' or use $signed() casts.",
      },
      {
        type: "text",
        value:
          "Zero detection is the simplest comparator — just NOR all bits together. MSB detection (checking the sign bit) is even simpler. These cheap checks are critical in condition-code flags of processor ALUs.",
      },
    ],
    practice: {
      title: "Magnitude Comparator with Range Detector",
      description:
        "Read two 4-bit numbers: A from SW3–SW0, B from SW7–SW4. Show EQ on LD0, GT on LD1, LT on LD2. Also implement a range detector: light LD3 if A is in the range [3, 12] inclusive. Display A on the rightmost 7-segment digit and B on the next digit.",
      skills: ["Magnitude comparison", "Range detection", "Relational operators", "Multi-digit 7-seg display"],
      starterCode: `module comparator_top(
  input  [15:0] sw,
  output [15:0] led,
  output [6:0]  seg,
  output [3:0]  an
);

  wire [3:0] a = sw[3:0];
  wire [3:0] b = sw[7:4];

  // ── Comparator outputs ───────────────────
  assign led[0] = (a == b); // EQ
  assign led[1] = 1'b0;     // TODO: GT
  assign led[2] = 1'b0;     // TODO: LT

  // ── Range detector: 3 <= A <= 12 ────────
  assign led[3] = 1'b0;     // TODO: in-range flag

  assign led[15:4] = 12'b0;

  // TODO: drive 7-segment to show A (digit1) and B (digit0)
  assign seg = 7'b111_1111;
  assign an  = 4'b1111;

endmodule`,
      estimatedTime: "30 min",
    },
  },
];

// ─────────────────────────────────────────────
// COURSE 3: Sequential & Advanced Design
// courseId: "sequential-circuits"
// ─────────────────────────────────────────────

export const course3Modules: ModuleData[] = [
  // ── Module 3.1 ──────────────────────────────
  {
    id: "latches-flipflops",
    title: "Latches and Flip-Flops",
    duration: "100 min",
    xp: 200,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "A latch is a bistable memory element — it holds one bit of state. The SR latch (Set-Reset) is the simplest: S=1 sets the output Q to 1, R=1 resets it to 0, and both 0 gives 'hold'. The forbidden state S=R=1 causes an undefined output. Latches are level-sensitive: they can change state while the enable/clock signal is active.",
      },
      {
        type: "text",
        value:
          "A flip-flop is edge-triggered: it samples its input only at a clock edge (rising or falling), not throughout the clock cycle. The D flip-flop (DFF) is the most common — it captures the value of D at the clock edge and holds it until the next edge. This predictable timing is the foundation of synchronous digital design.",
      },
      {
        type: "code",
        value:
          "// D flip-flop with synchronous reset\nmodule dff(\n  input  clk, rst, d,\n  output reg q\n);\n  always @(posedge clk) begin\n    if (rst) q <= 1'b0;\n    else     q <= d;\n  end\nendmodule",
      },
      {
        type: "warning",
        value:
          "Always use non-blocking assignments (<=) inside clocked always blocks and blocking assignments (=) inside combinational always blocks. Mixing them leads to simulation/synthesis mismatches that are extremely difficult to debug.",
      },
      {
        type: "note",
        value:
          "JK and T flip-flops are derived from the DFF. A T flip-flop toggles when T=1, making it ideal for counters. On FPGAs, the primitive storage element is always a DFF; JK/T behaviour is implemented by adding combinational logic on D.",
      },
    ],
    practice: {
      title: "Toggle Flip-Flop and Debounced Button",
      description:
        "Implement a T flip-flop: each press of BTNC toggles LD0. Because mechanical buttons bounce, you must first debounce BTNC using a simple synchroniser + counter approach. Also implement a D flip-flop whose D input is SW0; show Q on LD1 — Q should only update on each rising edge of BTNC (after debounce).",
      skills: ["DFF instantiation", "Button debouncing", "T flip-flop", "Edge detection", "Synchronous reset"],
      starterCode: `module ff_demo(
  input        clk,   // 100 MHz on Basys 3
  input        btnc,  // centre button
  input  [15:0] sw,
  output [15:0] led
);

  // ── Debouncer ────────────────────────────
  // Synchronise button to clock domain
  reg btn_s1, btn_s2;
  always @(posedge clk) begin
    btn_s1 <= btnc;
    btn_s2 <= btn_s1;
  end

  // 20-bit counter: button must be stable for ~10ms at 100MHz
  reg [19:0] db_cnt;
  reg        btn_stable;
  always @(posedge clk) begin
    if (btn_s2 == btn_stable)
      db_cnt <= 20'b0;
    else begin
      db_cnt <= db_cnt + 1;
      if (db_cnt == 20'hFFFFF)
        btn_stable <= btn_s2;
    end
  end

  // ── Edge detector ────────────────────────
  reg btn_prev;
  wire btn_pulse; // single-cycle pulse on rising edge
  always @(posedge clk) btn_prev <= btn_stable;
  assign btn_pulse = btn_stable & ~btn_prev;

  // ── T Flip-Flop (LD0) ───────────────────
  reg t_ff;
  always @(posedge clk) begin
    if (btn_pulse)
      t_ff <= ~t_ff; // TODO: implement toggle
  end
  assign led[0] = t_ff;

  // ── D Flip-Flop (LD1) ───────────────────
  reg d_ff;
  always @(posedge clk) begin
    if (btn_pulse)
      d_ff <= sw[0]; // TODO: capture SW0 on button press
  end
  assign led[1] = d_ff;

  assign led[15:2] = 14'b0;

endmodule`,
      estimatedTime: "45 min",
    },
  },

  // ── Module 3.2 ──────────────────────────────
  {
    id: "registers",
    title: "Registers and Shift Registers",
    duration: "100 min",
    xp: 200,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "A register is an array of D flip-flops sharing a common clock and reset. An N-bit register stores N bits of state. Registers with synchronous load (enable) capture new data only when the load signal is asserted. They are the fundamental storage units in datapaths, pipelines, and state machines.",
      },
      {
        type: "code",
        value:
          "// 8-bit register with enable\nmodule reg8(\n  input        clk, rst, en,\n  input  [7:0] d,\n  output reg [7:0] q\n);\n  always @(posedge clk) begin\n    if (rst)    q <= 8'b0;\n    else if(en) q <= d;\n  end\nendmodule",
      },
      {
        type: "text",
        value:
          "A shift register moves data one bit position per clock cycle. SIPO (Serial-In Parallel-Out) converts a serial bit stream to parallel; PISO (Parallel-In Serial-Out) does the reverse. Shift registers are used in UART/SPI communication, CRC computation, and LED pattern animations.",
      },
      {
        type: "code",
        value:
          "// 8-bit SIPO shift register\nalways @(posedge clk) begin\n  if (rst) q <= 8'b0;\n  else     q <= {q[6:0], serial_in}; // shift left\nend",
      },
      {
        type: "note",
        value:
          "A universal shift register supports: hold, shift-left, shift-right, and parallel load — all controlled by a 2-bit mode input. This is the foundation of barrel shifters used in ALUs to implement shifts and rotations.",
      },
    ],
    practice: {
      title: "LED Shift Register Pattern Display",
      description:
        "Implement an 8-bit shift register driving LD7–LD0. Each press of BTNL shifts the pattern left; BTNR shifts right. BTNC loads the pattern from SW7–SW0. Use BTNU to reset all LEDs to 0. Start with the pattern 8'b0000_0001. This exercises parallel load, directional shift, and reset.",
      skills: ["Shift register", "Parallel load", "Directional shift", "Multi-button control"],
      starterCode: `module shift_reg_demo(
  input        clk,
  input        btnl, btnr, btnc, btnu,
  input  [15:0] sw,
  output [15:0] led
);

  // Debounce + edge-detect each button (reuse pattern from Module 3.1)
  // For brevity, assume single-cycle pulses are available:
  wire pulse_l, pulse_r, pulse_c, pulse_u;
  // TODO: instantiate debounce/edge-detect for each button

  // ── 8-bit shift register ─────────────────
  reg [7:0] sr;

  always @(posedge clk) begin
    if (pulse_u)
      sr <= 8'b0;            // reset
    else if (pulse_c)
      sr <= sw[7:0];         // parallel load
    else if (pulse_l)
      sr <= {sr[6:0], 1'b0}; // shift left
    else if (pulse_r)
      sr <= {1'b0, sr[7:1]}; // shift right
    // TODO: add rotate-left and rotate-right modes using SW8-SW9
  end

  assign led[7:0]  = sr;
  assign led[15:8] = 8'b0;

endmodule`,
      estimatedTime: "40 min",
    },
  },

  // ── Module 3.3 ──────────────────────────────
  {
    id: "counters",
    title: "Counters: Synchronous and Asynchronous",
    duration: "110 min",
    xp: 250,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "An asynchronous (ripple) counter chains T flip-flops where each stage's output clocks the next. It is simple but suffers from cumulative propagation delay — higher bits settle later, causing glitches on decoded outputs. Asynchronous counters are rarely used in modern synchronous designs.",
      },
      {
        type: "text",
        value:
          "A synchronous counter uses a single shared clock for all flip-flops. Logic computes the next state combinationally, so all bits update simultaneously. Synchronous counters are faster, glitch-free, and easier to analyse for timing. They can count up, down, or in any sequence defined by the next-state logic.",
      },
      {
        type: "code",
        value:
          "// 4-bit synchronous up-counter with enable and load\nmodule cnt4(\n  input        clk, rst, en,\n  input        load,\n  input  [3:0] d,\n  output reg [3:0] q\n);\n  always @(posedge clk) begin\n    if      (rst)  q <= 4'b0;\n    else if (load) q <= d;\n    else if (en)   q <= q + 1;\n  end\nendmodule",
      },
      {
        type: "note",
        value:
          "Modulo-N counters: to count 0 to N-1, reset when q == N-1. For example, a modulo-10 BCD counter resets at 10. These are used in clock dividers — dividing a 100 MHz clock down to 1 Hz requires a modulo-100,000,000 counter.",
      },
      {
        type: "text",
        value:
          "Gray code counters change only one bit per step, eliminating glitch-induced errors when the count value is decoded asynchronously (e.g., in FIFO pointers crossing clock domains). The conversion from binary to Gray code is: G = B XOR (B >> 1).",
      },
    ],
    practice: {
      title: "Seconds Timer on 7-Segment Display",
      description:
        "Build a 0–99 seconds up-counter displayed on the two rightmost 7-segment digits. Use the 100 MHz board clock and a clock divider to generate a 1 Hz tick. BTNC resets the counter. SW0 pauses/resumes counting. The display must scan between the two digits at ~1 kHz to avoid flicker.",
      skills: ["Clock divider", "BCD counter", "7-segment scanning", "Synchronous reset/enable"],
      starterCode: `module seconds_timer(
  input        clk,    // 100 MHz
  input        btnc,   // reset
  input  [15:0] sw,
  output [6:0]  seg,
  output [3:0]  an
);

  // ── 1 Hz clock divider ───────────────────
  reg [26:0] div_cnt;
  reg        tick_1hz;
  always @(posedge clk) begin
    if (div_cnt == 27'd99_999_999) begin
      div_cnt  <= 27'b0;
      tick_1hz <= 1'b1;
    end else begin
      div_cnt  <= div_cnt + 1;
      tick_1hz <= 1'b0;
    end
  end

  // ── BCD counter (0-99) ───────────────────
  reg [3:0] ones, tens;
  always @(posedge clk) begin
    if (btnc) begin
      ones <= 4'd0; tens <= 4'd0;
    end else if (tick_1hz && !sw[0]) begin
      if (ones == 4'd9) begin
        ones <= 4'd0;
        tens <= (tens == 4'd9) ? 4'd0 : tens + 1;
      end else
        ones <= ones + 1;
    end
  end

  // ── 7-segment scanner (~1 kHz) ───────────
  reg [16:0] scan_cnt;
  reg        digit_sel; // 0=ones, 1=tens
  always @(posedge clk) begin
    scan_cnt <= scan_cnt + 1;
    if (scan_cnt == 17'd99_999) begin
      scan_cnt  <= 17'b0;
      digit_sel <= ~digit_sel;
    end
  end

  wire [3:0] cur_digit = digit_sel ? tens : ones;
  assign an = digit_sel ? 4'b1101 : 4'b1110;

  // TODO: BCD to 7-segment decoder for cur_digit → seg
  assign seg = 7'b111_1111;

endmodule`,
      estimatedTime: "50 min",
    },
  },

  // ── Module 3.4 ──────────────────────────────
  {
    id: "sequential-timing",
    title: "Sequential Circuit Timing Analysis",
    duration: "110 min",
    xp: 250,
    order: 4,
    theory: [
      {
        type: "text",
        value:
          "Timing analysis determines the maximum clock frequency a synchronous circuit can run at. The critical path is the longest combinational path between any two registers. Setup time (Tsu) is how long data must be stable before the clock edge; hold time (Th) is how long it must remain stable after. Violating either constraint causes metastability — the flip-flop output is unpredictable.",
      },
      {
        type: "text",
        value:
          "The maximum clock frequency is: Fmax = 1 / (Tcq + Tlogic + Tsu), where Tcq is the clock-to-output delay of the source register and Tlogic is the combinational path delay. Vivado's Static Timing Analysis (STA) reports slack = (Tperiod - Tpath). Positive slack means timing is met; negative slack means the design will malfunction at the target frequency.",
      },
      {
        type: "note",
        value:
          "Common timing fixes: (1) Pipeline — insert registers to break long paths into shorter stages. (2) Retiming — move registers across combinational boundaries without changing function. (3) Logic optimisation — simplify the combinational logic to reduce Tlogic.",
      },
      {
        type: "text",
        value:
          "Clock Domain Crossing (CDC) occurs when a signal crosses between circuits clocked by different (or asynchronous) clocks. A two-flip-flop synchroniser reduces metastability probability to acceptable levels. Handshake protocols or FIFOs are needed for multi-bit data. Vivado flags CDC paths for manual review.",
      },
      {
        type: "warning",
        value:
          "Never create gated clocks (clk & enable) in RTL — use synchronous enable instead (add an 'if (en)' in the always block). Gated clocks bypass the synthesis clock tree, cause hold violations, and make STA unreliable.",
      },
    ],
    // No practice for purely analytical/conceptual module
  },
];
