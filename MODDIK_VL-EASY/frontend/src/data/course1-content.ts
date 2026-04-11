// Course 1: Digital Logic Fundamentals — Full curriculum content
// Parsed from VL-EASY-Curriculum-Blueprint.md

export interface TheoryBlock {
  type: "text" | "code" | "note" | "warning" | "diagram" | "image" | "table";
  value: string;
  language?: string;
}

export interface PracticeData {
  title: string;
  description: string;
  starterCode: string;
}

export interface ModuleData {
  id: string;
  title: string;
  duration: string;
  xp: number;
  order: number;
  theoryBlockCount: number;
  practiceTitle?: string;
  theory: TheoryBlock[];
  practice?: PracticeData;
}

export interface CourseData {
  id: string;
  title: string;
  level: string;
  duration: string;
  totalXp: number;
  moduleCount: number;
  description: string;
  prerequisites: string;
  learningOutcomes: string[];
  modules: ModuleData[];
}

export const course1: CourseData = {
  id: "digital-fundamentals",
  title: "Digital Logic Fundamentals",
  level: "Beginner",
  duration: "~6 hours",
  totalXp: 500,
  moduleCount: 5,
  description: "The entry point for all learners. Master binary, logic gates, Boolean algebra, number representations, and your first Verilog HDL modules.",
  prerequisites: "None — this is the entry point for all learners. Recommended: Basic mathematics (algebra), familiarity with computers at a user level.",
  learningOutcomes: [
    "Explain the fundamental difference between analog and digital signal representations and justify why digital systems dominate modern electronics.",
    "Convert numbers fluently between binary, octal, decimal, and hexadecimal bases, and write correct Verilog numeric literals in each base.",
    "Draw and analyze all seven fundamental logic gates (AND, OR, NOT, NAND, NOR, XOR, XNOR), construct their truth tables, and implement them in both gate-level and behavioral Verilog.",
    "Apply Boolean algebra laws and theorems to simplify logic expressions, and use Karnaugh maps of up to four variables to derive minimized sum-of-products forms.",
    "Represent signed and unsigned integers in binary including two's complement notation, detect arithmetic overflow, and perform basic arithmetic operations in Verilog.",
    "Write syntactically correct Verilog modules with proper port declarations, wire and reg data types, combinational always blocks, and simple testbenches using initial blocks and $monitor.",
  ],
  modules: [], // populated below
};

