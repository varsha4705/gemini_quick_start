// Course 9 & 10 Module Data
// Course 9: Pipelining & Performance (courseId: "pipelining")
// Course 10: SoC Basics & Integration (courseId: "soc-integration")

interface TheoryBlock {
  type: "text" | "code" | "note" | "warning" | "diagram" | "image";
  value: string;
  alt?: string; // for image blocks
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
// Course 9: Pipelining & Performance
// ─────────────────────────────────────────────

export const course9Modules: ModuleData[] = [
  {
    id: "pipeline-fundamentals",
    title: "Pipeline Fundamentals and Hazards",
    duration: "100 min",
    xp: 270,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "Pipelining is one of the most powerful performance techniques in digital design. The core idea is simple: divide a long computation into a sequence of shorter stages, and overlap the execution of multiple operations so that each stage is always busy. While stage N is working on the current data, stage N-1 is already processing the next piece of data. This is directly analogous to an automobile assembly line — each station performs one task and passes the work downstream while immediately starting on the next unit.\n\nWithout pipelining, a 3-stage computation takes 3 clock cycles per result. With pipelining, after an initial fill latency of 3 cycles, the pipeline delivers one result per clock cycle. For a design processing a stream of N samples, the speedup approaches 3× as N grows large. This is why nearly every modern processor — from embedded microcontrollers to superscalar CPUs — is built around a pipeline.\n\nIn hardware, stages are separated by pipeline registers: D flip-flops that capture the output of one stage and present it as stable input to the next. The clock cycle time is determined by the slowest single stage, not the total computation time. This is the key insight: by balancing stages so they are roughly equal in delay, you can clock the entire pipeline faster than any single-stage sequential implementation.",
      },
      {
        type: "image",
        value: "pipeline-stages-diagram",
        alt: "Diagram showing a 3-stage pipeline with Fetch, Execute, and Write-Back stages, with pipeline registers between each stage and a timing diagram illustrating how multiple operations overlap across cycles",
      },
      {
        type: "code",
        value:
          "// 3-stage pipeline: operand latch → compute → write-back\n// Each always block represents one pipeline stage separated by registers\nmodule pipeline_3stage (\n  input  wire        clk,\n  input  wire        rst,\n  input  wire [7:0]  a_in,\n  input  wire [7:0]  b_in,\n  output reg  [8:0]  result_out,\n  output reg         result_valid\n);\n\n  // ── Stage 1 registers (input latch) ──────────────────\n  reg [7:0] s1_a, s1_b;\n  reg       s1_valid;\n\n  // ── Stage 2 registers (compute) ──────────────────────\n  reg [8:0] s2_sum;\n  reg       s2_valid;\n\n  // Stage 1: latch inputs on every clock edge\n  always @(posedge clk) begin\n    if (rst) begin\n      s1_valid <= 1'b0;\n    end else begin\n      s1_a     <= a_in;\n      s1_b     <= b_in;\n      s1_valid <= 1'b1;  // always valid for streaming data\n    end\n  end\n\n  // Stage 2: perform addition (combinational result registered)\n  always @(posedge clk) begin\n    if (rst) begin\n      s2_valid <= 1'b0;\n    end else begin\n      s2_sum   <= {1'b0, s1_a} + {1'b0, s1_b};\n      s2_valid <= s1_valid;\n    end\n  end\n\n  // Stage 3: write-back to output\n  always @(posedge clk) begin\n    if (rst) begin\n      result_valid <= 1'b0;\n      result_out   <= 9'h000;\n    end else begin\n      result_out   <= s2_sum;\n      result_valid <= s2_valid;\n    end\n  end\n\nendmodule",
      },
      {
        type: "text",
        value:
          "Pipeline hazards are conditions that prevent the pipeline from advancing at full speed. They are the central challenge of pipeline design and understanding them deeply is essential before you can build reliable high-performance hardware. There are three fundamental categories of hazards: structural, data, and control.\n\nA structural hazard occurs when two instructions in different pipeline stages need the same hardware resource simultaneously. For example, if a design uses a single memory block for both instruction fetch and data access, a load instruction (needing data memory in the execute stage) conflicts with the fetch stage reading the next instruction. The classic solution is to separate instruction memory (ROM) from data memory (RAM), which is the basis of the Harvard architecture used in most DSPs and microcontrollers.\n\nA data hazard occurs when an instruction depends on the result of an earlier instruction that has not yet completed. The most dangerous form is RAW (Read-After-Write): instruction B reads a register that instruction A is still computing. If A's result hasn't been written back to the register file by the time B reads it, B will consume a stale, incorrect value. Two other forms — WAR (Write-After-Read) and WAW (Write-After-Write) — are generally handled by the pipeline naturally as long as in-order execution is maintained.",
      },
      {
        type: "image",
        value: "hazard-types-diagram",
        alt: "Diagram illustrating the three types of pipeline hazards: structural hazard (resource conflict), RAW data hazard (producer-consumer dependency), and control hazard (branch prediction), each shown with a pipeline timing chart highlighting the stall cycles introduced",
      },
      {
        type: "text",
        value:
          "Control hazards arise from branch and jump instructions. When a branch is fetched, the pipeline doesn't yet know whether the branch will be taken or not — that determination requires executing the branch condition, which happens later in the pipeline. Meanwhile, the fetch stage has already started fetching instructions from the fall-through path. If the branch is taken, those fetched instructions must be discarded (flushed), wasting cycles. This is why branch prediction is so important in high-performance processors.\n\nOn an FPGA like the Basys 3, control hazards are usually addressed through one of three strategies: (1) always flush (simple but costly), (2) static prediction (assume not-taken or always-taken based on heuristics), or (3) delay slots (the instruction immediately after a branch always executes — borrowed from MIPS architecture). For the learning exercises in this course, you will implement the flush approach as it is the most straightforward to verify and debug.\n\nUnderstanding which hazard type is present in your design before writing RTL is the hallmark of an experienced hardware engineer. Always draw a pipeline timing diagram on paper first, marking which stage produces which signals and which stage consumes them. This simple habit prevents hours of simulation debugging.",
      },
      {
        type: "note",
        value:
          "Basys 3 Visualization Tip: Use the 16 LEDs as a real-time pipeline stage monitor. Assign LED[3:0] to stage 1's valid+op bits, LED[7:4] to stage 2, and LED[11:8] to stage 3. This makes the fill latency and flush events visible in hardware — you can watch bubbles propagate through the pipeline by pressing the reset button.",
      },
      {
        type: "code",
        value:
          "// Pipeline valid/bubble tracking with flush support\n// 'flush' signal clears in-flight stages (e.g., on branch misprediction)\nmodule pipeline_control (\n  input  wire clk,\n  input  wire rst,\n  input  wire flush,      // assert for one cycle to flush the pipeline\n  input  wire stall,      // assert to freeze upstream stages\n  // Stage valid bits\n  input  wire s1_in_valid,\n  output reg  s1_valid,\n  output reg  s2_valid,\n  output reg  s3_valid\n);\n\n  always @(posedge clk) begin\n    if (rst || flush) begin\n      // On flush: kill all in-flight work\n      s1_valid <= 1'b0;\n      s2_valid <= 1'b0;\n      s3_valid <= 1'b0;\n    end else if (!stall) begin\n      // Normal advance: propagate valid bits down the pipeline\n      s1_valid <= s1_in_valid;\n      s2_valid <= s1_valid;\n      s3_valid <= s2_valid;\n    end\n    // If stall: freeze all valid bits in place (no change)\n  end\n\nendmodule",
      },
      {
        type: "warning",
        value:
          "Pipeline register overhead is real: every stage boundary adds one flip-flop delay to the path. On the Artix-7, each pipeline register adds roughly 0.1–0.2 ns of setup/hold overhead. For very short combinational stages (e.g., a single 2-input gate), pipelining can actually reduce maximum frequency. Always check the Vivado timing report to confirm that your staging improves Fmax as expected before committing to a deep pipeline.",
      },
      {
        type: "text",
        value:
          "Throughput versus latency is the fundamental trade-off of pipelining. Throughput measures how many results the pipeline produces per second — this improves linearly with the number of well-balanced stages, up to routing and clock distribution limits. Latency measures how long it takes for a single piece of data to travel from input to output — this always increases with the number of stages, since each register adds one cycle of delay.\n\nFor streaming applications (digital filters, video processing, communications), high throughput is what matters. The input data arrives as a continuous stream and the pipeline can stay full, delivering a result every clock. For request-response applications (memory controllers, command processors), latency matters more — a deep pipeline means commands take many cycles to complete, which can make handshaking logic complex.\n\nOn the Basys 3 with its 100 MHz oscillator, a 3-stage pipeline at 100 MHz delivers one result every 10 ns. The same computation done sequentially would take 30 ns per result. For a design processing switch inputs at human speeds, the difference is imperceptible — but for a design that feeds results into another pipeline (a systolic array, for instance), every cycle of latency matters enormously.",
      },
    ],
    practice: {
      title: "3-Stage ALU Pipeline",
      description:
        "Build a fully functional 3-stage pipelined ALU on the Basys 3. SW[7:0] provides operand A, SW[15:8] provides operand B, and BTN[1:0] selects one of four operations (00=ADD, 01=SUB, 10=AND, 11=OR). The 16-bit result appears on the LEDs after exactly 3 clock cycles. A 'valid' LED (LED[15]) lights only when the pipeline output contains a meaningful result, allowing you to observe the fill latency at startup and the flush latency when reset is pressed.\n\nImplement all three pipeline stages as separate always blocks, each triggered on posedge clk. Use a slow clock divider (divide 100 MHz by 2^25 ≈ 3 Hz) so you can observe individual pipeline stages visually. Include a stage-monitor output that drives LED[11:4] with the three stage valid bits and the current operation code — watch these shift down the pipeline with each clock edge.",
      skills: ["pipeline registers", "combinational ALU", "stage control", "clock division", "valid bit propagation"],
      starterCode: `module alu_pipeline (
  input  wire        clk,
  input  wire        rst,
  input  wire [7:0]  sw_a,       // SW[7:0]   — operand A
  input  wire [7:0]  sw_b,       // SW[15:8]  — operand B
  input  wire [1:0]  op,         // BTN[1:0]: 00=ADD 01=SUB 10=AND 11=OR
  output reg  [15:0] led,        // pipeline result on LEDs
  output reg         valid_led   // LED[15]: pipeline output is valid
);

  // ── Slow clock for visual observation (3 Hz from 100 MHz) ────────────
  reg [24:0] clk_div;
  reg        clk_slow;
  always @(posedge clk) begin
    if (rst) begin clk_div <= 0; clk_slow <= 0; end
    else begin
      clk_div  <= clk_div + 1;
      clk_slow <= clk_div[24]; // toggles at ~3 Hz
    end
  end

  // ── Stage 1 registers (input latch) ──────────────────────────────────
  reg [7:0]  s1_a, s1_b;
  reg [1:0]  s1_op;
  reg        s1_valid;

  // ── Stage 2 registers (compute) ──────────────────────────────────────
  reg [8:0]  s2_result;  // 9-bit: bit 8 is carry/overflow flag
  reg [1:0]  s2_op;      // carry op code through for debugging
  reg        s2_valid;

  // ── Stage 3 registers (write-back) ───────────────────────────────────
  reg [8:0]  s3_result;
  reg        s3_valid;

  // ── Stage 1: Latch inputs ─────────────────────────────────────────────
  always @(posedge clk_slow) begin
    if (rst) begin
      s1_valid <= 1'b0;
      s1_a     <= 8'h00;
      s1_b     <= 8'h00;
      s1_op    <= 2'b00;
    end else begin
      s1_a     <= sw_a;
      s1_b     <= sw_b;
      s1_op    <= op;
      s1_valid <= 1'b1;
    end
  end

  // ── Stage 2: ALU Compute ──────────────────────────────────────────────
  always @(posedge clk_slow) begin
    if (rst) begin
      s2_valid  <= 1'b0;
      s2_result <= 9'h000;
      s2_op     <= 2'b00;
    end else begin
      s2_valid <= s1_valid;
      s2_op    <= s1_op;
      case (s1_op)
        2'b00: s2_result <= {1'b0, s1_a} + {1'b0, s1_b}; // ADD (carry in bit 8)
        2'b01: s2_result <= {1'b0, s1_a} - {1'b0, s1_b}; // SUB (borrow in bit 8)
        2'b10: s2_result <= {1'b0, s1_a & s1_b};          // AND
        2'b11: s2_result <= {1'b0, s1_a | s1_b};          // OR
      endcase
    end
  end

  // ── Stage 3: Write-back to outputs ───────────────────────────────────
  always @(posedge clk_slow) begin
    if (rst) begin
      s3_valid  <= 1'b0;
      s3_result <= 9'h000;
      led       <= 16'h0000;
      valid_led <= 1'b0;
    end else begin
      s3_result <= s2_result;
      s3_valid  <= s2_valid;
      // Drive LEDs: bit[8] = carry, bits[7:0] = result
      led[8:0]  <= s3_result;
      led[15:9] <= {s3_valid, 2'b00, s2_op}; // stage monitor
      valid_led <= s3_valid;
    end
  end

endmodule`,
      estimatedTime: "35 min",
    },
  },

  {
    id: "hazard-resolution",
    title: "Hazard Resolution: Forwarding and Stalling",
    duration: "100 min",
    xp: 280,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "Data hazards are the most frequently encountered obstacle in pipeline design, and resolving them efficiently is what separates a well-engineered pipeline from a naive one. When instruction B depends on a result produced by instruction A that is still in flight, the simplest solution is to stall — freeze the entire pipeline until A's result has been written to the register file and can be read normally. Stalling is correct and easy to implement, but it wastes cycles. In a 3-stage pipeline, a RAW hazard between back-to-back instructions requires 2 stall cycles. If 30% of all instruction pairs have such dependencies, this cuts effective throughput by nearly half.\n\nForwarding (also known as bypassing) is the hardware solution that eliminates most stall cycles without changing the programming model. The key observation is that A's result is available at the output of the execute stage — it just hasn't been written to the register file yet. Forwarding adds a combinational multiplexer at the input of each pipeline stage that can select between the normal register-file read and the 'in-flight' result from a later stage's register. No cycles are wasted; the result simply takes a shorter path through the hardware.\n\nForwarding logic consists of two parts: a hazard detection unit that compares the source register indices of the current instruction against the destination register indices of instructions already in the pipeline, and a forwarding mux that selects the correct input source based on the detector's output. Both are purely combinational circuits that sit between pipeline stage registers.",
      },
      {
        type: "image",
        value: "forwarding-path-diagram",
        alt: "Pipeline datapath diagram showing forwarding multiplexers at the inputs of the Execute stage, with labeled forwarding paths from the EX/MEM pipeline register and the MEM/WB pipeline register back to the ALU inputs, alongside a hazard detection unit comparing register indices",
      },
      {
        type: "code",
        value:
          "// Forwarding unit: detects RAW hazards and selects correct ALU input\n// Compares source registers of current instruction (ID/EX stage)\n// against destination registers of in-flight instructions (EX/MEM, MEM/WB)\nmodule forwarding_unit (\n  input  wire [3:0]  id_ex_rs1,    // source reg 1 in ID/EX\n  input  wire [3:0]  id_ex_rs2,    // source reg 2 in ID/EX\n  input  wire [3:0]  ex_mem_rd,    // dest reg in EX/MEM\n  input  wire        ex_mem_regwr, // EX/MEM writes a register\n  input  wire [3:0]  mem_wb_rd,    // dest reg in MEM/WB\n  input  wire        mem_wb_regwr, // MEM/WB writes a register\n  output reg  [1:0]  fwd_a,        // 00=reg 01=EX/MEM 10=MEM/WB\n  output reg  [1:0]  fwd_b\n);\n\n  always @(*) begin\n    // Forward from EX/MEM (most recent, higher priority)\n    if (ex_mem_regwr && (ex_mem_rd != 4'h0) &&\n        (ex_mem_rd == id_ex_rs1))\n      fwd_a = 2'b01;\n    // Forward from MEM/WB (one stage older)\n    else if (mem_wb_regwr && (mem_wb_rd != 4'h0) &&\n             (mem_wb_rd == id_ex_rs1))\n      fwd_a = 2'b10;\n    else\n      fwd_a = 2'b00;  // no hazard: use register file\n\n    // Same logic for rs2\n    if (ex_mem_regwr && (ex_mem_rd != 4'h0) &&\n        (ex_mem_rd == id_ex_rs2))\n      fwd_b = 2'b01;\n    else if (mem_wb_regwr && (mem_wb_rd != 4'h0) &&\n             (mem_wb_rd == id_ex_rs2))\n      fwd_b = 2'b10;\n    else\n      fwd_b = 2'b00;\n  end\n\nendmodule",
      },
      {
        type: "text",
        value:
          "Even with forwarding, some hazards cannot be resolved without a stall. The classic example is the load-use hazard: a load instruction reads from memory (a multi-cycle operation), and the very next instruction needs the loaded value. By the time the load has its data (at the end of the memory stage), the dependent instruction is already in the execute stage — one cycle too early for forwarding to save it. The pipeline must insert exactly one bubble (NOP) between the load and its consumer.\n\nStall insertion is implemented by freezing the pipeline registers upstream of the hazard and injecting a NOP (all-zero control signals) into the execute stage. The hazard detection unit is responsible for identifying this condition and asserting a 'stall' signal. On the clock edge when stall is asserted, all registers at the IF/ID and ID/EX boundaries hold their current values (enable is gated off), while the EX/MEM register is loaded with a NOP. The stall lasts exactly one cycle for a load-use hazard.\n\nIn RTL, gating a register's enable is as simple as adding a condition to the always block: `if (!stall) s1_a <= a_in;`. The key is ensuring that every pipeline register in every stage has consistent stall handling — a partial stall (some registers frozen, others not) will corrupt the pipeline state and is extremely difficult to debug.",
      },
      {
        type: "image",
        value: "stall-insertion-timing",
        alt: "Pipeline timing diagram showing a load-use hazard: the LOAD instruction is in the EX stage while the dependent instruction is in the ID stage. A stall is inserted (bubble shown in EX), the dependent instruction is replayed, and forwarding then delivers the loaded value from the MEM/WB register",
      },
      {
        type: "code",
        value:
          "// Stall controller: freezes upstream registers and injects NOP\n// Activated when a load-use hazard is detected\nmodule stall_controller (\n  input  wire clk,\n  input  wire rst,\n  // Hazard detection inputs\n  input  wire        id_ex_mem_read,  // current instr is a LOAD\n  input  wire [3:0]  id_ex_rd,        // LOAD destination register\n  input  wire [3:0]  if_id_rs1,       // next instr source reg 1\n  input  wire [3:0]  if_id_rs2,       // next instr source reg 2\n  // Stall outputs\n  output wire        pc_stall,        // freeze program counter\n  output wire        if_id_stall,     // freeze IF/ID register\n  output wire        id_ex_flush      // inject NOP into EX stage\n);\n\n  wire load_use_hazard;\n\n  // Detect load-use hazard: LOAD in EX, next instruction reads same reg\n  assign load_use_hazard = id_ex_mem_read &&\n                           ((id_ex_rd == if_id_rs1) ||\n                            (id_ex_rd == if_id_rs2));\n\n  assign pc_stall    = load_use_hazard;\n  assign if_id_stall = load_use_hazard;\n  assign id_ex_flush = load_use_hazard;  // NOP propagates into EX\n\nendmodule",
      },
      {
        type: "text",
        value:
          "Control hazards from branch instructions are handled differently from data hazards. When a branch is fetched, two or three instructions have already entered the pipeline behind it. If the branch is taken, those instructions are on the wrong path and must be flushed. The flush operation clears the valid bits of in-flight instructions — they complete their current stage but do not write results.\n\nThe cost of flushing depends on how deep in the pipeline the branch outcome is resolved. In a 3-stage pipeline where branches are resolved in stage 2, there is always exactly 1 instruction fetched after the branch that may need to be flushed. This is called a 1-cycle branch penalty. Deep pipelines (5–10 stages) resolve branches much later and incur penalties of 5–10 cycles, which is why branch prediction is critical for modern out-of-order processors.\n\nFor the Basys 3 exercises in this course, you will implement a predict-not-taken strategy: always fetch the fall-through instruction after a branch. If the branch turns out to be not-taken, no flush is needed (0 penalty). If it is taken, flush the one instruction that was incorrectly fetched (1 cycle penalty). This is the standard approach for simple in-order pipelines and is straightforward to implement and verify.",
      },
      {
        type: "note",
        value:
          "Performance measurement tip: Add a 16-bit stall counter to your pipeline design and display its value on the Basys 3's 7-segment display (using a hex-to-7-segment decoder). Toggle BTN[2] to simulate a repeated dependency condition and watch the stall count increment. Dividing the stall count by the total cycle count gives you the pipeline's CPI (Cycles Per Instruction) — a key hardware performance metric. A perfect pipeline has CPI = 1.0; stalls push it above 1.",
      },
      {
        type: "warning",
        value:
          "Never forward from an instruction whose valid bit is not set. In the early pipeline fill cycles and immediately after a flush, in-flight stage registers contain garbage data — the valid bit is the only reliable indicator that a stage register holds meaningful results. Always AND your forwarding enable signal with the source stage's valid bit, or you will introduce subtle timing-dependent bugs that only appear under specific instruction sequences.",
      },
    ],
    practice: {
      title: "Pipeline with Forwarding Unit",
      description:
        "Extend the 3-stage ALU pipeline from the previous module with a fully functional forwarding unit and stall counter. When SW[15] is high, the pipeline simulates a back-to-back dependency: the result of the current operation is fed directly as operand A for the next operation (demonstrating forwarding). When SW[14] is high, a deliberate 2-cycle stall is inserted to simulate a load-use hazard.\n\nThe forwarding mux must correctly select between the stage-2 output, the stage-3 output, and the normal switch input based on the dependency condition. Display the cumulative stall count on the 4 rightmost 7-segment digits. Implement a 16-bit cycle counter on the 4 leftmost digits. Verify that with forwarding enabled, no stalls are inserted for the back-to-back case. Use BTN[3] to reset both counters without resetting the pipeline.",
      skills: ["forwarding logic", "stall insertion", "hazard detection", "7-segment display", "performance counters"],
      starterCode: `module alu_forwarding (
  input  wire        clk,
  input  wire        rst,
  input  wire [7:0]  sw_a,         // operand A (or use forwarded result)
  input  wire [7:0]  sw_b,         // operand B
  input  wire [1:0]  op,           // BTN[1:0]
  input  wire        fw_enable,    // SW[15]: enable forwarding demo
  input  wire        stall_inject, // SW[14]: inject artificial stall
  output reg  [15:0] led,          // pipeline result
  output reg  [15:0] cycle_count,  // total cycles elapsed
  output reg  [15:0] stall_count   // total stall cycles
);

  // ── Pipeline stage registers ────────────────────────────────────────
  reg [7:0]  s1_a, s1_b;
  reg [1:0]  s1_op;
  reg        s1_valid;

  reg [8:0]  s2_result;
  reg [1:0]  s2_op;
  reg        s2_valid;

  reg [8:0]  s3_result;
  reg        s3_valid;

  // ── Forwarding logic ────────────────────────────────────────────────
  // forwarded_a: select between sw_a, s2_result[7:0], or s3_result[7:0]
  wire [7:0] forwarded_a;
  wire [1:0] fwd_sel;

  // Priority: s2 result is newer than s3 result
  assign fwd_sel =
    (fw_enable && s2_valid) ? 2'b01 : // forward from stage 2 output
    (fw_enable && s3_valid) ? 2'b10 : // forward from stage 3 output
                              2'b00;   // normal register read

  assign forwarded_a =
    (fwd_sel == 2'b01) ? s2_result[7:0] :
    (fwd_sel == 2'b10) ? s3_result[7:0] :
                         sw_a;

  // ── Stall detection ─────────────────────────────────────────────────
  wire stall;
  assign stall = stall_inject; // simplified: SW[14] triggers stall

  // ── Stage 1: Input latch (stall-aware) ──────────────────────────────
  always @(posedge clk) begin
    if (rst) begin
      s1_valid <= 1'b0;
      s1_a <= 8'h00; s1_b <= 8'h00; s1_op <= 2'b00;
    end else if (!stall) begin
      s1_a     <= forwarded_a; // use forwarded or normal input
      s1_b     <= sw_b;
      s1_op    <= op;
      s1_valid <= 1'b1;
    end
    // If stall: hold s1 registers (implicit — no update)
  end

  // ── Stage 2: ALU compute ─────────────────────────────────────────────
  always @(posedge clk) begin
    if (rst) begin
      s2_valid <= 1'b0; s2_result <= 9'h000;
    end else if (!stall) begin
      s2_valid <= s1_valid;
      s2_op    <= s1_op;
      case (s1_op)
        2'b00: s2_result <= {1'b0, s1_a} + {1'b0, s1_b};
        2'b01: s2_result <= {1'b0, s1_a} - {1'b0, s1_b};
        2'b10: s2_result <= {1'b0, s1_a & s1_b};
        2'b11: s2_result <= {1'b0, s1_a | s1_b};
      endcase
    end else begin
      // Stall: inject NOP (bubble) into stage 2
      s2_valid <= 1'b0;
    end
  end

  // ── Stage 3: Write-back ──────────────────────────────────────────────
  always @(posedge clk) begin
    if (rst) begin
      s3_valid <= 1'b0; s3_result <= 9'h000; led <= 16'h0000;
    end else begin
      s3_result <= s2_result;
      s3_valid  <= s2_valid;
      if (s3_valid) led <= {7'h00, s3_result};
    end
  end

  // ── Performance counters ─────────────────────────────────────────────
  always @(posedge clk) begin
    if (rst) begin
      cycle_count <= 16'h0000;
      stall_count <= 16'h0000;
    end else begin
      cycle_count <= cycle_count + 1;
      if (stall) stall_count <= stall_count + 1;
    end
  end

  // TODO: Add 7-segment display decoder to show cycle_count and stall_count
  // Hint: instantiate a hex_to_seg module for each nibble

endmodule`,
      estimatedTime: "40 min",
    },
  },

  {
    id: "high-perf-arithmetic",
    title: "High-Performance Arithmetic: Wallace Trees and Booth Multipliers",
    duration: "100 min",
    xp: 300,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "Binary multiplication is one of the most common and performance-critical operations in digital signal processing, cryptography, and machine learning inference. Understanding how to implement it efficiently in hardware — rather than relying on naive shift-and-add — is essential for any serious FPGA designer. The key insight is that multiplication can be decomposed into a sum of partial products: A × B = Σ (B[i] × A × 2^i). Each term is either zero (when B[i] = 0) or a shifted copy of A (when B[i] = 1). For an N-bit multiplier, this produces N partial products that must be summed.\n\nThe naive approach computes these partial products sequentially, one per clock cycle, using a shift-and-accumulate loop. This takes N clock cycles but uses minimal hardware. The opposite extreme is a fully combinational array multiplier that computes all partial products simultaneously and sums them with a tree of adders. This completes in O(log N) gate delays but uses O(N²) hardware resources. Between these extremes lies a rich design space of pipelined and semi-parallel implementations that balance area, speed, and power.\n\nOn the Basys 3's Artix-7 XC7A35T, the FPGA fabric includes 90 dedicated DSP48E1 blocks. Each DSP48E1 contains an 18×25 signed multiplier, a pre-adder, and a 48-bit accumulator — all in a single hard silicon block that runs at over 400 MHz. Synthesis tools automatically infer DSP48E1 blocks when they see multiplications in RTL. Understanding the underlying Wallace tree and Booth encoding algorithms helps you write Verilog that maps optimally onto these blocks and helps you design custom datapaths when the DSP48E1 alone isn't sufficient.",
      },
      {
        type: "image",
        value: "partial-products-matrix",
        alt: "Diagram showing an 8x8 binary multiplication broken into a matrix of 64 partial product bits, with each row being a shifted copy of the multiplicand AND'd with one bit of the multiplier. Arrows show how partial products are grouped into carry-save adder (CSA) trees for efficient summation",
      },
      {
        type: "code",
        value:
          "// Carry-Save Adder (CSA) cell — the fundamental building block of Wallace Trees\n// Takes three N-bit inputs and produces a sum and carry output\n// in a single gate delay, without propagating carry across bits\nmodule carry_save_adder #(parameter N = 8) (\n  input  wire [N-1:0] a,\n  input  wire [N-1:0] b,\n  input  wire [N-1:0] cin,\n  output wire [N-1:0] sum,\n  output wire [N-1:0] cout  // cout[i] is the carry OUT of bit position i\n);\n  // Full adder at each bit position: completely independent, no carry chain\n  assign sum  = a ^ b ^ cin;\n  assign cout = (a & b) | (b & cin) | (a & cin);\n  // Note: cout must be left-shifted by 1 before being used in the next CSA level\nendmodule\n\n// 3:2 reduction using CSA (reduces 3 partial products to 2)\nmodule csa_3to2 #(parameter N = 16) (\n  input  wire [N-1:0] pp0, pp1, pp2, // three partial products\n  output wire [N-1:0] s_out,          // sum output (pass to next level)\n  output wire [N-1:0] c_out           // carry output (shift left by 1)\n);\n  assign s_out = pp0 ^ pp1 ^ pp2;\n  assign c_out = (pp0 & pp1) | (pp1 & pp2) | (pp0 & pp2);\nendmodule",
      },
      {
        type: "text",
        value:
          "The Wallace Tree algorithm organizes carry-save adders into a binary tree structure that reduces N partial products to just 2 (a sum vector and a carry vector) in O(log₁.₅ N) CSA levels. At each level, groups of three partial products are reduced to two using CSA cells. The remaining two vectors are then summed by a single fast carry-propagate adder (CPA) — typically a carry-lookahead adder or a Kogge-Stone adder — to produce the final product.\n\nFor an 8-bit multiplier, Wallace tree reduction proceeds as follows: 8 partial products enter level 1. Six are grouped into two CSA triples, reducing to 4+2 = wait, let us count carefully. Level 1 reduces 8 → ⌊8/3⌋×3 = 6 inputs to 4 outputs, leaving 2 unchanged: total 6. Level 2 reduces 6 → 4. Level 3: 4 → 3. Level 4: 3 → 2. Then one final CPA. This compares favorably to a ripple-carry tree which requires 7 sequential additions. The Wallace tree does it in 4 CSA levels (constant delay) plus one CPA.\n\nThe Dadda multiplier is a variant of the Wallace tree that minimizes the number of adder cells (rather than the number of reduction levels) by being more conservative about when to reduce. In practice, synthesis tools implement their own versions of these algorithms optimized for the target technology library. The important design principle is: write your Verilog to express the mathematical intent clearly (sum of partial products), and let the synthesizer choose the optimal adder tree implementation.",
      },
      {
        type: "image",
        value: "wallace-tree-levels",
        alt: "Multi-level diagram of an 8×8 Wallace tree showing 8 partial products entering level 1, being grouped into CSA triples at each level (L1 through L4), with carry vectors shifted left by one position before entering the next level. The final two rows (sum vector and carry vector) enter a carry-lookahead adder to produce the 16-bit product",
      },
      {
        type: "text",
        value:
          "Booth encoding addresses a different aspect of the multiplication problem: reducing the number of partial products in the first place, before any summation tree is needed. Standard binary representation requires one partial product per multiplier bit. Modified Booth encoding (Radix-4) examines three overlapping bits of the multiplier at a time — {B[2i+1], B[2i], B[2i-1]} — and replaces them with a single partial product selected from {0, +M, -M, +2M, -2M}. This halves the number of partial products from N to N/2, which significantly reduces the size of the subsequent Wallace tree.\n\nThe Radix-4 Booth encoding table works as follows: for each group of 3 overlapping bits, determine the partial product multiplier. 000 → 0 (zero), 001 → +1 (M), 010 → +1 (M), 011 → +2 (2M, achieved by left shift), 100 → -2 (-2M), 101 → -1 (-M), 110 → -1 (-M), 111 → 0 (zero). Negative partial products are handled using two's complement negation, which requires special treatment of the sign extension bits across all partial products.\n\nTogether, Modified Booth encoding (to halve the partial product count) combined with a Wallace tree (to sum the remaining partial products in logarithmic depth) form the architecture of every high-performance multiplier in modern processors and DSPs. The Artix-7's DSP48E1 block uses exactly this combination internally, running at 400+ MHz in silicon. When you write `assign product = a * b;` in Verilog, Vivado infers a DSP48E1 and you get this performance for free — but knowing what's inside helps you use it correctly.",
      },
      {
        type: "code",
        value:
          "// Radix-2 Booth partial product selector\n// Examines one multiplier bit at a time (simpler than Radix-4)\n// Selects: 0, +M, or -M as the partial product for bit i\nmodule booth_selector (\n  input  wire [7:0] multiplicand,  // M\n  input  wire       bit_cur,       // multiplier bit B[i]\n  input  wire       bit_prev,      // multiplier bit B[i-1] (0 for LSB)\n  output reg  [8:0] partial_product // sign-extended 9-bit output\n);\n  always @(*) begin\n    case ({bit_cur, bit_prev})\n      2'b00: partial_product = 9'b0;                        // 0\n      2'b01: partial_product = {1'b0, multiplicand};        // +M\n      2'b10: partial_product = {1'b1, ~multiplicand} + 1;   // -M (2's complement)\n      2'b11: partial_product = 9'b0;                        // 0\n    endcase\n  end\nendmodule\n\n// 8-bit serial Booth multiplier (one partial product per cycle)\n// Produces correct 16-bit result after 8 clock cycles\nmodule booth_mult_serial (\n  input  wire        clk, rst, start,\n  input  wire [7:0]  M,        // multiplicand\n  input  wire [7:0]  Q,        // multiplier\n  output reg  [15:0] product,\n  output reg         done\n);\n  reg [3:0] step;\n  reg [7:0] Q_shift;\n  reg       q_prev;\n  reg       running;\n\n  always @(posedge clk) begin\n    if (rst) begin\n      product <= 0; done <= 0; running <= 0; step <= 0;\n    end else if (start && !running) begin\n      product <= 0; Q_shift <= Q; q_prev <= 0;\n      step <= 0; running <= 1; done <= 0;\n    end else if (running) begin\n      // Add shifted partial product\n      case ({Q_shift[0], q_prev})\n        2'b01: product <= product + ({8'h00, M} << step);\n        2'b10: product <= product - ({8'h00, M} << step);\n        default: ; // 0 or cancel\n      endcase\n      q_prev  <= Q_shift[0];\n      Q_shift <= Q_shift >> 1;\n      step    <= step + 1;\n      if (step == 7) begin running <= 0; done <= 1; end\n    end else begin\n      done <= 0;\n    end\n  end\nendmodule",
      },
      {
        type: "note",
        value:
          "DSP48E1 inference tip: On the Artix-7, write `assign product = $signed(a) * $signed(b);` to infer a signed DSP48E1 multiplier. After synthesis, open the Schematic view in Vivado and look for DSP48E1 primitives — if you see LUT-based multipliers instead, your operand widths exceed the DSP48E1's 18×25 limit. For unsigned multiplication wider than 18 bits, split into sub-multiplications that each fit in one DSP48E1 and sum the partial results.",
      },
      {
        type: "warning",
        value:
          "Sign extension is the most common source of bugs in Booth multiplier implementations. Every partial product in a Booth array has a different sign bit position, and they must all be sign-extended to the full product width before summation. Failing to sign-extend the negative partial products produces incorrect results for negative multiplicands. Use Verilog's `$signed()` cast or explicit bit replication (`{sign_bit{1'b1}}`) to ensure correct sign extension at every stage.",
      },
    ],
    practice: {
      title: "8×8 Booth Multiplier on Basys 3",
      description:
        "Implement a complete 8-bit Radix-2 Booth multiplier on the Basys 3. SW[7:0] provides the multiplicand M and SW[15:8] provides the multiplier Q (both treated as unsigned values). Pressing BTN[0] latches the inputs and starts the sequential Booth algorithm. The 16-bit product is displayed on the LEDs (lower 8 bits on LED[7:0], upper 8 bits on LED[15:8]). A separate `done` LED (use LED connected to BTN3 output) pulses for one clock cycle when the result is ready.\n\nFor the advanced challenge: implement a parallel (combinational) Booth-encoded partial product generator for all 8 bits simultaneously, then sum the 8 partial products using a carry-save adder tree. Compare the Vivado resource utilization report between the serial and parallel implementations — observe the trade-off between LUT count and clock-cycle count. The parallel version should produce the result in exactly 1 clock cycle (after the input latch).",
      skills: ["Booth encoding", "partial product reduction", "DSP inference", "signed arithmetic", "resource utilization analysis"],
      starterCode: `module booth_mult (
  input  wire        clk,
  input  wire        rst,
  input  wire        start,      // BTN[0] — latch inputs and begin
  input  wire [7:0]  sw_m,       // SW[7:0]  — multiplicand M
  input  wire [7:0]  sw_q,       // SW[15:8] — multiplier Q
  output reg  [15:0] led,        // 16-bit product result
  output reg         done        // pulses HIGH for 1 cycle when complete
);

  // ── Internal registers ───────────────────────────────────────────────
  reg [15:0] product;       // accumulating product
  reg [7:0]  M;             // latched multiplicand
  reg [7:0]  Q_shift;       // shifting multiplier register
  reg        q_prev;        // previous multiplier bit (for Booth recoding)
  reg [3:0]  step;          // current iteration (0 to 7)
  reg        running;       // FSM running flag

  // ── Booth partial product selection ──────────────────────────────────
  // Combinational: select 0, +M, or -M based on current and previous bit
  wire [15:0] pp_add  = {8'h00, M};          // +M (zero-extended to 16 bits)
  wire [15:0] pp_sub  = (~{8'h00, M}) + 1;   // -M (two's complement)
  wire [1:0]  booth_bits = {Q_shift[0], q_prev};

  // Partial product for current step, shifted to correct bit position
  wire [15:0] partial_product;
  assign partial_product =
    (booth_bits == 2'b01) ? (pp_add << step) :
    (booth_bits == 2'b10) ? (pp_sub << step) :
    16'h0000;

  // ── Main FSM ─────────────────────────────────────────────────────────
  always @(posedge clk) begin
    if (rst) begin
      running  <= 1'b0;
      done     <= 1'b0;
      led      <= 16'h0000;
      product  <= 16'h0000;
      step     <= 4'h0;
      q_prev   <= 1'b0;
    end else if (start && !running) begin
      // Latch inputs and initialize
      M        <= sw_m;
      Q_shift  <= sw_q;
      product  <= 16'h0000;
      q_prev   <= 1'b0;          // B[-1] = 0 by Booth convention
      step     <= 4'h0;
      running  <= 1'b1;
      done     <= 1'b0;
    end else if (running) begin
      // Accumulate partial product for current step
      product  <= product + partial_product;

      // Shift Q right, advance step
      q_prev   <= Q_shift[0];
      Q_shift  <= Q_shift >> 1;
      step     <= step + 1;

      // After 8 steps, output result
      if (step == 4'd7) begin
        led     <= product + partial_product; // include last PP
        done    <= 1'b1;
        running <= 1'b0;
      end
    end else begin
      done <= 1'b0; // done pulses for exactly 1 cycle
    end
  end

  // ── Advanced: Combinational parallel Booth (uncomment to try) ────────
  // wire [15:0] pp0, pp1, pp2, pp3, pp4, pp5, pp6, pp7;
  // booth_selector u0 (.M(sw_m), .cur(sw_q[0]), .prev(1'b0), .pp(pp0));
  // booth_selector u1 (.M(sw_m), .cur(sw_q[1]), .prev(sw_q[0]), .pp(pp1));
  // ... (instantiate 8 selectors, shift each pp by its index)
  // Then sum pp0..pp7 using carry-save adder tree

endmodule`,
      estimatedTime: "45 min",
    },
  },
];

