/**
 * Seed Course 1: Digital Logic Fundamentals
 * Inserts course + all 5 modules with full theory & practice content into Supabase.
 *
 * Usage:  npx tsx src/scripts/seedCourse1.ts
 */

import "dotenv/config";
import { db } from "../lib/supabase.js";

// ── Types ────────────────────────────────────────────────────────
interface TheoryBlock {
  type: "text" | "code" | "note" | "warning" | "diagram" | "image" | "table";
  value: string;
}
interface PracticeData {
  title: string;
  description: string;
  starterCode: string;
}
interface ModuleSeed {
  id: string;
  title: string;
  description: string;
  order: number;
  xp: number;
  duration: string;
  category: string;
  theory: TheoryBlock[];
  practice: PracticeData | null;
}

// ── Stable UUIDs (deterministic so re-runs are idempotent) ───────
const COURSE_ID  = "00000000-0000-4000-a000-000000000001";
const MODULE_IDS = [
  "00000000-0000-4000-b001-000000000001", // 1.1
  "00000000-0000-4000-b001-000000000002", // 1.2
  "00000000-0000-4000-b001-000000000003", // 1.3
  "00000000-0000-4000-b001-000000000004", // 1.4
  "00000000-0000-4000-b001-000000000005", // 1.5
];

// ── Course 1 meta ────────────────────────────────────────────────
const COURSE = {
  id: COURSE_ID,
  title: "Digital Logic Fundamentals",
  description:
    "The entry point for all learners. Master binary, logic gates, Boolean algebra, number representations, and your first Verilog HDL modules.",
  order: 1,
  category: "FPGA Design",
  level: "Beginner",
  duration: "~6 hours",
  module_count: 5,
  is_free: true,
};