// ── Module 1.1 ─────────────────────────────────────────────────
const mod11: ModuleData = {
  id: "m1-1-intro-digital",
  title: "Introduction to Digital Systems",
  duration: "~60 min",
  xp: 75,
  order: 1,
  theoryBlockCount: 6,
  practiceTitle: "Number Base Conversion Drill",
  theory: [
    { type: "text", value: "## Theory Block 1.1.1 — What Is a Digital System?" },
    { type: "text", value: "Electronics can be broadly divided into two worlds: **analog** and **digital**. An analog signal varies continuously over a range of values. A **digital signal**, by contrast, is restricted to a finite set of discrete levels. In binary digital systems only two voltage levels carry meaning: logic **LOW** (0) and logic **HIGH** (1)." },
    { type: "text", value: "This two-level abstraction confers enormous noise immunity — noise only matters if it pushes a signal from one valid region to the other. Digital circuits can **regenerate** clean signals at every stage. The consequence is that digital systems can be made arbitrarily complex without accumulated error — perfect reproducibility." },
    { type: "image", value: "Side-by-side waveform: continuous analog sine wave vs clean square-wave digital signal with noise margins VOH, VOL, VIH, VIL labeled" },

    { type: "text", value: "## Theory Block 1.1.2 — Binary: The Language of Digital Circuits" },
    { type: "text", value: "Digital circuits represent information using binary digits (**bits**). Each bit stores 0 or 1. Groups: 4 bits = **nibble**, 8 bits = **byte**, 16/32/64 bits = word/double-word/quad-word." },
    { type: "text", value: "The **binary number system** uses base 2. Just as 472₁₀ = 4×10² + 7×10¹ + 2×10⁰, the binary 1011₂ = 1×2³ + 0×2² + 1×2¹ + 1×2⁰ = 11₁₀. The rightmost bit is the **LSB**, leftmost is the **MSB**." },
    { type: "code", value: "Convert 47 (decimal) to binary:\n47 ÷ 2 = 23 remainder 1   ← LSB\n23 ÷ 2 = 11 remainder 1\n11 ÷ 2 =  5 remainder 1\n 5 ÷ 2 =  2 remainder 1\n 2 ÷ 2 =  1 remainder 0\n 1 ÷ 2 =  0 remainder 1   ← MSB\n\nReading remainders bottom-to-top: 47₁₀ = 101111₂\nVerification: 32 + 0 + 8 + 4 + 2 + 1 = 47 ✓", language: "text" },

    { type: "text", value: "## Theory Block 1.1.3 — Hexadecimal and Octal" },
    { type: "text", value: "**Hexadecimal** (base 16) uses 0–9 and A–F. Exactly four binary bits map to one hex digit. **Octal** (base 8) groups bits in threes." },
    { type: "table", value: "Binary|Hex|Decimal\n0000|0|0\n0001|1|1\n0010|2|2\n0011|3|3\n0100|4|4\n0101|5|5\n0110|6|6\n0111|7|7\n1000|8|8\n1001|9|9\n1010|A|10\n1011|B|11\n1100|C|12\n1101|D|13\n1110|E|14\n1111|F|15" },
    { type: "code", value: "Binary:   1111  1110  0000  0000  0000  0000\nHex:        F     E     0     0     0     0\nResult: 0xFE0000  (the color red in 24-bit RGB)", language: "text" },

    { type: "text", value: "## Theory Block 1.1.4 — Verilog Numeric Literals" },
    { type: "text", value: "In Verilog, numeric constants follow: `<size>'<radix><value>`. Size = bit count, radix = `b`/`o`/`d`/`h`, underscores allowed as separators." },
    { type: "code", value: "// 4-bit binary literal for decimal 5\n4'b0101\n\n// 8-bit hexadecimal literal for decimal 255\n8'hFF\n\n// 8-bit decimal literal\n8'd200\n\n// 12-bit hex with underscore separator\n12'hA_3F\n\n// 32-bit literal — common for registers\n32'h0000_00FF\n\n// X (unknown) and Z (high-impedance)\n4'bxxxx   // all bits unknown\n4'bzzzz   // all bits high-impedance" },
    { type: "warning", value: "When the specified width is narrower than the value, the MSBs are silently truncated — e.g., `4'hFF` becomes `4'hF` (1111). Always specify width explicitly." },

    { type: "text", value: "## Theory Block 1.1.5 — Why FPGAs? The Programmable Hardware Paradigm" },
    { type: "text", value: "An **FPGA** is an IC that can be configured after manufacturing to implement any digital circuit. FPGAs achieve reconfigurability through **Look-Up Tables (LUTs)** and flip-flops connected by a programmable interconnect, configured by loading a **bitstream**." },
    { type: "text", value: "Unlike a CPU that executes sequentially, an FPGA implements your logic as actual hardware — a 1000-bit adder configures 1000 adder circuits operating simultaneously. The **Basys 3** board uses the Xilinx Artix-7 (XC7A35T) with 33,280 logic cells, 1,800 Kbits block RAM, switches, buttons, 7-segment displays, VGA, and USB-UART." },
    { type: "diagram", value: "FPGA block diagram: array of CLBs (Configurable Logic Blocks), interconnect routing channels, I/O banks, and internal CLB structure showing 6-input LUT, carry chain, and D flip-flop" },

    { type: "text", value: "## Theory Block 1.1.6 — The Digital Design Flow" },
    { type: "text", value: "1. **RTL Design** — Write Verilog describing the circuit\n2. **Simulation** — Test with testbench before hardware\n3. **Synthesis** — Translate to netlist (gates/LUTs)\n4. **Place & Route** — Assign to physical FPGA locations\n5. **Bitstream Generation** — Create `.bit` config file\n6. **Programming** — Load via JTAG/USB" },
    { type: "note", value: "VL-EASY automates steps 2–5 using Icarus Verilog for simulation, Yosys for synthesis, and nextpnr for place-and-route. You write RTL; the platform handles the rest." },
  ],
  practice: {
    title: "Number Base Conversion Drill",
    description: "Complete the conversion table and write a Verilog module with numeric literals in different bases.",
    starterCode: `module number_literals;
  parameter [7:0] VAL_A = 8'b????????;   // 42 in binary
  parameter [7:0] VAL_B = 8'h??;         // 42 in hex
  parameter [7:0] VAL_C = 8'd??;         // 42 in decimal
  parameter [7:0] VAL_D = 8'o??;         // 42 in octal
  parameter [7:0] VAL_E = 8'hFF;         // 255 in hex (done)

  initial begin
    $display("VAL_A = %0d (should be 42)", VAL_A);
    $display("VAL_B = %0d (should be 42)", VAL_B);
    $display("VAL_C = %0d (should be 42)", VAL_C);
    $display("VAL_D = %0d (should be 42)", VAL_D);
    $display("VAL_E = %0d (should be 255)", VAL_E);
  end
endmodule`,
  },
};