// ─────────────────────────────────────────────
// Course 10: SoC Basics & Integration
// ─────────────────────────────────────────────

export const course10Modules: ModuleData[] = [
  {
    id: "axi-bus",
    title: "AXI Bus Protocol and On-Chip Interconnect",
    duration: "120 min",
    xp: 310,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "AXI4 (Advanced eXtensible Interface, version 4) is the ARM AMBA 4.0 bus standard that has become the universal language of modern SoC design. It is used inside virtually every AMD/Xilinx IP core, every ARM-based SoC, and every modern FPGA interconnect fabric. Understanding AXI4 is not optional for FPGA system designers — it is as fundamental as knowing how to write an FSM or a synchronous always block.\n\nAXI4 separates the communication between masters (initiators, such as CPUs and DMA controllers) and slaves (targets, such as memory controllers and peripherals) into five independent channels, each carrying a distinct type of information. The Write Address channel (AW) carries the target address and transaction attributes. The Write Data channel (W) carries the actual data bytes and byte-enable strobes. The Write Response channel (B) carries the slave's completion status back to the master. The Read Address channel (AR) carries the read target address. The Read Data channel (R) carries the returned data and status back to the master. Separating these into independent channels allows masters and slaves to pipeline transactions — a master can issue multiple read addresses before the first read data returns, keeping the bus fully utilized.\n\nThe handshake mechanism is elegantly simple: every channel uses a two-signal VALID/READY protocol. The sender (the side with information to send) asserts VALID when its data is stable and ready to be consumed. The receiver asserts READY when it is able to accept data. A transaction on the channel completes on any clock edge where both VALID and READY are simultaneously high. Crucially, either side may insert wait states by de-asserting their respective signal — a slow master holds VALID low; a slow slave holds READY low. Neither side needs to know in advance when the other will be ready.",
      },
      {
        type: "image",
        value: "axi4-channel-diagram",
        alt: "Block diagram showing the five AXI4 channels (AW, W, B, AR, R) between a master on the left and a slave on the right. Each channel has its VALID and READY signals labeled with arrows indicating direction. A timing waveform below shows a complete write transaction: AW handshake, W handshake, then B response handshake",
      },
      {
        type: "code",
        value:
          "// AXI4-Lite master FSM: performs a single write transaction\n// Follows strict AXI4-Lite rules: VALID must not be de-asserted\n// once asserted until READY is seen (rule from AMBA spec section A3.2.1)\nmodule axi_lite_master_write (\n  input  wire        clk,\n  input  wire        rst_n,\n  // Trigger\n  input  wire        req_write,    // pulse: initiate a write\n  input  wire [31:0] req_addr,\n  input  wire [31:0] req_data,\n  // AXI4-Lite Write channels\n  output reg  [31:0] m_awaddr,\n  output reg         m_awvalid,\n  input  wire        m_awready,\n  output reg  [31:0] m_wdata,\n  output reg  [3:0]  m_wstrb,\n  output reg         m_wvalid,\n  input  wire        m_wready,\n  input  wire [1:0]  m_bresp,\n  input  wire        m_bvalid,\n  output reg         m_bready,\n  output reg         write_done\n);\n\n  localparam IDLE=0, AW=1, W=2, B=3;\n  reg [1:0] state;\n\n  always @(posedge clk) begin\n    if (!rst_n) begin\n      state <= IDLE; m_awvalid <= 0; m_wvalid <= 0;\n      m_bready <= 0; write_done <= 0;\n    end else begin\n      write_done <= 0;\n      case (state)\n        IDLE: if (req_write) begin\n          m_awaddr  <= req_addr;\n          m_wdata   <= req_data;\n          m_wstrb   <= 4'hF;    // write all 4 bytes\n          m_awvalid <= 1;\n          m_wvalid  <= 1;       // AXI-Lite allows simultaneous AW+W\n          state     <= AW;\n        end\n        AW: begin\n          if (m_awready) m_awvalid <= 0; // address accepted\n          if (m_wready)  m_wvalid  <= 0; // data accepted\n          if (!m_awvalid && !m_wvalid) begin\n            m_bready <= 1;\n            state    <= B;\n          end\n        end\n        B: if (m_bvalid) begin\n          m_bready   <= 0;\n          write_done <= (m_bresp == 2'b00); // OKAY response\n          state      <= IDLE;\n        end\n      endcase\n    end\n  end\nendmodule",
      },
      {
        type: "text",
        value:
          "AXI4 comes in three variants suited to different use cases. AXI4 (full) supports burst transactions of up to 256 data beats per address, making it ideal for high-bandwidth paths like cache-line fills, DMA transfers, and video frame buffer access. The burst type can be FIXED (same address repeated, for FIFOs), INCR (incrementing address, for memory), or WRAP (wrapping modulo a power-of-two, for cache line fills). AXI4-Lite drops burst support and fixes the data width to 32 or 64 bits; its simplicity makes it the universal standard for control register access — every Xilinx IP core's configuration interface is AXI4-Lite. AXI4-Stream drops the address channel entirely, using only a continuous data stream with VALID/READY flow control and optional TLAST (end-of-packet) signaling; it is used for signal processing chains, video pipelines, and PCIe packet interfaces.\n\nOn the Basys 3, you will work primarily with AXI4-Lite since there is no embedded processor to generate full AXI4 burst transactions. However, understanding the full AXI4 protocol is essential because every Xilinx IP block — UART, SPI, I2C, Ethernet, and more — presents an AXI4-Lite slave interface. When you instantiate these IP blocks through Vivado's IP Integrator, the tool automatically generates an AXI Interconnect or SmartConnect switch that routes transactions from masters to the correct slaves based on address mapping.\n\nAddress mapping is one of the most critical aspects of SoC design. Each AXI slave is assigned a unique, non-overlapping address range. The interconnect uses address decoding to route each transaction to the correct slave. A typical Basys 3 design might map GPIO to 0x4000_0000, UART to 0x4001_0000, and custom acceleration registers to 0x4002_0000. Address map planning should happen before RTL is written — changing it later requires updating all software drivers and verification testbenches.",
      },
      {
        type: "image",
        value: "axi-interconnect-topology",
        alt: "Block diagram showing an AXI interconnect with one master (labeled CPU/DMA) on the left connected through a central AXI Crossbar switch to four slaves on the right: GPIO (0x4000_0000), UART (0x4001_0000), BRAM (0x8000_0000), and Custom IP (0x4002_0000). Address decode logic is highlighted inside the crossbar",
      },
      {
        type: "code",
        value:
          "// Complete AXI4-Lite slave with 4 x 32-bit registers\n// Implements both write (AW+W+B) and read (AR+R) channels\n// Compliant with AXI4-Lite specification rules\nmodule axi_lite_reg_slave #(\n  parameter ADDR_WIDTH = 4,\n  parameter DATA_WIDTH = 32\n) (\n  input  wire                  clk,\n  input  wire                  rst_n,\n  // Write address channel\n  input  wire [ADDR_WIDTH-1:0] s_awaddr,\n  input  wire                  s_awvalid,\n  output reg                   s_awready,\n  // Write data channel\n  input  wire [DATA_WIDTH-1:0] s_wdata,\n  input  wire [3:0]            s_wstrb,\n  input  wire                  s_wvalid,\n  output reg                   s_wready,\n  // Write response channel\n  output reg  [1:0]            s_bresp,\n  output reg                   s_bvalid,\n  input  wire                  s_bready,\n  // Read address channel\n  input  wire [ADDR_WIDTH-1:0] s_araddr,\n  input  wire                  s_arvalid,\n  output reg                   s_arready,\n  // Read data channel\n  output reg  [DATA_WIDTH-1:0] s_rdata,\n  output reg  [1:0]            s_rresp,\n  output reg                   s_rvalid,\n  input  wire                  s_rready\n);\n\n  reg [DATA_WIDTH-1:0] regs [0:3];  // 4 registers at offset 0,4,8,12\n  reg [ADDR_WIDTH-1:0] wr_addr_lat;\n\n  // ── Write path: accept AW and W independently, respond via B ─────────\n  reg aw_done, w_done;\n\n  always @(posedge clk) begin\n    if (!rst_n) begin\n      s_awready <= 0; s_wready <= 0; s_bvalid <= 0;\n      s_bresp   <= 0; aw_done  <= 0; w_done   <= 0;\n    end else begin\n      // Accept address\n      if (s_awvalid && !aw_done) begin\n        wr_addr_lat <= s_awaddr; s_awready <= 1; aw_done <= 1;\n      end else s_awready <= 0;\n      // Accept data\n      if (s_wvalid && !w_done) begin\n        s_wready <= 1; w_done <= 1;\n      end else s_wready <= 0;\n      // When both accepted: write register and send response\n      if (aw_done && w_done) begin\n        regs[wr_addr_lat[3:2]] <= s_wdata; // word-aligned: addr>>2 selects reg\n        s_bvalid <= 1; s_bresp <= 2'b00;   // OKAY\n        aw_done  <= 0; w_done  <= 0;\n      end\n      if (s_bvalid && s_bready) s_bvalid <= 0; // response consumed\n    end\n  end\n\n  // ── Read path: accept AR, return data next cycle ──────────────────────\n  always @(posedge clk) begin\n    if (!rst_n) begin\n      s_arready <= 0; s_rvalid <= 0; s_rresp <= 0;\n    end else begin\n      if (s_arvalid && !s_rvalid) begin\n        s_rdata   <= regs[s_araddr[3:2]];\n        s_rresp   <= 2'b00; // OKAY\n        s_arready <= 1; s_rvalid <= 1;\n      end else s_arready <= 0;\n      if (s_rvalid && s_rready) s_rvalid <= 0;\n    end\n  end\n\nendmodule",
      },
      {
        type: "note",
        value:
          "AXI4 protocol rule to memorize: once you assert VALID, you must keep it asserted until READY is seen — you cannot de-assert VALID and 'take back' a transaction. This is section A3.2.1 of the AMBA AXI specification. Violating this rule is the single most common source of AXI deadlocks in student designs. In simulation, add an assertion: `assert property (@(posedge clk) disable iff (!rst_n) (awvalid && !awready) |=> awvalid);`",
      },
      {
        type: "warning",
        value:
          "AXI slave READY initialization: your slave must start with all READY signals de-asserted (LOW) after reset. A slave that comes out of reset with READY = 1 and then de-asserts it when it 'sees' a valid transaction has violated the spec — by that point, the master may already have completed a transaction. Always initialize s_awready, s_wready, s_arready to 0 in reset, and assert them only when your FSM is ready to accept a transaction.",
      },
    ],
    practice: {
      title: "AXI4-Lite Slave Register File",
      description:
        "Implement a fully spec-compliant 4-register AXI4-Lite slave on the Basys 3. The slave exposes four 32-bit registers at byte addresses 0x00, 0x04, 0x08, and 0x0C. For the testbench simulation, you will drive the AXI channels manually from a testbench module. For the hardware demonstration, SW[15:14] selects the register index (0-3), SW[7:0] provides write data, BTN[0] triggers a write transaction, and BTN[1] triggers a read. The selected register value is displayed on LED[7:0].\n\nYour implementation must correctly handle the case where AWVALID and WVALID arrive on different cycles (accept them independently, write only when both have been received). Implement the B (write response) channel with BRESP = 2'b00 (OKAY). Implement the R (read data) channel. Add a transaction counter that increments on each completed write and displays on LED[15:8] — verify in simulation that back-to-back transactions are handled without deadlock.",
      skills: [
        "AXI4-Lite handshake",
        "memory-mapped registers",
        "FSM-based protocol",
        "VALID/READY timing",
        "write response channel",
      ],
      starterCode: `module axi_lite_slave_top (
  input  wire        clk,
  input  wire        rst_n,
  // ── AXI4-Lite Slave Interface ────────────────────────────────────
  // Write Address Channel
  input  wire [3:0]  s_awaddr,
  input  wire        s_awvalid,
  output reg         s_awready,
  // Write Data Channel
  input  wire [31:0] s_wdata,
  input  wire [3:0]  s_wstrb,
  input  wire        s_wvalid,
  output reg         s_wready,
  // Write Response Channel
  output reg  [1:0]  s_bresp,
  output reg         s_bvalid,
  input  wire        s_bready,
  // Read Address Channel
  input  wire [3:0]  s_araddr,
  input  wire        s_arvalid,
  output reg         s_arready,
  // Read Data Channel
  output reg  [31:0] s_rdata,
  output reg  [1:0]  s_rresp,
  output reg         s_rvalid,
  input  wire        s_rready,
  // ── Board I/O for hardware demonstration ─────────────────────────
  output reg  [15:0] led            // led[7:0]=reg data, led[15:8]=tx count
);

  // ── Register file: 4 x 32-bit registers ──────────────────────────────
  reg [31:0] reg_file [0:3];
  integer    i;

  // ── Write transaction tracking ────────────────────────────────────────
  reg        aw_latched;      // address has been accepted
  reg        w_latched;       // data has been accepted
  reg [3:0]  aw_addr_lat;     // latched write address
  reg [31:0] w_data_lat;      // latched write data
  reg [7:0]  tx_count;        // completed write transaction counter

  // ── Write FSM ─────────────────────────────────────────────────────────
  always @(posedge clk) begin
    if (!rst_n) begin
      for (i = 0; i < 4; i = i + 1) reg_file[i] <= 32'h0;
      s_awready  <= 1'b0; s_wready <= 1'b0;
      s_bvalid   <= 1'b0; s_bresp  <= 2'b00;
      aw_latched <= 1'b0; w_latched <= 1'b0;
      tx_count   <= 8'h00;
    end else begin
      // Clear single-cycle ready signals
      s_awready <= 1'b0;
      s_wready  <= 1'b0;

      // Accept write address (if not already latched for current transaction)
      if (s_awvalid && !aw_latched && !s_bvalid) begin
        aw_addr_lat <= s_awaddr;
        s_awready   <= 1'b1;
        aw_latched  <= 1'b1;
      end

      // Accept write data
      if (s_wvalid && !w_latched && !s_bvalid) begin
        w_data_lat <= s_wdata;
        s_wready   <= 1'b1;
        w_latched  <= 1'b1;
      end

      // When both address and data latched: perform write, assert BVALID
      if (aw_latched && w_latched && !s_bvalid) begin
        reg_file[aw_addr_lat[3:2]] <= w_data_lat;
        s_bvalid   <= 1'b1;
        s_bresp    <= 2'b00;  // OKAY
        aw_latched <= 1'b0;
        w_latched  <= 1'b0;
        tx_count   <= tx_count + 1;
      end

      // Clear BVALID when master accepts the response
      if (s_bvalid && s_bready) s_bvalid <= 1'b0;
    end
  end

  // ── Read FSM ──────────────────────────────────────────────────────────
  always @(posedge clk) begin
    if (!rst_n) begin
      s_arready <= 1'b0; s_rvalid <= 1'b0;
      s_rdata   <= 32'h0; s_rresp <= 2'b00;
    end else begin
      s_arready <= 1'b0;
      if (s_arvalid && !s_rvalid) begin
        s_rdata   <= reg_file[s_araddr[3:2]];
        s_rresp   <= 2'b00;
        s_arready <= 1'b1;
        s_rvalid  <= 1'b1;
      end
      if (s_rvalid && s_rready) s_rvalid <= 1'b0;
    end
  end

  // ── LED output ────────────────────────────────────────────────────────
  always @(posedge clk) begin
    if (!rst_n) led <= 16'h0000;
    else        led <= {tx_count, reg_file[s_araddr[3:2]][7:0]};
  end

  // TODO: Add hardware demo logic:
  // - Use BTN[0] to trigger a write transaction (generate awvalid + wvalid)
  // - Use BTN[1] to trigger a read transaction (generate arvalid)
  // - Drive s_awaddr from SW[15:14]<<2, s_wdata from SW[7:0]

endmodule`,
      estimatedTime: "50 min",
    },
  },

  {
    id: "soft-core",
    title: "Soft-Core Processors: MicroBlaze and PicoRV32",
    duration: "120 min",
    xp: 310,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "A soft-core processor is a complete CPU implemented entirely in FPGA fabric using configurable logic blocks, flip-flops, and block RAMs — as opposed to a hard-core processor, which is dedicated silicon embedded on the same die as the FPGA fabric. Soft-cores are fully customizable: you can choose the instruction set, add custom instructions, adjust pipeline depth, include or exclude floating-point units, and tune the memory interface to match your specific application. The trade-off is that soft-cores use a significant portion of the FPGA's fabric resources and run at lower clock frequencies than equivalent hard-silicon CPUs.\n\nThe two most important soft-core processors for the Basys 3 / Artix-7 platform are AMD/Xilinx's MicroBlaze and the open-source PicoRV32. MicroBlaze is a proprietary 32-bit RISC processor tightly integrated into the Vivado design environment. It supports a rich ecosystem of IP peripherals (UART, SPI, I2C, Ethernet, DMA) all connected via AXI4-Lite, runs bare-metal C programs compiled with arm-none-eabi-gcc or mb-gcc, and can run FreeRTOS for multi-tasking applications. MicroBlaze uses Vivado's IP Integrator (Block Design) for instantiation and is configured through a GUI — you cannot instantiate it from a plain Verilog file.\n\nPicoRV32 is an open-source, MIT-licensed RISC-V (RV32I, RV32IM, or RV32IMC) soft-core written entirely in Verilog. It is designed to be compact and simple — its native memory interface is a straightforward valid/ready protocol that you can implement with a few lines of RTL, without needing any AXI infrastructure. A minimal PicoRV32 configuration (RV32I only) uses approximately 1,500 LUTs on the Artix-7, fitting easily inside the Basys 3's 20,800 LUTs with plenty of room for peripherals. It runs at 100–200 MHz on the Artix-7, depending on the peripheral memory path's critical timing.",
      },
      {
        type: "image",
        value: "picorv32-soc-block-diagram",
        alt: "Block diagram of a minimal PicoRV32 SoC on the Basys 3: the PicoRV32 CPU on the left connects via mem_valid/mem_ready/mem_addr/mem_wdata/mem_rdata signals to an address decoder in the center. The decoder routes to ROM (0x0000_0000), RAM (0x1000_0000), GPIO-SW (0x2000_0000), and GPIO-LED (0x2000_0004) blocks on the right",
      },
      {
        type: "code",
        value:
          "// PicoRV32 instantiation with native memory interface\n// mem_valid/mem_ready protocol: master asserts valid, slave responds with ready\n// mem_wstrb[3:0]: byte-enable strobes (non-zero = write, zero = read)\npicorv32 #(\n  .ENABLE_COUNTERS(1),   // RDCYCLE, RDTIME instructions\n  .ENABLE_REGS_16_31(1), // use full 32-register file\n  .ENABLE_MUL(1),        // multiply instructions (uses DSP48E1)\n  .ENABLE_DIV(1),        // division (uses LUT divider, slow)\n  .COMPRESSED_ISA(1),    // RV32C 16-bit compressed instructions\n  .BARREL_SHIFTER(1)     // fast 1-cycle barrel shifter\n) u_cpu (\n  .clk        (clk),\n  .resetn     (rst_n),       // active-low reset\n  .trap       (cpu_trap),    // asserted on illegal instruction\n  // Memory interface\n  .mem_valid  (mem_valid),   // CPU: transaction requested\n  .mem_instr  (mem_instr),   // CPU: 1=instruction fetch, 0=data\n  .mem_ready  (mem_ready),   // Memory: transaction complete\n  .mem_addr   (mem_addr),    // CPU: 32-bit byte address\n  .mem_wdata  (mem_wdata),   // CPU: data to write\n  .mem_wstrb  (mem_wstrb),   // CPU: byte enables [3:0] (0=read)\n  .mem_rdata  (mem_rdata),   // Memory: data returned on read\n  // IRQ interface (optional)\n  .irq        (32'h0),       // no interrupts for basic demo\n  .eoi        ()             // end-of-interrupt (unused)\n);",
      },
      {
        type: "text",
        value:
          "The PicoRV32 memory interface is refreshingly straightforward compared to AXI4. When the CPU wants to perform a memory transaction, it asserts mem_valid and drives mem_addr, mem_wdata, and mem_wstrb. The memory subsystem (or address decoder) must respond by asserting mem_ready for exactly one clock cycle, during which it either presents mem_rdata for reads or completes the write. The CPU will not advance to the next instruction until mem_ready is asserted.\n\nAddress decoding is the key architectural element of your PicoRV32 SoC. A simple combinational decoder inspects the upper bits of mem_addr and routes the transaction to the correct memory block. In a typical Basys 3 design: addresses starting with 0x0000_xxxx point to a 1kB–4kB instruction ROM (implemented in Verilog with initial $readmemh), addresses starting with 0x1000_xxxx point to a 512B–2kB RAM for data, and addresses starting with 0x2000_xxxx are decoded to GPIO registers (switch input at 0x2000_0000, LED output at 0x2000_0004, seven-segment at 0x2000_0008). The mem_ready signal is generated as a combinational OR of ready signals from each decoded target.\n\nFirmware for PicoRV32 is written in C and compiled with a RISC-V GCC toolchain (riscv64-unknown-elf-gcc with -march=rv32imc -mabi=ilp32 flags). The compiled binary is converted to a .hex file using objcopy and loaded into the ROM with $readmemh. This compilation flow is straightforward to set up using the freely available RISC-V toolchain packages on Linux, or via Windows Subsystem for Linux (WSL) on Windows. The Makefile-based flow takes a C source file and produces a firmware.hex ready to be included in simulation and synthesis.",
      },
      {
        type: "image",
        value: "firmware-compilation-flow",
        alt: "Flow diagram showing the firmware compilation pipeline: C source file (main.c) → RISC-V GCC compiler (riscv64-unknown-elf-gcc) → ELF binary → objcopy → Intel HEX file (firmware.hex) → loaded into ROM via $readmemh in Verilog simulation and synthesis",
      },
      {
        type: "code",
        value:
          "// Complete PicoRV32 SoC top-level with ROM, RAM, and GPIO\nmodule picorvSoC_full (\n  input  wire        clk,\n  input  wire        btn_rst,  // BTN[0]: active-high reset\n  input  wire [15:0] sw,       // 16 switches\n  output reg  [15:0] led       // 16 LEDs\n);\n\n  wire        rst_n = !btn_rst;\n  wire        mem_valid, mem_instr;\n  wire        mem_ready;\n  wire [31:0] mem_addr, mem_wdata, mem_rdata;\n  wire [3:0]  mem_wstrb;\n  wire        cpu_trap;\n\n  // ── Instruction ROM: 1024 x 32-bit words = 4kB ───────────────────────\n  reg [31:0] rom [0:1023];\n  initial $readmemh(\"firmware.hex\", rom);\n\n  // ── Data RAM: 256 x 32-bit words = 1kB ───────────────────────────────\n  reg [31:0] ram [0:255];\n\n  // ── GPIO output register ──────────────────────────────────────────────\n  reg [15:0] gpio_led;\n\n  // ── Address decode: combinational ────────────────────────────────────\n  wire rom_sel  = (mem_addr[31:14] == 18'h0);      // 0x0000_0000 - 0x0000_3FFF\n  wire ram_sel  = (mem_addr[31:12] == 20'h10000);   // 0x1000_0000 - 0x1000_0FFF\n  wire gpio_sel = (mem_addr[31:8]  == 24'h200000);  // 0x2000_00xx\n\n  // ── mem_ready: asserted combinationally for all valid targets ─────────\n  assign mem_ready = mem_valid && (rom_sel || ram_sel || gpio_sel);\n\n  // ── mem_rdata: mux from selected target ──────────────────────────────\n  assign mem_rdata =\n    rom_sel  ? rom[mem_addr[11:2]] :\n    ram_sel  ? ram[mem_addr[9:2]]  :\n    (gpio_sel && mem_addr[4:0] == 5'h00) ? {16'h0, sw} : // read switches\n    32'h0;\n\n  // ── Writes: RAM and GPIO LED register ────────────────────────────────\n  always @(posedge clk) begin\n    if (mem_valid && mem_ready && |mem_wstrb) begin\n      if (ram_sel)\n        ram[mem_addr[9:2]] <= mem_wdata;\n      if (gpio_sel && mem_addr[4:0] == 5'h04)\n        gpio_led <= mem_wdata[15:0];\n    end\n    led <= gpio_led;\n  end\n\n  // ── PicoRV32 CPU instantiation ───────────────────────────────────────\n  picorv32 #(.COMPRESSED_ISA(1), .ENABLE_MUL(1)) u_cpu (\n    .clk(clk), .resetn(rst_n),\n    .mem_valid(mem_valid), .mem_instr(mem_instr),\n    .mem_ready(mem_ready), .mem_addr(mem_addr),\n    .mem_wdata(mem_wdata), .mem_wstrb(mem_wstrb),\n    .mem_rdata(mem_rdata), .trap(cpu_trap),\n    .irq(32'h0), .eoi()\n  );\n\nendmodule",
      },
      {
        type: "note",
        value:
          "Getting PicoRV32 running on Basys 3 step-by-step: (1) Clone the picorv32 GitHub repository and copy picorv32.v into your Vivado project sources. (2) Install the riscv64-unknown-elf GCC toolchain via your package manager or the SiFive prebuilt binary. (3) Write your firmware in C: `#include <stdint.h>` and use `*(volatile uint32_t*)0x20000004 = value;` to write to LEDs. (4) Compile with `riscv64-unknown-elf-gcc -march=rv32imc -mabi=ilp32 -nostdlib -o fw.elf fw.c start.S`. (5) Convert to hex: `objcopy -O verilog fw.elf firmware.hex`. (6) Add firmware.hex to your Vivado project as a simulation source. The CPU will begin executing from address 0x0000_0000 (reset vector).",
      },
      {
        type: "warning",
        value:
          "mem_ready timing rule: the PicoRV32 native interface requires mem_ready to be asserted for exactly one clock cycle. If mem_ready stays high across multiple cycles, the CPU may consume multiple read data values for a single transaction and corrupt its program counter. For block RAM (RAMB36E1), the read data is available one cycle after the address is presented — implement a one-cycle delay state machine to correctly generate mem_ready for BRAM accesses rather than making it purely combinational.",
      },
    ],
    practice: {
      title: "PicoRV32 LED Blinker SoC",
      description:
        "Build a minimal but complete PicoRV32-based SoC on the Basys 3. The SoC should include: a 4kB instruction ROM loaded from firmware.hex, a 1kB data RAM, a GPIO peripheral with switch input (read address 0x2000_0000) and LED output (write address 0x2000_0004), and a simple counter peripheral at 0x2000_0008 that returns the current 32-bit cycle count.\n\nThe firmware (provided as a skeleton C file) should run an infinite loop: read the switch values, XOR them with a rotating bitmask derived from the cycle counter, and write the result to the LEDs. This creates a visual pattern that responds to switch input — demonstrating bidirectional CPU-peripheral I/O. Simulate the full SoC in Vivado Simulator first, stepping through the firmware instruction by instruction using the waveform viewer. After simulation verification, synthesize and program the Basys 3. Use BTN[0] as the CPU reset — pressing it should restart the firmware from address 0x0000_0000.",
      skills: [
        "soft-core instantiation",
        "memory-mapped GPIO",
        "firmware integration",
        "address decoding",
        "simulation debugging",
      ],
      starterCode: `// ── PicoRV32 SoC Top-Level ────────────────────────────────────────────────
module picorvSoC (
  input  wire        clk,
  input  wire        btn_rst,    // BTN[0]: active-high CPU reset
  input  wire [15:0] sw,         // 16 switches (mapped to 0x2000_0000)
  output reg  [15:0] led         // 16 LEDs    (mapped to 0x2000_0004)
);

  wire rst_n = !btn_rst;

  // ── PicoRV32 memory bus signals ──────────────────────────────────────
  wire        mem_valid;    // CPU: requesting a memory transaction
  wire        mem_instr;    // CPU: 1=instruction fetch
  reg         mem_ready;    // Memory: transaction complete (1-cycle pulse)
  wire [31:0] mem_addr;     // CPU: byte address
  wire [31:0] mem_wdata;    // CPU: write data
  wire [3:0]  mem_wstrb;    // CPU: byte enables (0000=read)
  reg  [31:0] mem_rdata;    // Memory: read data returned to CPU
  wire        cpu_trap;     // CPU: trapped on illegal instruction

  // ── Instruction ROM: 1024 x 32-bit = 4kB ────────────────────────────
  // Address range: 0x0000_0000 – 0x0000_0FFF
  reg [31:0] rom [0:1023];
  initial $readmemh("firmware.hex", rom);   // compiled RISC-V firmware

  // ── Data RAM: 256 x 32-bit = 1kB ─────────────────────────────────────
  // Address range: 0x1000_0000 – 0x1000_03FF
  reg [31:0] ram [0:255];

  // ── GPIO output register ──────────────────────────────────────────────
  reg [15:0] gpio_led_reg;

  // ── Address decode (combinational) ────────────────────────────────────
  wire sel_rom   = (mem_addr[31:12] == 20'h00000);    // 0x00000xxx
  wire sel_ram   = (mem_addr[31:10] == 22'h400000);   // 0x10000xxx
  wire sel_gpio  = (mem_addr[31:8]  == 24'h200000);   // 0x200000xx

  // ── Read data mux ─────────────────────────────────────────────────────
  always @(*) begin
    if (sel_rom)
      mem_rdata = rom[mem_addr[11:2]];
    else if (sel_ram)
      mem_rdata = ram[mem_addr[9:2]];
    else if (sel_gpio && mem_addr[7:0] == 8'h00)
      mem_rdata = {16'h0, sw};         // read switches
    else if (sel_gpio && mem_addr[7:0] == 8'h08)
      mem_rdata = cycle_count;         // read cycle counter
    else
      mem_rdata = 32'hDEAD_BEEF;      // invalid address sentinel
  end

  // ── mem_ready: single-cycle response for ROM, RAM, GPIO ───────────────
  always @(posedge clk) begin
    if (!rst_n)
      mem_ready <= 1'b0;
    else
      mem_ready <= mem_valid && (sel_rom || sel_ram || sel_gpio);
  end

  // ── Write handling ────────────────────────────────────────────────────
  reg [31:0] cycle_count;
  always @(posedge clk) begin
    if (!rst_n) begin
      gpio_led_reg <= 16'h0000;
      cycle_count  <= 32'h0;
    end else begin
      cycle_count <= cycle_count + 1;
      if (mem_valid && mem_ready && |mem_wstrb) begin
        if (sel_ram)
          ram[mem_addr[9:2]] <= mem_wdata;
        if (sel_gpio && mem_addr[7:0] == 8'h04)
          gpio_led_reg <= mem_wdata[15:0];  // LED write
      end
    end
  end

  always @(posedge clk) led <= gpio_led_reg;

  // ── PicoRV32 CPU instance ─────────────────────────────────────────────
  // TODO: Instantiate picorv32 module here
  // Required ports: clk, resetn, trap,
  //   mem_valid, mem_instr, mem_ready, mem_addr,
  //   mem_wdata, mem_wstrb, mem_rdata,
  //   irq (tie to 32'h0), eoi (leave unconnected)
  // Parameters: COMPRESSED_ISA=1, ENABLE_MUL=1, BARREL_SHIFTER=1

endmodule

// ── Firmware C skeleton (save as firmware.c, compile separately) ─────────
//
// #include <stdint.h>
// #define SW_ADDR    ((volatile uint32_t*)0x20000000)
// #define LED_ADDR   ((volatile uint32_t*)0x20000004)
// #define TIMER_ADDR ((volatile uint32_t*)0x20000008)
//
// void main(void) {
//   while (1) {
//     uint32_t sw_val    = *SW_ADDR;
//     uint32_t timer_val = *TIMER_ADDR;
//     // XOR switches with rotating upper bits of timer for visual effect
//     uint32_t pattern   = sw_val ^ ((timer_val >> 20) & 0xFFFF);
//     *LED_ADDR = pattern;
//   }
// }
//
// Compile: riscv64-unknown-elf-gcc -march=rv32imc -mabi=ilp32
//          -nostdlib -Ttext=0 -o firmware.elf firmware.c start.S
// Convert: riscv64-unknown-elf-objcopy -O verilog firmware.elf firmware.hex`,
      estimatedTime: "50 min",
    },
  },

  {
    id: "capstone",
    title: "System Integration and Capstone Project",
    duration: "120 min",
    xp: 330,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "System integration is the final and most intellectually demanding phase of digital design. In the preceding modules you built individual IP blocks — an AXI slave register file, a PicoRV32 SoC, pipeline controllers, and arithmetic units — each verified in isolation. Now you must connect these blocks into a coherent, working system where every interface is correctly matched, every clock domain is properly synchronized, and every reset condition leaves the system in a known, valid state.\n\nThe integration process follows a disciplined methodology that professional engineers apply on designs of all sizes, from a student project on a Basys 3 to a billion-transistor ASIC. Step one: define the system architecture on paper before writing a single line of RTL. Draw a block diagram showing every module, every interface (with direction and width), and every clock domain. Identify which blocks share resources and how arbitration will be handled. Step two: define and lock the address map and port list of every module. Changing these later propagates changes throughout the entire design and testbench. Step three: integrate in layers, adding one module at a time and simulating after each addition. Never connect all blocks at once and then debug — you will not be able to localize the failure.\n\nOn the Basys 3, the most common integration mistakes are clock domain crossings (CDC), reset distribution problems, and timing closure failures. CDC errors occur when a signal generated in one clock domain (e.g., the UART's bit-rate domain) is sampled by logic in a different clock domain (e.g., the main system clock). Metastability — an undefined output state caused by a flip-flop sampling a signal that is changing — can propagate unpredictably through your design and cause failures that are impossible to reproduce in simulation. The cure is a synchronizer: at minimum, two back-to-back flip-flops in the destination clock domain that absorb the metastability before it reaches any combinational logic.",
      },
      {
        type: "image",
        value: "system-integration-block-diagram",
        alt: "Top-level system integration diagram for the capstone project: 100 MHz oscillator feeds a clock distribution network with three domains (100 MHz system, 25 MHz VGA pixel clock, 9600 baud UART). The system domain contains the FSM controller, GPIO module, and AXI register file. The UART receiver crosses from baud to system domain via a dual-FF synchronizer. The VGA controller operates in the 25 MHz domain. All blocks connect to a shared bus on the LED and 7-segment outputs",
      },
      {
        type: "text",
        value:
          "Clock domain crossing (CDC) synchronization is one of the most critical topics in digital design, and one that is routinely underestimated by beginners. The fundamental problem is that flip-flops have setup and hold time requirements: data must be stable for a minimum time before and after the clock edge. When data crosses from one clock domain to another, the clocks are not necessarily aligned, and the data may change arbitrarily close to the receiving domain's clock edge. This can cause the output of the receiving flip-flop to be neither 0 nor 1 — it can briefly sit in an undefined intermediate voltage that may resolve to either logic value, or may oscillate before settling.\n\nA two-flip-flop synchronizer provides a practical solution for single-bit control signals (flags, enables, pulses). The first flip-flop in the destination clock domain catches the metastable state; if it fails to resolve immediately, the second flip-flop samples it again one cycle later, by which time it has almost certainly settled to a valid logic level. The probability of the second flip-flop also seeing a metastable state is astronomically small for any reasonable clock frequency pair. For multi-bit data (like an 8-bit UART byte), use a dual-clock FIFO or a handshake protocol with synchronized request/acknowledge signals — never synchronize multi-bit data with a simple two-FF synchronizer, as different bits will cross the domain at slightly different times and be captured in inconsistent combinations.\n\nReset synchronization is equally important. If your design has multiple clock domains, each domain needs its own reset release synchronizer to ensure that reset de-assertion is properly timed relative to each domain's clock. An asynchronous reset that releases (goes HIGH) at an arbitrary time relative to the clock can violate setup time and cause the same metastability problems as unsynchronized data. The standard pattern is an active-low reset that is asserted asynchronously (immediate effect) but de-asserted synchronously (waits for a clock edge in each domain).",
      },
      {
        type: "code",
        value:
          "// Dual-flip-flop CDC synchronizer for single-bit signals\n// Use for: control flags, handshake signals, UART valid pulses\n// DO NOT use for multi-bit data — use a FIFO for that\nmodule cdc_sync_2ff (\n  input  wire clk_dst,   // destination clock domain\n  input  wire rst_n_dst, // destination domain reset (sync)\n  input  wire data_src,  // asynchronous input from source domain\n  output wire data_dst   // synchronized output in destination domain\n);\n  // Keep flip-flops in the same slice for minimal propagation delay\n  (* ASYNC_REG = \"TRUE\" *) reg ff1, ff2;\n\n  always @(posedge clk_dst or negedge rst_n_dst) begin\n    if (!rst_n_dst) begin\n      ff1 <= 1'b0;\n      ff2 <= 1'b0;\n    end else begin\n      ff1 <= data_src;  // may be metastable\n      ff2 <= ff1;       // metastability resolved before here\n    end\n  end\n\n  assign data_dst = ff2;\nendmodule\n\n// Synchronous reset release for one clock domain\n// rst_async_n: externally asserted reset (button, power-on)\n// rst_sync_n:  synchronized release to this domain's clock\nmodule reset_sync (\n  input  wire clk,\n  input  wire rst_async_n, // async assert (button press)\n  output wire rst_sync_n   // sync release (safe for this domain)\n);\n  (* ASYNC_REG = \"TRUE\" *) reg [1:0] rst_pipe;\n\n  always @(posedge clk or negedge rst_async_n) begin\n    if (!rst_async_n)\n      rst_pipe <= 2'b00;          // assert immediately (async)\n    else\n      rst_pipe <= {rst_pipe[0], 1'b1}; // release synchronously\n  end\n\n  assign rst_sync_n = rst_pipe[1];\nendmodule",
      },
      {
        type: "text",
        value:
          "A top-level FSM (Finite State Machine) provides the system controller that orchestrates interaction between subsystems. In the capstone project, the FSM acts as a command interpreter: it waits for a byte to arrive from the UART receiver, decodes the byte as a command (e.g., 0x01 = toggle LEDs, 0x02 = update VGA display, 0x03 = read switches and send back over UART), executes the command by signaling the appropriate subsystem, and waits for completion before accepting the next command. This producer-consumer model cleanly separates the 'what happened' (UART received a byte) from the 'what to do' (the FSM's response).\n\nSystem-level FSM design follows the same principles as any other FSM, but the state transitions depend on signals from multiple subsystems — some of which may be in different clock domains. Every cross-domain signal entering the FSM must pass through a synchronizer. The FSM itself should always be in a single clock domain (the main system clock). The outputs of the FSM drive control signals to each subsystem; these are one-directional (from FSM to subsystem), so no synchronization is needed for the outputs.\n\nDocumentation and testability are critical for a capstone project. Write a comment block at the top of your top-level module that describes every port, every internal signal, the FSM state transition table, and the memory/address map. Write a testbench that exercises every FSM state and every subsystem independently before testing them together. Use `$display` statements in simulation to log key events (UART byte received, FSM state changes) and use Vivado's waveform viewer to verify timing. A design that works only in hardware but not in simulation is fragile — always validate in both environments.",
      },
      {
        type: "image",
        value: "system-fsm-state-diagram",
        alt: "State transition diagram for the capstone FSM showing five states: IDLE (waiting for UART byte), DECODE (determine command from received byte), CMD_LED (toggle LED pattern, 1 cycle), CMD_VGA (signal VGA framebuffer update, wait for done), CMD_UART_TX (latch switch value, wait for UART TX complete). Transitions labeled with conditions (uart_valid, cmd_byte, vga_done, tx_done)",
      },
      {
        type: "note",
        value:
          "Basys 3 UART configuration: the USB-to-UART bridge (FT2232HQ) is connected to the FPGA's UART pins via the USB micro-B connector (same port used for programming). In your XDC constraints file, map uart_rxd to pin A18 and uart_txd to pin B18 (check the Basys 3 reference manual, page 12). Use PuTTY, minicom, or screen at 9600 baud, 8N1 (8 data bits, no parity, 1 stop bit). Sending a single ASCII character from your terminal will arrive as one byte at your UART receiver — you can print the LED value back to terminal by transmitting ASCII characters from your capstone FSM.",
      },
      {
        type: "warning",
        value:
          "VGA pixel clock timing: the Basys 3's 100 MHz oscillator must be divided to produce a 25.175 MHz pixel clock for 640×480 @ 60 Hz. Do not use a simple counter divider (divide by 4 gives 25 MHz, which is 0.7% off). Instead, instantiate a Vivado MMCME2_BASE or PLLE2_BASE primitive configured for 25.175 MHz output. An incorrect pixel clock causes the monitor to report 'out of range' or produces a rolling/jittery image. Vivado's Clocking Wizard IP generates the correct MMCM configuration automatically — use it rather than hand-coding the MMCM attributes.",
      },
    ],
    practice: {
      title: "Capstone: UART + VGA + FSM Controller",
      description:
        "Build a complete mini-SoC on the Basys 3 that integrates four subsystems into a working, interactive system: (1) A UART receiver that accepts commands at 9600 baud over the USB-UART bridge. (2) A 640×480 @ 60 Hz VGA display showing an 8-pixel-wide horizontal bar whose vertical position is controlled by UART commands — send byte 0x01 to move the bar up, 0x02 to move it down, 0x03 to reset it to center. (3) A system FSM that decodes UART commands and updates both the LED indicators and the VGA framebuffer. (4) Proper CDC synchronizers on all signals crossing from the UART baud-rate domain to the 100 MHz system domain.\n\nBonus challenge: add a UART transmitter that echoes the current bar position (as a two-digit ASCII hex value) back to the terminal every time a command is processed. This demonstrates bidirectional UART communication and completes the round-trip data flow of a real embedded system. Demonstrate all subsystems working together on physical hardware and capture a Vivado waveform screenshot showing the UART valid pulse crossing the CDC synchronizer into the system domain.",
      skills: [
        "UART RX integration",
        "VGA sync generation",
        "FSM system control",
        "clock domain crossing",
        "CDC synchronizers",
        "MMCM clock generation",
      ],
      starterCode: `// ── Capstone Top-Level ────────────────────────────────────────────────────
module capstone_top (
  input  wire        clk_100mhz,   // Basys 3 100 MHz oscillator (pin W5)
  input  wire        btnC,         // center button — system reset (pin U18)
  input  wire        uart_rxd,     // USB-UART RX (pin A18)
  output wire        uart_txd,     // USB-UART TX (pin B18)
  input  wire [15:0] sw,           // 16 switches
  output wire [15:0] led,          // 16 LEDs
  output wire        vga_hs,       // VGA horizontal sync (pin P19)
  output wire        vga_vs,       // VGA vertical sync (pin R19)
  output wire [3:0]  vga_r,        // VGA red   (pins N19,J19,H19,G19)
  output wire [3:0]  vga_g,        // VGA green (pins J17,H17,G17,D17)
  output wire [3:0]  vga_b         // VGA blue  (pins N18,L18,K18,J18)
);

  // ── Clock generation: 100 MHz → 25.175 MHz pixel clock ───────────────
  wire clk_25mhz;
  wire clk_locked;

  // TODO: Instantiate Vivado Clocking Wizard IP or PLLE2_BASE for 25.175 MHz
  // For simulation, use a simple divide-by-4: clk_25mhz toggles every 2 100MHz cycles
  // (simulation only — not suitable for real hardware VGA)
  reg [1:0] pll_div;
  reg       clk_25_sim;
  always @(posedge clk_100mhz) begin
    pll_div  <= pll_div + 1;
    clk_25_sim <= pll_div[1];
  end
  assign clk_25mhz = clk_25_sim; // Replace with MMCM output for hardware

  // ── Reset synchronization ─────────────────────────────────────────────
  wire rst_sys_n;   // synchronized to 100 MHz
  wire rst_vga_n;   // synchronized to 25 MHz
  reset_sync u_rst_sys (.clk(clk_100mhz), .rst_async_n(!btnC), .rst_sync_n(rst_sys_n));
  reset_sync u_rst_vga (.clk(clk_25mhz),  .rst_async_n(!btnC), .rst_sync_n(rst_vga_n));

  // ── UART Receiver (baud-rate domain internal, valid in 100 MHz) ───────
  wire [7:0] uart_rx_data;
  wire       uart_rx_valid;  // 1-cycle pulse in 100 MHz domain

  uart_rx #(.CLK_FREQ(100_000_000), .BAUD(9600)) u_uart_rx (
    .clk   (clk_100mhz),
    .rst_n (rst_sys_n),
    .rx    (uart_rxd),
    .data  (uart_rx_data),
    .valid (uart_rx_valid)
  );

  // ── CDC Synchronizer: uart_rx_valid → system domain ──────────────────
  // (uart_rx already runs on clk_100mhz — CDC needed if UART had its own clock)
  // Shown here as a structural example for educational purposes
  wire uart_valid_sync;
  cdc_sync_2ff u_cdc_valid (
    .clk_dst   (clk_100mhz),
    .rst_n_dst (rst_sys_n),
    .data_src  (uart_rx_valid),
    .data_dst  (uart_valid_sync)
  );

  // ── System FSM ────────────────────────────────────────────────────────
  localparam S_IDLE    = 3'd0,
             S_DECODE  = 3'd1,
             S_CMD_LED = 3'd2,
             S_CMD_VGA = 3'd3,
             S_CMD_TX  = 3'd4;

  reg [2:0]  state;
  reg [7:0]  cmd_reg;
  reg [8:0]  vga_bar_y;   // VGA bar vertical position (0-479)
  reg [15:0] led_reg;

  always @(posedge clk_100mhz) begin
    if (!rst_sys_n) begin
      state     <= S_IDLE;
      cmd_reg   <= 8'h00;
      vga_bar_y <= 9'd240;  // center of 480-line display
      led_reg   <= 16'h0000;
    end else begin
      case (state)
        S_IDLE: begin
          if (uart_valid_sync) begin
            cmd_reg <= uart_rx_data;
            state   <= S_DECODE;
          end
        end
        S_DECODE: begin
          case (cmd_reg)
            8'h01: state <= S_CMD_VGA; // move bar up
            8'h02: state <= S_CMD_VGA; // move bar down
            8'h03: begin vga_bar_y <= 9'd240; state <= S_CMD_LED; end
            default: state <= S_IDLE;
          endcase
        end
        S_CMD_LED: begin
          led_reg <= {8'h00, cmd_reg};
          state   <= S_IDLE;
        end
        S_CMD_VGA: begin
          if (cmd_reg == 8'h01 && vga_bar_y > 9'd10)
            vga_bar_y <= vga_bar_y - 9'd10;
          else if (cmd_reg == 8'h02 && vga_bar_y < 9'd469)
            vga_bar_y <= vga_bar_y + 9'd10;
          led_reg <= {7'h00, vga_bar_y};
          state   <= S_IDLE;
        end
        default: state <= S_IDLE;
      endcase
    end
  end

  assign led = led_reg | sw;  // OR switches into LED output

  // ── VGA Sync Generator ────────────────────────────────────────────────
  wire [9:0] vga_x, vga_y;
  wire       vga_active;

  vga_sync u_vga (
    .clk_25mhz (clk_25mhz),
    .rst_n     (rst_vga_n),
    .hs        (vga_hs),
    .vs        (vga_vs),
    .x         (vga_x),
    .y         (vga_y),
    .active    (vga_active)
  );

  // ── VGA Pixel Generator: draw a white horizontal bar ──────────────────
  wire in_bar = (vga_y >= vga_bar_y) && (vga_y < vga_bar_y + 10);

  assign vga_r = (vga_active && in_bar) ? 4'hF : 4'h0;
  assign vga_g = (vga_active && in_bar) ? 4'hF : 4'h0;
  assign vga_b = (vga_active && in_bar) ? 4'hF : 4'h0;

  // ── UART TX (bonus: echo bar position) ───────────────────────────────
  // TODO: Instantiate uart_tx module, trigger on state S_CMD_VGA completion
  assign uart_txd = 1'b1; // idle high until TX implemented

endmodule

// ── UART Receiver Module ───────────────────────────────────────────────────
module uart_rx #(
  parameter CLK_FREQ = 100_000_000,
  parameter BAUD     = 9600
) (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       rx,
  output reg  [7:0] data,
  output reg        valid    // 1-cycle pulse when byte received
);

  localparam CLKS_PER_BIT   = CLK_FREQ / BAUD;         // 10416 for 9600 baud @ 100MHz
  localparam CLKS_HALF_BIT  = CLKS_PER_BIT / 2;        // sample at mid-bit

  reg [13:0] clk_count;
  reg [3:0]  bit_index;
  reg [7:0]  rx_shift;

  // 2-FF input synchronizer (input pin → system clock domain)
  reg rx_ff1, rx_ff2;
  always @(posedge clk) begin rx_ff1 <= rx; rx_ff2 <= rx_ff1; end
  wire rx_sync = rx_ff2;

  localparam IDLE  = 2'd0, START = 2'd1,
             DATA  = 2'd2, STOP  = 2'd3;
  reg [1:0] state;

  always @(posedge clk) begin
    if (!rst_n) begin
      state     <= IDLE; valid <= 0;
      clk_count <= 0; bit_index <= 0;
    end else begin
      valid <= 0;
      case (state)
        IDLE: begin
          clk_count <= 0; bit_index <= 0;
          if (!rx_sync) state <= START;  // falling edge = start bit
        end
        START: begin
          if (clk_count == CLKS_HALF_BIT - 1) begin
            if (!rx_sync) begin          // confirm still low at mid-start
              clk_count <= 0;
              state     <= DATA;
            end else state <= IDLE;     // glitch: abort
          end else clk_count <= clk_count + 1;
        end
        DATA: begin
          if (clk_count == CLKS_PER_BIT - 1) begin
            clk_count         <= 0;
            rx_shift[bit_index] <= rx_sync; // sample at mid-bit
            if (bit_index == 7) begin
              bit_index <= 0; state <= STOP;
            end else bit_index <= bit_index + 1;
          end else clk_count <= clk_count + 1;
        end
        STOP: begin
          if (clk_count == CLKS_PER_BIT - 1) begin
            if (rx_sync) begin  // stop bit must be high
              data  <= rx_shift;
              valid <= 1'b1;
            end
            state     <= IDLE;
            clk_count <= 0;
          end else clk_count <= clk_count + 1;
        end
      endcase
    end
  end
endmodule

// ── VGA Sync Generator Module ──────────────────────────────────────────────
module vga_sync (
  input  wire        clk_25mhz,
  input  wire        rst_n,
  output reg         hs,
  output reg         vs,
  output reg  [9:0]  x,
  output reg  [9:0]  y,
  output reg         active       // 1 when pixel is in visible area
);

  // 640x480 @ 60 Hz timing (25.175 MHz pixel clock)
  localparam H_ACTIVE = 640, H_FP = 16, H_SYNC = 96, H_BP = 48;
  localparam V_ACTIVE = 480, V_FP = 10, V_SYNC = 2,  V_BP = 33;
  localparam H_TOTAL  = H_ACTIVE + H_FP + H_SYNC + H_BP; // 800
  localparam V_TOTAL  = V_ACTIVE + V_FP + V_SYNC + V_BP; // 525

  reg [9:0] h_count, v_count;

  // Horizontal counter
  always @(posedge clk_25mhz) begin
    if (!rst_n) h_count <= 0;
    else if (h_count == H_TOTAL - 1) h_count <= 0;
    else h_count <= h_count + 1;
  end

  // Vertical counter (increments at end of each line)
  always @(posedge clk_25mhz) begin
    if (!rst_n) v_count <= 0;
    else if (h_count == H_TOTAL - 1) begin
      if (v_count == V_TOTAL - 1) v_count <= 0;
      else v_count <= v_count + 1;
    end
  end

  // Sync signals (active low for standard VGA)
  always @(posedge clk_25mhz) begin
    hs <= !((h_count >= H_ACTIVE + H_FP) &&
            (h_count <  H_ACTIVE + H_FP + H_SYNC));
    vs <= !((v_count >= V_ACTIVE + V_FP) &&
            (v_count <  V_ACTIVE + V_FP + V_SYNC));
    x      <= h_count;
    y      <= v_count;
    active <= (h_count < H_ACTIVE) && (v_count < V_ACTIVE);
  end

endmodule

// ── CDC and Reset Synchronizer stubs ──────────────────────────────────────
module cdc_sync_2ff (
  input  wire clk_dst, rst_n_dst, data_src,
  output wire data_dst
);
  (* ASYNC_REG = "TRUE" *) reg ff1, ff2;
  always @(posedge clk_dst or negedge rst_n_dst) begin
    if (!rst_n_dst) {ff2, ff1} <= 2'b00;
    else            {ff2, ff1} <= {ff1, data_src};
  end
  assign data_dst = ff2;
endmodule

module reset_sync (
  input  wire clk, rst_async_n,
  output wire rst_sync_n
);
  (* ASYNC_REG = "TRUE" *) reg [1:0] pipe;
  always @(posedge clk or negedge rst_async_n) begin
    if (!rst_async_n) pipe <= 2'b00;
    else              pipe <= {pipe[0], 1'b1};
  end
  assign rst_sync_n = pipe[1];
endmodule`,
      estimatedTime: "60 min",
    },
  },
];