// ── Module 1.1 ───────────────────────────────────────────────────
const mod11: ModuleSeed = {
  id: MODULE_IDS[0],
  title: "Introduction to Digital Systems",
  description: "Analog vs digital, binary, hex/octal, Verilog literals, FPGAs, design flow",
  order: 1,
  xp: 75,
  duration: "60 min",
  category: "Fundamentals",
  theory: [
    { type: "text", value: "## Theory Block 1.1.1 — What Is a Digital System?" },
    { type: "text", value: "Electronics can be broadly divided into two worlds: **analog** and **digital**. An analog signal varies continuously over a range of values. A **digital signal**, by contrast, is restricted to a finite set of discrete levels. In binary digital systems only two voltage levels carry meaning: logic **LOW** (0) and logic **HIGH** (1)." },
    { type: "text", value: "This two-level abstraction confers enormous noise immunity — noise only matters if it pushes a signal from one valid region to the other. Digital circuits can **regenerate** clean signals at every stage. The consequence is that digital systems can be made arbitrarily complex without accumulated error — perfect reproducibility." },
    { type: "image", value: "Side-by-side waveform: continuous analog sine wave vs clean square-wave digital signal with noise margins VOH, VOL, VIH, VIL labeled" },

    { type: "text", value: "## Theory Block 1.1.2 — Binary: The Language of Digital Circuits" },
    { type: "text", value: "Digital circuits represent information using binary digits (**bits**). Each bit stores 0 or 1. Groups: 4 bits = **nibble**, 8 bits = **byte**, 16/32/64 bits = word/double-word/quad-word." },
    { type: "text", value: "The **binary number system** uses base 2. Just as 472₁₀ = 4×10² + 7×10¹ + 2×10⁰, the binary 1011₂ = 1×2³ + 0×2² + 1×2¹ + 1×2⁰ = 11₁₀. The rightmost bit is the **LSB**, leftmost is the **MSB**." },
    {
      type: "code",
      value: `Convert 47 (decimal) to binary:
47 ÷ 2 = 23 remainder 1   ← LSB
23 ÷ 2 = 11 remainder 1
11 ÷ 2 =  5 remainder 1
 5 ÷ 2 =  2 remainder 1
 2 ÷ 2 =  1 remainder 0
 1 ÷ 2 =  0 remainder 1   ← MSB

Reading remainders bottom-to-top: 47₁₀ = 101111₂
Verification: 32 + 0 + 8 + 4 + 2 + 1 = 47 ✓`,
    },

    { type: "text", value: "## Theory Block 1.1.3 — Hexadecimal and Octal" },
    { type: "text", value: "**Hexadecimal** (base 16) uses 0–9 and A–F. Exactly four binary bits map to one hex digit. **Octal** (base 8) groups bits in threes." },
    {
      type: "table",
      value:
        "Binary|Hex|Decimal\n0000|0|0\n0001|1|1\n0010|2|2\n0011|3|3\n0100|4|4\n0101|5|5\n0110|6|6\n0111|7|7\n1000|8|8\n1001|9|9\n1010|A|10\n1011|B|11\n1100|C|12\n1101|D|13\n1110|E|14\n1111|F|15",
    },
    {
      type: "code",
      value: `Binary:   1111  1110  0000  0000  0000  0000
Hex:        F     E     0     0     0     0
Result: 0xFE0000  (the color red in 24-bit RGB)`,
    },

    { type: "text", value: "## Theory Block 1.1.4 — Verilog Numeric Literals" },
    { type: "text", value: "In Verilog, numeric constants follow: `<size>'<radix><value>`. Size = bit count, radix = `b`/`o`/`d`/`h`, underscores allowed as separators." },
    {
      type: "code",
      value: `// 4-bit binary literal for decimal 5
4'b0101

// 8-bit hexadecimal literal for decimal 255
8'hFF

// 8-bit decimal literal
8'd200

// 12-bit hex with underscore separator
12'hA_3F

// 32-bit literal — common for registers
32'h0000_00FF

// X (unknown) and Z (high-impedance)
4'bxxxx   // all bits unknown
4'bzzzz   // all bits high-impedance`,
    },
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

// ── Module 1.2 ───────────────────────────────────────────────────
const mod12: ModuleSeed = {
  id: MODULE_IDS[1],
  title: "Logic Gates & Truth Tables",
  description: "AND, OR, NOT, NAND, NOR, XOR, XNOR gates with Verilog implementations",
  order: 2,
  xp: 100,
  duration: "70 min",
  category: "Fundamentals",
  theory: [
    { type: "text", value: "## Theory Block 1.2.1 — The Building Blocks: What Is a Logic Gate?" },
    { type: "text", value: "A **logic gate** implements a Boolean function: binary inputs → single binary output. At the transistor level, gates use **CMOS** technology. For FPGAs, a single 6-input LUT can implement any Boolean function of up to 6 inputs." },
    { type: "text", value: "The seven fundamental gates: **AND, OR, NOT** (inverter), **NAND, NOR, XOR, XNOR**. Every digital function is built from combinations of these." },

    { type: "text", value: "## Theory Block 1.2.2 — AND and OR Gates" },
    { type: "table", value: "A|B|Y = A AND B\n0|0|0\n0|1|0\n1|0|0\n1|1|1" },
    { type: "table", value: "A|B|Y = A OR B\n0|0|0\n0|1|1\n1|0|1\n1|1|1" },
    {
      type: "code",
      value: `// Gate-level primitive instantiation
module and_or_gates (
    input  wire A,
    input  wire B,
    output wire Y_and,
    output wire Y_or
);
    and gate_and (Y_and, A, B);
    or  gate_or  (Y_or,  A, B);
endmodule`,
    },
    {
      type: "code",
      value: `// Behavioral/dataflow style using operators
module and_or_behavioral (
    input  wire A,
    input  wire B,
    output wire Y_and,
    output wire Y_or
);
    assign Y_and = A & B;   // Bitwise AND
    assign Y_or  = A | B;   // Bitwise OR
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.2.3 — NOT Gate (Inverter)" },
    { type: "table", value: "A|Y = NOT A\n0|1\n1|0" },
    {
      type: "code",
      value: `module not_gate (
    input  wire A,
    output wire Y
);
    not gate_not (Y, A);
    // Equivalent: assign Y = ~A;
endmodule`,
    },
    { type: "note", value: "The tilde `~` performs bitwise NOT. On a scalar it's identical to logical NOT. For multi-bit: `~4'b1010 = 4'b0101`." },

    { type: "text", value: "## Theory Block 1.2.4 — NAND and NOR Gates" },
    { type: "text", value: "**NAND** and **NOR** are **functionally complete** — any Boolean function can be built using only NAND gates (or only NOR gates). NAND is also the cheapest gate in CMOS." },
    { type: "table", value: "A|B|NAND|NOR\n0|0|1|1\n0|1|1|0\n1|0|1|0\n1|1|0|0" },
    {
      type: "code",
      value: `module nand_nor_gates (
    input  wire A, B,
    output wire Y_nand, Y_nor, Y_nand_as_inv
);
    nand gate_nand   (Y_nand,       A, B);
    nor  gate_nor    (Y_nor,        A, B);
    nand gate_as_inv (Y_nand_as_inv, A, A); // Inverter!
    // assign Y_nand = ~(A & B);
    // assign Y_nor  = ~(A | B);
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.2.5 — XOR and XNOR Gates" },
    { type: "text", value: "**XOR** outputs HIGH when inputs **differ**. It's \"addition modulo 2\" — foundation of adders, parity, and cryptography. **XNOR** outputs HIGH when inputs are **equal** — useful for equality comparators." },
    { type: "table", value: "A|B|XOR|XNOR\n0|0|0|1\n0|1|1|0\n1|0|1|0\n1|1|0|1" },
    {
      type: "code",
      value: `module xor_xnor_gates (
    input  wire A, B,
    output wire Y_xor, Y_xnor
);
    xor  gate_xor  (Y_xor,  A, B);
    xnor gate_xnor (Y_xnor, A, B);
    // assign Y_xor  = A ^ B;
    // assign Y_xnor = A ~^ B;
endmodule`,
    },
    { type: "note", value: "The **reduction XOR** operator `^A` reduces an N-bit vector to a single parity bit. Even parity when `^A == 0`, odd parity when `^A == 1`." },

    { type: "text", value: "## Theory Block 1.2.6 — Multi-Input Gate Combinations" },
    { type: "text", value: "Real circuits connect multiple gates — evaluate from inputs to outputs in topological order." },
    { type: "table", value: "A|B|C|A AND B|NOT C|Y = (A AND B) OR (NOT C)\n0|0|0|0|1|1\n0|0|1|0|0|0\n0|1|0|0|1|1\n0|1|1|0|0|0\n1|0|0|0|1|1\n1|0|1|0|0|0\n1|1|0|1|1|1\n1|1|1|1|0|1" },
    {
      type: "code",
      value: `module three_input_network (
    input  wire A, B, C,
    output wire Y
);
    wire AB    = A & B;
    wire not_C = ~C;
    assign Y   = AB | not_C;
    // Or: assign Y = (A & B) | (~C);
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.2.7 — Gate Delays and Propagation" },
    { type: "text", value: "Every gate has **propagation delay** (t_pd). The **critical path** — longest delay from input to output — determines max clock frequency. If critical path = 5 ns, max freq ≈ 200 MHz." },
    {
      type: "code",
      value: `// Simulation-only delay model (NOT synthesizable)
module delayed_and (
    input  wire A, B,
    output wire Y
);
    assign #2 Y = A & B; // 2 time-unit delay
endmodule

module tb_delayed_and;
    reg  A, B;
    wire Y;
    delayed_and dut (.A(A), .B(B), .Y(Y));
    initial begin
        $monitor("t=%0t A=%b B=%b Y=%b", $time, A, B, Y);
        A = 0; B = 0;
        #5  A = 1; B = 1;  // Y goes high at t=7
        #5  A = 0;         // Y goes low at t=12
        #10 $finish;
    end
endmodule`,
    },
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

// ── Module 1.3 ───────────────────────────────────────────────────
const mod13: ModuleSeed = {
  id: MODULE_IDS[2],
  title: "Boolean Algebra & Simplification",
  description: "Boolean laws, DeMorgan, K-maps (2/3/4 variable), assign statements",
  order: 3,
  xp: 100,
  duration: "75 min",
  category: "Fundamentals",
  theory: [
    { type: "text", value: "## Theory Block 1.3.1 — Boolean Algebra Fundamentals" },
    { type: "text", value: "**Boolean algebra** operates on variables with only two values: 0 and 1. Three fundamental operations: AND (·), OR (+), NOT (overline/prime)." },
    { type: "table", value: "Identity|AND form|OR form\nIdentity element|A · 1 = A|A + 0 = A\nNull (annihilator)|A · 0 = 0|A + 1 = 1\nIdempotent|A · A = A|A + A = A\nComplement|A · A' = 0|A + A' = 1\nInvolution|(A')' = A|(A')' = A" },
    { type: "text", value: "**Commutativity**: A·B = B·A, A+B = B+A. **Associativity**: (A·B)·C = A·(B·C). **Distributivity**: A·(B+C) = A·B + A·C and A+(B·C) = (A+B)·(A+C)." },

    { type: "text", value: "## Theory Block 1.3.2 — Absorption and Consensus Theorems" },
    { type: "text", value: "**Absorption**: A + AB = A. **Consensus**: AB + A'C + BC = AB + A'C (BC is redundant)." },
    {
      type: "code",
      value: `// Consensus theorem in Verilog
module consensus_example (
    input  wire A, B, C,
    output wire Y_unsimplified,
    output wire Y_simplified
);
    assign Y_unsimplified = (A & B) | (~A & C) | (B & C);
    assign Y_simplified   = (A & B) | (~A & C);
    // Both produce identical truth tables
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.3.3 — DeMorgan's Theorems" },
    { type: "text", value: "**Theorem 1**: NOT(A·B) = A' + B' — complement of product = sum of complements.\n**Theorem 2**: NOT(A+B) = A' · B' — complement of sum = product of complements.\nRule: **break the bar, change the operation**." },
    {
      type: "code",
      value: `// Verify DeMorgan's theorem
module demorgan_verify (
    input  wire A, B,
    output wire lhs1, rhs1,
    output wire lhs2, rhs2
);
    assign lhs1 = ~(A & B);    // NAND
    assign rhs1 = (~A) | (~B); // Must equal lhs1
    assign lhs2 = ~(A | B);    // NOR
    assign rhs2 = (~A) & (~B); // Must equal lhs2
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.3.4 — Karnaugh Maps: 2 and 3-Variable" },
    { type: "text", value: "**K-maps** exploit adjacency — cells differing by one variable are neighbors. Group adjacent 1s in powers of 2 to eliminate variables. Columns use **Gray code** ordering." },
    {
      type: "code",
      value: `// K-map result: F(A,B,C) = Σm(1,2,3,5,7) → F = C + A'B
module kmap_3var (
    input  wire A, B, C,
    output wire F
);
    assign F = C | (~A & B);
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.3.5 — Karnaugh Maps: 4-Variable" },
    { type: "text", value: "4-variable K-map: 4×4 grid, both axes in Gray code. Valid groups: 1, 2, 4, 8, 16. Map wraps both horizontally and vertically. **Corner cells** form a valid group." },
    { type: "text", value: "**Procedure**: 1) Plot 1s. 2) Find prime implicants (largest groups). 3) Pick essential prime implicants. 4) Cover remaining minterms." },
    {
      type: "code",
      value: `// 4-variable K-map: F = A'B' + A'C' + AC
module kmap_4var (
    input  wire A, B, C, D,
    output wire F
);
    assign F = (~A & ~B) | (~A & ~C) | (A & C);
    // Note: D was eliminated by groupings
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.3.6 — Verilog assign and Operator Precedence" },
    { type: "text", value: "**Continuous assignment** (`assign`) models combinational logic. The LHS always equals the RHS expression." },
    { type: "table", value: "Operator|Operation|Example\n~|Bitwise NOT|~A\n&|Bitwise AND|A & B\n||Bitwise OR|A | B\n^|Bitwise XOR|A ^ B\n~^ or ^~|Bitwise XNOR|A ~^ B" },
    {
      type: "code",
      value: `module assign_examples (
    input  wire [3:0] A, B,
    input  wire       SEL,
    output wire [3:0] Y1, Y2, Y3,
    output wire       Y4, Y5
);
    assign Y1 = A & B;        // Bitwise AND
    assign Y2 = A | B;        // Bitwise OR
    assign Y3 = SEL ? A : B;  // 2:1 Mux
    assign Y4 = (A == B);     // Equality
    assign Y5 = ^A;           // Parity (reduction XOR)
endmodule`,
    },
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

// ── Module 1.4 ───────────────────────────────────────────────────
const mod14: ModuleSeed = {
  id: MODULE_IDS[3],
  title: "Number Representations",
  description: "Unsigned, two's complement, overflow, BCD, Gray code, arithmetic width",
  order: 4,
  xp: 100,
  duration: "70 min",
  category: "Fundamentals",
  theory: [
    { type: "text", value: "## Theory Block 1.4.1 — Unsigned Binary Representation" },
    { type: "text", value: "An **unsigned** N-bit number represents 0 to 2^N − 1. Arithmetic wraps around (modulo 2^N) on overflow." },
    {
      type: "code",
      value: `module unsigned_arithmetic (
    input  wire [7:0] A, B,
    output wire [8:0] SUM,
    output wire [7:0] DIFF,
    output wire [15:0] PROD
);
    assign SUM  = {1'b0, A} + {1'b0, B}; // 9-bit to capture carry
    assign DIFF = A - B;                  // wraps if B > A
    assign PROD = A * B;                  // full precision
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.4.2 — Signed Integers and Two's Complement" },
    { type: "text", value: "**Two's complement**: MSB has weight −2^(N-1). 8-bit range: −128 to +127. To negate: invert all bits, add 1. Subtraction is free: A − B = A + (~B + 1)." },
    { type: "table", value: "Binary|Decimal\n0000 0000|0\n0111 1111|+127\n1000 0000|−128\n1111 1111|−1\n1000 0001|−127" },

    { type: "text", value: "## Theory Block 1.4.3 — Overflow Detection" },
    { type: "text", value: "Signed overflow occurs when carry into the sign bit ≠ carry out of the sign bit. Equivalently: both operands same sign but result has different sign." },
    {
      type: "code",
      value: `module signed_adder_8bit (
    input  wire signed [7:0] A, B,
    output wire        [7:0] SUM,
    output wire              OVF
);
    wire signed [8:0] ext = {{1{A[7]}}, A} + {{1{B[7]}}, B};
    assign SUM = ext[7:0];
    assign OVF = ext[8] ^ ext[7];
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.4.4 — BCD and Gray Code" },
    { type: "text", value: "**BCD**: each decimal digit → 4-bit group (0–9 valid). Used for 7-segment displays. **Gray code**: adjacent values differ by exactly one bit — critical for rotary encoders and async FIFOs." },
    { type: "table", value: "Decimal|Binary|Gray\n0|0000|0000\n1|0001|0001\n2|0010|0011\n3|0011|0010\n4|0100|0110\n5|0101|0111\n6|0110|0101\n7|0111|0100" },
    {
      type: "code",
      value: `// Binary to Gray code
module bin_to_gray (
    input  wire [3:0] bin,
    output wire [3:0] gray
);
    assign gray = bin ^ (bin >> 1);
endmodule

// Gray to binary
module gray_to_bin (
    input  wire [3:0] gray,
    output wire [3:0] bin
);
    assign bin[3] = gray[3];
    assign bin[2] = bin[3] ^ gray[2];
    assign bin[1] = bin[2] ^ gray[1];
    assign bin[0] = bin[1] ^ gray[0];
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.4.5 — Verilog Arithmetic and Width Rules" },
    { type: "text", value: "When operands differ in width, the narrower is zero/sign-extended. A 4+4 bit add produces 4-bit result — carry is lost unless you widen the output. Shifts by constants are free in hardware (just rewiring)." },
    {
      type: "code",
      value: `module arithmetic_width_demo (
    input  wire [3:0] A, B,
    output wire [3:0] sum_4,  // carry lost!
    output wire [4:0] sum_5,  // carry preserved
    output wire [7:0] prod
);
    assign sum_4 = A + B;
    assign sum_5 = {1'b0, A} + {1'b0, B};
    assign prod  = A * B;
endmodule`,
    },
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

// ── Module 1.5 ───────────────────────────────────────────────────
const mod15: ModuleSeed = {
  id: MODULE_IDS[4],
  title: "Introduction to Verilog HDL",
  description: "HDL vs programming, modules, wire/reg, always blocks, case, testbenches",
  order: 5,
  xp: 125,
  duration: "85 min",
  category: "Fundamentals",
  theory: [
    { type: "text", value: "## Theory Block 1.5.1 — Hardware Description vs. Programming" },
    { type: "text", value: "Verilog is a **Hardware Description Language**, not a programming language. It describes **concurrent hardware** — all wires and gates operate simultaneously. Order of `assign` statements doesn't matter." },
    {
      type: "code",
      value: `// These two modules are IDENTICAL
module order_a (input wire A, B, C, output wire P, Q);
    assign P = A & B;
    assign Q = B | C;
endmodule

module order_b (input wire A, B, C, output wire P, Q);
    assign Q = B | C;   // Q first — doesn't matter
    assign P = A & B;
endmodule`,
    },
    { type: "note", value: "Always ask: \"What physical circuit am I describing?\" not \"What sequence of operations is being performed?\"" },

    { type: "text", value: "## Theory Block 1.5.2 — Module Structure and Port Declarations" },
    { type: "text", value: "Every design is organized into **modules** — the fundamental unit of hierarchy. Modules have ports (input/output/inout), internal signals, parameters, and logic." },
    {
      type: "code",
      value: `module half_adder (
    input  wire A, B,
    output wire SUM, CARRY
);
    assign SUM   = A ^ B;
    assign CARRY = A & B;
endmodule

// Full adder using two half adders
module full_adder (
    input  wire A, B, CIN,
    output wire SUM, COUT
);
    wire sum1, carry1, carry2;
    half_adder ha1 (.A(A),    .B(B),   .SUM(sum1), .CARRY(carry1));
    half_adder ha2 (.A(sum1), .B(CIN), .SUM(SUM),  .CARRY(carry2));
    assign COUT = carry1 | carry2;
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.5.3 — wire vs. reg" },
    { type: "text", value: "`wire` = continuous connection, driven by `assign` or module outputs. `reg` = variable driven inside `always`/`initial` blocks (does NOT necessarily become a flip-flop!)." },
    { type: "table", value: "Signal driven by...|Declare as\nassign statement|wire\nalways block|reg\nModule input port|wire (always)\nModule output via assign|wire\nModule output via always|reg" },
    { type: "warning", value: "In SystemVerilog, `logic` replaces both `wire` and `reg`. Classic Verilog-2001 (this course) requires the distinction." },

    { type: "text", value: "## Theory Block 1.5.4 — always Blocks: Combinational and Sequential" },
    { type: "text", value: "**Combinational**: `always @(*)` — re-evaluates on any input change. Must assign every output in every branch (else latch inferred).\n**Sequential**: `always @(posedge CLK)` — captures on clock edge. Use `<=` (non-blocking) for flip-flops." },
    {
      type: "code",
      value: `// Combinational
always @(*) begin
    if (SEL) Y = A;
    else     Y = B;
end

// Sequential with reset
always @(posedge CLK or posedge RST) begin
    if (RST)  Q <= 1'b0;
    else      Q <= D;
end`,
    },
    { type: "warning", value: "Always use `<=` in clocked always blocks and `=` in combinational blocks. Mixing them causes simulation-synthesis mismatches." },

    { type: "text", value: "## Theory Block 1.5.5 — case Statements for Mux and Decoders" },
    {
      type: "code",
      value: `// 4-to-1 multiplexer
module mux4to1 (
    input  wire [3:0] D,
    input  wire [1:0] SEL,
    output reg        Y
);
    always @(*) begin
        case (SEL)
            2'b00: Y = D[0];
            2'b01: Y = D[1];
            2'b10: Y = D[2];
            2'b11: Y = D[3];
            default: Y = 1'bx;
        endcase
    end
endmodule`,
    },
    {
      type: "code",
      value: `// BCD to 7-segment decoder
module bcd_to_7seg (
    input  wire [3:0] bcd,
    output reg  [6:0] seg  // active low
);
    always @(*) begin
        case (bcd)
            4'd0: seg = 7'b1000000;
            4'd1: seg = 7'b1111001;
            4'd2: seg = 7'b0100100;
            4'd3: seg = 7'b0110000;
            4'd4: seg = 7'b0011001;
            4'd5: seg = 7'b0010010;
            4'd6: seg = 7'b0000010;
            4'd7: seg = 7'b1111000;
            4'd8: seg = 7'b0000000;
            4'd9: seg = 7'b0010000;
            default: seg = 7'b1111111;
        endcase
    end
endmodule`,
    },

    { type: "text", value: "## Theory Block 1.5.6 — initial Blocks and System Tasks" },
    { type: "text", value: "`initial` blocks run once at time 0 — **simulation only**, not synthesizable. Used in testbenches for stimulus and checking." },
    { type: "table", value: "Task|Description\n$display(fmt, args)|Print once (like printf)\n$monitor(fmt, args)|Print on any change\n$time|Current simulation time\n$finish|End simulation\n$dumpfile(\"name.vcd\")|Open VCD waveform file\n$dumpvars(depth, scope)|Dump signals to VCD" },

    { type: "text", value: "## Theory Block 1.5.7 — Writing Your First Complete Testbench" },
    { type: "text", value: "Key components: DUT instantiation, stimulus application, response checking with `pass_count`/`fail_count`, and `$finish`. Use `!==` and `===` to catch X-propagation bugs." },
    {
      type: "code",
      value: `module tb_half_adder;
    reg  tb_A, tb_B;
    wire tb_SUM, tb_CARRY;
    integer pass_count, fail_count;

    half_adder dut (.A(tb_A), .B(tb_B),
                    .SUM(tb_SUM), .CARRY(tb_CARRY));

    task apply_and_check;
        input exp_A, exp_B, exp_SUM, exp_CARRY;
        begin
            tb_A = exp_A; tb_B = exp_B;
            #10;
            if (tb_SUM !== exp_SUM || tb_CARRY !== exp_CARRY) begin
                $display("FAIL: A=%b B=%b", exp_A, exp_B);
                fail_count = fail_count + 1;
            end else begin
                $display("PASS: A=%b B=%b", exp_A, exp_B);
                pass_count = pass_count + 1;
            end
        end
    endtask

    initial begin
        pass_count = 0; fail_count = 0;
        apply_and_check(0, 0, 0, 0);
        apply_and_check(0, 1, 1, 0);
        apply_and_check(1, 0, 1, 0);
        apply_and_check(1, 1, 0, 1);
        $display("%0d passed, %0d failed", pass_count, fail_count);
        $finish;
    end
endmodule`,
    },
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

// ── All modules ──────────────────────────────────────────────────
const MODULES: ModuleSeed[] = [mod11, mod12, mod13, mod14, mod15];

// ── Seed logic ───────────────────────────────────────────────────
async function seed() {
  console.log("Seeding Course 1: Digital Logic Fundamentals...\n");

  // 1. First try with all columns; fall back to existing-only columns
  let { error: courseErr } = await db.from("courses").upsert(
    {
      id: COURSE.id,
      title: COURSE.title,
      description: COURSE.description,
      order: COURSE.order,
      category: COURSE.category,
      level: COURSE.level,
      duration: COURSE.duration,
      module_count: COURSE.module_count,
      is_free: COURSE.is_free,
    },
    { onConflict: "id" }
  );

  if (courseErr) {
    console.log(`  ⚠ Full upsert failed (${courseErr.message}), trying with existing columns only...`);
    // Fallback: only use columns that exist
    const { error: fallbackErr } = await db.from("courses").upsert(
      {
        id: COURSE.id,
        title: COURSE.title,
        description: COURSE.description,
        order: COURSE.order,
        category: COURSE.category,
      },
      { onConflict: "id" }
    );
    if (fallbackErr) {
      console.error("  ✗ Course insert failed:", fallbackErr.message);
      process.exit(1);
    }
    console.log(`  ✓ Course "${COURSE.title}" upserted (basic columns only — run migration SQL for level/duration/module_count)`);
  } else {
    console.log(`  ✓ Course "${COURSE.title}" upserted (all columns)`);
  }

  // 2. Upsert each module with theory + practice
  for (const mod of MODULES) {
    let { error: modErr } = await db.from("course_modules").upsert(
      {
        id: mod.id,
        course_id: COURSE.id,
        title: mod.title,
        description: mod.description,
        order: mod.order,
        xp: mod.xp,
        duration: mod.duration,
        category: mod.category,
        theory: mod.theory,
        practice: mod.practice,
      },
      { onConflict: "id" }
    );

    if (modErr && modErr.message.includes("theory")) {
      console.log(`  ⚠ theory column missing, inserting without theory...`);
      const { error: fallbackErr } = await db.from("course_modules").upsert(
        {
          id: mod.id,
          course_id: COURSE.id,
          title: mod.title,
          description: mod.description,
          order: mod.order,
          xp: mod.xp,
          duration: mod.duration,
          category: mod.category,
          practice: mod.practice,
        },
        { onConflict: "id" }
      );
      modErr = fallbackErr;
    }

    if (modErr) {
      console.error(`  ✗ Module "${mod.title}": ${modErr.message}`);
    } else {
      console.log(`  ✓ Module ${mod.order}: "${mod.title}" (${mod.theory.length} theory blocks, practice: ${mod.practice ? "yes" : "no"})`);
    }
  }

  console.log("\nDone! Course 1 seeded.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