// ── Module 1.2 ─────────────────────────────────────────────────
const mod12: ModuleData = {
  id: "m1-2-logic-gates",
  title: "Logic Gates & Truth Tables",
  duration: "~70 min",
  xp: 100,
  order: 2,
  theoryBlockCount: 7,
  practiceTitle: "Gate-Level 4-Bit Equality Comparator",
  theory: [
    { type: "text", value: "## Theory Block 1.2.1 — The Building Blocks: What Is a Logic Gate?" },
    { type: "text", value: "A **logic gate** implements a Boolean function: binary inputs → single binary output. At the transistor level, gates use **CMOS** technology. For FPGAs, a single 6-input LUT can implement any Boolean function of up to 6 inputs." },
    { type: "text", value: "The seven fundamental gates: **AND, OR, NOT** (inverter), **NAND, NOR, XOR, XNOR**. Every digital function is built from combinations of these." },

    { type: "text", value: "## Theory Block 1.2.2 — AND and OR Gates" },
    { type: "table", value: "A|B|Y = A AND B\n0|0|0\n0|1|0\n1|0|0\n1|1|1" },
    { type: "table", value: "A|B|Y = A OR B\n0|0|0\n0|1|1\n1|0|1\n1|1|1" },
    { type: "code", value: "// Gate-level primitive instantiation\nmodule and_or_gates (\n    input  wire A,\n    input  wire B,\n    output wire Y_and,\n    output wire Y_or\n);\n    and gate_and (Y_and, A, B);\n    or  gate_or  (Y_or,  A, B);\nendmodule" },
    { type: "code", value: "// Behavioral/dataflow style using operators\nmodule and_or_behavioral (\n    input  wire A,\n    input  wire B,\n    output wire Y_and,\n    output wire Y_or\n);\n    assign Y_and = A & B;   // Bitwise AND\n    assign Y_or  = A | B;   // Bitwise OR\nendmodule" },

    { type: "text", value: "## Theory Block 1.2.3 — NOT Gate (Inverter)" },
    { type: "table", value: "A|Y = NOT A\n0|1\n1|0" },
    { type: "code", value: "module not_gate (\n    input  wire A,\n    output wire Y\n);\n    not gate_not (Y, A);\n    // Equivalent: assign Y = ~A;\nendmodule" },
    { type: "note", value: "The tilde `~` performs bitwise NOT. On a scalar it's identical to logical NOT. For multi-bit: `~4'b1010 = 4'b0101`." },

    { type: "text", value: "## Theory Block 1.2.4 — NAND and NOR Gates" },
    { type: "text", value: "**NAND** and **NOR** are **functionally complete** — any Boolean function can be built using only NAND gates (or only NOR gates). NAND is also the cheapest gate in CMOS." },
    { type: "table", value: "A|B|NAND|NOR\n0|0|1|1\n0|1|1|0\n1|0|1|0\n1|1|0|0" },
    { type: "code", value: "module nand_nor_gates (\n    input  wire A, B,\n    output wire Y_nand, Y_nor, Y_nand_as_inv\n);\n    nand gate_nand   (Y_nand,       A, B);\n    nor  gate_nor    (Y_nor,        A, B);\n    nand gate_as_inv (Y_nand_as_inv, A, A); // Inverter!\n    // assign Y_nand = ~(A & B);\n    // assign Y_nor  = ~(A | B);\nendmodule" },

    { type: "text", value: "## Theory Block 1.2.5 — XOR and XNOR Gates" },
    { type: "text", value: "**XOR** outputs HIGH when inputs **differ**. It's \"addition modulo 2\" — foundation of adders, parity, and cryptography. **XNOR** outputs HIGH when inputs are **equal** — useful for equality comparators." },
    { type: "table", value: "A|B|XOR|XNOR\n0|0|0|1\n0|1|1|0\n1|0|1|0\n1|1|0|1" },
    { type: "code", value: "module xor_xnor_gates (\n    input  wire A, B,\n    output wire Y_xor, Y_xnor\n);\n    xor  gate_xor  (Y_xor,  A, B);\n    xnor gate_xnor (Y_xnor, A, B);\n    // assign Y_xor  = A ^ B;\n    // assign Y_xnor = A ~^ B;\nendmodule" },
    { type: "note", value: "The **reduction XOR** operator `^A` reduces an N-bit vector to a single parity bit. Even parity when `^A == 0`, odd parity when `^A == 1`." },

    { type: "text", value: "## Theory Block 1.2.6 — Multi-Input Gate Combinations" },
    { type: "text", value: "Real circuits connect multiple gates — evaluate from inputs to outputs in topological order." },
    { type: "table", value: "A|B|C|A AND B|NOT C|Y = (A AND B) OR (NOT C)\n0|0|0|0|1|1\n0|0|1|0|0|0\n0|1|0|0|1|1\n0|1|1|0|0|0\n1|0|0|0|1|1\n1|0|1|0|0|0\n1|1|0|1|1|1\n1|1|1|1|0|1" },
    { type: "code", value: "module three_input_network (\n    input  wire A, B, C,\n    output wire Y\n);\n    wire AB    = A & B;\n    wire not_C = ~C;\n    assign Y   = AB | not_C;\n    // Or: assign Y = (A & B) | (~C);\nendmodule" },

    { type: "text", value: "## Theory Block 1.2.7 — Gate Delays and Propagation" },
    { type: "text", value: "Every gate has **propagation delay** (t_pd). The **critical path** — longest delay from input to output — determines max clock frequency. If critical path = 5 ns, max freq ≈ 200 MHz." },
    { type: "code", value: "// Simulation-only delay model (NOT synthesizable)\nmodule delayed_and (\n    input  wire A, B,\n    output wire Y\n);\n    assign #2 Y = A & B; // 2 time-unit delay\nendmodule\n\nmodule tb_delayed_and;\n    reg  A, B;\n    wire Y;\n    delayed_and dut (.A(A), .B(B), .Y(Y));\n    initial begin\n        $monitor(\"t=%0t A=%b B=%b Y=%b\", $time, A, B, Y);\n        A = 0; B = 0;\n        #5  A = 1; B = 1;  // Y goes high at t=7\n        #5  A = 0;         // Y goes low at t=12\n        #10 $finish;\n    end\nendmodule" },
  ],
  practice: {
    title: "Gate-Level 4-Bit Equality Comparator",
    description: "Using XNOR gates and an AND gate, implement a 4-bit equality comparator. EQ=1 when A[3:0] == B[3:0].",
    starterCode: `module comparator_4bit (
    input  wire [3:0] A,
    input  wire [3:0] B,
    output wire       EQ
);
    wire eq_bit3, eq_bit2, eq_bit1, eq_bit0;
    xnor xnor3 (eq_bit3, A[3], B[3]);
    // TODO: complete for bits 2, 1, 0
    // TODO: AND all four equality signals
endmodule

module tb_comparator_4bit;
    reg  [3:0] A, B;
    wire       EQ;
    comparator_4bit dut (.A(A), .B(B), .EQ(EQ));
    initial begin
        $monitor("A=%h B=%h EQ=%b", A, B, EQ);
        A = 4'h5; B = 4'h5; #10;
        A = 4'hA; B = 4'h5; #10;
        A = 4'hF; B = 4'hF; #10;
        A = 4'h0; B = 4'h1; #10;
        $finish;
    end
endmodule`,
  },
};

