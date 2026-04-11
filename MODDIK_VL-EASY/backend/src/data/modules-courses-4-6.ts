// Module data for Courses 4–6
// Course 4: Finite State Machine Design (courseId: "fsm-design")
// Course 5: Memory & Storage Design     (courseId: "memory-design")
// Course 6: Clock Management & Timing   (courseId: "clock-timing")

interface TheoryBlock {
  type: "text" | "code" | "note" | "warning" | "diagram" | "image";
  value: string;
  alt?: string;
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

// ─────────────────────────────────────────────────────────────
// COURSE 4: Finite State Machine Design
// ─────────────────────────────────────────────────────────────

export const course4Modules: ModuleData[] = [
  {
    id: "moore-mealy",
    title: "Moore and Mealy FSM Fundamentals",
    duration: "100 min",
    xp: 220,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "A Finite State Machine (FSM) is one of the most important abstractions in digital design. Every sequential circuit that must remember something about its past — a protocol decoder, a vending machine controller, a CPU instruction sequencer — can be described as an FSM. At a conceptual level, an FSM consists of three elements: a finite set of states, a transition function that maps the current state and current inputs to a next state, and an output function that produces outputs from the machine.\n\nIn hardware, an FSM is implemented with two types of logic working in tandem. State registers, built from flip-flops, hold the current state across clock cycles. Combinational logic computes both the next state (based on current state and inputs) and the output values. Every clock edge causes the state registers to capture the next-state value, advancing the machine by one step. This clean separation between memory (registers) and computation (combinational logic) is what makes FSMs so predictable and synthesisable.",
      },
      {
        type: "image",
        value: "fsm-state-diagram-example",
        alt: "State diagram showing a 3-state FSM with labeled transitions and Moore outputs inside each state bubble",
      },
      {
        type: "text",
        value:
          "The distinction between **Moore** and **Mealy** machines lies in where outputs come from. In a Moore FSM, the output is a function of the current state only. Each state bubble in the state diagram carries its output value. This means outputs only change when the machine transitions to a new state — they are inherently registered and glitch-free, because the state register acts as a pipeline stage between the input path and the output.\n\nIn a Mealy FSM, the output is a function of both the current state and the current inputs. Mealy machines often need one fewer state than an equivalent Moore design, because the output can differentiate between two transitions leaving the same state. However, because the output is combinational with respect to the inputs, any glitch or late arrival on an input signal can produce a spurious output pulse. This makes Mealy outputs unsuitable for driving other synchronous logic unless they are registered first.",
      },
      {
        type: "text",
        value:
          "The recommended coding style for synthesisable FSMs in SystemVerilog uses three always blocks: one `always_ff` for the state register, one `always_comb` for the next-state logic, and one `always_comb` (or `assign`) for the output logic. This three-process style makes each concern explicit and allows the synthesis tool to optimise each block independently. Some designers prefer a two-process style (combining next-state and output in one `always_comb`), which is also acceptable but can be harder to read for complex machines.\n\nBefore writing a single line of Verilog, always draw and verify the state-transition diagram. List every state, label every arc with the triggering input condition, and verify that every state has exactly one outgoing arc for every possible input combination. Missing arcs cause the synthesis tool to infer latches in the combinational always block — a common source of subtle bugs.",
      },
      {
        type: "code",
        value:
`// Moore FSM — 3-bit sequence detector, detects overlapping "101"
// Outputs match=1 for exactly one cycle when the pattern is seen.
module moore_seq_det (
  input  logic clk,
  input  logic rst,    // synchronous active-high reset
  input  logic din,
  output logic match
);
  // State encoding: let synthesis choose binary by default
  typedef enum logic [1:0] {
    S_INIT,   // initial / reset state, seen nothing useful
    S_GOT1,   // last bit was 1
    S_GOT10,  // last two bits were 1,0
    S_GOT101  // detected "101" — output fires from this state
  } state_t;

  state_t state, next;

  // ── State register ──────────────────────────────────────────
  always_ff @(posedge clk)
    state <= rst ? S_INIT : next;

  // ── Next-state logic (combinational) ────────────────────────
  always_comb begin
    unique case (state)
      S_INIT  : next = din ? S_GOT1  : S_INIT;
      S_GOT1  : next = din ? S_GOT1  : S_GOT10;
      S_GOT10 : next = din ? S_GOT101: S_INIT;
      S_GOT101: next = din ? S_GOT1  : S_GOT10; // overlap: last bit is 1
      default : next = S_INIT;
    endcase
  end

  // ── Output logic (Moore — function of state only) ────────────
  assign match = (state == S_GOT101);

endmodule`,
      },
      {
        type: "note",
        value:
          "The `unique case` keyword tells both the simulator and synthesis tool that exactly one branch will match. This enables better optimisation and catches simulation errors if no branch matches. Always prefer `unique case` over plain `case` in FSM next-state blocks when the encoding guarantees mutual exclusivity.",
      },
      {
        type: "code",
        value:
`// Mealy FSM — same "101" detector but with one fewer state.
// Output fires on the arc, not from a dedicated state.
module mealy_seq_det (
  input  logic clk,
  input  logic rst,
  input  logic din,
  output logic match   // combinational — glitches possible if din glitches
);
  typedef enum logic [1:0] {
    S_INIT,
    S_GOT1,
    S_GOT10
  } state_t;

  state_t state, next;
  logic   match_comb;   // intermediate — register before use!

  always_ff @(posedge clk)
    state <= rst ? S_INIT : next;

  always_comb begin
    next       = S_INIT;
    match_comb = 1'b0;
    unique case (state)
      S_INIT : next = din ? S_GOT1  : S_INIT;
      S_GOT1 : next = din ? S_GOT1  : S_GOT10;
      S_GOT10: begin
        if (din) begin
          next       = S_GOT1;
          match_comb = 1'b1;  // Mealy output on this arc
        end else begin
          next = S_INIT;
        end
      end
      default: next = S_INIT;
    endcase
  end

  // Register the Mealy output to suppress glitches
  always_ff @(posedge clk)
    match <= rst ? 1'b0 : match_comb;

endmodule`,
      },
      {
        type: "warning",
        value:
          "Mealy outputs depend combinationally on inputs, so a glitch or bounce on `din` can create a spurious output pulse within a clock cycle. Always register Mealy outputs (as shown above) before connecting them to other synchronous logic or to top-level I/O ports. Failure to do so is one of the most common FSM bugs in student projects.",
      },
      {
        type: "text",
        value:
          "When should you choose Moore over Mealy? In general, prefer Moore FSMs for outputs that drive other synchronous logic, outputs connected to off-chip pins, and any signal that must be glitch-free. Prefer Mealy when you want to minimise the number of states (important in deeply pipelined or area-constrained designs) or when you need the output to respond in the same cycle as the triggering input rather than one cycle later.\n\nIn practice, modern FPGA designs almost always register Mealy outputs anyway, which eliminates the one-cycle latency advantage of Mealy. For most student and industrial projects, the Moore style is cleaner, safer, and easier to debug.",
      },
    ],
    practice: {
      title: "Traffic-Light Controller (Moore FSM)",
      description:
        "Implement a Moore FSM traffic-light controller on the Basys 3. Use SW[0] as a pedestrian-request button. LEDs[2:0] show the car light (bit 2 = Red, bit 1 = Yellow, bit 0 = Green) and LEDs[4:3] show the pedestrian light (bit 1 = WALK, bit 0 = DONT_WALK). The normal car cycle is GREEN (4 s) → YELLOW (1 s) → RED (4 s) → back to GREEN. If a pedestrian request is latched while the car light is GREEN, after GREEN expires the machine goes GREEN → YELLOW → RED → PED_WALK (3 s) → PED_CLEAR (1 s) → back to GREEN. Use the 100 MHz clock divided to 1 Hz for visible transitions. SW[15] is synchronous reset.",
      skills: ["Moore FSM", "State encoding", "Clock divider", "Latch-free output logic", "LED output"],
      starterCode:
`module traffic_fsm (
  input  logic        clk,       // 100 MHz Basys 3 clock
  input  logic        rst,       // SW[15] — synchronous active-high reset
  input  logic        ped_req,   // SW[0]  — pedestrian request
  output logic [2:0]  car_light, // LEDs[2:0]: {R, Y, G}
  output logic [1:0]  ped_light  // LEDs[4:3]: {WALK, DONT_WALK}
);
  // ── 1 Hz tick from 100 MHz clock ──────────────────────────
  localparam CLK_DIV = 27'd99_999_999;
  logic [26:0] div_cnt;
  logic        tick;

  always_ff @(posedge clk) begin
    if (rst) begin
      div_cnt <= '0;
      tick    <= 1'b0;
    end else if (div_cnt == CLK_DIV) begin
      div_cnt <= '0;
      tick    <= 1'b1;
    end else begin
      div_cnt <= div_cnt + 1;
      tick    <= 1'b0;
    end
  end

  // ── Per-state timer (counts 1-Hz ticks) ───────────────────
  logic [2:0] timer;       // up to 7 ticks (4 s green etc.)
  logic       ped_pending; // latched pedestrian request

  // ── State definition ───────────────────────────────────────
  typedef enum logic [2:0] {
    CAR_GREEN,   // car has green
    CAR_YELLOW,  // transitioning
    CAR_RED,     // car has red (pedestrians might walk)
    PED_WALK,    // pedestrians walking
    PED_CLEAR    // pedestrians clearing intersection
  } state_t;

  state_t state, next;

  // ── Latch pedestrian request ───────────────────────────────
  always_ff @(posedge clk)
    if (rst)                        ped_pending <= 1'b0;
    else if (ped_req)               ped_pending <= 1'b1;
    else if (state == PED_WALK)     ped_pending <= 1'b0;

  // ── State register + timer ────────────────────────────────
  always_ff @(posedge clk) begin
    if (rst) begin
      state <= CAR_GREEN;
      timer <= '0;
    end else if (tick) begin
      state <= next;
      timer <= (state == next) ? timer + 1 : '0;
    end
  end

  // ── Next-state logic ──────────────────────────────────────
  // TODO: fill in duration constants and transitions
  always_comb begin
    next = state;
    case (state)
      CAR_GREEN  : if (timer >= 3'd3) next = CAR_YELLOW;
      CAR_YELLOW : if (timer >= 3'd0) next = CAR_RED;
      CAR_RED    : if (timer >= 3'd3) next = ped_pending ? PED_WALK : CAR_GREEN;
      PED_WALK   : if (timer >= 3'd2) next = PED_CLEAR;
      PED_CLEAR  : if (timer >= 3'd0) next = CAR_GREEN;
      default    : next = CAR_GREEN;
    endcase
  end

  // ── Output logic (Moore — state only) ─────────────────────
  // TODO: assign car_light and ped_light for each state
  always_comb begin
    car_light = 3'b000;
    ped_light = 2'b00;
    case (state)
      CAR_GREEN  : begin car_light = 3'b001; ped_light = 2'b01; end // G, DONT_WALK
      CAR_YELLOW : begin car_light = 3'b010; ped_light = 2'b01; end // Y, DONT_WALK
      CAR_RED    : begin car_light = 3'b100; ped_light = 2'b01; end // R, DONT_WALK
      PED_WALK   : begin car_light = 3'b100; ped_light = 2'b10; end // R, WALK
      PED_CLEAR  : begin car_light = 3'b100; ped_light = 2'b01; end // R, DONT_WALK
      default    : begin car_light = 3'b100; ped_light = 2'b01; end
    endcase
  end

endmodule`,
      estimatedTime: "45 min",
    },
  },

  {
    id: "fsm-encoding",
    title: "FSM Encoding Strategies and Synthesis",
    duration: "100 min",
    xp: 240,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "The way state values are assigned to binary patterns — the **state encoding** — has a significant effect on the resources and performance of a synthesised FSM. Three encodings dominate FPGA practice: binary (sequential counting), Gray code (adjacent states differ by one bit), and one-hot (exactly one flip-flop is high per state). Understanding the tradeoffs lets you guide the synthesis tool or override it when the automatic choice is sub-optimal.\n\nBinary encoding uses the fewest flip-flops — log₂(N) bits for N states — but the next-state logic can be wide because multiple bits may change in a single transition. This makes it the most area-efficient for large state machines where flip-flop count dominates. On FPGA fabrics where LUTs are more plentiful than flip-flops, binary encoding is rarely the fastest option.",
      },
      {
        type: "text",
        value:
          "Gray code encoding ensures that only one bit changes between adjacent state transitions, which minimises switching activity and thus dynamic power. It is most useful for state machines that follow a regular cycle (like a counter-based FSM) where adjacent states in the sequence are also adjacent in the transition graph. When the transition graph is irregular (states jumping to non-adjacent states), Gray encoding loses its advantage.\n\nOne-hot encoding uses one flip-flop per state. For an N-state machine, that means N flip-flops — expensive for large machines. However, the next-state logic becomes very simple: transitioning to state S_NEXT requires only checking the current state bit and the relevant input, which typically maps to a single 4- or 6-input LUT on the Artix-7. This makes one-hot encoding the fastest option on LUT-based FPGAs and is Vivado's default for most FSMs.",
      },
      {
        type: "image",
        value: "fsm-encoding-comparison-table",
        alt: "Table comparing binary, Gray-code, and one-hot FSM encodings across flip-flop count, LUT complexity, speed, and power",
      },
      {
        type: "code",
        value:
`// Demonstrating all three encodings for a 4-state FSM.
// Vivado attribute overrides automatic encoding selection.

// ── Binary encoding ──────────────────────────────────────────
// Default if you declare a plain reg or logic vector
// (* fsm_encoding = "sequential" *)  // Vivado attribute
typedef enum logic [1:0] {
  BIN_IDLE  = 2'b00,
  BIN_FETCH = 2'b01,
  BIN_EXEC  = 2'b10,
  BIN_WRITE = 2'b11
} bin_state_t;

// ── Gray-code encoding ───────────────────────────────────────
// (* fsm_encoding = "gray" *)
typedef enum logic [1:0] {
  GRY_IDLE  = 2'b00,
  GRY_FETCH = 2'b01,
  GRY_EXEC  = 2'b11,   // only one bit differs from FETCH
  GRY_WRITE = 2'b10    // only one bit differs from EXEC
} gray_state_t;

// ── One-hot encoding ─────────────────────────────────────────
// (* fsm_encoding = "one_hot" *)
typedef enum logic [3:0] {
  OH_IDLE  = 4'b0001,
  OH_FETCH = 4'b0010,
  OH_EXEC  = 4'b0100,
  OH_WRITE = 4'b1000
} onehot_state_t;

// One-hot case idiom — checks one bit at a time:
// always_comb
//   case (1'b1)
//     state[0]: next = go ? OH_FETCH : OH_IDLE;
//     state[1]: next = OH_EXEC;
//     state[2]: next = wr  ? OH_WRITE : OH_IDLE;
//     state[3]: next = OH_IDLE;
//     default : next = OH_IDLE;  // essential for safety
//   endcase`,
      },
      {
        type: "note",
        value:
          "To apply a Vivado synthesis attribute, place `(* fsm_encoding = \"one_hot\" *)` on the line immediately before the state register declaration (not the typedef). After elaboration, open the Schematic view or the Synthesis Log and search for 'FSM' to confirm which encoding Vivado selected and how many states it recognised.",
      },
      {
        type: "text",
        value:
          "Safe FSM design is essential for reliable hardware. In simulation and on real silicon, a flip-flop may power up in an unknown state, or a cosmic-ray single-event upset (SEU) may flip a bit mid-operation. A safe FSM always includes a `default` branch in its next-state case statement that forces the machine back to a known idle or reset state. Without this, an illegal state code causes the FSM to hang or produce incorrect outputs indefinitely.\n\nIn Vivado, you can also enable the 'safe' FSM attribute (`fsm_safe_state = \"default_state\"`), which automatically inserts a default-to-reset arc during synthesis. However, it is best practice to write the default case yourself, so the safe behaviour is explicit in your RTL and visible during code review.",
      },
      {
        type: "code",
        value:
`// Safe one-hot FSM for a simple SPI master controller
// Demonstrates: one-hot case idiom, safe default, Vivado attribute
(* fsm_encoding = "one_hot" *)
module spi_master_fsm (
  input  logic       clk,
  input  logic       rst,
  input  logic       start,
  input  logic       spi_done,  // datapath signals transfer complete
  output logic       spi_en,    // enable SPI shift register
  output logic       cs_n,      // chip select (active-low)
  output logic       done       // transfer complete to upstream logic
);
  typedef enum logic [2:0] {
    IDLE    = 3'b001,
    ASSERT  = 3'b010,  // pull CS low, load data
    SHIFT   = 3'b100   // clock out bits, wait for done
  } state_t;

  state_t state, next;

  always_ff @(posedge clk)
    state <= rst ? IDLE : next;

  // One-hot case: check a single bit per branch
  always_comb begin
    next = IDLE;  // safe default
    case (1'b1)
      state[0]: next = start    ? ASSERT : IDLE;
      state[1]: next = SHIFT;              // always advance
      state[2]: next = spi_done ? IDLE   : SHIFT;
      default : next = IDLE;               // catch illegal states
    endcase
  end

  // Moore outputs
  assign cs_n   = (state == IDLE);
  assign spi_en = (state == SHIFT);
  assign done   = (state == IDLE) && !start; // simplified
endmodule`,
      },
      {
        type: "warning",
        value:
          "Never mix blocking (`=`) and non-blocking (`<=`) assignments in the same `always` block. Use `always_ff` with non-blocking assignments exclusively for all sequential (state register) logic, and `always_comb` with blocking assignments exclusively for all combinational (next-state and output) logic. Mixing assignment types within one block produces race conditions that differ between simulation and synthesis.",
      },
      {
        type: "text",
        value:
          "After synthesis, always review the FSM report in Vivado's elaboration output. The tool lists the number of states it recognised, the encoding it chose, and any states it found unreachable (a sign of a logic error in your state diagram). Unreachable states waste flip-flops and may indicate a bug in your transition logic — every state you defined should be reachable from the reset state under some sequence of inputs.",
      },
    ],
    practice: {
      title: "UART Receive FSM with One-Hot Encoding",
      description:
        "Implement a simplified UART RX FSM (idle → start-bit detect → 8 data bits → stop-bit → done) using explicit one-hot encoding with the Vivado `fsm_encoding` attribute. The receiver operates at 9600 baud with a 100 MHz clock (CLK_PER_BIT = 10416 cycles). SW[15] resets. SW[0] is the simulated serial RX line — you can manually drive it low to simulate a start bit. The received byte appears on LEDs[7:0] and LED[8] pulses for one cycle when a valid byte arrives. After completing the one-hot version, change the attribute to `\"sequential\"` and compare the synthesis resource report (LUTs and FFs) between the two encodings.",
      skills: [
        "One-hot FSM",
        "Vivado synthesis attributes",
        "UART framing",
        "Baud rate generation",
        "Mid-bit sampling",
      ],
      starterCode:
`(* fsm_encoding = "one_hot" *)
module uart_rx_fsm (
  input  logic       clk,      // 100 MHz
  input  logic       rst,      // SW[15] — synchronous reset
  input  logic       rx,       // SW[0] — simulated serial line (idle = 1)
  output logic [7:0] rx_data,  // LEDs[7:0] — last received byte
  output logic       rx_valid  // LED[8]    — pulses 1 cycle when byte ready
);
  // 9600 baud at 100 MHz
  localparam int CLK_PER_BIT  = 10416;
  localparam int HALF_BIT     = CLK_PER_BIT / 2;

  typedef enum logic [2:0] {
    IDLE,   // waiting for start bit (rx goes low)
    START,  // confirming start bit at mid-point
    DATA,   // sampling 8 data bits
    STOP,   // verifying stop bit
    DONE    // byte valid, strobe rx_valid
  } state_t;

  state_t       state, next;
  logic [13:0]  baud_cnt;
  logic [2:0]   bit_idx;
  logic [7:0]   shift_reg;
  logic         baud_tick;  // pulses once per bit period

  // ── Baud counter ─────────────────────────────────────────
  always_ff @(posedge clk) begin
    if (rst || state == IDLE) begin
      baud_cnt  <= '0;
      baud_tick <= 1'b0;
    end else begin
      baud_tick <= 1'b0;
      if (baud_cnt == CLK_PER_BIT - 1) begin
        baud_cnt  <= '0;
        baud_tick <= 1'b1;
      end else begin
        baud_cnt <= baud_cnt + 1;
      end
    end
  end

  // ── State register ────────────────────────────────────────
  always_ff @(posedge clk)
    state <= rst ? IDLE : next;

  // ── Next-state logic ──────────────────────────────────────
  // TODO: implement transitions
  // Hint: START transitions to DATA only after HALF_BIT delay
  //       (sample in the middle of the start bit to confirm)
  always_comb begin
    next = state;
    case (1'b1)
      state[0]: next = (!rx) ? START : IDLE;   // falling edge = start
      state[1]: /* TODO: wait HALF_BIT, then go to DATA */ ;
      state[2]: /* TODO: on baud_tick, shift rx into shift_reg;
                          after 8 bits go to STOP           */ ;
      state[3]: next = baud_tick ? DONE : STOP;
      state[4]: next = IDLE;
      default : next = IDLE;
    endcase
  end

  // ── Shift register + bit counter ──────────────────────────
  always_ff @(posedge clk) begin
    if (rst) begin
      shift_reg <= '0;
      bit_idx   <= '0;
    end else if (state == DATA && baud_tick) begin
      shift_reg <= {rx, shift_reg[7:1]}; // LSB first (UART standard)
      bit_idx   <= bit_idx + 1;
    end else if (state == IDLE) begin
      bit_idx <= '0;
    end
  end

  // ── Output logic ──────────────────────────────────────────
  always_ff @(posedge clk) begin
    rx_valid <= 1'b0;
    if (state == DONE) begin
      rx_data  <= shift_reg;
      rx_valid <= 1'b1;
    end
  end

endmodule`,
      estimatedTime: "50 min",
    },
  },

  {
    id: "datapath-control",
    title: "Datapath and Control Unit Integration",
    duration: "100 min",
    xp: 240,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "As digital systems grow in complexity, a single monolithic FSM that both sequences operations and performs computation quickly becomes unmanageable. The industry solution is to separate the design into two cooperating subsystems: a **datapath** and a **control unit**. The datapath contains all the arithmetic and storage resources — registers, adders, multiplexers, comparators, and shifters. The control unit is an FSM whose sole job is to assert the correct control signals into the datapath at the right time.\n\nThis separation brings enormous practical benefits. Each subsystem can be designed, simulated, and verified independently. The datapath can be tested with a simple test bench that applies all combinations of control signals, without needing to simulate the full FSM. The FSM can be tested with a behavioural model of the datapath, using a simple counter or flag to represent the 'done' signal. Once both pass independently, integration testing is straightforward.",
      },
      {
        type: "image",
        value: "datapath-control-architecture-diagram",
        alt: "Block diagram showing the control unit FSM on the left sending control signals (load, en, sel, op) into the datapath on the right, with status signals (zero, done, carry) flowing back from the datapath to the FSM",
      },
      {
        type: "text",
        value:
          "The interface between the control unit and the datapath consists of two signal types. **Control signals** flow from the FSM to the datapath and command operations: load a register, select a MUX input, assert an enable, choose an ALU operation. **Status signals** flow from the datapath back to the FSM and report on computation results: is the accumulator zero? Has the shift-and-add loop completed all 8 iterations? Did a carry occur? The FSM uses status signals to decide its next state — for example, staying in a COMPUTE state until the datapath's `done` flag goes high.\n\nA key design rule is that status signals should be registered in the datapath before being consumed by the FSM. If a status signal is purely combinational (e.g., a zero-detect from the output of an adder), it will toggle whenever the adder's inputs change. Feeding this combinational signal directly into the FSM's next-state logic creates a potential combinational loop or glitch-sensitive path. Registering status signals eliminates this risk.",
      },
      {
        type: "code",
        value:
`// Datapath for an 8-bit accumulator with parallel load and add
module acc_datapath (
  input  logic        clk,
  input  logic        load,      // control: load data_in into acc
  input  logic        add_en,    // control: add data_in to acc
  input  logic        clr,       // control: clear accumulator
  input  logic [7:0]  data_in,   // operand from control-driven MUX
  output logic [7:0]  acc,       // current accumulator value
  output logic        zero,      // status: acc == 0 (registered)
  output logic        overflow   // status: last add caused carry (registered)
);
  logic [8:0] add_result;

  always_ff @(posedge clk) begin
    overflow <= 1'b0;
    if (clr) begin
      acc <= '0;
    end else if (load) begin
      acc <= data_in;
    end else if (add_en) begin
      add_result = {1'b0, acc} + {1'b0, data_in};
      acc        <= add_result[7:0];
      overflow   <= add_result[8];  // registered status signal
    end
    zero <= (acc == 8'h00);          // register the zero flag too
  end
endmodule`,
      },
      {
        type: "code",
        value:
`// Control FSM for a simple 3-instruction sequencer:
//   Step 0: load operand A into accumulator
//   Step 1: add operand B to accumulator
//   Step 2: assert done, hold result
module seq_control_fsm (
  input  logic clk,
  input  logic rst,
  input  logic start,
  input  logic zero,      // status from datapath
  input  logic overflow,  // status from datapath
  output logic load,      // control to datapath
  output logic add_en,    // control to datapath
  output logic clr,       // control to datapath
  output logic done
);
  typedef enum logic [2:0] {
    IDLE, LOAD_A, ADD_B, COMPLETE, ERROR_OVF
  } state_t;

  state_t state, next;

  always_ff @(posedge clk)
    state <= rst ? IDLE : next;

  always_comb begin
    next = IDLE;
    unique case (state)
      IDLE     : next = start    ? LOAD_A    : IDLE;
      LOAD_A   : next = ADD_B;
      ADD_B    : next = overflow ? ERROR_OVF : COMPLETE;
      COMPLETE : next = IDLE;
      ERROR_OVF: next = rst      ? IDLE      : ERROR_OVF;
      default  : next = IDLE;
    endcase
  end

  // Moore output logic
  assign load   = (state == LOAD_A);
  assign add_en = (state == ADD_B);
  assign clr    = (state == IDLE) && start;
  assign done   = (state == COMPLETE);
endmodule`,
      },
      {
        type: "note",
        value:
          "A useful pattern for readable control FSMs is to define control outputs as a packed struct or a named parameter bundle. Instead of asserting 15 individual signal names, the FSM assigns a struct that encodes all control values for a given state. This dramatically reduces the chance of accidentally leaving a signal unassigned (which would infer a latch).",
      },
      {
        type: "text",
        value:
          "The shift-and-add multiplication algorithm is a classic example of datapath-control decomposition. The datapath contains a product register, a copy of the multiplier in a shift register, and an adder. In each iteration, if the least-significant bit of the multiplier shift register is 1, the multiplicand is added to the upper half of the product register. Then both the multiplier shift register and the product register shift right by one bit. After 8 iterations for an 8×8 multiplier, the 16-bit product is complete. The control FSM simply counts 8 iterations using a 3-bit counter status signal from the datapath and asserts the appropriate control signals each cycle.",
      },
      {
        type: "text",
        value:
          "When partitioning a design into datapath and control, a useful rule of thumb is: anything that holds or transforms data belongs in the datapath; anything that decides *when* and *whether* to perform an operation belongs in the control unit. Edge cases arise with conditional operations — for example, 'add only if the multiplier bit is 1'. The condition check (testing a single bit) can live in either place, but conventionally the datapath computes a status signal (e.g., `mult_lsb`) and the control FSM uses it to decide whether to assert `add_en`. This keeps all data manipulation inside the datapath, where it belongs.",
      },
    ],
    practice: {
      title: "8×8 Hardware Multiplier with Datapath/Control Split",
      description:
        "Build a shift-and-add 8-bit multiplier using explicit datapath/control separation. SW[15:8] is the multiplicand A, SW[7:0] is the multiplier B. Press BTNC to start. The 16-bit product is shown across all 16 LEDs. LED[15] lights when multiplication is complete. Implement `shift_add_dp` (the datapath) and `mult_fsm` (the control FSM) as separate modules, then connect them in `multiplier_top`. The datapath should expose a `mult_lsb` status signal (current LSB of the multiplier shift register) and an `iter_done` status signal (asserted after 8 iterations). The FSM controls `load`, `shift`, `add`, and `done` signals.",
      skills: [
        "Datapath/control separation",
        "Shift-and-add algorithm",
        "FSM control signals",
        "Status signals",
        "Multi-cycle operations",
      ],
      starterCode:
`// ── Top-level ──────────────────────────────────────────────
module multiplier_top (
  input  logic        clk,
  input  logic        rst,          // SW[15] — synchronous reset
  input  logic        start,        // BTNC   — begin multiplication
  input  logic [7:0]  multiplicand, // SW[15:8]
  input  logic [7:0]  multiplier,   // SW[7:0]
  output logic [15:0] product,      // LEDs[15:0]
  output logic        done          // LED[15] when complete
);
  // Control signals (FSM → datapath)
  logic load, shift, add_en;

  // Status signals (datapath → FSM)
  logic mult_lsb;   // current LSB of multiplier shift register
  logic iter_done;  // asserted when 8 iterations complete

  shift_add_dp u_dp (
    .clk          (clk),
    .load         (load),
    .shift        (shift),
    .add_en       (add_en),
    .multiplicand (multiplicand),
    .multiplier   (multiplier),
    .product      (product),
    .mult_lsb     (mult_lsb),
    .iter_done    (iter_done)
  );

  mult_fsm u_ctrl (
    .clk       (clk),
    .rst       (rst),
    .start     (start),
    .mult_lsb  (mult_lsb),
    .iter_done (iter_done),
    .load      (load),
    .shift     (shift),
    .add_en    (add_en),
    .done      (done)
  );
endmodule

// ── Datapath ───────────────────────────────────────────────
module shift_add_dp (
  input  logic        clk,
  input  logic        load,         // load A and B into registers
  input  logic        shift,        // right-shift product and B_reg
  input  logic        add_en,       // add A to upper half of product
  input  logic [7:0]  multiplicand, // A
  input  logic [7:0]  multiplier,   // B
  output logic [15:0] product,      // accumulated result
  output logic        mult_lsb,     // current LSB of B shift reg
  output logic        iter_done     // high after 8 shifts
);
  logic [7:0]  b_reg;
  logic [15:0] prod_reg;
  logic [3:0]  iter_cnt;  // counts 0–8

  assign product  = prod_reg;
  assign mult_lsb = b_reg[0];
  assign iter_done = (iter_cnt == 4'd8);

  always_ff @(posedge clk) begin
    if (load) begin
      b_reg    <= multiplier;
      prod_reg <= '0;
      iter_cnt <= '0;
    end else begin
      if (add_en)
        prod_reg[15:8] <= prod_reg[15:8] + multiplicand;
      if (shift) begin
        prod_reg <= {1'b0, prod_reg[15:1]};  // arithmetic right shift
        b_reg    <= {1'b0, b_reg[7:1]};
        iter_cnt <= iter_cnt + 1;
      end
    end
  end
endmodule

// ── Control FSM ────────────────────────────────────────────
module mult_fsm (
  input  logic clk,
  input  logic rst,
  input  logic start,
  input  logic mult_lsb,   // from datapath
  input  logic iter_done,  // from datapath
  output logic load,
  output logic shift,
  output logic add_en,
  output logic done
);
  typedef enum logic [1:0] {
    IDLE, LOADING, COMPUTE, FINISHED
  } state_t;

  state_t state, next;

  always_ff @(posedge clk)
    state <= rst ? IDLE : next;

  // TODO: implement next-state logic
  // IDLE    → LOADING on start
  // LOADING → COMPUTE (assert load this cycle)
  // COMPUTE → COMPUTE until iter_done, then → FINISHED
  //           assert add_en if mult_lsb==1, then always shift
  // FINISHED→ IDLE
  always_comb begin
    next = state;
    case (state)
      IDLE    : next = start     ? LOADING  : IDLE;
      LOADING : next = COMPUTE;
      COMPUTE : next = iter_done ? FINISHED : COMPUTE;
      FINISHED: next = IDLE;
      default : next = IDLE;
    endcase
  end

  // TODO: implement output logic
  assign load   = (state == LOADING);
  assign add_en = (state == COMPUTE) && mult_lsb && !iter_done;
  assign shift  = (state == COMPUTE) && !iter_done;
  assign done   = (state == FINISHED);

endmodule`,
      estimatedTime: "55 min",
    },
  },
];

