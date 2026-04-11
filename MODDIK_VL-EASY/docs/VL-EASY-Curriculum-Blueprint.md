# VL-EASY Complete Curriculum Blueprint

> **Product**: VL-EASY — Virtual FPGA Learning Platform
> **Team**: MODDIK | AMD Slingshot
> **Version**: 1.0 | March 2026
> **Target Audience**: College students (ECE/CSE) — Beginner to Advanced
> **Total Duration**: ~53 hours across 10 courses, 34 modules
> **Total Quiz Questions**: 235 across 11 quizzes

---

## Table of Contents

- [Curriculum Overview](#curriculum-overview)
- [Course 1: Digital Logic Fundamentals](#course-1-digital-logic-fundamentals)
  - [Module 1.1: Introduction to Digital Systems](#module-11-introduction-to-digital-systems)
  - [Module 1.2: Logic Gates & Truth Tables](#module-12-logic-gates--truth-tables)
  - [Module 1.3: Boolean Algebra & Simplification](#module-13-boolean-algebra--simplification)
  - [Module 1.4: Number Representations](#module-14-number-representations)
  - [Module 1.5: Introduction to Verilog HDL](#module-15-introduction-to-verilog-hdl)
- [Course 2: Combinational Circuit Design](#course-2-combinational-circuit-design)
- [Course 3: Sequential & Advanced Design](#course-3-sequential--advanced-design)
- [Course 4: Finite State Machine Design](#course-4-finite-state-machine-design)
- [Course 5: Memory & Storage Design](#course-5-memory--storage-design)
- [Course 6: Clock Management & Timing](#course-6-clock-management--timing)
- [Course 7: FPGA I/O & Interfaces](#course-7-fpga-io--interfaces)
- [Course 8: Verification & Testbench](#course-8-verification--testbench)
- [Course 9: Pipelining & Performance](#course-9-pipelining--performance)
- [Course 10: SoC Basics & Integration](#course-10-soc-basics--integration)

---

## Curriculum Overview

| # | Course | Level | Modules | Hours | XP |
|---|--------|-------|---------|-------|----|
| 1 | Digital Logic Fundamentals | Beginner | 5 | 6 hrs | 500 XP |
| 2 | Combinational Circuit Design | Intermediate | 4 | 5 hrs | 600 XP |
| 3 | Sequential & Advanced Design | Advanced | 4 | 7 hrs | 900 XP |
| 4 | Finite State Machine Design | Intermediate | 3 | 5 hrs | 700 XP |
| 5 | Memory & Storage Design | Intermediate | 3 | 5 hrs | 700 XP |
| 6 | Clock Management & Timing | Intermediate | 3 | 4 hrs | 600 XP |
| 7 | FPGA I/O & Interfaces | Intermediate | 3 | 5 hrs | 700 XP |
| 8 | Verification & Testbench | Intermediate | 3 | 5 hrs | 700 XP |
| 9 | Pipelining & Performance | Advanced | 3 | 5 hrs | 850 XP |
| 10 | SoC Basics & Integration | Advanced | 3 | 6 hrs | 950 XP |

**Totals**: 34 modules | ~53 hours | 7,200 XP

---

## Course 1: Digital Logic Fundamentals

> **Level**: Beginner
> **Duration**: ~6 hours
> **Modules**: 5
> **Total XP**: 500 XP
> **Prerequisites**: None — this is the entry point for all learners
> **Recommended Background**: Basic mathematics (algebra), familiarity with computers at a user level

### Learning Outcomes

Upon completing Course 1, students will be able to:

1. Explain the fundamental difference between analog and digital signal representations and justify why digital systems dominate modern electronics.
2. Convert numbers fluently between binary, octal, decimal, and hexadecimal bases, and write correct Verilog numeric literals in each base.
3. Draw and analyze all seven fundamental logic gates (AND, OR, NOT, NAND, NOR, XOR, XNOR), construct their truth tables, and implement them in both gate-level and behavioral Verilog.
4. Apply Boolean algebra laws and theorems to simplify logic expressions, and use Karnaugh maps of up to four variables to derive minimized sum-of-products forms.
5. Represent signed and unsigned integers in binary including two's complement notation, detect arithmetic overflow, and perform basic arithmetic operations in Verilog.
6. Write syntactically correct Verilog modules with proper port declarations, wire and reg data types, combinational always blocks, and simple testbenches using initial blocks and `$monitor`.

---

### Module 1.1: Introduction to Digital Systems

> **Duration**: ~60 minutes
> **XP**: 75 XP
> **Theory Blocks**: 6
> **Practice Exercise**: Number base conversion drill

---

#### Theory Block 1.1.1 — What Is a Digital System?

Electronics can be broadly divided into two worlds: **analog** and **digital**. An analog signal is one that varies continuously over a range of values. The voltage on a microphone wire, for example, mirrors the continuous pressure waves of sound — it can take any value between its minimum and maximum, and the exact instantaneous voltage carries information. Analog systems are powerful for representing natural phenomena, but they are extraordinarily susceptible to noise. Any small disturbance — electromagnetic interference from a nearby motor, thermal noise from resistors, or signal degradation along a cable — permanently corrupts the data, because there is no way to distinguish the "intended" voltage from a slightly different "corrupted" voltage.

A **digital signal**, by contrast, is intentionally restricted to a finite set of discrete levels. In binary digital systems — the foundation of virtually all modern computers and FPGAs — only two voltage levels carry meaning. A voltage in the range of roughly 0 V to 0.8 V is interpreted as logic **LOW** (Boolean 0), and a voltage in the range of roughly 2 V to 3.3 V (for 3.3 V CMOS logic) is interpreted as logic **HIGH** (Boolean 1). The range in between is undefined and should not occur in a correctly designed system. This two-level abstraction confers an enormous advantage: noise only matters if it is large enough to push a signal from one valid region to the other. Because typical noise amplitudes are tens of millivolts, not hundreds of millivolts, digital circuits tolerate noise that would completely destroy an analog signal. Moreover, digital circuits can **regenerate** clean signals at every stage — each logic gate reconstructs a full-swing output regardless of how degraded its input was, as long as the input was clearly in one region or the other.

The consequence of this noise immunity is that digital systems can be made arbitrarily complex without accumulated error. A processor executing a billion additions per second produces an exact result each time, whereas an analog circuit performing the same computation would accumulate rounding and noise errors rapidly. This property — perfect reproducibility — is why every modern communication system, storage device, and computing platform is fundamentally digital.

[IMAGE: Side-by-side waveform diagram showing a continuous analog sine wave versus a clean square-wave digital signal with highlighted noise margins, VOH, VOL, VIH, VIL labels]

---

#### Theory Block 1.1.2 — Binary: The Language of Digital Circuits

Digital circuits represent information using binary digits, called **bits**. Each bit stores exactly one of two values: 0 or 1. Groups of bits represent larger quantities. A group of 8 bits is called a **byte**, a group of 4 bits is a **nibble**, and groups of 16, 32, and 64 bits are called words, double-words, and quad-words respectively in common usage.

The **binary number system** uses base 2, meaning each digit position represents a power of 2. Just as the decimal number 472 means 4×10² + 7×10¹ + 2×10⁰, the binary number 1011 means 1×2³ + 0×2² + 1×2¹ + 1×2⁰ = 8 + 0 + 2 + 1 = 11 in decimal.

The rightmost bit is called the **Least Significant Bit (LSB)** and the leftmost bit is the **Most Significant Bit (MSB)**. This naming is analogous to decimal, where the rightmost digit is the ones place (least significant) and leftmost is the most significant.

**Converting decimal to binary** is done by repeated division by 2, collecting remainders:

```
Convert 47 (decimal) to binary:
47 ÷ 2 = 23 remainder 1   ← LSB
23 ÷ 2 = 11 remainder 1
11 ÷ 2 =  5 remainder 1
 5 ÷ 2 =  2 remainder 1
 2 ÷ 2 =  1 remainder 0
 1 ÷ 2 =  0 remainder 1   ← MSB

Reading remainders bottom-to-top: 47₁₀ = 101111₂
Verification: 32 + 0 + 8 + 4 + 2 + 1 = 47 ✓
```

**Converting binary to decimal** is done by summing the place values of all positions that hold a 1:

```
1 0 1 1 0 1
↓ ↓ ↓ ↓ ↓ ↓
32 0 8 4 0 1  → 32 + 8 + 4 + 1 = 45₁₀
```

Understanding binary arithmetic is essential because every value stored in an FPGA — whether it represents a pixel color, an audio sample, a sensor reading, or a memory address — is ultimately a binary number.

[IMAGE: Place value chart for an 8-bit binary number 10110110 showing 128, 64, 32, 16, 8, 4, 2, 1 columns with 1s and 0s highlighted, and the decimal sum 182 shown below]

---

#### Theory Block 1.1.3 — Hexadecimal and Octal

While binary is the native language of digital hardware, writing long binary strings is error-prone for humans. Imagine specifying the color red in 24-bit binary: `111111110000000000000000`. Engineers therefore use **hexadecimal** (base 16) as a compact shorthand.

Hexadecimal uses 16 symbols: 0–9 and A–F, where A=10, B=11, C=12, D=13, E=14, F=15. The key insight is that exactly four binary bits map to exactly one hex digit, making conversion trivial:

| Binary | Hex | Decimal |
|--------|-----|---------|
| 0000   | 0   | 0       |
| 0001   | 1   | 1       |
| 0010   | 2   | 2       |
| 0011   | 3   | 3       |
| 0100   | 4   | 4       |
| 0101   | 5   | 5       |
| 0110   | 6   | 6       |
| 0111   | 7   | 7       |
| 1000   | 8   | 8       |
| 1001   | 9   | 9       |
| 1010   | A   | 10      |
| 1011   | B   | 11      |
| 1100   | C   | 12      |
| 1101   | D   | 13      |
| 1110   | E   | 14      |
| 1111   | F   | 15      |

To convert binary to hex, group bits in fours from the right and replace each group with its hex digit:

```
Binary:   1111  1110  0000  0000  0000  0000
Hex:        F     E     0     0     0     0
Result: 0xFE0000  (the color red in 24-bit RGB)
```

Hexadecimal numbers are written with a `0x` prefix in C/Verilog-style notation, or with an `h` prefix in other contexts. The 24-bit red example 1111 1110 0000 0000 0000 0000₂ = FE0000₁₆ is dramatically more readable.

**Octal** (base 8) uses digits 0–7 and groups binary bits in threes. It was common in older PDP-era systems and still appears in Unix file permissions (`chmod 755`). Each octal digit maps to three bits. Conversion follows the same grouping strategy:

```
Binary:  001  111  011
Octal:     1    7    3  → 173₈
```

Converting between hex and decimal requires treating hex as a positional number system with base 16: the number 2AF₁₆ = 2×256 + 10×16 + 15 = 512 + 160 + 15 = 687₁₀.

[IMAGE: Conversion flowchart showing Binary ↔ Hex (group 4 bits), Binary ↔ Octal (group 3 bits), and Decimal ↔ Binary (repeated division/multiplication), with example 0xA3 = 163 worked through]

---

#### Theory Block 1.1.4 — Verilog Numeric Literals

In Verilog HDL, numeric constants follow a specific syntax that explicitly specifies the bit-width and the radix. Understanding this syntax from the start prevents a large class of simulation and synthesis bugs.

The full format is: `<size>'<radix><value>`

- `<size>` is the number of bits (a decimal integer)
- `<radix>` is `b` (binary), `o` (octal), `d` (decimal), or `h` (hexadecimal) — case insensitive
- `<value>` is the number in that base, with `_` allowed as a visual separator (ignored by tools)

Examples:

```verilog
// 4-bit binary literal for decimal 5
4'b0101

// 8-bit hexadecimal literal for decimal 255
8'hFF

// 8-bit decimal literal (base-10 value stored in 8 bits)
8'd200

// 12-bit hexadecimal with underscore separator for readability
12'hA_3F

// 32-bit literal using hex — very common for 32-bit registers
32'h0000_00FF

// Unsized literal — width inferred from context (avoid when possible)
'hFF

// X (unknown) and Z (high-impedance) values are valid in simulation
4'bxxxx   // all bits unknown
4'bzzzz   // all bits high-impedance (tri-state)
```

When the specified bit width is wider than the value, Verilog zero-extends on the left (or sign-extends if the MSB of the value is 1 and the radix is signed, but unsigned radices always zero-extend). When the specified width is **narrower** than the value, the most significant bits are **silently truncated** — this is a common source of bugs. For example, `4'hFF` is `8'hFF` truncated to 4 bits, giving `4'hF` (1111).

Always specify the width explicitly for signals used in actual design code. Unsized literals are acceptable only in simple testbenches or parameter calculations.

---

#### Theory Block 1.1.5 — Why FPGAs? The Programmable Hardware Paradigm

A **Field-Programmable Gate Array (FPGA)** is an integrated circuit that can be configured by the user after manufacturing to implement virtually any digital circuit. The word "field-programmable" means you can program it in the field (at your lab bench, not at the chip factory). This contrasts with an **Application-Specific Integrated Circuit (ASIC)**, which is permanently fabricated to implement one fixed function.

FPGAs achieve reconfigurability through a fabric of programmable logic blocks connected by a programmable interconnect network. Each logic block typically contains **Look-Up Tables (LUTs)** — small memories that can implement any Boolean function of their inputs — along with flip-flops for sequential logic. The LUTs and interconnects are configured by loading a **bitstream** (a binary configuration file) into on-chip SRAM cells. When you write Verilog and run synthesis and place-and-route tools, you are ultimately generating this bitstream.

The FPGA workflow contrasts sharply with software programming. A CPU executes instructions sequentially (or with limited parallelism via superscalar execution). An FPGA implements your logic as actual hardware: if you describe a 1000-bit adder, the FPGA configures 1000 actual adder circuits operating simultaneously. This massive spatial parallelism is what makes FPGAs attractive for signal processing, cryptography, video processing, and protocol acceleration.

The **Basys 3** board, used in VL-EASY's virtual workspace, is based on the Xilinx Artix-7 FPGA (XC7A35T). It contains 33,280 logic cells, 1,800 Kbits of block RAM, 5 clock management tiles, and a wide variety of I/O — switches, buttons, 7-segment displays, VGA output, and USB-UART. Throughout this curriculum, you will learn to describe digital circuits in Verilog and see them running on a virtual model of this exact board.

[IMAGE: Block diagram of an FPGA showing the array of CLBs (Configurable Logic Blocks), interconnect routing channels, I/O banks around the perimeter, and the internal structure of one CLB showing a 6-input LUT, carry chain, and D flip-flop]

---

#### Theory Block 1.1.6 — The Digital Design Flow

Before writing your first line of Verilog, it helps to understand where that code fits in the larger design process. The digital design flow for FPGAs consists of several well-defined stages, each performed by a specific tool:

1. **RTL Design (Register-Transfer Level)**: The engineer writes Verilog (or VHDL) code that describes the circuit at a behavioral/structural level — what data flows between registers, and what operations transform it. This is what you will write in VL-EASY.

2. **Simulation**: Before touching hardware, a simulator (Icarus Verilog, Verilator, ModelSim) compiles the RTL and runs a testbench — a Verilog file that applies stimulus and checks responses. Simulation catches logical bugs cheaply.

3. **Synthesis**: A synthesis tool (Yosys, Vivado Synthesis) translates RTL Verilog into a **netlist** — a description of which logic gates are needed and how they connect. The synthesizer maps your code to technology-specific primitives (LUTs, flip-flops, DSP blocks).

4. **Place and Route (PnR)**: The place-and-route tool (nextpnr, Vivado Implementation) assigns each synthesized primitive to a physical location on the FPGA die and routes the wires between them through the programmable interconnect. Timing analysis is performed here to ensure signals propagate fast enough to meet clock frequency requirements.

5. **Bitstream Generation**: The final placed-and-routed design is converted into a bitstream file (`.bit`) that configures the FPGA's SRAM cells.

6. **Programming**: The bitstream is loaded into the FPGA via JTAG, SPI flash, or USB. The circuit immediately begins operating.

VL-EASY automates steps 2–5 in the background using Icarus Verilog for simulation, Yosys for synthesis, and nextpnr for place-and-route. You write RTL; the platform handles the rest.

---

#### Practice Exercise 1.1 — Number Base Conversion Drill

Complete the following conversion table without using a calculator. Show your work for each conversion.

| Decimal | Binary (8-bit) | Hexadecimal | Octal |
|---------|----------------|-------------|-------|
| 42      | ?              | ?           | ?     |
| ?       | 11001010       | ?           | ?     |
| ?       | ?              | 0xB7        | ?     |
| 255     | ?              | ?           | ?     |
| 100     | ?              | ?           | ?     |

Write a Verilog module that declares five 8-bit parameters with the values from the Decimal column, using binary, hex, decimal, octal, and binary literals respectively:

```verilog
// Starter code: fill in the correct literal for each parameter
module number_literals;
  // Declare each value using the specified radix
  parameter [7:0] VAL_A = 8'b????????;   // 42 in binary
  parameter [7:0] VAL_B = 8'h??;         // 42 in hex
  parameter [7:0] VAL_C = 8'd??;         // 42 in decimal
  parameter [7:0] VAL_D = 8'o??;         // 42 in octal
  parameter [7:0] VAL_E = 8'hFF;         // 255 in hex (done for you)

  initial begin
    $display("VAL_A = %0d (should be 42)", VAL_A);
    $display("VAL_B = %0d (should be 42)", VAL_B);
    $display("VAL_C = %0d (should be 42)", VAL_C);
    $display("VAL_D = %0d (should be 42)", VAL_D);
    $display("VAL_E = %0d (should be 255)", VAL_E);
  end
endmodule
```

---

### Module 1.2: Logic Gates & Truth Tables

> **Duration**: ~70 minutes
> **XP**: 100 XP
> **Theory Blocks**: 7
> **Practice Exercise**: Gate-level 4-bit comparator

---

#### Theory Block 1.2.1 — The Building Blocks: What Is a Logic Gate?

A **logic gate** is an electronic circuit that implements a Boolean function: it takes one or more binary inputs and produces a single binary output according to a fixed logical rule. Logic gates are the fundamental building blocks from which all digital circuits — from a simple multiplexer to a billion-transistor processor — are constructed.

At the transistor level, logic gates are typically implemented using **CMOS** (Complementary Metal-Oxide-Semiconductor) technology, which pairs NMOS and PMOS transistors. The NMOS network pulls the output to ground (logic 0) when the function is false, while the PMOS network pulls the output to the supply voltage (logic 1) when the function is true. CMOS gates are extremely power-efficient because they only draw significant current during switching transitions, not while holding a static value.

For FPGA design, however, you almost never think about transistors. Logic gates are the abstraction layer you work with in gate-level Verilog, and LUTs are the physical implementation beneath them. A single 6-input LUT can implement any Boolean function of up to 6 inputs — meaning a NAND gate and a full adder cost exactly the same in LUT resources, because both require just one LUT.

The seven fundamental gates you must master are: AND, OR, NOT (inverter), NAND, NOR, XOR, and XNOR. Every other digital function — adders, multiplexers, decoders, flip-flops — is built from combinations of these primitives.

---

#### Theory Block 1.2.2 — AND and OR Gates

The **AND gate** produces a HIGH output if and only if **all** of its inputs are HIGH. For a two-input AND gate with inputs A and B:

| A | B | Y = A AND B |
|---|---|-------------|
| 0 | 0 | 0           |
| 0 | 1 | 0           |
| 1 | 0 | 0           |
| 1 | 1 | 1           |

In Boolean algebra, AND is written as multiplication: Y = A·B or simply Y = AB. The AND function generalizes to any number of inputs: a three-input AND gate produces HIGH only when A=1, B=1, and C=1 simultaneously.

The **OR gate** produces a HIGH output if **at least one** input is HIGH. For a two-input OR gate:

| A | B | Y = A OR B |
|---|---|------------|
| 0 | 0 | 0          |
| 0 | 1 | 1          |
| 1 | 0 | 1          |
| 1 | 1 | 1          |

In Boolean algebra, OR is written as addition: Y = A+B. Note that Boolean addition is not ordinary arithmetic: 1+1 = 1 in Boolean logic, not 2.

In Verilog, these are expressed at the gate level using built-in primitives, or behaviorally using operators:

```verilog
// Gate-level primitive instantiation
module and_or_gates (
    input  wire A,
    input  wire B,
    output wire Y_and,
    output wire Y_or
);
    // Verilog built-in gate primitives
    // Syntax: primitive_name (output, input1, input2, ...)
    and gate_and (Y_and, A, B);
    or  gate_or  (Y_or,  A, B);
endmodule
```

```verilog
// Behavioral/dataflow style using operators
module and_or_behavioral (
    input  wire A,
    input  wire B,
    output wire Y_and,
    output wire Y_or
);
    // Continuous assignment with Boolean operators
    assign Y_and = A & B;   // Bitwise AND
    assign Y_or  = A | B;   // Bitwise OR
endmodule
```

Both styles produce identical simulation behavior and identical synthesis results for simple gates. The behavioral style is far more readable and is preferred in professional RTL design.

[IMAGE: Standard ANSI gate symbols for 2-input AND (D-shaped body) and 2-input OR (curved body with pointed output), with input/output labels A, B, Y and truth tables displayed beside each]

---

#### Theory Block 1.2.3 — NOT Gate (Inverter)

The **NOT gate**, also called an **inverter**, has a single input and produces its logical complement as output. If the input is HIGH, the output is LOW, and vice versa.

| A | Y = NOT A |
|---|-----------|
| 0 | 1         |
| 1 | 0         |

In Boolean algebra, NOT is written with a bar over the variable: Y = Ā, or sometimes as Y = A'. The NOT operation is also called **complementation** or **inversion**.

The inverter is physically the simplest CMOS gate — just one NMOS and one PMOS transistor. It is also the key to understanding NAND and NOR gates, which are NOT-AND and NOT-OR respectively.

In Verilog:

```verilog
module not_gate (
    input  wire A,
    output wire Y
);
    // Gate-level primitive
    not gate_not (Y, A);

    // Equivalent behavioral assignment
    // assign Y = ~A;   // Bitwise NOT operator in Verilog
endmodule
```

The tilde `~` operator performs bitwise NOT on a vector, inverting every bit independently. On a scalar (1-bit) signal, it is identical to logical NOT. For multi-bit signals: `~4'b1010 = 4'b0101`.

[IMAGE: Inverter symbol — triangle with a bubble at the output — with truth table and the annotation showing that the bubble universally represents inversion in digital schematics]

---

#### Theory Block 1.2.4 — NAND and NOR Gates

**NAND** (NOT-AND) and **NOR** (NOT-OR) are the inverting variants of AND and OR. They are tremendously important in digital design for two reasons: first, they are the cheapest gates to implement in CMOS (NAND is a series PMOS / parallel NMOS topology that maps to fewer transistors than AND); second, they are **functionally complete** — any Boolean function can be implemented using only NAND gates, or using only NOR gates.

The **NAND gate** produces a LOW output only when **all** inputs are HIGH (the opposite of AND):

| A | B | Y = NOT(A AND B) = A NAND B |
|---|---|-----------------------------|
| 0 | 0 | 1                           |
| 0 | 1 | 1                           |
| 1 | 0 | 1                           |
| 1 | 1 | 0                           |

In Boolean algebra: Y = (AB)' or Y = $\overline{AB}$

The **NOR gate** produces a HIGH output only when **all** inputs are LOW (the opposite of OR):

| A | B | Y = NOT(A OR B) = A NOR B |
|---|---|---------------------------|
| 0 | 0 | 1                         |
| 0 | 1 | 0                         |
| 1 | 0 | 0                         |
| 1 | 1 | 0                         |

In Boolean algebra: Y = (A+B)' or Y = $\overline{A+B}$

A useful observation: a NAND gate with both inputs tied together behaves as an inverter. A NOR gate with both inputs tied together also behaves as an inverter. This makes NAND and NOR universal building blocks.

```verilog
module nand_nor_gates (
    input  wire A,
    input  wire B,
    output wire Y_nand,
    output wire Y_nor,
    output wire Y_nand_as_inv  // NAND used as inverter
);
    // Built-in Verilog primitives
    nand gate_nand     (Y_nand,       A, B);
    nor  gate_nor      (Y_nor,        A, B);
    nand gate_as_inv   (Y_nand_as_inv, A, A);  // Both inputs tied to A

    // Equivalent behavioral assignments
    // assign Y_nand       = ~(A & B);
    // assign Y_nor        = ~(A | B);
    // assign Y_nand_as_inv = ~A;
endmodule
```

[IMAGE: ANSI symbols for NAND (AND body with output bubble) and NOR (OR body with output bubble), with their truth tables, plus diagram showing NAND-as-inverter by connecting both inputs]

---

#### Theory Block 1.2.5 — XOR and XNOR Gates

The **XOR** (Exclusive-OR) gate produces a HIGH output when its inputs are **different** from each other. For two inputs, this means exactly one input is HIGH:

| A | B | Y = A XOR B |
|---|---|-------------|
| 0 | 0 | 0           |
| 0 | 1 | 1           |
| 1 | 0 | 1           |
| 1 | 1 | 0           |

In Boolean algebra: Y = A⊕B = A'B + AB'

XOR can also be described as "addition modulo 2" — it gives the sum bit of two binary numbers without the carry. This makes XOR the foundation of binary adders. XOR is also fundamental to parity generation, error detection, and cryptographic operations (the one-time pad cipher is literally XOR of plaintext with a key).

The **XNOR** (Exclusive-NOR, also called XNOR or equivalence gate) produces HIGH when inputs are **equal**:

| A | B | Y = A XNOR B |
|---|---|--------------|
| 0 | 0 | 1            |
| 0 | 1 | 0            |
| 1 | 0 | 0            |
| 1 | 1 | 1            |

In Boolean algebra: Y = (A⊕B)' = AB + A'B'

XNOR is useful for equality comparators: a multi-bit equality check `A == B` can be built as an AND of XNOR gates, one per bit position.

```verilog
module xor_xnor_gates (
    input  wire A,
    input  wire B,
    output wire Y_xor,
    output wire Y_xnor
);
    // Gate-level primitives
    xor  gate_xor  (Y_xor,  A, B);
    xnor gate_xnor (Y_xnor, A, B);

    // Behavioral equivalents
    // assign Y_xor  = A ^ B;    // ^ is Verilog XOR operator
    // assign Y_xnor = ~(A ^ B); // or use ~^ which is XNOR
    // assign Y_xnor = A ~^ B;   // Alternative: ~^ or ^~ both work as XNOR
endmodule
```

For multi-bit vectors, `^` performs bitwise XOR (each output bit is the XOR of the corresponding input bits). The **reduction XOR** operator `^A` reduces an N-bit vector to a single bit that is the XOR of all bits — this is exactly the parity of the vector. A vector has even parity when `^A == 0` and odd parity when `^A == 1`.

[IMAGE: ANSI symbols for XOR (OR body with extra curved line at input) and XNOR (same with output bubble), annotated truth tables, and a 4-bit parity generator showing reduction XOR with arrows]

---

#### Theory Block 1.2.6 — Multi-Input and Multi-Output Gate Combinations

Real circuits are built by connecting multiple gates, where the output of one gate feeds the input of another. When analyzing such networks, you evaluate the circuit from inputs to outputs, one gate at a time, in topological order (no gate is evaluated before all its input gates have been evaluated).

Consider a three-input circuit: Y = (A AND B) OR (NOT C)

```
A ──┐
    AND ──────────┐
B ──┘              OR ── Y
                  │
C ── NOT ─────────┘
```

To build the truth table, enumerate all 2³ = 8 combinations of A, B, C:

| A | B | C | A AND B | NOT C | Y = (A AND B) OR (NOT C) |
|---|---|---|---------|-------|--------------------------|
| 0 | 0 | 0 | 0       | 1     | 1                        |
| 0 | 0 | 1 | 0       | 0     | 0                        |
| 0 | 1 | 0 | 0       | 1     | 1                        |
| 0 | 1 | 1 | 0       | 0     | 0                        |
| 1 | 0 | 0 | 0       | 1     | 1                        |
| 1 | 0 | 1 | 0       | 0     | 0                        |
| 1 | 1 | 0 | 1       | 1     | 1                        |
| 1 | 1 | 1 | 1       | 0     | 1                        |

In Verilog, this entire network collapses to a single assign statement:

```verilog
module three_input_network (
    input  wire A,
    input  wire B,
    input  wire C,
    output wire Y
);
    // Intermediate signals for readability (optional but good practice)
    wire AB;      // Output of AND gate
    wire not_C;   // Output of NOT gate

    assign AB    = A & B;   // AND
    assign not_C = ~C;      // NOT
    assign Y     = AB | not_C; // OR

    // Or equivalently in a single line:
    // assign Y = (A & B) | (~C);
endmodule
```

Intermediate wire declarations improve readability and allow you to monitor internal signals in simulation. They have no impact on synthesis — the tool produces the same netlist either way.

---

#### Theory Block 1.2.7 — Gate Delays and Propagation

In real hardware, logic gates do not respond instantaneously to input changes. Every gate has a **propagation delay** — the time from when an input changes to when the output stabilizes at its new value. This delay arises from the finite time required for transistors to switch and for capacitances on the wire to charge or discharge.

Two delay parameters are commonly specified:

- **t_pHL**: Propagation delay for the output transitioning from High to Low
- **t_pLH**: Propagation delay for the output transitioning from Low to High

These are typically unequal because the NMOS and PMOS transistors in a CMOS gate have different drive strengths. The average propagation delay t_pd = (t_pHL + t_pLH) / 2 is used for first-order analysis.

In a circuit with multiple gates in series, the **critical path** is the path from input to output with the greatest total delay. The critical path determines the maximum operating frequency: the clock period must be greater than the critical path delay (plus setup time margins). If the critical path delay is 5 ns, the maximum clock frequency is approximately 200 MHz.

In Verilog simulation, you can add delay annotations using `#` syntax (for simulation only — synthesizers ignore these):

```verilog
// Simulation-only delay model
// This module demonstrates delay annotation; NOT synthesizable
module delayed_and (
    input  wire A,
    input  wire B,
    output wire Y
);
    // #2 means 2 simulation time units of delay
    assign #2 Y = A & B;
endmodule

// Testbench demonstrating propagation delay in simulation
module tb_delayed_and;
    reg  A, B;
    wire Y;

    delayed_and dut (.A(A), .B(B), .Y(Y));

    initial begin
        $monitor("t=%0t A=%b B=%b Y=%b", $time, A, B, Y);
        A = 0; B = 0;
        #5  A = 1; B = 1;  // At t=5, both inputs go high
        // Y will go high at t=7 (t=5 + 2ns delay)
        #5  A = 0;         // At t=10, A goes low
        // Y will go low at t=12
        #10 $finish;
    end
endmodule
```

[IMAGE: Timing waveform diagram showing input A, input B, and output Y for a gate with 2-unit propagation delay, with arrows labeling t_pHL and t_pLH transitions]

---

#### Practice Exercise 1.2 — Gate-Level 4-Bit Equality Comparator

Using only XNOR gates and an AND gate, implement a 4-bit equality comparator. The circuit should assert output EQ=1 when the two 4-bit inputs A[3:0] and B[3:0] are equal, and EQ=0 otherwise.

```verilog
// Starter code: complete the module
// Hint: A == B when every corresponding bit pair is equal
// Use one XNOR per bit, then AND all four XNOR outputs together

module comparator_4bit (
    input  wire [3:0] A,
    input  wire [3:0] B,
    output wire       EQ
);
    // Declare intermediate wires for each bit comparison
    wire eq_bit3, eq_bit2, eq_bit1, eq_bit0;

    // TODO: Instantiate four XNOR gates, one per bit position
    // xnor gate_name (output, input1, input2);
    xnor xnor3 (eq_bit3, A[3], B[3]);
    // ... complete for bits 2, 1, 0

    // TODO: AND all four equality signals together
    // and gate_name (output, in0, in1, in2, in3);
    // Note: Verilog and/nand/or/nor primitives accept variable numbers of inputs

    // BONUS: Implement the same using a single assign statement
    // assign EQ = (A == B);
    // This is valid behavioral Verilog — verify it matches your gate-level version

endmodule

// Testbench
module tb_comparator_4bit;
    reg  [3:0] A, B;
    wire       EQ;

    comparator_4bit dut (.A(A), .B(B), .EQ(EQ));

    initial begin
        $monitor("A=%h B=%h EQ=%b", A, B, EQ);
        A = 4'h5; B = 4'h5; #10;  // Equal — expect EQ=1
        A = 4'hA; B = 4'h5; #10;  // Not equal — expect EQ=0
        A = 4'hF; B = 4'hF; #10;  // Equal — expect EQ=1
        A = 4'h0; B = 4'h1; #10;  // Not equal — expect EQ=0
        $finish;
    end
endmodule
```

---

### Module 1.3: Boolean Algebra & Simplification

> **Duration**: ~75 minutes
> **XP**: 100 XP
> **Theory Blocks**: 6
> **Practice Exercise**: K-map minimization and Verilog implementation

---

#### Theory Block 1.3.1 — Boolean Algebra Fundamentals

**Boolean algebra** is the mathematical system underlying all digital logic. Introduced by George Boole in 1854 and later applied to switching circuits by Claude Shannon in his landmark 1937 MIT thesis, Boolean algebra provides the formal rules for manipulating logic expressions. Mastery of these rules lets you simplify complex circuits — reducing gate count, power consumption, and propagation delay.

Boolean algebra operates on variables that can take only two values: 0 (false) and 1 (true). The three fundamental operations are AND (·), OR (+), and NOT (overline or prime). All other logical operations can be derived from these three.

**Basic identities** — trivially true for any variable A:

| Identity | AND form | OR form |
|----------|----------|---------|
| Identity element | A · 1 = A | A + 0 = A |
| Null (annihilator) | A · 0 = 0 | A + 1 = 1 |
| Idempotent | A · A = A | A + A = A |
| Complement | A · A' = 0 | A + A' = 1 |
| Involution | (A')' = A | (A')' = A |

These identities are not assumed — they follow from the definition of Boolean operations. You should verify each by substituting A=0 and A=1.

**Commutativity**: The order of operands does not matter.
- A · B = B · A
- A + B = B + A

**Associativity**: The grouping of operands does not matter.
- (A · B) · C = A · (B · C)
- (A + B) + C = A + (B + C)

**Distributivity**: AND distributes over OR, and OR distributes over AND.
- A · (B + C) = A·B + A·C (AND distributes over OR — familiar from regular algebra)
- A + (B · C) = (A + B) · (A + C) (OR distributes over AND — **not** like regular algebra!)

The second distributive law is the one that surprises students from regular algebra. Verify it: substitute A=0, B=1, C=1. Left side: 0 + (1·1) = 0 + 1 = 1. Right side: (0+1)·(0+1) = 1·1 = 1. ✓

---

#### Theory Block 1.3.2 — Key Theorems: Absorption and Consensus

Beyond the basic identities, several higher-level theorems are extremely useful for simplification:

**Absorption theorem**: A term can absorb a more complex term.
- A + AB = A (proof: A + AB = A(1 + B) = A·1 = A)
- A · (A + B) = A (proof: A·A + A·B = A + AB = A by absorption above)

The first form says: if A is true, then "A OR (A AND B)" is also true — regardless of B. So the AB term adds nothing. Similarly, if A is already included in a product, the more-complex product (A+B) adds nothing.

**Consensus theorem**: A redundant term can be eliminated.
- AB + A'C + BC = AB + A'C (the BC term is redundant)
- (A+B)(A'+C)(B+C) = (A+B)(A'+C) (dual form)

Proof of the consensus theorem: BC = BC·1 = BC·(A+A') = ABC + A'BC. The first part (ABC) is covered by AB, and the second (A'BC) is covered by A'C. So BC is fully covered and can be deleted.

These theorems allow algebraic reduction of logic expressions before implementation. In practice, Karnaugh maps (covered next) provide a more systematic approach for expressions with up to 4–6 variables.

In Verilog, a simplified expression directly translates to fewer logic levels, which means lower propagation delay:

```verilog
// Unsimplified: Y = AB + A'C + BC
// By consensus theorem: Y = AB + A'C
module consensus_example (
    input  wire A, B, C,
    output wire Y_unsimplified,
    output wire Y_simplified
);
    // Both of these should produce identical truth tables
    assign Y_unsimplified = (A & B) | (~A & C) | (B & C);
    assign Y_simplified   = (A & B) | (~A & C);

    // The synthesizer will likely simplify Y_unsimplified automatically,
    // but writing simplified RTL is good practice and aids readability.
endmodule
```

---

#### Theory Block 1.3.3 — DeMorgan's Theorems

**DeMorgan's theorems** are the most practically important Boolean theorems for circuit design. They describe how to push a complementation through an AND or OR:

- **Theorem 1**: $\overline{A \cdot B} = \bar{A} + \bar{B}$ — the complement of a product is the sum of complements
- **Theorem 2**: $\overline{A + B} = \bar{A} \cdot \bar{B}$ — the complement of a sum is the product of complements

In words: **break the bar, change the operation**. If you have NOT(AND), it becomes OR of NOTs. If you have NOT(OR), it becomes AND of NOTs.

DeMorgan's theorems are critical for three reasons:

1. **NAND/NOR implementation**: A NAND gate computes $\overline{AB}$. By DeMorgan's theorem, $\overline{AB} = \bar{A} + \bar{B}$. So a NAND gate implements the OR of inverted inputs. This lets you convert AND-OR logic to NAND-NAND logic (which uses fewer transistors in CMOS).

2. **Expression conversion**: You can convert any SOP (Sum of Products) expression to NOR-based logic, or any POS (Product of Sums) to NAND-based logic, by applying DeMorgan's.

3. **Bubble pushing**: In schematics, inverting bubbles can be "pushed" through gates by converting AND to OR or vice versa — this is a schematic-level application of DeMorgan's theorems.

Generalizations to more than two variables:
- $\overline{A \cdot B \cdot C \cdots} = \bar{A} + \bar{B} + \bar{C} + \cdots$
- $\overline{A + B + C + \cdots} = \bar{A} \cdot \bar{B} \cdot \bar{C} \cdots$

Example: Simplify $\overline{\bar{A}B + C}$

```
Step 1: Apply DeMorgan to the outer complement
= (Ā·B)' · C'     (complement of sum = product of complements)

Step 2: Apply DeMorgan to (Ā·B)'
= (A + B') · C'   (complement of product = sum of complements, Ā' = A)

Step 3: Distribute
= AC' + B'C'
```

```verilog
// Verify DeMorgan's theorem in simulation
module demorgan_verify (
    input  wire A, B,
    output wire lhs1, rhs1,  // ~(A & B) vs (~A | ~B)
    output wire lhs2, rhs2   // ~(A | B) vs (~A & ~B)
);
    assign lhs1 = ~(A & B);    // NAND
    assign rhs1 = (~A) | (~B); // OR of complements — must equal lhs1
    assign lhs2 = ~(A | B);    // NOR
    assign rhs2 = (~A) & (~B); // AND of complements — must equal lhs2
    // In simulation, lhs1==rhs1 and lhs2==rhs2 for all A,B combinations
endmodule
```

[IMAGE: Visual proof of DeMorgan's theorem — NAND gate redrawn as OR-with-inverted-inputs, and NOR gate redrawn as AND-with-inverted-inputs, showing the equivalence with bubble notation]

---

#### Theory Block 1.3.4 — Karnaugh Maps: 2-Variable and 3-Variable

**Karnaugh maps** (K-maps), invented by Maurice Karnaugh in 1953, are a graphical technique for minimizing Boolean functions of up to about 6 variables. K-maps exploit the human eye's ability to recognize patterns, making the minimization process systematic and error-resistant compared to purely algebraic methods.

The key principle behind K-maps is the **adjacency rule**: two minterms that differ in exactly one variable can be combined using the complement identity: AX + AX' = A. The K-map is arranged so that geometrically adjacent cells (horizontally or vertically adjacent, including wrap-around at the edges) differ in exactly one variable. Therefore, **groups of adjacent 1s in the K-map correspond directly to simplified product terms**.

**2-Variable K-Map** (4 cells):

For a function of A and B, the 4 minterms (m0 through m3) are arranged as:

```
      B=0   B=1
A=0 |  m0  |  m1  |
A=1 |  m2  |  m3  |
```

Each cell holds a 0 or 1 according to the function's truth table. Groups of size 1, 2, or 4 can be circled. A group of 2 eliminates one variable; a group of 4 eliminates two variables (giving a constant 1).

**3-Variable K-Map** (8 cells):

For a function of A, B, C, we use a 2×4 grid where the columns are ordered in **Gray code** (00, 01, 11, 10) to ensure adjacency:

```
       BC=00  BC=01  BC=11  BC=10
A=0  |   m0  |  m1  |  m3  |  m2  |
A=1  |   m4  |  m5  |  m7  |  m6  |
```

Valid group sizes are powers of 2: 1, 2, 4, 8. Groups must be rectangular. The map wraps around — the leftmost column is adjacent to the rightmost column, and the top row is adjacent to the bottom row.

Example: Minimize F(A,B,C) = Σm(1,2,3,5,7) (sum of minterms)

```
       BC=00  BC=01  BC=11  BC=10
A=0  |   0  |   1  |   1  |   1  |
A=1  |   0  |   1  |   1  |   0  |
```

Groups:
- m1, m3, m5, m7 (column BC=01 and BC=11 — all rows): B = 1 (group of 4, eliminates A and C)
- m2, m3 (A=0, BC=10 and BC=11): A=0, B=1 and A=0, C=1 — actually m2,m3 share A=0,C varies... let me re-examine.

Corrected: m1(001), m3(011), m5(101), m7(111) all have C=1. That is a group of 4 in the C=1 column (BC=01 and BC=11 columns): F = C covers all four. Also m2(010) and m3(011) share A=0,B=1 — that is a group of 2: F term = A'B. But m3 is already covered. So the minimum cover is: **F = C + A'B**. Verify: C=1 covers m1,m3,m5,m7. A'B covers m2 (A=0,B=1,C=0). Together: m1,m2,m3,m5,m7. ✓

```verilog
// Minimized function from K-map: F = C + A'B
module kmap_3var (
    input  wire A, B, C,
    output wire F
);
    assign F = C | (~A & B);
endmodule
```

[IMAGE: Completed 3-variable K-map showing the two groups circled in different colors, with the corresponding product terms labeled]

---

#### Theory Block 1.3.5 — Karnaugh Maps: 4-Variable

The 4-variable K-map is the most commonly used size in practical design. It covers 16 minterms arranged in a 4×4 grid. Both rows and columns use Gray code ordering:

```
           CD=00  CD=01  CD=11  CD=10
AB=00  |   m0  |  m1  |  m3  |  m2  |
AB=01  |   m4  |  m5  |  m7  |  m6  |
AB=11  |  m12  | m13  | m15  | m14  |
AB=10  |   m8  |  m9  | m11  | m10  |
```

Valid group sizes: 1, 2, 4, 8, 16. The map wraps around both horizontally and vertically. **Corner cells** (m0, m2, m8, m10) form a valid group of 4 when all four are 1s — the wrap-around is both horizontal and vertical simultaneously.

**Finding the minimum SOP expression** (procedure):
1. Plot all 1s in the K-map.
2. Identify **prime implicants**: groups of 1s that are as large as possible (cannot be absorbed into a larger valid group).
3. Identify **essential prime implicants**: prime implicants that are the only cover for at least one minterm.
4. Select essential prime implicants, then cover any remaining uncovered minterms with the fewest additional prime implicants.

Example: F(A,B,C,D) = Σm(0,1,2,3,4,5,10,11,14,15)

```
           CD=00  CD=01  CD=11  CD=10
AB=00  |   1  |   1  |   1  |   1  |
AB=01  |   1  |   1  |   0  |   0  |
AB=11  |   0  |   0  |   1  |   1  |
AB=10  |   0  |   0  |   1  |   1  |
```

Groups:
- m0,m1,m2,m3,m4,m5 (top two rows' left half) — but check: AB=00,CD=00/01/11/10 = m0,m1,m3,m2 (whole top row) and AB=01,CD=00/01 = m4,m5. That is 6 cells, not a power of 2. Let me regroup:
  - **Group 1**: m0,m1,m2,m3 (top row, all 4 columns): AB=00, all CD → term = A'B'
  - **Group 2**: m0,m1,m4,m5 (top-left 2×2): AB=0x, CD=0x → A'C' (A=0,D=0)
  - **Group 3**: m2,m3,m10,m11 (wrap: AB=00,CD=10/11 + AB=10,CD=10/11): B=0,C=1 → B'C
  - **Group 4**: m10,m11,m14,m15 (bottom two rows, right two cols): B=1,C=1 → BC (wait AB=10 and AB=11 means A=1, so these share A=1,C=1: term = AC)

  Let's simplify: A'B' covers m0-m3. A'C' covers m0,m1,m4,m5. AC covers m10,m11,m14,m15.

  Minterms not covered by A'B' or A'C' or AC: check m10(1010), m11(1011): covered by AC (A=1,C=1)? m10=AB=10,CD=10 → A=1,B=0,C=1,D=0 → AC=1·1=1 ✓. m14=AB=11,CD=10 → AC=1 ✓. m15=AB=11,CD=11 → AC=1 ✓.

  Result: **F = A'B' + A'C' + AC** (all minterms covered, verify each).

```verilog
// 4-variable K-map result: F = A'B' + A'C' + AC
module kmap_4var (
    input  wire A, B, C, D,
    output wire F
);
    assign F = (~A & ~B) | (~A & ~C) | (A & C);
    // Note: D does not appear — it was eliminated by the groupings
endmodule
```

[IMAGE: Full 4-variable K-map with the three groups highlighted in different colors, each labeled with its corresponding product term, and arrows showing wrap-around groupings]

---

#### Theory Block 1.3.6 — Verilog assign Statements and Operator Precedence

In Verilog, **continuous assignment** using the `assign` keyword is the primary way to describe combinational logic. An assign statement declares that the left-hand side wire always equals the right-hand expression, re-evaluating whenever any operand changes. This directly models combinational hardware.

**Boolean operators in Verilog** (bitwise, operate on corresponding bits of vectors):

| Operator | Operation | Example |
|----------|-----------|---------|
| `~` | Bitwise NOT | `~A` |
| `&` | Bitwise AND | `A & B` |
| `\|` | Bitwise OR | `A \| B` |
| `^` | Bitwise XOR | `A ^ B` |
| `~^` or `^~` | Bitwise XNOR | `A ~^ B` |
| `~&` | Bitwise NAND | `A ~& B` (rarely used) |
| `~\|` | Bitwise NOR | `A ~\| B` (rarely used) |

**Logical operators** (operate on the boolean value of entire operands, return 1-bit result):

| Operator | Operation | Example |
|----------|-----------|---------|
| `!` | Logical NOT | `!A` |
| `&&` | Logical AND | `A && B` |
| `\|\|` | Logical OR | `A \|\| B` |

For 1-bit signals, bitwise and logical operators are equivalent. For multi-bit signals, logical operators treat the entire vector as a single boolean: `!(4'b1010)` evaluates 4'b1010 as true (nonzero), so the result is 0.

**Operator precedence** (highest to lowest):

```
1. Unary: ~, !, - (negation)
2. ** (power)
3. *, /, %
4. +, -
5. <<, >>, <<<, >>> (shifts)
6. <, <=, >, >=
7. ==, !=, ===, !==
8. & (bitwise AND)
9. ^ (bitwise XOR), ~^ (XNOR)
10. | (bitwise OR)
11. && (logical AND)
12. || (logical OR)
13. ?: (conditional/ternary)
```

When in doubt, use parentheses. The following module illustrates common assign patterns:

```verilog
module assign_examples (
    input  wire [3:0] A,   // 4-bit input
    input  wire [3:0] B,   // 4-bit input
    input  wire       SEL, // 1-bit select
    output wire [3:0] Y1,  // Bitwise AND
    output wire [3:0] Y2,  // Bitwise OR
    output wire [3:0] Y3,  // 2:1 Mux using ternary operator
    output wire       Y4,  // Equality comparison
    output wire       Y5   // Parity of A
);
    assign Y1 = A & B;           // Bitwise AND: each bit of Y1 = A[i] & B[i]
    assign Y2 = A | B;           // Bitwise OR
    assign Y3 = SEL ? A : B;     // Ternary: if SEL==1 then Y3=A, else Y3=B
    assign Y4 = (A == B);        // 1 if all bits match, else 0
    assign Y5 = ^A;              // Reduction XOR: parity of all bits in A
endmodule
```

---

#### Practice Exercise 1.3 — K-Map Minimization and Implementation

Given the following truth table for F(A,B,C,D):

| Row | A | B | C | D | F |
|-----|---|---|---|---|---|
| 0   | 0 | 0 | 0 | 0 | 1 |
| 1   | 0 | 0 | 0 | 1 | 1 |
| 2   | 0 | 0 | 1 | 0 | 0 |
| 3   | 0 | 0 | 1 | 1 | 0 |
| 4   | 0 | 1 | 0 | 0 | 1 |
| 5   | 0 | 1 | 0 | 1 | 1 |
| 6   | 0 | 1 | 1 | 0 | 0 |
| 7   | 0 | 1 | 1 | 1 | 0 |
| 8   | 1 | 0 | 0 | 0 | 1 |
| 9   | 1 | 0 | 0 | 1 | 0 |
| 10  | 1 | 0 | 1 | 0 | 0 |
| 11  | 1 | 0 | 1 | 1 | 0 |
| 12  | 1 | 1 | 0 | 0 | 1 |
| 13  | 1 | 1 | 0 | 1 | 0 |
| 14  | 1 | 1 | 1 | 0 | 0 |
| 15  | 1 | 1 | 1 | 1 | 0 |

1. Draw the 4-variable K-map and fill in the values.
2. Identify all prime implicants and circle the essential ones.
3. Write the minimized SOP expression.
4. Implement it in Verilog and verify with the testbench below.

```verilog
// Starter code: fill in the assign statement after minimizing
module kmap_exercise (
    input  wire A, B, C, D,
    output wire F
);
    // TODO: Replace with your minimized SOP expression
    assign F = /* your answer here */;
endmodule

// Testbench
module tb_kmap_exercise;
    reg  A, B, C, D;
    wire F;
    integer i;

    kmap_exercise dut (.A(A), .B(B), .C(C), .D(D), .F(F));

    // Expected output from truth table
    reg [15:0] expected = 16'b0000_0001_0011_0011;
    // Bit 15=row15, bit 0=row0: F=1 for rows 0,1,4,5,8,12

    initial begin
        $display("Testing K-map exercise...");
        for (i = 0; i < 16; i = i + 1) begin
            {A, B, C, D} = i[3:0];
            #5;
            if (F !== expected[i]) begin
                $display("FAIL row %0d: A=%b B=%b C=%b D=%b F=%b (expected %b)",
                          i, A, B, C, D, F, expected[i]);
            end
        end
        $display("Test complete.");
        $finish;
    end
endmodule
```

---

### Module 1.4: Number Representations

> **Duration**: ~70 minutes
> **XP**: 100 XP
> **Theory Blocks**: 5
> **Practice Exercise**: Two's complement arithmetic and overflow detection

---

#### Theory Block 1.4.1 — Unsigned Binary Representation

An **unsigned binary number** uses all N bits to represent non-negative integers from 0 to 2^N − 1. There is no sign bit — every bit position contributes its place value.

For an N-bit unsigned number B[N-1:0]:

Value = B[N-1]·2^(N-1) + B[N-2]·2^(N-2) + … + B[1]·2^1 + B[0]·2^0

Some important ranges:
- 4-bit unsigned: 0 to 15 (0x0 to 0xF)
- 8-bit unsigned: 0 to 255 (0x00 to 0xFF)
- 16-bit unsigned: 0 to 65,535 (0x0000 to 0xFFFF)
- 32-bit unsigned: 0 to 4,294,967,295 (0x00000000 to 0xFFFFFFFF)

Unsigned arithmetic wraps around (modulo 2^N) when a result exceeds the representable range. For example, in 4-bit arithmetic, 15 + 1 = 0 (not 16), because the carry out of bit 3 is discarded. This is called **unsigned overflow**, and it is often a bug, though it can also be intentionally exploited in counter design.

In Verilog, a `wire` or `reg` with no explicit sign keyword is unsigned by default:

```verilog
module unsigned_arithmetic (
    input  wire [7:0] A,    // 8-bit unsigned input
    input  wire [7:0] B,    // 8-bit unsigned input
    output wire [8:0] SUM,  // 9-bit output to capture carry
    output wire [7:0] DIFF, // 8-bit difference (modular)
    output wire [15:0] PROD // 16-bit product (full precision)
);
    // Addition: promote to 9 bits to capture overflow/carry
    // {1'b0, A} zero-extends A to 9 bits
    assign SUM  = {1'b0, A} + {1'b0, B};

    // Subtraction: wraps around if B > A (unsigned underflow)
    assign DIFF = A - B;

    // Multiplication: result is up to 2N bits wide
    assign PROD = A * B;
endmodule
```

The zero-extension trick `{1'b0, A}` uses Verilog's **concatenation operator** `{}` to prepend a zero bit, widening the operand and capturing the carry-out in the MSB of SUM.

---

#### Theory Block 1.4.2 — Signed Integers and Two's Complement

For signed integers, we need a representation that can hold both positive and negative values while preserving arithmetic consistency (so that the same addition hardware works for both signed and unsigned operands).

The universal standard in modern digital systems is **two's complement**. In an N-bit two's complement number, the MSB is the **sign bit** with a weight of −2^(N-1) (negative weight), and all other bits have their normal positive weights:

Value = −B[N-1]·2^(N-1) + B[N-2]·2^(N-2) + … + B[0]·2^0

For an 8-bit two's complement number:
- 0000 0000 = 0
- 0111 1111 = +127
- 1000 0000 = −128 (MSB contributes −128, no positive bits)
- 1111 1111 = −1 (−128 + 127 = −1)
- 1000 0001 = −127 (−128 + 1)

The range for N-bit two's complement is −2^(N-1) to +2^(N-1) − 1. For 8 bits: −128 to +127. Note the asymmetry: there are more negative values than positive values because zero is in the positive half.

**Finding the two's complement of a number** (negating it):
Method 1: Invert all bits, then add 1.
Method 2: Copy all bits from LSB up to and including the first 1; invert all remaining higher bits.

Example: Negate 0011 0100 (+52):
- Invert: 1100 1011
- Add 1:  1100 1100 = −52

Verification: −128 + 64 + 8 + 4 = −52 ✓

The crucial advantage of two's complement: **subtraction is free**. A − B = A + (−B) = A + (~B + 1). So a hardware adder can perform both addition and subtraction by just inverting the subtrahend and setting the carry-in to 1. This is exactly why CPUs use two's complement — a single ALU handles both operations.

[IMAGE: Number wheel diagram for 4-bit two's complement showing values 0000 through 1111 arranged in a circle, with positive values (0-7) on one half and negative values (-8 to -1) on the other, illustrating the wrap-around and the location of overflow]

---

#### Theory Block 1.4.3 — Overflow Detection in Signed Arithmetic

**Signed overflow** occurs when the mathematical result of an addition or subtraction falls outside the representable range of the format. For N-bit two's complement, overflow occurs when:
- Adding two positive numbers yields a negative result (carry into the sign bit, but not out of it).
- Adding two negative numbers yields a positive result (carry out of the sign bit, but not into it from the MSB-1).
- Subtracting a negative from a positive yields a negative (or vice versa).

Note that you can never overflow by adding numbers of opposite signs (positive + negative ≤ max positive; it always fits).

**Overflow detection rule**: Overflow occurs when the carry **into** the sign bit differs from the carry **out of** the sign bit. Equivalently:

V = C_in[MSB] XOR C_out[MSB]

where C_in[MSB] is the carry entering the sign bit position and C_out[MSB] is the carry out of the entire addition.

Another equivalent rule for signed addition: overflow occurs when both operands have the same sign but the result has a different sign:

V = (A[N-1] AND B[N-1] AND NOT Result[N-1]) OR (NOT A[N-1] AND NOT B[N-1] AND Result[N-1])

```verilog
module signed_adder_8bit (
    input  wire signed [7:0] A,    // 8-bit signed input
    input  wire signed [7:0] B,    // 8-bit signed input
    output wire        [7:0] SUM,  // 8-bit result (may overflow)
    output wire              OVF   // Overflow flag
);
    // Extend to 9 bits to detect overflow
    wire signed [8:0] extended_sum;
    assign extended_sum = {{1{A[7]}}, A} + {{1{B[7]}}, B};
    // {{1{A[7]}}, A} is sign-extension: copies the sign bit one extra position

    assign SUM = extended_sum[7:0];

    // Overflow: the sign bit of the true result (bit 8) differs from bit 7
    assign OVF = extended_sum[8] ^ extended_sum[7];

    // Alternatively: overflow if both inputs same sign but result different sign
    // assign OVF = (A[7] & B[7] & ~SUM[7]) | (~A[7] & ~B[7] & SUM[7]);
endmodule
```

In Verilog, the `signed` keyword on a `wire` or `reg` declaration changes how the synthesizer treats the signal for arithmetic operations and sign extension. Always declare signed signals explicitly to avoid subtle bugs.

---

#### Theory Block 1.4.4 — BCD and Gray Code

Beyond pure binary, two special encoding schemes appear regularly in digital systems:

**Binary-Coded Decimal (BCD)** represents each decimal digit (0–9) as a 4-bit binary number. The decimal number 847 is stored as three separate 4-bit groups: 1000 0100 0111. BCD wastes 6 of the 16 possible 4-bit patterns (the codes 1010 through 1111 are invalid in BCD) and makes binary arithmetic more complex (a BCD adder must add 6 when the result exceeds 9 in any nibble). However, BCD has two major advantages: (1) converting to a decimal display is trivial, and (2) there is no accumulated rounding error when storing and manipulating decimal values, making BCD important in financial and measurement applications.

The Basys 3 board has four 7-segment display digits. To display a 4-digit decimal number, you must decode each decimal digit (in BCD) to the 7 segments. This requires a BCD-to-7-segment decoder — one of the classic introductory FPGA exercises.

**Gray code** (also called reflected binary code) is a sequence of N-bit numbers in which adjacent values differ in exactly one bit. The first few values of 4-bit Gray code are:

| Decimal | Binary | Gray |
|---------|--------|------|
| 0       | 0000   | 0000 |
| 1       | 0001   | 0001 |
| 2       | 0010   | 0011 |
| 3       | 0011   | 0010 |
| 4       | 0100   | 0110 |
| 5       | 0101   | 0111 |
| 6       | 0110   | 0101 |
| 7       | 0111   | 0100 |

The conversion from binary B[N-1:0] to Gray code G[N-1:0] is: G[N-1] = B[N-1]; G[i] = B[i+1] XOR B[i] for i < N-1.

Gray codes are essential in two contexts: (1) **rotary encoders** — mechanical or optical position sensors output Gray code so that a multi-bit transition (where two bits change simultaneously in binary) never causes a momentary wrong reading; (2) **asynchronous FIFOs** — pointers in clock-domain-crossing FIFOs are encoded in Gray code so that only one bit changes per increment, making it safe to sample across clock domains.

```verilog
// Binary to Gray code converter
module bin_to_gray (
    input  wire [3:0] bin,   // 4-bit binary input
    output wire [3:0] gray   // 4-bit Gray code output
);
    assign gray[3] = bin[3];           // MSB is unchanged
    assign gray[2] = bin[3] ^ bin[2];
    assign gray[1] = bin[2] ^ bin[1];
    assign gray[0] = bin[1] ^ bin[0];
    // Compact version: assign gray = bin ^ (bin >> 1);
endmodule

// Gray code to binary converter (reverse process)
module gray_to_bin (
    input  wire [3:0] gray,  // 4-bit Gray code input
    output wire [3:0] bin    // 4-bit binary output
);
    assign bin[3] = gray[3];
    assign bin[2] = bin[3]  ^ gray[2];
    assign bin[1] = bin[2]  ^ gray[1];
    assign bin[0] = bin[1]  ^ gray[0];
    // Note: the reverse is sequential (each bit depends on the previous),
    // so it cannot be written as a simple shift-XOR
endmodule
```

[IMAGE: Gray code wheel for 3-bit values arranged in a circle, showing that adjacent values differ by exactly one bit, compared to a binary wheel where transitions like 3→4 (011→100) change three bits simultaneously]

---

#### Theory Block 1.4.5 — Verilog Arithmetic Operators and Width Rules

Verilog defines a clear set of rules for arithmetic on binary vectors. Understanding these rules prevents the most common class of simulation/synthesis mismatches.

**Width of arithmetic expressions**: When two operands of different widths are added or subtracted, the narrower operand is **zero-extended** (for unsigned) or **sign-extended** (for signed) to match the wider operand. The result has the same width as the widest operand. Critically, this means a 4+4 bit addition produces a 4-bit result — the carry out is **lost unless you explicitly widen the output**.

```verilog
module arithmetic_width_demo (
    input  wire [3:0] A,     // 4-bit input
    input  wire [3:0] B,     // 4-bit input
    output wire [3:0] sum_4, // 4-bit sum (carry lost!)
    output wire [4:0] sum_5, // 5-bit sum (carry preserved)
    output wire [7:0] prod,  // 8-bit product (4+4 bits)
    output wire [3:0] quot,  // 4-bit quotient
    output wire [3:0] rema   // 4-bit remainder
);
    // WARNING: If A=15, B=1, sum_4 = 0 (overflow silently lost)
    assign sum_4 = A + B;

    // CORRECT: Extend operands before adding
    assign sum_5 = {1'b0, A} + {1'b0, B};  // Or: assign sum_5 = A + B; if LHS is wider

    // Multiplication: result should be 2N bits for full precision
    assign prod = A * B;    // 4*4 → 8 bits, no precision loss

    // Division and modulo (synthesizable, but generates large logic)
    assign quot = A / B;    // Division by 0 yields 'x in simulation
    assign rema = A % B;    // Modulo
endmodule
```

**Shift operators**: Verilog provides logical and arithmetic shifts.

```verilog
module shift_demo (
    input  wire [7:0] A,
    output wire [7:0] lshift2,  // Logical left shift by 2 (= multiply by 4)
    output wire [7:0] rshift2,  // Logical right shift by 2 (= divide by 4, unsigned)
    output wire [7:0] arshift2  // Arithmetic right shift by 2 (sign-extends)
);
    assign lshift2  = A << 2;   // Zero-fills from right; same as A * 4
    assign rshift2  = A >> 2;   // Zero-fills from left; unsigned divide by 4
    assign arshift2 = $signed(A) >>> 2; // Sign-extends from left; signed divide by 4
endmodule
```

Shifts are extremely useful for fast multiplication and division by powers of 2. In hardware, a constant shift is free — it is just rewiring, requiring no logic gates.

---

#### Practice Exercise 1.4 — Two's Complement Arithmetic

Implement an 8-bit signed arithmetic unit that supports addition and subtraction with overflow detection.

```verilog
// Starter code: complete the implementation
module signed_alu_8bit (
    input  wire signed [7:0] A,    // Operand A
    input  wire signed [7:0] B,    // Operand B
    input  wire              SUB,  // 0=add, 1=subtract
    output wire        [7:0] RESULT,
    output wire              OVF,  // Signed overflow
    output wire              ZERO, // Result is zero
    output wire              NEG   // Result is negative (MSB)
);
    // Hint: Subtraction is A + (~B + 1) = A + ~B with carry_in=1
    // Extend to 9 bits for overflow detection

    wire signed [8:0] ext_A;
    wire signed [8:0] ext_B_or_notB;
    wire signed [8:0] full_result;

    // Sign-extend A to 9 bits
    assign ext_A = {{1{A[7]}}, A};

    // If SUB=1, invert B (we will add 1 via the +SUB below)
    // If SUB=0, sign-extend B normally
    assign ext_B_or_notB = SUB ? {{1{~B[7]}}, ~B} : {{1{B[7]}}, B};

    // Add (carry_in = SUB: 1 for subtract, 0 for add)
    assign full_result = ext_A + ext_B_or_notB + {8'b0, SUB};

    assign RESULT = full_result[7:0];
    assign OVF    = full_result[8] ^ full_result[7]; // Overflow
    assign ZERO   = (RESULT == 8'b0);
    assign NEG    = RESULT[7];

endmodule

// Testbench
module tb_signed_alu;
    reg  signed [7:0] A, B;
    reg               SUB;
    wire        [7:0] RESULT;
    wire              OVF, ZERO, NEG;

    signed_alu_8bit dut (.A(A), .B(B), .SUB(SUB),
                         .RESULT(RESULT), .OVF(OVF),
                         .ZERO(ZERO), .NEG(NEG));

    initial begin
        $monitor("A=%0d B=%0d SUB=%b -> RESULT=%0d OVF=%b ZERO=%b NEG=%b",
                  $signed(A), $signed(B), SUB,
                  $signed(RESULT), OVF, ZERO, NEG);

        // Normal addition
        A = 8'd50;  B = 8'd30;  SUB = 0; #10;  // 50+30=80
        // Normal subtraction
        A = 8'd50;  B = 8'd30;  SUB = 1; #10;  // 50-30=20
        // Positive overflow: 100 + 50 = 150, but max is 127
        A = 8'd100; B = 8'd50;  SUB = 0; #10;  // OVF should be 1
        // Negative overflow: -100 + (-50) = -150, but min is -128
        A = -8'd100; B = -8'd50; SUB = 0; #10; // OVF should be 1
        // Zero result
        A = 8'd42;  B = 8'd42;  SUB = 1; #10;  // 42-42=0, ZERO=1
        $finish;
    end
endmodule
```

---

### Module 1.5: Introduction to Verilog HDL

> **Duration**: ~85 minutes
> **XP**: 125 XP
> **Theory Blocks**: 7
> **Practice Exercise**: Simple testbench for a half adder

---

#### Theory Block 1.5.1 — Hardware Description vs. Programming

Verilog is a **Hardware Description Language (HDL)**, not a programming language — and this distinction is crucial for beginners. In a programming language like Python or C, statements execute sequentially one after another. The program is a recipe: do this, then do that, then do the other thing.

Verilog describes **concurrent hardware**. In real digital logic, all wires carry signals simultaneously, and all gates compute their outputs simultaneously. A module in Verilog is not a procedure — it is a description of a physical circuit that will be built. When the synthesis tool reads your Verilog, it determines what wires and gates are needed to implement the described behavior, and then maps those to FPGA resources.

This means that the **order of statements within a Verilog module generally does not matter** for `assign` statements. The following two modules are identical:

```verilog
// Order A
module order_a (input wire A, B, C, output wire P, Q);
    assign P = A & B;
    assign Q = B | C;
endmodule

// Order B — IDENTICAL behavior to order_a
module order_b (input wire A, B, C, output wire P, Q);
    assign Q = B | C;   // Q first, then P — doesn't matter
    assign P = A & B;
endmodule
```

Both describe exactly the same circuit: two gates operating in parallel. The synthesizer builds both the same way.

Where order **does** matter is inside `always` blocks and `initial` blocks, which are the sequential constructs of Verilog simulation. But even `always` blocks describe hardware — they describe how the state of registers updates in response to events. The notion of "executing line by line" applies only to the simulation model, not to the synthesized hardware.

Understanding this distinction is the most important conceptual shift when learning Verilog. Always ask yourself: "What physical circuit am I describing?" not "What sequence of operations is being performed?"

---

#### Theory Block 1.5.2 — Module Structure and Port Declarations

Every Verilog design is organized into **modules**. A module is the fundamental unit of hierarchy — it corresponds to a chip, a sub-circuit, or any reusable functional block. Large designs are built by instantiating modules within other modules (hierarchy), just as a PCB is built by mounting ICs on a board.

The basic module structure is:

```verilog
module module_name (
    // Port list with directions and types
    input  wire [width-1:0] port_name_in,
    output wire [width-1:0] port_name_out,
    output reg  [width-1:0] port_name_reg,
    inout  wire             bidir_port      // Bidirectional (use sparingly)
);
    // Internal signal declarations
    wire [3:0] internal_wire;
    reg  [7:0] internal_reg;
    parameter WIDTH = 8;  // Compile-time constant

    // Logic — assign statements, always blocks, module instances
    assign internal_wire = port_name_in[3:0];

    // ... more logic ...

endmodule
```

Key rules:
- **`input`** ports are always `wire` type (they are driven by something outside).
- **`output`** ports can be `wire` (driven by an `assign`) or `reg` (driven by an `always` block).
- **`inout`** ports are for bidirectional buses (e.g., I2C SDA, SRAM data bus). Avoid in RTL unless necessary.
- Port widths are specified as `[MSB:LSB]`. A single-bit port has no width specifier (or `[0:0]`).
- The `parameter` keyword declares a compile-time constant. Parameterized modules can be instantiated with different widths, making them reusable.

**Instantiating a module** inside another module (hierarchy):

```verilog
// Sub-module (already defined)
module half_adder (
    input  wire A,
    input  wire B,
    output wire SUM,
    output wire CARRY
);
    assign SUM   = A ^ B;
    assign CARRY = A & B;
endmodule

// Top-level module instantiating half_adder
module full_adder (
    input  wire A,
    input  wire B,
    input  wire CIN,
    output wire SUM,
    output wire COUT
);
    wire sum1, carry1, carry2;

    // Instance 1: named port connection (preferred style)
    half_adder ha1 (
        .A    (A),
        .B    (B),
        .SUM  (sum1),
        .CARRY(carry1)
    );

    // Instance 2
    half_adder ha2 (
        .A    (sum1),
        .B    (CIN),
        .SUM  (SUM),
        .CARRY(carry2)
    );

    assign COUT = carry1 | carry2;
endmodule
```

Named port connections (`.port_name(signal_name)`) are strongly preferred over positional connections because they are self-documenting and robust to port order changes.

[IMAGE: Module hierarchy diagram showing a full adder block composed of two half-adder sub-modules and an OR gate, with port connections labeled]

---

#### Theory Block 1.5.3 — wire vs. reg: The Most Confusing Distinction

The `wire` and `reg` data types in Verilog confuse nearly every beginner, and the confusion persists because the names are misleading.

**`wire`** represents a physical wire or bus in the circuit — it is a connection that continuously carries whatever value is driving it. A `wire` must have exactly one driver. It is used for:
- Outputs driven by `assign` statements.
- Inputs and outputs of instantiated modules.
- Any signal that is continuously assigned.

**`reg`** does NOT necessarily synthesize to a flip-flop (a register). The name is historical. In Verilog, `reg` simply means "a variable that retains its value between simulation events" — in other words, it is used for signals driven inside `always` or `initial` blocks. Whether the synthesized hardware has a flip-flop depends on how the `always` block is written:
- If the `always` block is sensitive to a **clock edge**, a flip-flop is synthesized.
- If the `always` block is sensitive to **all its input signals** (combinational sensitivity list), combinational logic is synthesized — no flip-flop, despite using `reg`.

**The rules** (follow these mechanically until they become intuition):

| Signal driven by... | Declare as |
|---------------------|------------|
| `assign` statement | `wire` |
| `always` block | `reg` |
| Module input port | `wire` (always) |
| Module output port driven by `assign` | `wire` |
| Module output port driven by `always` | `reg` |
| Instantiated module connection (not a port) | `wire` |

```verilog
module wire_vs_reg_demo (
    input  wire       CLK,     // Inputs are always wire
    input  wire       RST,
    input  wire [3:0] DATA_IN,
    output wire [3:0] COMB_OUT, // Driven by assign → wire
    output reg  [3:0] REG_OUT   // Driven by always → reg
);
    // wire: driven by assign (combinational)
    assign COMB_OUT = DATA_IN ^ 4'b1010;  // XOR with constant

    // reg: driven by always block (sequential — flip-flop)
    always @(posedge CLK or posedge RST) begin
        if (RST)
            REG_OUT <= 4'b0000;
        else
            REG_OUT <= DATA_IN;
    end
endmodule
```

In SystemVerilog (the modern successor to Verilog), the `logic` type replaces both `wire` and `reg` in most contexts, eliminating this confusion. However, classic Verilog-2001 syntax (used in this course) requires the wire/reg distinction.

---

#### Theory Block 1.5.4 — always Blocks: Combinational and Sequential

The `always` block is the workhorse of behavioral Verilog. It describes how signals respond to events, using a procedural coding style (like C, but with hardware semantics).

An `always` block executes whenever any signal in its **sensitivity list** changes. The sensitivity list follows the `@` symbol:

**Combinational always block** — sensitive to all inputs:

```verilog
// Combinational: executes whenever A, B, or SEL changes
always @(A or B or SEL) begin
    if (SEL)
        Y = A;
    else
        Y = B;
end

// Verilog-2001 shorthand: @(*) means "sensitive to all inputs"
always @(*) begin
    if (SEL)
        Y = A;
    else
        Y = B;
end
```

In a combinational `always` block, `Y` must be assigned in every possible path through the code (every branch of every if/case must assign Y), or the synthesizer will infer a **latch** — a level-sensitive memory element that is almost always unintended in synchronous design.

**Sequential always block** — sensitive to a clock edge:

```verilog
// Sequential: executes only on rising edge of CLK
always @(posedge CLK) begin
    Q <= D;  // Non-blocking assignment: Q gets D on the next clock edge
end

// With synchronous reset
always @(posedge CLK) begin
    if (RST)
        Q <= 1'b0;
    else
        Q <= D;
end

// With asynchronous reset (RST in sensitivity list)
always @(posedge CLK or posedge RST) begin
    if (RST)
        Q <= 1'b0;
    else
        Q <= D;
end
```

Two assignment operators exist in Verilog:
- **Blocking (`=`)**: The assignment takes effect immediately, before the next statement executes. Used in combinational always blocks.
- **Non-blocking (`<=`)**: All right-hand sides are evaluated first; then all left-hand sides are updated simultaneously at the end of the time step. Used in sequential always blocks to model flip-flops accurately.

Using blocking assignments inside sequential `always` blocks is a classic Verilog pitfall that can cause simulation-synthesis mismatches. **Always use `<=` in clocked always blocks.**

---

#### Theory Block 1.5.5 — case Statements for Multiplexers and Decoders

The `case` statement is the clean way to express multi-way selections in Verilog. It synthesizes efficiently to multiplexers and decoders.

```verilog
// 4-to-1 multiplexer using case statement
module mux4to1 (
    input  wire [3:0] D,    // 4 data inputs (D[0] through D[3])
    input  wire [1:0] SEL,  // 2-bit select
    output reg        Y     // Output (reg because driven by always)
);
    always @(*) begin
        case (SEL)
            2'b00: Y = D[0];
            2'b01: Y = D[1];
            2'b10: Y = D[2];
            2'b11: Y = D[3];
            default: Y = 1'bx; // Catch-all for safety (all cases covered, but good practice)
        endcase
    end
endmodule
```

```verilog
// BCD to 7-segment decoder
// Segments: seg[6]=a, seg[5]=b, seg[4]=c, seg[3]=d,
//           seg[2]=e, seg[1]=f, seg[0]=g (active LOW on Basys 3)
module bcd_to_7seg (
    input  wire [3:0] bcd,    // BCD digit (0-9)
    output reg  [6:0] seg     // 7-segment encoding (active low)
);
    always @(*) begin
        case (bcd)
            4'd0: seg = 7'b1000000; // 0: all segments on except g
            4'd1: seg = 7'b1111001; // 1: only b and c
            4'd2: seg = 7'b0100100; // 2: a,b,d,e,g
            4'd3: seg = 7'b0110000; // 3: a,b,c,d,g
            4'd4: seg = 7'b0011001; // 4: b,c,f,g
            4'd5: seg = 7'b0010010; // 5: a,c,d,f,g
            4'd6: seg = 7'b0000010; // 6: a,c,d,e,f,g
            4'd7: seg = 7'b1111000; // 7: a,b,c
            4'd8: seg = 7'b0000000; // 8: all segments
            4'd9: seg = 7'b0010000; // 9: a,b,c,d,f,g
            default: seg = 7'b1111111; // Off for invalid BCD
        endcase
    end
endmodule
```

The `casex` and `casez` variants allow don't-care matching. `casez` treats `z` (high-impedance) bits in the case items as don't cares. `casex` treats both `x` and `z` as don't cares. Use `casez` for priority encoders and instruction decoders where some bits are irrelevant.

---

#### Theory Block 1.5.6 — initial Blocks and System Tasks

The `initial` block is a simulation-only construct — it executes once, from time 0, and is used exclusively in testbenches. It **does not synthesize** (synthesizers ignore or error on `initial` blocks in design code). Initial blocks are essential for:

1. Applying input stimulus to the device under test (DUT)
2. Checking expected outputs
3. Controlling simulation duration

**System tasks** are built-in Verilog procedures that interact with the simulation environment:

| Task | Description |
|------|-------------|
| `$display(format, args)` | Print to console once (like printf, no time prefix) |
| `$write(format, args)` | Like $display but no automatic newline |
| `$monitor(format, args)` | Print whenever any listed variable changes |
| `$time` | Current simulation time (integer) |
| `$realtime` | Current simulation time (real number) |
| `$finish` | End the simulation |
| `$stop` | Pause simulation (enter interactive mode) |
| `$dumpfile("name.vcd")` | Open VCD waveform file |
| `$dumpvars(depth, scope)` | Dump signal changes to VCD file |

Format specifiers: `%b` (binary), `%d` (decimal), `%h` (hex), `%o` (octal), `%s` (string), `%t` (time).

```verilog
// Complete testbench demonstrating initial blocks and system tasks
module tb_bcd_decoder;
    reg  [3:0] bcd;
    wire [6:0] seg;
    integer i;

    // Instantiate the device under test
    bcd_to_7seg dut (
        .bcd(bcd),
        .seg(seg)
    );

    // Enable VCD waveform dumping for viewing in GTKWave
    initial begin
        $dumpfile("bcd_test.vcd");
        $dumpvars(0, tb_bcd_decoder);  // Dump all variables at all levels
    end

    // Main stimulus
    initial begin
        $display("=== BCD to 7-Segment Test ===");
        $display("Time  BCD  SEG[6:0]  (active-low: 0=on)");

        for (i = 0; i <= 15; i = i + 1) begin
            bcd = i[3:0];
            #10;  // Wait 10 time units
            $display("%4t  %d    %b", $time, bcd, seg);
        end

        $display("=== Test Complete ===");
        $finish;
    end
endmodule
```

---

#### Theory Block 1.5.7 — Writing Your First Complete Testbench

A well-structured testbench follows a repeatable pattern that scales from simple gates to complex SoCs. The key components are: DUT instantiation, clock generation (for synchronous designs), reset application, stimulus application, and response checking.

For combinational circuits (no clock), the testbench is simpler:

```verilog
// Complete testbench template for a combinational module
module tb_half_adder;
    // 1. Declare test signals as reg (driven in initial block)
    reg  tb_A, tb_B;

    // 2. Declare output signals as wire (driven by DUT)
    wire tb_SUM, tb_CARRY;

    // 3. Track test pass/fail
    integer pass_count, fail_count;

    // 4. Instantiate the Device Under Test (DUT)
    half_adder dut (
        .A    (tb_A),
        .B    (tb_B),
        .SUM  (tb_SUM),
        .CARRY(tb_CARRY)
    );

    // 5. Task for applying a test vector and checking results
    task apply_and_check;
        input exp_A, exp_B;        // Inputs to apply
        input exp_SUM, exp_CARRY;  // Expected outputs
        begin
            tb_A = exp_A;
            tb_B = exp_B;
            #10;  // Wait for combinational logic to settle
            if (tb_SUM !== exp_SUM || tb_CARRY !== exp_CARRY) begin
                $display("FAIL: A=%b B=%b -> SUM=%b CARRY=%b (expected SUM=%b CARRY=%b)",
                          exp_A, exp_B, tb_SUM, tb_CARRY, exp_SUM, exp_CARRY);
                fail_count = fail_count + 1;
            end else begin
                $display("PASS: A=%b B=%b -> SUM=%b CARRY=%b",
                          exp_A, exp_B, tb_SUM, tb_CARRY);
                pass_count = pass_count + 1;
            end
        end
    endtask

    // 6. Main test sequence
    initial begin
        pass_count = 0;
        fail_count = 0;
        $display("=== Half Adder Test ===");

        // Apply all 4 input combinations (exhaustive test)
        apply_and_check(0, 0, 0, 0);  // 0+0=0 carry 0
        apply_and_check(0, 1, 1, 0);  // 0+1=1 carry 0
        apply_and_check(1, 0, 1, 0);  // 1+0=1 carry 0
        apply_and_check(1, 1, 0, 1);  // 1+1=0 carry 1

        $display("=== Results: %0d passed, %0d failed ===", pass_count, fail_count);
        $finish;
    end
endmodule
```

A few important conventions shown above:
- Prefix testbench signals with `tb_` to distinguish them from DUT port names.
- Use **tasks** to encapsulate repetitive stimulus-check patterns.
- Always call `$finish` to end simulation cleanly (without it, the simulation may hang).
- For synchronous DUTs, add a clock generator: `always #5 clk = ~clk;` with `initial clk = 0;` — this creates a 10-unit-period clock.

The `!==` operator checks for exact inequality including X and Z states (unlike `!=` which treats X comparisons as false). Use `!==` and `===` in testbench checkers to catch X-propagation bugs.

[IMAGE: Timing diagram for the half adder testbench showing tb_A, tb_B, tb_SUM, tb_CARRY waveforms over 40 time units, with the four test vectors labeled and the correct outputs annotated]

---

#### Practice Exercise 1.5 — Half Adder with Full Testbench

Implement a half adder module and a complete testbench that verifies all combinations and reports pass/fail counts.

```verilog
// Your task: implement the half adder module
module half_adder (
    input  wire A,
    input  wire B,
    output wire SUM,
    output wire CARRY
);
    // TODO: Implement using assign statements
    // SUM   = A XOR B
    // CARRY = A AND B
    assign SUM   = /* your implementation */;
    assign CARRY = /* your implementation */;
endmodule

// Testbench (provided — run as-is after implementing half_adder)
module tb_half_adder_full;
    reg  A, B;
    wire SUM, CARRY;

    half_adder dut (.A(A), .B(B), .SUM(SUM), .CARRY(CARRY));

    initial begin
        $dumpfile("half_adder.vcd");
        $dumpvars(0, tb_half_adder_full);

        $display("Time  A  B | SUM CARRY");
        $display("------|---|----------");

        A = 0; B = 0; #10;
        $display("%4t  %b  %b |  %b    %b", $time, A, B, SUM, CARRY);
        if (SUM !== 0 || CARRY !== 0) $display("  *** FAIL ***");

        A = 0; B = 1; #10;
        $display("%4t  %b  %b |  %b    %b", $time, A, B, SUM, CARRY);
        if (SUM !== 1 || CARRY !== 0) $display("  *** FAIL ***");

        A = 1; B = 0; #10;
        $display("%4t  %b  %b |  %b    %b", $time, A, B, SUM, CARRY);
        if (SUM !== 1 || CARRY !== 0) $display("  *** FAIL ***");

        A = 1; B = 1; #10;
        $display("%4t  %b  %b |  %b    %b", $time, A, B, SUM, CARRY);
        if (SUM !== 0 || CARRY !== 1) $display("  *** FAIL ***");

        $display("------|---|----------");
        $display("All tests complete.");
        $finish;
    end
endmodule
```

BONUS: Extend the half adder to a **full adder** by adding a carry-in (CIN) input, then instantiate two half adders and an OR gate to build it structurally, as shown in the Theory Block 1.5.2 example. Write a testbench that tests all 8 input combinations (A, B, CIN).

---

## Course 2: Combinational Circuit Design

> **Level**: Intermediate
> **Duration**: ~5 hours
> **Modules**: 4
> **Total XP**: 600 XP
> **Prerequisites**: Course 1 — Digital Logic Fundamentals

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 2.1 | Multiplexers and Demultiplexers | 70 min | 140 XP |
| 2.2 | Encoders, Decoders, and Priority Logic | 75 min | 150 XP |
| 2.3 | Adders, Subtractors, and ALUs | 80 min | 160 XP |
| 2.4 | Comparators and Magnitude Detection | 75 min | 150 XP |

---

## Course 3: Sequential & Advanced Design

> **Level**: Advanced
> **Duration**: ~7 hours
> **Modules**: 4
> **Total XP**: 900 XP
> **Prerequisites**: Courses 1 and 2

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 3.1 | Latches and Flip-Flops | 100 min | 200 XP |
| 3.2 | Registers and Shift Registers | 100 min | 200 XP |
| 3.3 | Counters: Synchronous and Asynchronous | 110 min | 250 XP |
| 3.4 | Sequential Circuit Timing Analysis | 110 min | 250 XP |

---

## Course 4: Finite State Machine Design

> **Level**: Intermediate
> **Duration**: ~5 hours
> **Modules**: 3
> **Total XP**: 700 XP
> **Prerequisites**: Course 3

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 4.1 | Moore and Mealy FSM Fundamentals | 100 min | 220 XP |
| 4.2 | FSM Encoding Strategies and Synthesis | 100 min | 240 XP |
| 4.3 | Datapath and Control Unit Integration | 100 min | 240 XP |

---

## Course 5: Memory & Storage Design

> **Level**: Intermediate
> **Duration**: ~5 hours
> **Modules**: 3
> **Total XP**: 700 XP
> **Prerequisites**: Course 3

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 5.1 | SRAM, ROM, and Block RAM (BRAM) | 100 min | 230 XP |
| 5.2 | FIFOs: Synchronous and Asynchronous | 100 min | 230 XP |
| 5.3 | Content-Addressable Memory (CAM) | 100 min | 240 XP |

---

## Course 6: Clock Management & Timing

> **Level**: Intermediate
> **Duration**: ~4 hours
> **Modules**: 3
> **Total XP**: 600 XP
> **Prerequisites**: Course 3

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 6.1 | Clock Distribution and Clock Trees | 80 min | 195 XP |
| 6.2 | Setup, Hold, and Timing Constraints | 80 min | 195 XP |
| 6.3 | Clock Domain Crossing (CDC) Techniques | 80 min | 210 XP |

---

## Course 7: FPGA I/O & Interfaces

> **Level**: Intermediate
> **Duration**: ~5 hours
> **Modules**: 3
> **Total XP**: 700 XP
> **Prerequisites**: Course 3

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 7.1 | UART: Universal Asynchronous Receiver-Transmitter | 100 min | 230 XP |
| 7.2 | SPI and I2C Protocol Controllers | 100 min | 230 XP |
| 7.3 | VGA Display Controller Design | 100 min | 240 XP |

---

## Course 8: Verification & Testbench

> **Level**: Intermediate
> **Duration**: ~5 hours
> **Modules**: 3
> **Total XP**: 700 XP
> **Prerequisites**: Courses 1–3

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 8.1 | Directed and Constrained-Random Testing | 100 min | 230 XP |
| 8.2 | Assertions and Coverage-Driven Verification | 100 min | 230 XP |
| 8.3 | Simulation vs. Synthesis Mismatches | 100 min | 240 XP |

---

## Course 9: Pipelining & Performance

> **Level**: Advanced
> **Duration**: ~5 hours
> **Modules**: 3
> **Total XP**: 850 XP
> **Prerequisites**: Courses 3 and 6

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 9.1 | Pipeline Fundamentals and Hazards | 100 min | 270 XP |
| 9.2 | Hazard Resolution: Forwarding and Stalling | 100 min | 280 XP |
| 9.3 | High-Performance Arithmetic: Wallace Trees and Booth Multipliers | 100 min | 300 XP |

---

## Course 10: SoC Basics & Integration

> **Level**: Advanced
> **Duration**: ~6 hours
> **Modules**: 3
> **Total XP**: 950 XP
> **Prerequisites**: Courses 1–9

### Planned Modules

| # | Module | Duration | XP |
|---|--------|----------|----|
| 10.1 | AXI Bus Protocol and On-Chip Interconnect | 120 min | 310 XP |
| 10.2 | Soft-Core Processors: MicroBlaze and PicoRV32 | 120 min | 310 XP |
| 10.3 | System Integration and Capstone Project | 120 min | 330 XP |

---

*End of VL-EASY Curriculum Blueprint v1.0*

*Document maintained by Team MODDIK. For content updates or corrections, open an issue in the VL-EASY repository.*