// ── Module 1.3 ─────────────────────────────────────────────────
const mod13: ModuleData = {
  id: "m1-3-boolean-algebra",
  title: "Boolean Algebra & Simplification",
  duration: "~75 min",
  xp: 100,
  order: 3,
  theoryBlockCount: 6,
  practiceTitle: "K-Map Minimization and Implementation",
  theory: [
    { type: "text", value: "## Theory Block 1.3.1 — Boolean Algebra Fundamentals" },
    { type: "text", value: "**Boolean algebra** operates on variables with only two values: 0 and 1. Three fundamental operations: AND (·), OR (+), NOT (overline/prime)." },
    { type: "table", value: "Identity|AND form|OR form\nIdentity element|A · 1 = A|A + 0 = A\nNull (annihilator)|A · 0 = 0|A + 1 = 1\nIdempotent|A · A = A|A + A = A\nComplement|A · A' = 0|A + A' = 1\nInvolution|(A')' = A|(A')' = A" },
    { type: "text", value: "**Commutativity**: A·B = B·A, A+B = B+A. **Associativity**: (A·B)·C = A·(B·C). **Distributivity**: A·(B+C) = A·B + A·C and A+(B·C) = (A+B)·(A+C)." },

    { type: "text", value: "## Theory Block 1.3.2 — Absorption and Consensus Theorems" },
    { type: "text", value: "**Absorption**: A + AB = A. **Consensus**: AB + A'C + BC = AB + A'C (BC is redundant)." },
    { type: "code", value: "// Consensus theorem in Verilog\nmodule consensus_example (\n    input  wire A, B, C,\n    output wire Y_unsimplified,\n    output wire Y_simplified\n);\n    assign Y_unsimplified = (A & B) | (~A & C) | (B & C);\n    assign Y_simplified   = (A & B) | (~A & C);\n    // Both produce identical truth tables\nendmodule" },

    { type: "text", value: "## Theory Block 1.3.3 — DeMorgan's Theorems" },
    { type: "text", value: "**Theorem 1**: NOT(A·B) = A' + B' — complement of product = sum of complements.\n**Theorem 2**: NOT(A+B) = A' · B' — complement of sum = product of complements.\nRule: **break the bar, change the operation**." },
    { type: "code", value: "// Verify DeMorgan's theorem\nmodule demorgan_verify (\n    input  wire A, B,\n    output wire lhs1, rhs1,\n    output wire lhs2, rhs2\n);\n    assign lhs1 = ~(A & B);    // NAND\n    assign rhs1 = (~A) | (~B); // Must equal lhs1\n    assign lhs2 = ~(A | B);    // NOR\n    assign rhs2 = (~A) & (~B); // Must equal lhs2\nendmodule" },

    { type: "text", value: "## Theory Block 1.3.4 — Karnaugh Maps: 2 and 3-Variable" },
    { type: "text", value: "**K-maps** exploit adjacency — cells differing by one variable are neighbors. Group adjacent 1s in powers of 2 to eliminate variables. Columns use **Gray code** ordering." },
    { type: "code", value: "// K-map result: F(A,B,C) = Σm(1,2,3,5,7) → F = C + A'B\nmodule kmap_3var (\n    input  wire A, B, C,\n    output wire F\n);\n    assign F = C | (~A & B);\nendmodule" },

    { type: "text", value: "## Theory Block 1.3.5 — Karnaugh Maps: 4-Variable" },
    { type: "text", value: "4-variable K-map: 4×4 grid, both axes in Gray code. Valid groups: 1, 2, 4, 8, 16. Map wraps both horizontally and vertically. **Corner cells** form a valid group." },
    { type: "text", value: "**Procedure**: 1) Plot 1s. 2) Find prime implicants (largest groups). 3) Pick essential prime implicants. 4) Cover remaining minterms." },
    { type: "code", value: "// 4-variable K-map: F = A'B' + A'C' + AC\nmodule kmap_4var (\n    input  wire A, B, C, D,\n    output wire F\n);\n    assign F = (~A & ~B) | (~A & ~C) | (A & C);\n    // Note: D was eliminated by groupings\nendmodule" },

    { type: "text", value: "## Theory Block 1.3.6 — Verilog assign and Operator Precedence" },
    { type: "text", value: "**Continuous assignment** (`assign`) models combinational logic. The LHS always equals the RHS expression." },
    { type: "table", value: "Operator|Operation|Example\n~|Bitwise NOT|~A\n&|Bitwise AND|A & B\n\\||Bitwise OR|A \\| B\n^|Bitwise XOR|A ^ B\n~^ or ^~|Bitwise XNOR|A ~^ B" },
    { type: "code", value: "module assign_examples (\n    input  wire [3:0] A, B,\n    input  wire       SEL,\n    output wire [3:0] Y1, Y2, Y3,\n    output wire       Y4, Y5\n);\n    assign Y1 = A & B;        // Bitwise AND\n    assign Y2 = A | B;        // Bitwise OR\n    assign Y3 = SEL ? A : B;  // 2:1 Mux\n    assign Y4 = (A == B);     // Equality\n    assign Y5 = ^A;           // Parity (reduction XOR)\nendmodule" },
  ],
  practice: {
    title: "K-Map Minimization and Implementation",
    description: "Given a truth table for F(A,B,C,D), draw the K-map, find minimum SOP, and implement in Verilog.",
    starterCode: `module kmap_exercise (
    input  wire A, B, C, D,
    output wire F
);
    // TODO: Replace with your minimized SOP expression
    assign F = 1'b0; // your answer here
endmodule

module tb_kmap_exercise;
    reg  A, B, C, D;
    wire F;
    integer i;
    kmap_exercise dut (.A(A), .B(B), .C(C), .D(D), .F(F));
    reg [15:0] expected = 16'b0000_0001_0011_0011;
    initial begin
        for (i = 0; i < 16; i = i + 1) begin
            {A, B, C, D} = i[3:0];
            #5;
            if (F !== expected[i])
                $display("FAIL row %0d", i);
        end
        $display("Test complete.");
        $finish;
    end
endmodule`,
  },
};