// ─────────────────────────────────────────────────────────────
// COURSE 5: Memory & Storage Design
// ─────────────────────────────────────────────────────────────

export const course5Modules: ModuleData[] = [
  {
    id: "sram-bram",
    title: "SRAM, ROM, and Block RAM (BRAM)",
    duration: "100 min",
    xp: 230,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "Memory is a fundamental building block of every non-trivial digital system. On FPGAs, memory comes in two distinct flavours with very different characteristics: **distributed RAM** (constructed from look-up table flip-flops scattered throughout the fabric) and **Block RAM** (dedicated hard-macro SRAM tiles placed at fixed locations on the die). Understanding which to use — and how to write RTL that maps cleanly to each — is one of the most practically important skills in FPGA design.\n\nThe Artix-7 XC7A35T at the heart of the Basys 3 provides 50 Block RAM tiles, each 36 Kb in true dual-port configuration. That gives the entire device 1,800 Kb (225 KB) of dedicated on-chip SRAM. Each BRAM tile can alternatively be configured as two independent 18 Kb simple dual-port or single-port RAMs, so the effective count is up to 100 × 18 Kb blocks. Distributed RAM, derived from the device's 20,800 LUT6 primitives, can provide an additional 400+ Kb if you sacrifice logic capacity for memory.",
      },
      {
        type: "text",
        value:
          "Vivado infers BRAM automatically from synthesisable RAM templates. The key ingredients for correct inference are: a synchronous write (data registered on clock edge), a synchronous read (read data registered on the same or following clock edge), and an array size that exceeds the threshold below which Vivado prefers distributed RAM (typically 512 bits). You do not need to instantiate a BRAM primitive directly — the inferred version is equivalent and more portable.\n\nThe read mode of a BRAM — read-first, write-first, or no-change — determines what happens when you read and write the same address in the same clock cycle. Read-first (the most common) returns the old data before the write. Write-first returns the newly written data. No-change holds the previous read output unchanged during a write. Choosing the wrong read mode can cause subtle bugs in FIFO or memory-mapped register designs.",
      },
      {
        type: "image",
        value: "bram-port-modes-diagram",
        alt: "Diagram comparing read-first, write-first, and no-change BRAM read modes with waveform examples showing din, addr, we, and dout across two clock cycles",
      },
      {
        type: "code",
        value:
`// Synchronous single-port RAM — inferred as BRAM by Vivado
// Read-first mode: dout shows old data when reading a written address
module sp_ram #(
  parameter int DEPTH = 1024,   // number of words
  parameter int WIDTH = 8       // bits per word
)(
  input  logic                      clk,
  input  logic                      we,    // write enable
  input  logic [$clog2(DEPTH)-1:0]  addr,
  input  logic [WIDTH-1:0]          din,
  output logic [WIDTH-1:0]          dout
);
  // Declare the memory array
  logic [WIDTH-1:0] mem [0:DEPTH-1];

  always_ff @(posedge clk) begin
    if (we)
      mem[addr] <= din;   // synchronous write
    dout <= mem[addr];    // synchronous read (read-first — reads old value)
  end
endmodule`,
      },
      {
        type: "code",
        value:
`// True dual-port RAM — both ports can read and write simultaneously
// Useful for producer/consumer designs (e.g., DMA + CPU)
module tdp_ram #(
  parameter int DEPTH = 512,
  parameter int WIDTH = 16
)(
  input  logic                      clk_a, we_a,
  input  logic [$clog2(DEPTH)-1:0]  addr_a,
  input  logic [WIDTH-1:0]          din_a,
  output logic [WIDTH-1:0]          dout_a,

  input  logic                      clk_b, we_b,
  input  logic [$clog2(DEPTH)-1:0]  addr_b,
  input  logic [WIDTH-1:0]          din_b,
  output logic [WIDTH-1:0]          dout_b
);
  logic [WIDTH-1:0] mem [0:DEPTH-1];

  // Port A
  always_ff @(posedge clk_a) begin
    if (we_a) mem[addr_a] <= din_a;
    dout_a <= mem[addr_a];
  end

  // Port B
  always_ff @(posedge clk_b) begin
    if (we_b) mem[addr_b] <= din_b;
    dout_b <= mem[addr_b];
  end
endmodule`,
      },
      {
        type: "text",
        value:
          "ROM (read-only memory) is a special case of BRAM where all data is written at configuration time and never changed during operation. In Verilog, initialise a ROM by using `$readmemh` (hexadecimal) or `$readmemb` (binary) to load a text file into the array inside an `initial` block. Vivado reads this initialisation data during bitstream generation and burns it into the BRAM's INIT parameters, so the correct data is present from the very first clock cycle after power-on — no software loading step required.\n\nA practical ROM application on the Basys 3 is a sine-wave lookup table for audio tone generation or LED brightness modulation. An 8-bit, 256-entry sine ROM uses exactly 2 Kb, well within a single 18 Kb BRAM tile. Address the ROM with a phase accumulator that increments every cycle, and the output is a staircase approximation of a sine wave at whatever frequency the accumulator increment implies.",
      },
      {
        type: "code",
        value:
`// Sine-wave ROM using $readmemh initialisation
// Expects a file "sine_256x8.mem" with 256 lines of 2-digit hex values.
// Generate with Python: [int(127.5 + 127.5*math.sin(2*math.pi*i/256))
//                        for i in range(256)]
module sine_rom (
  input  logic       clk,
  input  logic [7:0] addr,   // phase input (0–255 = 0–360°)
  output logic [7:0] dout    // amplitude (0–255, centre = 128)
);
  logic [7:0] rom [0:255];
  initial $readmemh("sine_256x8.mem", rom);
  always_ff @(posedge clk)
    dout <= rom[addr];
endmodule

// Phase accumulator — drives the sine ROM address
// freq_inc controls frequency: freq = (freq_inc * clk_freq) / 2^32
module phase_acc (
  input  logic        clk,
  input  logic        rst,
  input  logic [31:0] freq_inc,  // frequency increment word
  output logic [7:0]  phase      // top 8 bits = ROM address
);
  logic [31:0] acc;
  always_ff @(posedge clk)
    acc <= rst ? '0 : acc + freq_inc;
  assign phase = acc[31:24];
endmodule`,
      },
      {
        type: "note",
        value:
          "Vivado's Block Memory Generator IP (available in the IP Catalog) provides a GUI-configured BRAM wrapper with options for width, depth, port mode, output registers, and ECC. For production designs or memories larger than a few KB, prefer the IP over inferred BRAM — the IP gives you precise control over latency and exposes the full port interface including optional output pipeline registers that can increase Fmax.",
      },
      {
        type: "note",
        value:
          "Use `$clog2(DEPTH)` to compute the address width from the depth parameter — this is a built-in SystemVerilog function that returns the ceiling log₂, which is exactly the number of bits needed. For DEPTH=1024 it returns 10; for DEPTH=256 it returns 8. Always use this instead of a hardcoded width so your module scales correctly when the parameter changes.",
      },
    ],
    practice: {
      title: "Sine-Wave ROM with 7-Segment Display",
      description:
        "Implement an 8-entry sine approximation ROM in a BRAM-inferred style. SW[2:0] selects one of 8 ROM addresses (0–7). The 8-bit value at that address is shown on the two rightmost digits of the Basys 3's 4-digit 7-segment display as a hex number (e.g., address 4 holds 0xFF, display shows 'FF'). Use the Basys 3 7-segment multiplexing scheme: all four anode signals (active-low) are driven in rotation at ~1 kHz, with the cathode segments updated accordingly. SW[15] resets all logic. After verifying functionality, open Vivado's Utilisation Report and confirm the memory was inferred as distributed RAM (too small for BRAM). Change DEPTH to 256 and observe it switch to BRAM inference.",
      skills: ["BRAM / LUT ROM", "$readmemh", "7-segment multiplexing", "Address decoding", "Utilisation report"],
      starterCode:
`module sine_display (
  input  logic        clk,   // 100 MHz
  input  logic        rst,   // SW[15]
  input  logic [2:0]  sw,    // SW[2:0] — ROM address (0–7)
  output logic [6:0]  seg,   // 7-segment cathodes (active-low, {g,f,e,d,c,b,a})
  output logic [3:0]  an     // digit anodes (active-low)
);
  // ── 8-entry sine ROM (hand-crafted values) ───────────────
  logic [7:0] rom [0:7];
  initial begin
    rom[0] = 8'h80;  // 0°
    rom[1] = 8'hB4;  // 45°
    rom[2] = 8'hDA;  // 90°  (peak not quite 0xFF — 8-entry approximation)
    rom[3] = 8'hF5;  // 135°
    rom[4] = 8'hFF;  // 180° (max)
    rom[5] = 8'hF5;  // 225°
    rom[6] = 8'hDA;  // 270°
    rom[7] = 8'hB4;  // 315°
  end

  logic [7:0] val;
  always_ff @(posedge clk)
    val <= rom[sw];  // registered read (BRAM style)

  // ── 7-segment multiplexer ─────────────────────────────────
  // Divide 100 MHz → ~1 kHz refresh (100_000 cycles per digit)
  logic [16:0] mux_cnt;
  logic [1:0]  digit_sel;  // 0=units, 1=tens (display upper and lower nibble)

  always_ff @(posedge clk) begin
    if (rst) begin
      mux_cnt   <= '0;
      digit_sel <= '0;
    end else if (mux_cnt == 17'd99_999) begin
      mux_cnt   <= '0;
      digit_sel <= digit_sel + 1;
    end else begin
      mux_cnt <= mux_cnt + 1;
    end
  end

  // Active-low anode: only the selected digit's anode goes low
  always_comb begin
    an = 4'b1111;
    an[digit_sel] = 1'b0;
  end

  // Select nibble to display
  logic [3:0] nibble;
  always_comb begin
    case (digit_sel)
      2'd0: nibble = val[3:0];  // lower nibble on rightmost digit
      2'd1: nibble = val[7:4];  // upper nibble on second digit
      default: nibble = 4'h0;
    endcase
  end

  // Hex → 7-segment decoder
  // Segment order: {g, f, e, d, c, b, a} — active low
  function automatic logic [6:0] hex_to_seg(input logic [3:0] h);
    case (h)
      4'h0: hex_to_seg = 7'b1000000;
      4'h1: hex_to_seg = 7'b1111001;
      4'h2: hex_to_seg = 7'b0100100;
      4'h3: hex_to_seg = 7'b0110000;
      4'h4: hex_to_seg = 7'b0011001;
      4'h5: hex_to_seg = 7'b0010010;
      4'h6: hex_to_seg = 7'b0000010;
      4'h7: hex_to_seg = 7'b1111000;
      4'h8: hex_to_seg = 7'b0000000;
      4'h9: hex_to_seg = 7'b0010000;
      4'hA: hex_to_seg = 7'b0001000;
      4'hB: hex_to_seg = 7'b0000011;
      4'hC: hex_to_seg = 7'b1000110;
      4'hD: hex_to_seg = 7'b0100001;
      4'hE: hex_to_seg = 7'b0000110;
      4'hF: hex_to_seg = 7'b0001110;
      default: hex_to_seg = 7'b1111111;
    endcase
  endfunction

  assign seg = hex_to_seg(nibble);

endmodule`,
      estimatedTime: "45 min",
    },
  },

  {
    id: "fifos",
    title: "FIFOs: Synchronous and Asynchronous",
    duration: "100 min",
    xp: 230,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "A First-In First-Out (FIFO) buffer is the workhorse of inter-module data transfer in digital systems. Its core function is simple: data written into one end emerges from the other end in the same order, after some variable delay. But the real power of a FIFO comes from its ability to **decouple** the rates and timing of a producer and a consumer. A UART transmitter that sends one byte every 104 µs can be fed by a CPU that writes bytes in unpredictable bursts — a transmit FIFO absorbs the bursts and feeds the UART at its steady rate. Without the FIFO, either the CPU must poll the UART status bit or data is lost.\n\nFIFOs appear throughout FPGA designs: between a DDR memory controller and a processing pipeline, between a high-speed ADC and a decimation filter, between a PCIe interface and DMA logic, and — as you will see in the next module — as the synchronisation primitive for crossing clock domains safely.",
      },
      {
        type: "text",
        value:
          "A **synchronous FIFO** has a single clock domain — both the write port and the read port operate on the same clock. The implementation is based on a circular buffer: a block of RAM (BRAM or distributed) addressed by two pointers, `wr_ptr` and `rd_ptr`, that wrap around when they reach the end of the buffer. The FIFO is **empty** when both pointers are equal. The FIFO is **full** when the pointers are equal in their lower bits but differ in an extra MSB (the 'wrap bit') that increments each time the pointer wraps around.\n\nThis extra-bit trick is elegant: it stores the history of how many times each pointer has wrapped, so the full and empty conditions remain unambiguous without requiring a separate entry counter. A counter-based implementation is also valid but adds an extra adder on the critical path.",
      },
      {
        type: "image",
        value: "fifo-circular-buffer-pointer-diagram",
        alt: "Diagram of a 16-entry FIFO circular buffer showing write pointer at index 11 and read pointer at index 5, with filled entries highlighted and the wrap bit illustrated",
      },
      {
        type: "code",
        value:
`// Synchronous FIFO with extra-bit full/empty detection
// DEPTH must be a power of 2 for the modular pointer arithmetic to work
module sync_fifo #(
  parameter int DEPTH = 16,   // must be power of 2
  parameter int WIDTH = 8
)(
  input  logic             clk,
  input  logic             rst,
  // Write port
  input  logic             wr_en,
  input  logic [WIDTH-1:0] din,
  output logic             full,
  // Read port
  input  logic             rd_en,
  output logic [WIDTH-1:0] dout,
  output logic             empty,
  // Status
  output logic [$clog2(DEPTH):0] fill_level  // number of valid entries
);
  localparam PTR_W = $clog2(DEPTH) + 1;  // one extra wrap bit

  logic [WIDTH-1:0]  mem [0:DEPTH-1];
  logic [PTR_W-1:0]  wr_ptr, rd_ptr;

  // Full/empty via extra MSB
  assign empty      = (wr_ptr == rd_ptr);
  assign full       = (wr_ptr[PTR_W-1] != rd_ptr[PTR_W-1]) &&
                      (wr_ptr[PTR_W-2:0] == rd_ptr[PTR_W-2:0]);
  assign fill_level = wr_ptr - rd_ptr;  // works due to modular arithmetic

  always_ff @(posedge clk) begin
    if (rst) begin
      wr_ptr <= '0;
      rd_ptr <= '0;
    end else begin
      if (wr_en && !full) begin
        mem[wr_ptr[$clog2(DEPTH)-1:0]] <= din;
        wr_ptr <= wr_ptr + 1;
      end
      if (rd_en && !empty)
        rd_ptr <= rd_ptr + 1;
    end
  end

  // Read data from the current read pointer (combinational read)
  assign dout = mem[rd_ptr[$clog2(DEPTH)-1:0]];

endmodule`,
      },
      {
        type: "text",
        value:
          "An **asynchronous FIFO** (async FIFO) allows the write and read ports to operate in completely independent clock domains, making it the canonical solution for safe clock-domain crossing of multi-bit data streams. The fundamental challenge is comparing the write and read pointers to determine full/empty status — but the pointers live in different clock domains, so a direct comparison would be subject to metastability.\n\nThe standard solution is to convert each pointer to **Gray code** before passing it to the opposite clock domain through a two-flip-flop synchroniser. Gray code ensures that only one bit changes per pointer increment, which means a synchroniser sampling in the middle of a transition will capture either the old or the new value — never a corrupt multi-bit combination. The synchronised Gray-code pointer is then converted back to binary for address computation.",
      },
      {
        type: "code",
        value:
`// Gray-code converter — binary to Gray and Gray to binary
// Used in async FIFO pointer synchronisation
module bin2gray #(parameter W = 4)(
  input  logic [W-1:0] bin,
  output logic [W-1:0] gray
);
  assign gray = bin ^ (bin >> 1);
endmodule

module gray2bin #(parameter W = 4)(
  input  logic [W-1:0] gray,
  output logic [W-1:0] bin
);
  // Iterative XOR chain
  genvar i;
  generate
    assign bin[W-1] = gray[W-1];
    for (i = W-2; i >= 0; i--) begin : g2b
      assign bin[i] = bin[i+1] ^ gray[i];
    end
  endgenerate
endmodule

// Two-FF synchroniser — use for each pointer
(* ASYNC_REG = "TRUE" *)
module sync_2ff #(parameter W = 4)(
  input  logic         clk_dst,
  input  logic [W-1:0] d,
  output logic [W-1:0] q
);
  logic [W-1:0] meta;
  always_ff @(posedge clk_dst) begin
    meta <= d;
    q    <= meta;
  end
endmodule`,
      },
      {
        type: "warning",
        value:
          "Never compare binary pointers directly across clock domains in an async FIFO. Even if you use a synchroniser, multiple bits of a binary counter can change simultaneously (e.g., 0111 → 1000 changes all four bits), and the synchroniser may capture a partially-updated value, producing a completely wrong pointer comparison. Gray code is mandatory — it is not an optimisation, it is a correctness requirement.",
      },
      {
        type: "note",
        value:
          "For production designs, Xilinx's FIFO Generator IP (available in the Vivado IP Catalog) handles all the Gray-code pointer conversion, synchroniser insertion, and BRAM/DRAM mapping automatically. It also provides a `prog_full` threshold output and optional ECC. Use the IP for any FIFO that will be in a production bitstream; build FIFOs from scratch only for learning or when the IP's latency characteristics are unsuitable.",
      },
    ],
    practice: {
      title: "Synchronous FIFO with Push/Pop via Buttons",
      description:
        "Build a 16-entry, 8-bit synchronous FIFO on the Basys 3. BTNR pushes the value on SW[7:0] into the FIFO (one entry per button press). BTNL pops the front entry and discards it. The value currently at the front of the FIFO (the next value that would be popped) is displayed on LEDs[7:0]. LED[14] shows the FULL flag and LED[15] shows the EMPTY flag. Both buttons must be debounced to avoid multiple pushes or pops per press — use a 20 ms debounce interval (~2,000,000 cycles at 100 MHz). SW[15] is synchronous reset. As an extension, display the current fill level (0–16) on the 7-segment display.",
      skills: ["Synchronous FIFO", "Extra-bit full/empty", "Button debounce", "LED status display", "Fill level"],
      starterCode:
`module fifo_demo (
  input  logic        clk,       // 100 MHz
  input  logic        rst,       // SW[15] — synchronous reset
  input  logic        push_btn,  // BTNR — raw (needs debounce)
  input  logic        pop_btn,   // BTNL — raw (needs debounce)
  input  logic [7:0]  din,       // SW[7:0]
  output logic [7:0]  dout,      // LEDs[7:0] — FIFO front value
  output logic        full,      // LED[14]
  output logic        empty,     // LED[15]
  output logic [6:0]  seg,       // 7-segment cathodes
  output logic [3:0]  an         // digit anodes
);
  // ── Button debouncers ──────────────────────────────────────
  logic push_clean, pop_clean;

  debounce #(.SETTLE(2_000_000)) u_db_push (
    .clk(clk), .rst(rst), .btn_raw(push_btn), .btn_out(push_clean)
  );
  debounce #(.SETTLE(2_000_000)) u_db_pop (
    .clk(clk), .rst(rst), .btn_raw(pop_btn),  .btn_out(pop_clean)
  );

  // ── Edge detectors — convert level to single-cycle pulse ──
  logic push_d, pop_d;
  logic push_pulse, pop_pulse;
  always_ff @(posedge clk) begin
    push_d <= push_clean;
    pop_d  <= pop_clean;
  end
  assign push_pulse = push_clean & ~push_d;
  assign pop_pulse  = pop_clean  & ~pop_d;

  // ── FIFO instantiation ────────────────────────────────────
  logic [4:0] fill_level;

  sync_fifo #(.DEPTH(16), .WIDTH(8)) u_fifo (
    .clk        (clk),
    .rst        (rst),
    .wr_en      (push_pulse),
    .din        (din),
    .full       (full),
    .rd_en      (pop_pulse),
    .dout       (dout),
    .empty      (empty),
    .fill_level (fill_level)
  );

  // ── 7-segment: display fill level (0–16 decimal) ──────────
  // TODO: convert fill_level to two BCD digits and drive seg/an
  // For simplicity, display fill_level as hex on the rightmost digit
  logic [6:0] seg_r;
  always_comb begin
    case (fill_level[3:0])
      4'd0:  seg_r = 7'b1000000;
      4'd1:  seg_r = 7'b1111001;
      4'd2:  seg_r = 7'b0100100;
      4'd3:  seg_r = 7'b0110000;
      4'd4:  seg_r = 7'b0011001;
      4'd5:  seg_r = 7'b0010010;
      4'd6:  seg_r = 7'b0000010;
      4'd7:  seg_r = 7'b1111000;
      4'd8:  seg_r = 7'b0000000;
      4'd9:  seg_r = 7'b0010000;
      4'd10: seg_r = 7'b0001000;
      4'd11: seg_r = 7'b0000011;
      4'd12: seg_r = 7'b1000110;
      4'd13: seg_r = 7'b0100001;
      4'd14: seg_r = 7'b0000110;
      4'd15: seg_r = 7'b0001110;
      default: seg_r = 7'b1111111;
    endcase
  end
  assign seg = seg_r;
  assign an  = 4'b1110;  // rightmost digit only

endmodule

// ── Debounce module ────────────────────────────────────────
// SETTLE: number of stable cycles before output changes (~20ms)
module debounce #(parameter int SETTLE = 2_000_000)(
  input  logic clk,
  input  logic rst,
  input  logic btn_raw,
  output logic btn_out
);
  logic [$clog2(SETTLE)-1:0] cnt;
  logic btn_sync0, btn_sync1;

  // Two-FF synchroniser for the asynchronous button input
  always_ff @(posedge clk) begin
    btn_sync0 <= btn_raw;
    btn_sync1 <= btn_sync0;
  end

  always_ff @(posedge clk) begin
    if (rst) begin
      cnt     <= '0;
      btn_out <= 1'b0;
    end else if (btn_sync1 != btn_out) begin
      if (cnt == SETTLE - 1) begin
        btn_out <= btn_sync1;
        cnt     <= '0;
      end else begin
        cnt <= cnt + 1;
      end
    end else begin
      cnt <= '0;
    end
  end
endmodule`,
      estimatedTime: "50 min",
    },
  },

  {
    id: "cam",
    title: "Content-Addressable Memory (CAM)",
    duration: "100 min",
    xp: 240,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "Normal RAM is addressed by location: you provide an address, and the memory returns the data stored there. A **Content-Addressable Memory (CAM)** inverts this relationship: you provide a data value (the search key), and the CAM returns the address(es) where that value is stored. All entries are compared in parallel in a single clock cycle, regardless of how many entries the CAM contains. This makes CAMs the fastest possible lookup structure for applications where the lookup key is the data itself.\n\nCAMs are indispensable in networking hardware. An Ethernet switch uses a CAM to look up the output port associated with a destination MAC address — the 48-bit MAC address is the search key, and the output port number is the stored value. A network router uses a **Ternary CAM (TCAM)** to perform longest-prefix matching on IP addresses, where a prefix like 192.168.0.0/16 matches any address in that subnet. The 'ternary' refers to a third possible bit state — don't-care (X) — in addition to 0 and 1.",
      },
      {
        type: "image",
        value: "cam-parallel-compare-architecture",
        alt: "Architecture diagram of a 4-entry 8-bit CAM showing four comparators operating in parallel on a shared search bus, with their match signals feeding into a priority encoder",
      },
      {
        type: "text",
        value:
          "Implementing a CAM on an FPGA requires one comparator per entry. For an N-entry, W-bit CAM, this means N × W single-bit XNOR gates, followed by N W-input AND reductions — one per entry. The result is a W-bit match vector, where match[i] is 1 if entry i equals the search key. This match vector is typically fed into a priority encoder to obtain the address of the first (or highest-priority) matching entry.\n\nThe LUT structure of an FPGA is well-suited to this parallel comparison. A 4-input LUT can compare 4 bits simultaneously. An 8-bit comparator requires two LUTs, and the AND reduction of both outputs requires another. So a single 8-bit CAM entry uses approximately 3 LUTs. An 8-entry, 8-bit CAM uses around 24 LUTs — a modest but non-trivial resource for the Artix-7's 20,800 LUT budget.",
      },
      {
        type: "code",
        value:
`// Binary CAM — N entries, W-bit key, parallel compare
// Returns a one-hot match vector; multiple matches are possible
module cam_binary #(
  parameter int ENTRIES = 8,
  parameter int WIDTH   = 8
)(
  input  logic                          clk,
  // Write port (register file style)
  input  logic                          we,
  input  logic [$clog2(ENTRIES)-1:0]    wr_addr,
  input  logic [WIDTH-1:0]              wr_data,
  // Search port (fully parallel)
  input  logic [WIDTH-1:0]              search,
  output logic [ENTRIES-1:0]            match,    // one-hot or multi-hot
  output logic                          any_match
);
  logic [WIDTH-1:0] mem [0:ENTRIES-1];

  // Synchronous write
  always_ff @(posedge clk)
    if (we) mem[wr_addr] <= wr_data;

  // Parallel combinational compare — all entries simultaneously
  always_comb begin
    for (int i = 0; i < ENTRIES; i++)
      match[i] = (mem[i] == search) ? 1'b1 : 1'b0;
  end

  assign any_match = |match;
endmodule`,
      },
      {
        type: "code",
        value:
`// Ternary CAM (TCAM) — supports don't-care bits via a mask
// Entry i matches if: (search & ~mask[i]) == (data[i] & ~mask[i])
// Mask bit = 1 means don't care for that bit position
module cam_ternary #(
  parameter int ENTRIES = 4,
  parameter int WIDTH   = 8
)(
  input  logic                        clk,
  input  logic                        we,
  input  logic [$clog2(ENTRIES)-1:0]  wr_addr,
  input  logic [WIDTH-1:0]            wr_data,
  input  logic [WIDTH-1:0]            wr_mask,  // 1 = don't care
  input  logic [WIDTH-1:0]            search,
  output logic [ENTRIES-1:0]          match
);
  logic [WIDTH-1:0] data_mem [0:ENTRIES-1];
  logic [WIDTH-1:0] mask_mem [0:ENTRIES-1];

  always_ff @(posedge clk)
    if (we) begin
      data_mem[wr_addr] <= wr_data;
      mask_mem[wr_addr] <= wr_mask;
    end

  // Ternary compare: masked bits always match
  always_comb begin
    for (int i = 0; i < ENTRIES; i++) begin
      // XOR data with search, then mask out don't-care positions
      logic [WIDTH-1:0] diff;
      diff    = (data_mem[i] ^ search) & ~mask_mem[i];
      match[i] = (diff == '0);
    end
  end
endmodule`,
      },
      {
        type: "text",
        value:
          "When multiple CAM entries match the search key, you need a **priority encoder** to select one. A standard priority encoder takes an N-bit match vector and returns the index of the highest-priority (usually lowest-index) set bit. In FPGA Verilog, a priority encoder is naturally implemented with a `casez` statement or a for-loop with an early break, both of which synthesise to a chain of MUXes.\n\nFor TCAM applications like IP routing, 'priority' corresponds to prefix length — longer prefixes (more specific routes) should take precedence over shorter ones (more general default routes). The entries are stored in the CAM sorted by prefix length, so the lowest-index match is always the most specific. The priority encoder simply returns the index of the first match.",
      },
      {
        type: "note",
        value:
          "Large CAMs (64+ entries) consume significant LUT area and have a long combinational delay through the comparator chain and priority encoder. For very large lookup tables, consider hashing the key into a smaller RAM, with a secondary CAM or linked-list structure to handle hash collisions. This is the approach used in high-performance network ASICs and can be adapted for FPGA designs where area or timing constraints prevent a pure CAM.",
      },
    ],
    practice: {
      title: "4-Entry CAM Lookup Table with Priority Encoder",
      description:
        "Build a 4-entry, 8-bit binary CAM on the Basys 3. The CAM has two modes, selected by SW[14]: SEARCH mode (SW[14]=0) and WRITE mode (SW[14]=1). In SEARCH mode, SW[7:0] is the search key. LEDs[3:0] show the one-hot match vector, LED[4] lights when any entry matches, and the 7-segment display shows the index of the highest-priority match (or 'F' if no match). In WRITE mode, SW[9:8] selects which entry to write (0–3), SW[7:0] is the data to write, and BTNC triggers the write. SW[15] resets all entries to 0xFF (a non-conflicting default). Extend the design to support 8 entries by changing the ENTRIES parameter and verify the utilisation scales as expected.",
      skills: ["CAM parallel compare", "Priority encoder", "Write/search mode switching", "7-segment display", "Parameter scaling"],
      starterCode:
`module cam_demo (
  input  logic        clk,
  input  logic        rst,        // SW[15] — resets entries to 8'hFF
  input  logic        mode,       // SW[14] — 0=search, 1=write
  input  logic        write_btn,  // BTNC   — write trigger (needs edge detect)
  input  logic [7:0]  key,        // SW[7:0] — search key / write data
  input  logic [1:0]  wr_sel,     // SW[9:8] — entry to write (0–3)
  output logic [3:0]  match_vec,  // LEDs[3:0] — one-hot match
  output logic        any_match,  // LED[4]
  output logic [6:0]  seg,        // 7-segment cathodes (active-low)
  output logic [3:0]  an          // digit anodes (active-low)
);
  // ── CAM storage ───────────────────────────────────────────
  logic [7:0] cam_mem [0:3];

  // Initialise entries to a non-conflicting sentinel value
  // Reset logic
  always_ff @(posedge clk) begin
    if (rst) begin
      cam_mem[0] <= 8'hFF;
      cam_mem[1] <= 8'hFF;
      cam_mem[2] <= 8'hFF;
      cam_mem[3] <= 8'hFF;
    end else if (mode && write_pulse) begin
      cam_mem[wr_sel] <= key;
    end
  end

  // ── Write button edge detect ──────────────────────────────
  logic write_d, write_pulse;
  always_ff @(posedge clk) write_d <= write_btn;
  assign write_pulse = write_btn & ~write_d;

  // ── Parallel compare ──────────────────────────────────────
  always_comb begin
    for (int i = 0; i < 4; i++)
      match_vec[i] = (!mode) && (cam_mem[i] == key);
  end
  assign any_match = |match_vec;

  // ── Priority encoder: lowest index wins ──────────────────
  logic [1:0] match_idx;
  logic       match_valid;
  always_comb begin
    match_idx   = 2'd0;
    match_valid = 1'b0;
    // casez priority encode
    casez (match_vec)
      4'b???1: begin match_idx = 2'd0; match_valid = 1'b1; end
      4'b??10: begin match_idx = 2'd1; match_valid = 1'b1; end
      4'b?100: begin match_idx = 2'd2; match_valid = 1'b1; end
      4'b1000: begin match_idx = 2'd3; match_valid = 1'b1; end
      default: begin match_idx = 2'd0; match_valid = 1'b0; end
    endcase
  end

  // ── 7-segment: show match_idx or 'F' for no-match ────────
  logic [6:0] seg_val;
  always_comb begin
    if (!match_valid)
      seg_val = 7'b0001110;  // 'F' — no match
    else
      case (match_idx)
        2'd0: seg_val = 7'b1000000;  // '0'
        2'd1: seg_val = 7'b1111001;  // '1'
        2'd2: seg_val = 7'b0100100;  // '2'
        2'd3: seg_val = 7'b0110000;  // '3'
        default: seg_val = 7'b0001110;
      endcase
  end

  assign seg = seg_val;
  assign an  = 4'b1110;  // drive only rightmost digit

endmodule`,
      estimatedTime: "50 min",
    },
  },
];