// ── Module 1.4 ─────────────────────────────────────────────────
const mod14: ModuleData = {
  id: "m1-4-number-repr",
  title: "Number Representations",
  duration: "~70 min",
  xp: 100,
  order: 4,
  theoryBlockCount: 5,
  practiceTitle: "Two's Complement Arithmetic",
  theory: [
    { type: "text", value: "## Theory Block 1.4.1 — Unsigned Binary Representation" },
    { type: "text", value: "An **unsigned** N-bit number represents 0 to 2^N − 1. Arithmetic wraps around (modulo 2^N) on overflow." },
    { type: "code", value: "module unsigned_arithmetic (\n    input  wire [7:0] A, B,\n    output wire [8:0] SUM,\n    output wire [7:0] DIFF,\n    output wire [15:0] PROD\n);\n    assign SUM  = {1'b0, A} + {1'b0, B}; // 9-bit to capture carry\n    assign DIFF = A - B;                  // wraps if B > A\n    assign PROD = A * B;                  // full precision\nendmodule" },

    { type: "text", value: "## Theory Block 1.4.2 — Signed Integers and Two's Complement" },
    { type: "text", value: "**Two's complement**: MSB has weight −2^(N-1). 8-bit range: −128 to +127. To negate: invert all bits, add 1. Subtraction is free: A − B = A + (~B + 1)." },
    { type: "table", value: "Binary|Decimal\n0000 0000|0\n0111 1111|+127\n1000 0000|−128\n1111 1111|−1\n1000 0001|−127" },

    { type: "text", value: "## Theory Block 1.4.3 — Overflow Detection" },
    { type: "text", value: "Signed overflow occurs when carry into the sign bit ≠ carry out of the sign bit. Equivalently: both operands same sign but result has different sign." },
    { type: "code", value: "module signed_adder_8bit (\n    input  wire signed [7:0] A, B,\n    output wire        [7:0] SUM,\n    output wire              OVF\n);\n    wire signed [8:0] ext = {{1{A[7]}}, A} + {{1{B[7]}}, B};\n    assign SUM = ext[7:0];\n    assign OVF = ext[8] ^ ext[7];\nendmodule" },

    { type: "text", value: "## Theory Block 1.4.4 — BCD and Gray Code" },
    { type: "text", value: "**BCD**: each decimal digit → 4-bit group (0–9 valid). Used for 7-segment displays. **Gray code**: adjacent values differ by exactly one bit — critical for rotary encoders and async FIFOs." },
    { type: "table", value: "Decimal|Binary|Gray\n0|0000|0000\n1|0001|0001\n2|0010|0011\n3|0011|0010\n4|0100|0110\n5|0101|0111\n6|0110|0101\n7|0111|0100" },
    { type: "code", value: "// Binary to Gray code\nmodule bin_to_gray (\n    input  wire [3:0] bin,\n    output wire [3:0] gray\n);\n    assign gray = bin ^ (bin >> 1);\nendmodule\n\n// Gray to binary\nmodule gray_to_bin (\n    input  wire [3:0] gray,\n    output wire [3:0] bin\n);\n    assign bin[3] = gray[3];\n    assign bin[2] = bin[3] ^ gray[2];\n    assign bin[1] = bin[2] ^ gray[1];\n    assign bin[0] = bin[1] ^ gray[0];\nendmodule" },

    { type: "text", value: "## Theory Block 1.4.5 — Verilog Arithmetic and Width Rules" },
    { type: "text", value: "When operands differ in width, the narrower is zero/sign-extended. A 4+4 bit add produces 4-bit result — carry is lost unless you widen the output. Shifts by constants are free in hardware (just rewiring)." },
    { type: "code", value: "module arithmetic_width_demo (\n    input  wire [3:0] A, B,\n    output wire [3:0] sum_4,  // carry lost!\n    output wire [4:0] sum_5,  // carry preserved\n    output wire [7:0] prod\n);\n    assign sum_4 = A + B;\n    assign sum_5 = {1'b0, A} + {1'b0, B};\n    assign prod  = A * B;\nendmodule" },
    { type: "warning", value: "Division by zero yields `x` (unknown) in simulation. Division synthesizes to large logic — prefer shifts for powers of 2." },
  ],
  practice: {
    title: "Two's Complement Arithmetic",
    description: "Implement an 8-bit signed ALU with addition, subtraction, overflow detection, zero flag, and negative flag.",
    starterCode: `module signed_alu_8bit (
    input  wire signed [7:0] A, B,
    input  wire              SUB,  // 0=add, 1=subtract
    output wire        [7:0] RESULT,
    output wire              OVF, ZERO, NEG
);
    wire signed [8:0] ext_A = {{1{A[7]}}, A};
    wire signed [8:0] ext_B = SUB ? {{1{~B[7]}}, ~B} : {{1{B[7]}}, B};
    wire signed [8:0] full  = ext_A + ext_B + {8'b0, SUB};

    assign RESULT = full[7:0];
    assign OVF    = full[8] ^ full[7];
    assign ZERO   = (RESULT == 8'b0);
    assign NEG    = RESULT[7];
endmodule`,
  },
};

// ── Module 1.5 ─────────────────────────────────────────────────
const mod15: ModuleData = {
  id: "m1-5-intro-verilog",
  title: "Introduction to Verilog HDL",
  duration: "~85 min",
  xp: 125,
  order: 5,
  theoryBlockCount: 7,
  practiceTitle: "Half Adder with Full Testbench",
  theory: [
    { type: "text", value: "## Theory Block 1.5.1 — Hardware Description vs. Programming" },
    { type: "text", value: "Verilog is a **Hardware Description Language**, not a programming language. It describes **concurrent hardware** — all wires and gates operate simultaneously. Order of `assign` statements doesn't matter." },
    { type: "code", value: "// These two modules are IDENTICAL\nmodule order_a (input wire A, B, C, output wire P, Q);\n    assign P = A & B;\n    assign Q = B | C;\nendmodule\n\nmodule order_b (input wire A, B, C, output wire P, Q);\n    assign Q = B | C;   // Q first — doesn't matter\n    assign P = A & B;\nendmodule" },
    { type: "note", value: "Always ask: \"What physical circuit am I describing?\" not \"What sequence of operations is being performed?\"" },

    { type: "text", value: "## Theory Block 1.5.2 — Module Structure and Port Declarations" },
    { type: "text", value: "Every design is organized into **modules** — the fundamental unit of hierarchy. Modules have ports (input/output/inout), internal signals, parameters, and logic." },
    { type: "code", value: "module half_adder (\n    input  wire A, B,\n    output wire SUM, CARRY\n);\n    assign SUM   = A ^ B;\n    assign CARRY = A & B;\nendmodule\n\n// Full adder using two half adders\nmodule full_adder (\n    input  wire A, B, CIN,\n    output wire SUM, COUT\n);\n    wire sum1, carry1, carry2;\n    half_adder ha1 (.A(A),    .B(B),   .SUM(sum1), .CARRY(carry1));\n    half_adder ha2 (.A(sum1), .B(CIN), .SUM(SUM),  .CARRY(carry2));\n    assign COUT = carry1 | carry2;\nendmodule" },

    { type: "text", value: "## Theory Block 1.5.3 — wire vs. reg" },
    { type: "text", value: "`wire` = continuous connection, driven by `assign` or module outputs. `reg` = variable driven inside `always`/`initial` blocks (does NOT necessarily become a flip-flop!)." },
    { type: "table", value: "Signal driven by...|Declare as\nassign statement|wire\nalways block|reg\nModule input port|wire (always)\nModule output via assign|wire\nModule output via always|reg" },
    { type: "warning", value: "In SystemVerilog, `logic` replaces both `wire` and `reg`. Classic Verilog-2001 (this course) requires the distinction." },

    { type: "text", value: "## Theory Block 1.5.4 — always Blocks: Combinational and Sequential" },
    { type: "text", value: "**Combinational**: `always @(*)` — re-evaluates on any input change. Must assign every output in every branch (else latch inferred).\n**Sequential**: `always @(posedge CLK)` — captures on clock edge. Use `<=` (non-blocking) for flip-flops." },
    { type: "code", value: "// Combinational\nalways @(*) begin\n    if (SEL) Y = A;\n    else     Y = B;\nend\n\n// Sequential with reset\nalways @(posedge CLK or posedge RST) begin\n    if (RST)  Q <= 1'b0;\n    else      Q <= D;\nend" },
    { type: "warning", value: "Always use `<=` in clocked always blocks and `=` in combinational blocks. Mixing them causes simulation-synthesis mismatches." },

    { type: "text", value: "## Theory Block 1.5.5 — case Statements for Mux and Decoders" },
    { type: "code", value: "// 4-to-1 multiplexer\nmodule mux4to1 (\n    input  wire [3:0] D,\n    input  wire [1:0] SEL,\n    output reg        Y\n);\n    always @(*) begin\n        case (SEL)\n            2'b00: Y = D[0];\n            2'b01: Y = D[1];\n            2'b10: Y = D[2];\n            2'b11: Y = D[3];\n            default: Y = 1'bx;\n        endcase\n    end\nendmodule" },
    { type: "code", value: "// BCD to 7-segment decoder\nmodule bcd_to_7seg (\n    input  wire [3:0] bcd,\n    output reg  [6:0] seg  // active low\n);\n    always @(*) begin\n        case (bcd)\n            4'd0: seg = 7'b1000000;\n            4'd1: seg = 7'b1111001;\n            4'd2: seg = 7'b0100100;\n            4'd3: seg = 7'b0110000;\n            4'd4: seg = 7'b0011001;\n            4'd5: seg = 7'b0010010;\n            4'd6: seg = 7'b0000010;\n            4'd7: seg = 7'b1111000;\n            4'd8: seg = 7'b0000000;\n            4'd9: seg = 7'b0010000;\n            default: seg = 7'b1111111;\n        endcase\n    end\nendmodule" },

    { type: "text", value: "## Theory Block 1.5.6 — initial Blocks and System Tasks" },
    { type: "text", value: "`initial` blocks run once at time 0 — **simulation only**, not synthesizable. Used in testbenches for stimulus and checking." },
    { type: "table", value: "Task|Description\n$display(fmt, args)|Print once (like printf)\n$monitor(fmt, args)|Print on any change\n$time|Current simulation time\n$finish|End simulation\n$dumpfile(\"name.vcd\")|Open VCD waveform file\n$dumpvars(depth, scope)|Dump signals to VCD" },

    { type: "text", value: "## Theory Block 1.5.7 — Writing Your First Complete Testbench" },
    { type: "text", value: "Key components: DUT instantiation, stimulus application, response checking with `pass_count`/`fail_count`, and `$finish`. Use `!==` and `===` to catch X-propagation bugs." },
    { type: "code", value: "module tb_half_adder;\n    reg  tb_A, tb_B;\n    wire tb_SUM, tb_CARRY;\n    integer pass_count, fail_count;\n\n    half_adder dut (.A(tb_A), .B(tb_B),\n                    .SUM(tb_SUM), .CARRY(tb_CARRY));\n\n    task apply_and_check;\n        input exp_A, exp_B, exp_SUM, exp_CARRY;\n        begin\n            tb_A = exp_A; tb_B = exp_B;\n            #10;\n            if (tb_SUM !== exp_SUM || tb_CARRY !== exp_CARRY) begin\n                $display(\"FAIL: A=%b B=%b\", exp_A, exp_B);\n                fail_count = fail_count + 1;\n            end else begin\n                $display(\"PASS: A=%b B=%b\", exp_A, exp_B);\n                pass_count = pass_count + 1;\n            end\n        end\n    endtask\n\n    initial begin\n        pass_count = 0; fail_count = 0;\n        apply_and_check(0, 0, 0, 0);\n        apply_and_check(0, 1, 1, 0);\n        apply_and_check(1, 0, 1, 0);\n        apply_and_check(1, 1, 0, 1);\n        $display(\"%0d passed, %0d failed\", pass_count, fail_count);\n        $finish;\n    end\nendmodule" },
  ],
  practice: {
    title: "Half Adder with Full Testbench",
    description: "Implement a half adder and write a complete testbench verifying all input combinations.",
    starterCode: `module half_adder (
    input  wire A, B,
    output wire SUM, CARRY
);
    // TODO: SUM = A XOR B, CARRY = A AND B
    assign SUM   = 1'b0; // replace
    assign CARRY = 1'b0; // replace
endmodule

module tb_half_adder_full;
    reg  A, B;
    wire SUM, CARRY;
    half_adder dut (.A(A), .B(B), .SUM(SUM), .CARRY(CARRY));
    initial begin
        $dumpfile("half_adder.vcd");
        $dumpvars(0, tb_half_adder_full);
        $display("Time  A  B | SUM CARRY");
        A = 0; B = 0; #10;
        $display("%4t  %b  %b |  %b    %b", $time, A, B, SUM, CARRY);
        A = 0; B = 1; #10;
        $display("%4t  %b  %b |  %b    %b", $time, A, B, SUM, CARRY);
        A = 1; B = 0; #10;
        $display("%4t  %b  %b |  %b    %b", $time, A, B, SUM, CARRY);
        A = 1; B = 1; #10;
        $display("%4t  %b  %b |  %b    %b", $time, A, B, SUM, CARRY);
        $display("All tests complete.");
        $finish;
    end
endmodule`,
  },
};

// Assemble Course 1
course1.modules = [mod11, mod12, mod13, mod14, mod15];