// ─────────────────────────────────────────────────────────────
// COURSE 6: Clock Management & Timing
// ─────────────────────────────────────────────────────────────

export const course6Modules: ModuleData[] = [
  {
    id: "clock-distribution",
    title: "Clock Distribution and Clock Trees",
    duration: "80 min",
    xp: 195,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "The clock signal is the heartbeat of every synchronous digital system. Every flip-flop on the chip captures data on the clock's rising edge, and the entire pipeline advances by exactly one stage. For this synchronous abstraction to hold, the clock must arrive at all flip-flops at the same moment — or as close to it as the physics of silicon allow. The deviation in clock arrival time between different flip-flops is called **clock skew**, and minimising it is one of the primary jobs of the physical design tools.\n\nThe Artix-7 FPGA provides a dedicated **clock distribution network** — a tree of low-impedance, matched-length metal traces that fan the clock from one root point out to every clock input on the chip. This network is separate from the general-purpose routing fabric and cannot be used for data signals. By using matched-length traces, Xilinx guarantees that clock skew across the entire Artix-7 XC7A35T die stays below a few hundred picoseconds, even at 200+ MHz clock frequencies.",
      },
      {
        type: "text",
        value:
          "The entry point into the clock distribution network is the **Global Clock Buffer**, or BUFG. The Artix-7 provides 32 BUFGs. Any signal intended to drive a global clock must pass through a BUFG before entering the clock network. Vivado automatically inserts a BUFG when it detects that a signal is used as a clock (i.e., drives the clock pin of a flip-flop). The 100 MHz oscillator on the Basys 3 enters the FPGA on a dedicated **clock-capable pin** (pin W5), which has direct routing access to the BUFG inputs — using a non-clock-capable pin for a clock signal would force Vivado to route through general fabric, immediately degrading skew.\n\nIn addition to BUFGs, the Artix-7 provides regional clock buffers (BUFR, BUFIO) for clock domains that only span one clock region, and the MMCM (Mixed-Mode Clock Manager) and PLL (Phase-Locked Loop) for frequency synthesis, phase shifting, and deskewing.",
      },
      {
        type: "image",
        value: "artix7-clock-distribution-hierarchy",
        alt: "Diagram of the Artix-7 clock distribution hierarchy showing the 100 MHz oscillator entering through a clock-capable pin, passing through a BUFG, distributing to all four clock regions, and connecting to MMCM/PLL blocks for frequency synthesis",
      },
      {
        type: "code",
        value:
`// Clocking Wizard IP instantiation — 100 MHz → 25 MHz
// Generated by Vivado IP Catalog: Clocking Wizard v6.0
// Configuration: Input 100 MHz, Output 1: 25 MHz, no phase shift
// The IP wrapper is named clk_wiz_0 and is auto-generated.

module clock_top (
  input  logic clk_100mhz,  // Pin W5 — 100 MHz board oscillator
  input  logic rst_btn,     // SW[15] — manual reset
  output logic clk_25mhz,   // 25 MHz for downstream logic
  output logic locked        // MMCM lock indicator — wait for this!
);
  // Vivado Clocking Wizard instantiation
  clk_wiz_0 u_mmcm (
    .clk_in1  (clk_100mhz),
    .clk_out1 (clk_25mhz),
    .reset    (rst_btn),     // optional MMCM reset
    .locked   (locked)       // asserts ~10 µs after clk_in1 stable
  );
endmodule

// ── EXPLICIT BUFG (usually not required — for illustration only) ──
// Vivado inserts BUFG automatically for clock signals.
// Only instantiate manually when you need precise control.
// BUFG u_bufg (.I(some_divided_clk), .O(some_div_clk_buffered));`,
      },
      {
        type: "note",
        value:
          "Never route a clock signal through a LUT or a data-path MUX. Doing so is called a 'gated clock' or 'clock through logic', and it prevents Vivado from using the clock distribution network, introduces uncontrolled skew, and causes timing closure to fail. Instead, use the clock enable (CE) input on every FDRE (D flip-flop) primitive. The CE pin is checked at zero cost on the Artix-7 — the flip-flop has a dedicated CE input that does not add any LUT delay.",
      },
      {
        type: "warning",
        value:
          "Gated clocks (`assign gated_clk = clk & enable`) are the single most common mistake in student FPGA designs. They feel natural coming from an ASIC or schematic background, but on FPGAs they bypass the clock network and cause catastrophic timing problems. Vivado will emit a critical DRC warning: 'Clock signal is not driven by a BUFG or MMCM.' Always convert gated clocks to clock-enable logic before synthesis.",
      },
      {
        type: "text",
        value:
          "The **Mixed-Mode Clock Manager (MMCM)** and **Phase-Locked Loop (PLL)** are hard-macro primitives on the Artix-7 that synthesise new clock frequencies from an input reference. The MMCM is more flexible (it supports fractional multiply/divide ratios and fine phase adjustment), while the PLL is simpler and uses less power. For the Basys 3, Vivado's Clocking Wizard IP abstracts both into a single GUI-configured wrapper — you specify the desired output frequencies, and the tool computes the VCO feedback divider and output dividers automatically.\n\nAfter the MMCM locks (its `locked` output goes high), the output clocks are stable and phase-coherent with the input. It is critical to use the `locked` signal to hold the rest of your design in reset until the clock is ready. Failing to do so can cause flip-flops to capture undefined data during the MMCM's startup transient, leading to unpredictable behaviour that varies between power cycles.",
      },
    ],
    practice: {
      title: "Clocking Wizard: Multi-Frequency LED Blinker",
      description:
        "Use the Vivado Clocking Wizard IP to generate a 25 MHz clock from the 100 MHz board clock. Build two independent clock dividers: one operating on the 100 MHz domain (blinks LED[0] at exactly 1 Hz using a 50,000,000-cycle counter) and one on the 25 MHz domain (blinks LED[1] at exactly 1 Hz using a 12,500,000-cycle counter). Both LEDs should blink in sync, confirming the 4:1 frequency relationship. Use MMCM's `locked` output to gate the reset — hold both dividers in reset until `locked` asserts. SW[15] forces a manual reset (which also restarts the MMCM lock sequence). Verify in simulation that LED[0] and LED[1] toggle at the same rate despite different counter widths.",
      skills: ["Clocking Wizard IP", "MMCM/PLL", "Clock enables", "pll_locked synchronisation", "Multi-domain reset"],
      starterCode:
`module clock_demo (
  input  logic clk_100mhz,  // W5 — 100 MHz board clock
  input  logic rst_raw,     // SW[15] — forces MMCM reset
  output logic led_100m,    // LED[0] — 1 Hz from 100 MHz domain
  output logic led_25m,     // LED[1] — 1 Hz from 25 MHz domain
  output logic locked_led   // LED[2] — shows MMCM lock status
);
  logic clk_25mhz;
  logic locked;

  // ── Clocking Wizard (generate this IP in Vivado IP Catalog) ──
  // Input: 100 MHz, Output1: 25 MHz
  clk_wiz_0 u_pll (
    .clk_in1  (clk_100mhz),
    .reset    (rst_raw),
    .clk_out1 (clk_25mhz),
    .locked   (locked)
  );

  assign locked_led = locked;

  // Composite reset: manual reset OR MMCM not yet locked
  logic rst;
  assign rst = rst_raw | ~locked;

  // ── 100 MHz domain blinker ────────────────────────────────
  // 100,000,000 / 2 = 50,000,000 cycles per half-period → 1 Hz
  localparam CNT_100M = 26'd49_999_999;
  logic [25:0] cnt_100m;
  logic        blink_100m;

  always_ff @(posedge clk_100mhz or posedge rst) begin
    if (rst) begin
      cnt_100m   <= '0;
      blink_100m <= 1'b0;
    end else if (cnt_100m == CNT_100M) begin
      cnt_100m   <= '0;
      blink_100m <= ~blink_100m;
    end else begin
      cnt_100m <= cnt_100m + 1;
    end
  end

  assign led_100m = blink_100m;

  // ── 25 MHz domain blinker ─────────────────────────────────
  // TODO: 25,000,000 / 2 = 12,500,000 cycles per half-period → 1 Hz
  // Declare cnt_25m [23:0] and blink_25m, follow same pattern above.
  // Use clk_25mhz as the clock and rst for reset.
  logic [23:0] cnt_25m;
  logic        blink_25m;

  always_ff @(posedge clk_25mhz or posedge rst) begin
    if (rst) begin
      cnt_25m   <= '0;
      blink_25m <= 1'b0;
    end else if (cnt_25m == 24'd12_499_999) begin
      cnt_25m   <= '0;
      blink_25m <= ~blink_25m;
    end else begin
      cnt_25m <= cnt_25m + 1;
    end
  end

  assign led_25m = blink_25m;

endmodule`,
      estimatedTime: "40 min",
    },
  },

  {
    id: "setup-hold",
    title: "Setup, Hold, and Timing Constraints",
    duration: "80 min",
    xp: 195,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "Every flip-flop imposes two fundamental timing requirements on the data signal arriving at its D input. The **setup time (Tsu)** is the minimum time the data signal must be stable before the capturing clock edge. The **hold time (Th)** is the minimum time the data signal must remain stable after the capturing clock edge. Violating either requirement puts the flip-flop in a **metastable** state — a condition where the output is neither a valid 0 nor a valid 1, but somewhere in between, oscillating before eventually resolving to an arbitrary value after an unpredictable delay.\n\nMetastability is not a simulation artefact — it is a physical phenomenon caused by the amplifier loop inside every flip-flop. The resolution time follows an exponential distribution: the probability of not resolving within time t is approximately e^(−t/τ), where τ is a technology-dependent time constant (on the order of tens of picoseconds for modern CMOS). In practice, this means metastability almost always resolves within one clock period, but 'almost always' is not 'always' — in a high-volume product running for years, even astronomically unlikely events happen.",
      },
      {
        type: "text",
        value:
          "**Setup slack** is the margin by which the design satisfies its setup requirement: `Setup Slack = T_clock − T_data_path − Tsu`, where T_clock is the clock period, T_data_path is the total combinational delay from the source flip-flop output to the destination flip-flop input (including routing delay), and Tsu is the flip-flop's setup time. Positive slack means the timing requirement is met. Negative slack (also called 'setup violation' or 'WNS < 0') means the design cannot run at the target frequency — data arrives too late.\n\n**Hold slack** is a separate constraint that must also be met: `Hold Slack = T_data_path − Th − T_skew`, where T_skew is the clock skew between source and destination flip-flops. A hold violation means data changes too quickly after the clock edge — the new data overwrites the flip-flop's input before the flip-flop has finished capturing the old value. Unlike setup violations, hold violations cannot be fixed by slowing the clock; they require adding delay to the data path.",
      },
      {
        type: "image",
        value: "setup-hold-timing-waveform",
        alt: "Timing diagram showing a clock edge, the data signal with the setup window before and hold window after the edge, valid data arrival within the window, and a violation example where data arrives after the setup deadline",
      },
      {
        type: "code",
        value:
`# ── Basys 3 XDC timing constraints (add to your .xdc file) ──────
#
# Step 1: Declare the primary clock on the 100 MHz oscillator pin.
# This is MANDATORY — without it, Vivado cannot perform any
# static timing analysis and all paths appear unconstrained.
create_clock -period 10.000 -name sys_clk [get_ports clk_100mhz]
#                    ^10 ns = 100 MHz

# Step 2: Generated clock from MMCM/PLL output (if used)
# Vivado usually infers this automatically from the Clocking Wizard IP,
# but you can be explicit:
# create_generated_clock -source [get_pins u_pll/clk_in1] \\
#                        -divide_by 4 -name clk_25mhz \\
#                        [get_pins u_pll/clk_out1]

# Step 3: False paths — signals that cross clock domains or are
# asynchronous (resets, panel switches) should be excluded from timing.
set_false_path -from [get_ports rst_raw]
set_false_path -from [get_ports {sw[*]}]

# Step 4: I/O timing (conservative values for Basys 3 on-board signals)
set_input_delay  -clock sys_clk -max 2.000 [get_ports {sw[*]}]
set_output_delay -clock sys_clk -max 3.000 [get_ports {led[*]}]
set_output_delay -clock sys_clk -max 4.000 [get_ports {seg[*]} {an[*]}]

# Step 5: Multicycle paths — if your logic intentionally takes 2 cycles
# (e.g., a pipelined adder with a registered intermediate result):
# set_multicycle_path -setup 2 -from [get_cells stage1_reg*]
#                               -to   [get_cells stage2_reg*]`,
      },
      {
        type: "note",
        value:
          "The `create_clock` constraint is non-negotiable. Without it, Vivado will successfully synthesise and implement your design but will report 'No timing constraints found' and skip all timing analysis. You can miss critical violations and end up with a design that works in simulation but fails on hardware at temperature or voltage extremes. Always add `create_clock` as the very first entry in your XDC file.",
      },
      {
        type: "text",
        value:
          "Vivado's Timing Summary report (available after implementation) is your primary diagnostic tool. The key metric is **Worst Negative Slack (WNS)**: if WNS ≥ 0, all setup paths meet timing. If WNS < 0, your design has a timing failure. The **Critical Path** is the specific flip-flop-to-flip-flop path with the worst (most negative) slack. The report shows the path in detail: the source register, every logic cell on the path, the routing segments, and the destination register, each with its own delay contribution. This is the path you must optimise.\n\nCommon fixes for setup violations include: **pipelining** (adding a register stage in the middle of a long combinational path, at the cost of one cycle of latency), **retiming** (Vivado can automatically move registers across combinational logic with `-retime` synthesis option), **resource sharing elimination** (replacing a shared MUX that creates fan-in with dedicated logic per path), and **clock period relaxation** (using a slower clock — rarely acceptable in practice).",
      },
      {
        type: "text",
        value:
          "Hold violations are automatically fixed by Vivado during implementation by inserting small buffers (typically inverter pairs) on the data path to add a few hundred picoseconds of delay. You will see these inserted buffers in the implemented netlist as `BUFHCE` or simple `LUT1` identities. This automatic hold-time fixing is one reason why implementation takes longer than synthesis — the router must satisfy both setup and hold constraints simultaneously. In rare cases with extreme clock skew or very tight hold budgets, automatic hold fixing cannot converge, and you must restructure the logic to avoid the problematic path.",
      },
    ],
    practice: {
      title: "Critical-Path Analysis on a Ripple-Carry Adder",
      description:
        "Implement a 16-bit ripple-carry adder: SW[15:8] is operand A, SW[7:0] is operand B, and LEDs[15:0] show the registered sum (LEDs[15] shows the carry-out). Add the mandatory `create_clock` XDC constraint for 100 MHz. Run full Vivado implementation and open the Timing Summary report. Record the WNS and the number of logic levels on the critical path in a comment at the top of your source file. Then add a pipeline register that splits the adder into two 8-bit halves: stage 1 computes bits [7:0] plus the local carry; stage 2 uses the registered carry to compute bits [15:8]. Re-run implementation and record the new WNS. The pipeline version should show improved slack, demonstrating why pipelining is the fundamental technique for improving clock frequency.",
      skills: ["XDC timing constraints", "Vivado timing report", "Critical path", "Pipelining", "WNS analysis"],
      starterCode:
`// ── Critical-path timing exercise ────────────────────────────────
// Fill in findings after running Vivado Implementation:
//
//   Non-pipelined version:
//     WNS               : _______ ns
//     Logic levels (CP) : _______
//     Fmax estimate     : _______ MHz
//
//   Pipelined version:
//     WNS               : _______ ns
//     Logic levels (CP) : _______
//     Fmax estimate     : _______ MHz
//
// Constraint used (also in your .xdc):
//   create_clock -period 10.000 -name sys_clk [get_ports clk]

module rca_timing (
  input  logic        clk,
  input  logic [7:0]  a,    // SW[15:8] — operand A
  input  logic [7:0]  b,    // SW[7:0]  — operand B
  output logic [8:0]  sum_nopipe,  // LEDs[8:0]   — non-pipelined
  output logic [8:0]  sum_pipe     // LEDs[17:9] (if enough LEDs) — pipelined
);
  // ── Non-pipelined ripple-carry adder ──────────────────────
  // All 16 bits computed in one combinational stage, then registered.
  // The carry must propagate through all 8 bits — 8 logic levels.
  always_ff @(posedge clk)
    sum_nopipe <= {1'b0, a} + {1'b0, b};

  // ── Pipelined ripple-carry adder (2 stages) ───────────────
  // Stage 1: compute lower 4 bits and intermediate carry
  // Stage 2: compute upper 4 bits using the registered carry
  // Each stage has only 4 logic levels — halves the critical path.

  logic [4:0] stage1_result;  // 4 sum bits + carry-out
  logic [3:0] a_hi_r, b_hi_r; // registered upper operands for stage 2

  // ── Pipeline stage 1 register ─────────────────────────────
  always_ff @(posedge clk) begin
    stage1_result <= {1'b0, a[3:0]} + {1'b0, b[3:0]};
    a_hi_r        <= a[7:4];   // register the upper half for use in stage 2
    b_hi_r        <= b[7:4];
  end

  // ── Pipeline stage 2 register ─────────────────────────────
  // TODO: use stage1_result[4] (carry-out) as carry-in for upper 4 bits
  always_ff @(posedge clk) begin
    sum_pipe[3:0] <= stage1_result[3:0];
    // sum_pipe[8:4] <= {carry_out, upper_sum} computed from a_hi_r, b_hi_r, stage1_result[4]
    sum_pipe[8:4] <= {1'b0, a_hi_r} + {1'b0, b_hi_r} + stage1_result[4];
  end

endmodule`,
      estimatedTime: "40 min",
    },
  },

  {
    id: "clock-domain-crossing",
    title: "Clock Domain Crossing (CDC) Techniques",
    duration: "80 min",
    xp: 210,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "Real-world FPGA designs almost always contain multiple clock domains. A USB controller generates a 48 MHz clock. An ADC runs on a 125 MHz sample clock. The processor core uses a 100 MHz system clock. The board's DDR memory interface requires a 400 MHz clock. Each of these is an independent clock domain, and any signal that travels from one domain to another crosses a **clock domain boundary** — a crossing that must be handled carefully to avoid metastability.\n\nWhen a flip-flop in the destination domain (clock B) captures a signal that was generated in the source domain (clock A), the source signal may transition at any time relative to clock B's edge. If the transition happens within the flip-flop's setup-and-hold window, the flip-flop enters a metastable state. On the Artix-7 at 100 MHz, the probability of metastability persisting beyond one clock cycle is extremely small (on the order of 10⁻¹⁵ per crossing per second), but in a busy system with millions of crossings per second, this probability becomes non-negligible. Correct CDC techniques eliminate the risk by giving metastable states extra time to resolve.",
      },
      {
        type: "text",
        value:
          "The **two-flip-flop synchroniser** is the fundamental CDC primitive. It places two flip-flops in series in the destination clock domain. The first flip-flop may go metastable, but it is given one full destination clock period to resolve before the second flip-flop captures its output. For the Artix-7 at 100 MHz, one clock period (10 ns) is orders of magnitude longer than the metastability resolution constant τ (~20 ps), making the probability of the second flip-flop also seeing an indeterminate value negligibly small.\n\nThe `(* ASYNC_REG = \"TRUE\" *)` attribute tells Vivado to apply two critical optimisations: first, it places the two synchroniser flip-flops in the same SLICE (the smallest physical grouping on the Artix-7), minimising routing delay between them and maximising resolution time. Second, it applies the tightest possible hold-time constraints between the two flip-flops, preventing hold violations in the synchroniser chain — a subtle bug that can cause the synchroniser to fail even without metastability.",
      },
      {
        type: "code",
        value:
`// Two-FF synchroniser — correct single-bit CDC primitive
// The ASYNC_REG attribute is mandatory for reliable operation.
module sync_2ff #(parameter int W = 1)(
  input  logic         clk_dst,   // destination clock domain
  input  logic [W-1:0] d_src,     // signal(s) from source domain
  output logic [W-1:0] q_synced   // synchronised output in dst domain
);
  // ASYNC_REG: keeps both FFs in the same SLICE, tightens hold timing
  (* ASYNC_REG = "TRUE" *) logic [W-1:0] meta;
  (* ASYNC_REG = "TRUE" *) logic [W-1:0] synced_r;

  always_ff @(posedge clk_dst) begin
    meta     <= d_src;     // first FF — may go metastable
    synced_r <= meta;      // second FF — resolves after one full cycle
  end

  assign q_synced = synced_r;
endmodule

// Usage for a single control bit:
// sync_2ff #(.W(1)) u_sync (.clk_dst(clk_b), .d_src(flag_a), .q_synced(flag_b));

// WARNING: Do NOT use this for multi-bit buses — bits can update
// at different times and the synchroniser will capture a torn value.`,
      },
      {
        type: "text",
        value:
          "For multi-bit data crossing clock domains, the two-flip-flop synchroniser is insufficient. Consider an 8-bit counter running in domain A: when it transitions from 0b01111111 (127) to 0b10000000 (128), all 8 bits change simultaneously. In domain B's clock, some bits may be captured with the new value and some with the old, producing a garbage intermediate value like 0b11111110 (254) — a value the counter never actually held. This is called a **torn read** or **bus skew** problem.\n\nThe three standard solutions for multi-bit CDC are: (1) the **handshake protocol** (one bit transitions at a time, using a request/acknowledge pair that are each synchronised before being used), (2) the **asynchronous FIFO** with Gray-coded pointers (covered in the previous module), and (3) **qualified sampling** — the bus is held stable for multiple destination-clock cycles while a synchronised valid strobe signals when it is safe to sample. The right choice depends on throughput requirements and whether the bus changes every source-domain cycle or only occasionally.",
      },
      {
        type: "code",
        value:
`// Pulse synchroniser — transfers a single-cycle pulse across clock domains
// Works by converting the pulse to a level toggle in the source domain,
// synchronising the level, then edge-detecting in the destination domain.
// Safe for any frequency ratio between source and destination clocks.
module pulse_sync (
  input  logic clk_src,     // source clock domain
  input  logic clk_dst,     // destination clock domain
  input  logic rst_src,     // reset in source domain
  input  logic rst_dst,     // reset in destination domain
  input  logic pulse_src,   // single-cycle pulse in source domain
  output logic pulse_dst    // reconstructed single-cycle pulse in dst domain
);
  // Toggle register in source domain — changes state on each pulse
  logic toggle_src;
  always_ff @(posedge clk_src or posedge rst_src)
    if (rst_src)   toggle_src <= 1'b0;
    else if (pulse_src) toggle_src <= ~toggle_src;

  // Two-FF synchroniser brings toggle into destination domain
  (* ASYNC_REG = "TRUE" *) logic meta_dst, toggle_dst;
  always_ff @(posedge clk_dst or posedge rst_dst) begin
    if (rst_dst) begin
      meta_dst   <= 1'b0;
      toggle_dst <= 1'b0;
    end else begin
      meta_dst   <= toggle_src;
      toggle_dst <= meta_dst;
    end
  end

  // Edge detect on the synchronised toggle — fires once per source pulse
  logic toggle_dst_d;
  always_ff @(posedge clk_dst)
    toggle_dst_d <= toggle_dst;

  assign pulse_dst = toggle_dst ^ toggle_dst_d;  // XOR detects any edge

endmodule`,
      },
      {
        type: "warning",
        value:
          "Vivado's CDC analysis tool (Tcl command: `report_cdc`, or via the Timing menu in the GUI) flags unsynchronised clock-domain crossings with CRITICAL, HIGH, MEDIUM, or LOW severity. Run this report on every design that uses multiple clock domains. Fix all CRITICAL and HIGH severity warnings before generating the bitstream. A CRITICAL CDC warning means your design has a documented path to functional failure in hardware.",
      },
      {
        type: "note",
        value:
          "Resets crossing clock domains need the same care as data signals. An asynchronous reset asserted in domain A can release at any time relative to domain B's clock, causing the first post-reset clock edge in domain B to capture a metastable value. The solution is a **reset synchroniser**: hold the reset for at least two destination-clock cycles after it deasserts, using a two-FF chain. This is distinct from the data synchroniser — the reset synchroniser uses asynchronous set/clear inputs to force the FFs into reset immediately, while release is synchronised.",
      },
    ],
    practice: {
      title: "Slow-to-Fast Domain Pulse Synchroniser",
      description:
        "Implement a complete pulse synchroniser to safely transfer button-press pulses from a 25 MHz domain into the 100 MHz domain. The 25 MHz clock is generated by the Clocking Wizard IP from the 100 MHz board clock. BTNC (in the 25 MHz domain) debounced and edge-detected produces a single-cycle pulse. This pulse passes through the pulse synchroniser (toggle + two-FF sync + edge detect) and increments an 8-bit counter in the 100 MHz domain, displayed on LEDs[7:0]. Each button press should increment the counter by exactly 1 — not 0 (missed) or 2+ (duplicated). SW[15] resets both domains independently through reset synchronisers. Add the `(* ASYNC_REG = \"TRUE\" *)` attribute to all synchroniser flip-flops and confirm the attribute takes effect by checking the implemented netlist in Vivado.",
      skills: ["Two-FF synchroniser", "Pulse synchroniser (toggle method)", "ASYNC_REG attribute", "Reset synchroniser", "Multi-domain verification"],
      starterCode:
`module cdc_demo (
  input  logic        clk_100mhz,  // 100 MHz board clock
  input  logic        rst_raw,     // SW[15] — asynchronous user reset
  input  logic        btn_raw,     // BTNC   — raw button input
  output logic [7:0]  count,       // LEDs[7:0] — incremented in 100 MHz domain
  output logic        locked       // LED[15]   — MMCM lock status
);
  logic clk_25mhz;

  // ── Clocking Wizard: 100 MHz → 25 MHz ───────────────────
  clk_wiz_0 u_pll (
    .clk_in1  (clk_100mhz),
    .reset    (rst_raw),
    .clk_out1 (clk_25mhz),
    .locked   (locked)
  );

  // ── Reset synchroniser for 25 MHz domain ─────────────────
  // Async assert (RST immediately forces FFs low),
  // sync release (deasserts only on a 25 MHz clock edge)
  logic rst_25, rst_25_meta, rst_25_sync;
  logic rst_src;
  assign rst_src = rst_raw | ~locked;

  always_ff @(posedge clk_25mhz or posedge rst_src) begin
    if (rst_src) begin
      rst_25_meta <= 1'b1;
      rst_25      <= 1'b1;
    end else begin
      rst_25_meta <= 1'b0;
      rst_25      <= rst_25_meta;
    end
  end

  // ── 25 MHz domain: debounce and edge-detect BTNC ─────────
  logic [19:0] deb_cnt;
  logic        btn_deb, btn_deb_d, pulse_25;

  always_ff @(posedge clk_25mhz or posedge rst_25) begin
    if (rst_25) begin
      deb_cnt <= '0;
      btn_deb <= 1'b0;
    end else begin
      if (btn_raw != btn_deb) begin
        if (deb_cnt == 20'd999_999) begin  // ~40 ms at 25 MHz
          deb_cnt <= '0;
          btn_deb <= btn_raw;
        end else
          deb_cnt <= deb_cnt + 1;
      end else
        deb_cnt <= '0;
    end
  end

  always_ff @(posedge clk_25mhz) btn_deb_d <= btn_deb;
  assign pulse_25 = btn_deb & ~btn_deb_d;  // rising-edge detect

  // ── Pulse synchroniser: 25 MHz → 100 MHz ─────────────────
  // Step 1: toggle register in 25 MHz domain
  logic toggle_25;
  always_ff @(posedge clk_25mhz or posedge rst_25)
    if (rst_25) toggle_25 <= 1'b0;
    else if (pulse_25) toggle_25 <= ~toggle_25;

  // Step 2: two-FF synchroniser into 100 MHz domain
  (* ASYNC_REG = "TRUE" *) logic meta_100, toggle_100;
  logic rst_100;
  assign rst_100 = rst_raw | ~locked;

  always_ff @(posedge clk_100mhz or posedge rst_100) begin
    if (rst_100) begin
      meta_100   <= 1'b0;
      toggle_100 <= 1'b0;
    end else begin
      meta_100   <= toggle_25;
      toggle_100 <= meta_100;
    end
  end

  // Step 3: edge detect in 100 MHz domain → single-cycle pulse
  logic toggle_100_d, pulse_100;
  always_ff @(posedge clk_100mhz) toggle_100_d <= toggle_100;
  assign pulse_100 = toggle_100 ^ toggle_100_d;

  // ── Counter in 100 MHz domain ─────────────────────────────
  always_ff @(posedge clk_100mhz or posedge rst_100) begin
    if (rst_100) count <= '0;
    else if (pulse_100) count <= count + 1;
  end

endmodule`,
      estimatedTime: "45 min",
    },
  },
];
