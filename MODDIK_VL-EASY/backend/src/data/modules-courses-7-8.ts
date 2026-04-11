// Course 7 & 8 Module Data
// Course 7: FPGA I/O & Interfaces (courseId: "fpga-io")
// Course 8: Verification & Testbench (courseId: "verification")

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
// Course 7: FPGA I/O & Interfaces
// ─────────────────────────────────────────────

export const course7Modules: ModuleData[] = [
  // ── Module 1: UART ──────────────────────────
  {
    id: "uart",
    title: "UART: Universal Asynchronous Receiver-Transmitter",
    duration: "~100 min",
    xp: 230,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "UART (Universal Asynchronous Receiver-Transmitter) is one of the oldest and most ubiquitous serial communication standards in embedded systems. Unlike synchronous protocols such as SPI or I2C, UART requires no shared clock signal between the transmitter and receiver. Instead, both sides agree on a baud rate — a fixed number of bits per second — in advance. This makes UART ideal for long-distance links, RS-232 adapters, GPS modules, Bluetooth serial bridges, and the USB-to-serial chip that ships on every Basys 3 board.\n\nA UART frame begins with a mandatory start bit (logic 0), followed by 5 to 8 data bits transmitted LSB-first, an optional parity bit for error detection, and one or two stop bits (logic 1). With no data to send, the line idles high. The start bit's falling edge is the synchronisation trigger: the receiver detects it and immediately starts its baud-rate timer so it can sample the center of each subsequent bit. This self-clocking scheme is elegant but demands that both ends use the same baud rate within roughly ±3% tolerance.\n\nOn the Basys 3, the Digilent USB-UART bridge (FTDI chip) connects FPGA pin A18 (TXD) and B18 (RXD) to the micro-USB connector. Opening a serial terminal such as PuTTY or minicom on your host PC at the matching baud rate lets you exchange human-readable text with your FPGA design, making UART the easiest way to debug embedded code without an oscilloscope.",
      },
      {
        type: "image",
        value: "uart-frame-diagram",
        alt: "UART frame timing diagram showing idle high line, start bit low, 8 data bits LSB-first, optional parity bit, and stop bit high, with baud period markers",
      },
      {
        type: "text",
        value:
          "The baud rate divider is the mathematical heart of every UART implementation. If your system clock runs at 100 MHz and you want 9600 baud, you need to hold each bit on the wire for exactly 100,000,000 / 9,600 ≈ 10,416 clock cycles. This integer constant, CLKS_PER_BIT, is used both in the transmitter (to time how long each bit is driven) and in the receiver (to know when to sample each incoming bit).\n\nThe transmit (TX) state machine is straightforward: in the IDLE state the line is held high; when a send request arrives the machine transitions to START (drive line low for one bit period), then shifts through 8 DATA states (one per bit period, driving the current LSB), then drives the STOP state (line high for one bit period), and returns to IDLE. A baud counter resets at each state transition and fires a one-cycle pulse called baud_tick when it reaches CLKS_PER_BIT. This tick is the only event that advances the FSM, ensuring every bit is exactly the right width regardless of the rest of the logic.\n\nCommon baud rates and their CLKS_PER_BIT values for a 100 MHz clock: 9600 → 10416, 19200 → 5208, 38400 → 2604, 57600 → 1736, 115200 → 868. Higher baud rates leave less margin for clock tolerance between devices, so 115200 is the practical maximum for most FPGA-to-PC links without a phase-locked loop.",
      },
      {
        type: "code",
        value:
`// ── Baud rate divider and TX state machine ──
// System clock: 100 MHz | Baud: 9600 | CLKS_PER_BIT = 10416

module uart_tx #(
  parameter CLKS_PER_BIT = 10416
)(
  input  wire       clk,
  input  wire       send,      // pulse high for 1 cycle to start TX
  input  wire [7:0] data,      // byte to transmit
  output reg        tx,        // UART TX line (idle high)
  output reg        tx_done    // pulses high for 1 cycle when frame complete
);

  localparam IDLE  = 2'd0;
  localparam START = 2'd1;
  localparam DATA  = 2'd2;
  localparam STOP  = 2'd3;

  reg [1:0]  state    = IDLE;
  reg [13:0] baud_cnt = 0;
  reg [2:0]  bit_idx  = 0;
  reg [7:0]  tx_reg   = 0;

  always @(posedge clk) begin
    tx_done <= 0;
    case (state)
      IDLE: begin
        tx <= 1'b1;
        if (send) begin
          tx_reg  <= data;
          baud_cnt <= 0;
          state   <= START;
        end
      end
      START: begin
        tx <= 1'b0;
        if (baud_cnt == CLKS_PER_BIT - 1) begin
          baud_cnt <= 0; bit_idx <= 0; state <= DATA;
        end else baud_cnt <= baud_cnt + 1;
      end
      DATA: begin
        tx <= tx_reg[bit_idx];
        if (baud_cnt == CLKS_PER_BIT - 1) begin
          baud_cnt <= 0;
          if (bit_idx == 7) state <= STOP;
          else bit_idx <= bit_idx + 1;
        end else baud_cnt <= baud_cnt + 1;
      end
      STOP: begin
        tx <= 1'b1;
        if (baud_cnt == CLKS_PER_BIT - 1) begin
          tx_done <= 1; baud_cnt <= 0; state <= IDLE;
        end else baud_cnt <= baud_cnt + 1;
      end
    endcase
  end
endmodule`,
      },
      {
        type: "text",
        value:
          "The receive (RX) side is more nuanced because the incoming data arrives asynchronously — it was generated by a clock that is entirely independent of your FPGA's oscillator. The first defence against metastability is a two-flop synchroniser: the raw pin is sampled by a flip-flop on your clock domain, and the output of that flip-flop is sampled again one cycle later. Any metastable voltage will almost certainly have resolved by the time it reaches the second flop.\n\nAfter synchronisation, the RX FSM watches for the falling edge that marks the start bit. Rather than sampling at the very beginning of each bit — which could be noisy — it waits for half a bit period (CLKS_PER_BIT / 2 cycles) after detecting the start edge. This centers the sample point in the middle of the start bit, and then subsequent data bits are sampled by advancing a full CLKS_PER_BIT each time. Centering is critical: at 9600 baud each bit lasts about 104 µs, and a sample that drifts even 10% toward the edge can mis-read bits when there is any cable capacitance or frequency mismatch.\n\nOnce all 8 data bits are captured and the stop bit is confirmed high, the RX module raises a data_valid strobe for one cycle and presents the received byte on an output register. Your application logic should latch this byte on the data_valid pulse. If data_valid and data_ready are not synchronised carefully in a pipelined design, framing errors and dropped bytes result.",
      },
      {
        type: "code",
        value:
`// ── Two-flop synchroniser + RX edge detect ──
// Always apply this before using any asynchronous input.

reg rx_meta, rx_sync, rx_prev;

always @(posedge clk) begin
  rx_meta <= uart_rx_pin;  // stage 1: capture async input
  rx_sync <= rx_meta;      // stage 2: resolve metastability
  rx_prev <= rx_sync;      // for edge detection
end

// Falling edge on synchronised RX = start bit detected
wire start_detected = rx_prev & ~rx_sync;

// Center-sample offset: wait half a bit period after start edge
// then sample every CLKS_PER_BIT thereafter
// This maximises setup/hold margin in the presence of
// slight frequency differences between host and FPGA`,
      },
      {
        type: "image",
        value: "uart-rx-sampling-diagram",
        alt: "UART RX sampling diagram showing start-bit falling edge detection, half-period offset to center of start bit, then full-period sampling of each data bit through the stop bit",
      },
      {
        type: "note",
        value:
          "Always feed the raw UART RX pin through a two-flop synchroniser before your state machine logic. Skipping this step causes intermittent, hard-to-reproduce failures that look like random bit errors under oscilloscope examination. The synchroniser costs only two flip-flops and adds one cycle of latency — a completely acceptable trade-off at any baud rate used with a 100 MHz system clock.",
      },
      {
        type: "text",
        value:
          "Beyond single-byte transfers, real UART designs need buffering. A FIFO (First-In First-Out queue) on both the TX and RX paths decouples the UART hardware from application logic. The TX FIFO lets software push multiple bytes in quick succession without waiting for each one to finish transmitting; the UART hardware drains the FIFO at the baud rate. The RX FIFO stores incoming bytes until application logic is ready to process them, preventing dropped bytes when the application is temporarily busy.\n\nOn the Basys 3 you can instantiate Xilinx BRAM-based FIFOs using the Vivado IP Catalog (search for 'FIFO Generator'), or implement a small register-based FIFO in RTL for depths up to 16 or 32 entries. A typical design exposes a 4-byte or 8-byte TX FIFO that is sufficient for short commands and status messages at 9600 baud, where a byte transmits in about 1 ms — far slower than the FPGA logic.\n\nFor robustness, monitor the RX framing: if the stop bit reads as logic 0, a framing error occurred (baud rate mismatch, noise, or line break). Flagging framing errors helps distinguish hardware wiring problems from software baud-rate configuration mistakes during bring-up.",
      },
      {
        type: "note",
        value:
          "The Basys 3 USB-UART bridge resets when the USB connection is first made, causing a brief line glitch. Your RX logic should require at least two valid stop bits (or a minimum idle period) before accepting the first frame to avoid interpreting the power-on glitch as data.",
      },
    ],
    practice: {
      title: "UART TX: Send 'Hello' on Button Press",
      description:
        "Implement a complete UART transmitter that sends the ASCII string 'Hello!\\r\\n' (8 bytes) whenever BTNC is pressed on the Basys 3. The TX output connects to the USB-UART bridge at pin A18. Verify output by opening a serial terminal (PuTTY, minicom) on your host PC configured for 9600 baud, 8N1 (8 data bits, no parity, 1 stop bit). Requirements: (1) BTNC must be debounced and edge-detected so exactly one message is sent per button press even if held. (2) The transmitter must not accept a new send request while a frame is in progress. (3) After all 8 bytes are sent, the LED LD0 should pulse for 100 ms to confirm transmission. (4) UART TX line must idle high between bytes and frames.",
      skills: ["UART framing", "baud rate generation", "FSM design", "button debounce", "serial I/O"],
      estimatedTime: "40 min",
      starterCode:
`module uart_tx_hello (
  input  wire        clk,       // 100 MHz system clock
  input  wire        btnc,      // send trigger — BTNC on Basys 3
  output reg         uart_tx,   // to USB-UART TXD pin (A18 in XDC)
  output reg         led0       // transmission-complete indicator
);

  // ── Baud rate: 9600 @ 100 MHz ──
  parameter CLKS_PER_BIT = 10416;

  // ── Message ROM: "Hello!\\r\\n" ──
  // 8 bytes: 0x48 0x65 0x6C 0x6C 0x6F 0x21 0x0D 0x0A
  reg [7:0] msg [0:7];
  initial begin
    msg[0] = 8'h48; // 'H'
    msg[1] = 8'h65; // 'e'
    msg[2] = 8'h6C; // 'l'
    msg[3] = 8'h6C; // 'l'
    msg[4] = 8'h6F; // 'o'
    msg[5] = 8'h21; // '!'
    msg[6] = 8'h0D; // CR
    msg[7] = 8'h0A; // LF
  end

  // ── Button debounce ──
  // Synchronise BTNC into the clock domain, then debounce with a
  // counter that requires the button to be stable for 1 ms (100_000 cycles).
  reg [1:0]  btn_sync  = 0;
  reg [16:0] deb_cnt   = 0;
  reg        btn_db    = 0; // debounced level
  reg        btn_prev  = 0;
  wire       btn_rise;      // single-cycle rising edge pulse

  // TODO: implement two-flop sync + debounce counter
  // btn_sync[1] → stable for 100_000 cycles → btn_db
  assign btn_rise = btn_db & ~btn_prev;

  // ── TX FSM signals ──
  localparam IDLE  = 2'd0;
  localparam START = 2'd1;
  localparam DATA  = 2'd2;
  localparam STOP  = 2'd3;

  reg [1:0]  tx_state  = IDLE;
  reg [13:0] baud_cnt  = 0;
  reg [2:0]  bit_idx   = 0;
  reg [2:0]  byte_idx  = 0;
  reg [7:0]  tx_reg    = 0;
  reg        sending   = 0;

  // ── LED pulse counter (100 ms = 10_000_000 cycles) ──
  reg [23:0] led_cnt   = 0;

  always @(posedge clk) begin
    // Track previous debounced button for edge detection
    btn_prev <= btn_db;

    // Trigger: start sending on rising edge, only when idle
    if (btn_rise && !sending) begin
      sending  <= 1;
      byte_idx <= 0;
    end

    // TX FSM — implement IDLE → START → DATA → STOP → next byte
    // TODO: in IDLE, if sending, load msg[byte_idx] → tx_reg, go to START
    // TODO: in START, drive uart_tx=0 for CLKS_PER_BIT cycles, then go to DATA
    // TODO: in DATA, drive uart_tx=tx_reg[bit_idx] for CLKS_PER_BIT per bit
    //        after 8 bits go to STOP
    // TODO: in STOP, drive uart_tx=1 for CLKS_PER_BIT, then:
    //        if byte_idx < 7, increment byte_idx and go to IDLE (next byte)
    //        else clear sending, pulse led0

    // LED: pulse led0 for 100 ms when last byte stops
    if (led_cnt > 0) begin
      led0    <= 1;
      led_cnt <= led_cnt - 1;
    end else led0 <= 0;

  end

endmodule`,
    },
  },

  // ── Module 2: SPI and I2C ───────────────────
  {
    id: "spi-i2c",
    title: "SPI and I2C Protocol Controllers",
    duration: "~100 min",
    xp: 230,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "SPI (Serial Peripheral Interface) is a synchronous, full-duplex protocol developed by Motorola in the 1980s that remains the dominant choice for high-speed peripheral communication in embedded systems. Unlike UART, SPI uses a shared clock (SCLK) generated by the master, which eliminates the baud-rate mismatch problem entirely. The four canonical signals are SCLK (serial clock), MOSI (master-out slave-in), MISO (master-in slave-out), and CS# (chip-select, active-low). The master always generates SCLK and drives CS# low before and throughout a transfer; when CS# returns high the slave knows the transaction is complete.\n\nSPI is full-duplex: MOSI and MISO carry independent data simultaneously, so a 16-bit transfer reads 16 bits from the slave while writing 16 bits to it — a property exploited by devices like SPI ADCs and DACs where you send a command and receive a conversion result in the same burst. Clock speeds from 1 MHz to 50 MHz are common; the exact maximum depends on PCB trace length, capacitance, and the slave device's specification. On Basys 3 PMOD connectors, 10 MHz is a safe starting point.\n\nSPI supports four modes defined by CPOL (clock polarity) and CPHA (clock phase). CPOL=0 means SCLK idles low; CPOL=1 means it idles high. CPHA=0 means data is sampled on the first (leading) edge and shifted on the trailing edge; CPHA=1 reverses this. Always check the peripheral's datasheet to select the correct mode — using the wrong mode produces corrupted data with no other error indication.",
      },
      {
        type: "image",
        value: "spi-modes-timing-diagram",
        alt: "SPI timing diagram showing all four CPOL/CPHA mode combinations: Mode 0 (CPOL=0 CPHA=0), Mode 1 (CPOL=0 CPHA=1), Mode 2 (CPOL=1 CPHA=0), Mode 3 (CPOL=1 CPHA=1), with SCLK, MOSI, and MISO waveforms annotated with sample and shift edges",
      },
      {
        type: "code",
        value:
`// ── SPI Master — Mode 0 (CPOL=0, CPHA=0) ──
// SCLK generated by dividing system clock by CLK_DIV*2
// Data shifted out MSB-first on MOSI; MISO sampled on rising SCLK edge

module spi_master #(
  parameter CLK_DIV    = 50,   // SCLK = 100MHz / (2*50) = 1 MHz
  parameter DATA_WIDTH = 8
)(
  input  wire                   clk,
  input  wire                   start,      // one-cycle pulse to begin
  input  wire [DATA_WIDTH-1:0]  tx_data,    // byte to send via MOSI
  output reg  [DATA_WIDTH-1:0]  rx_data,    // byte received from MISO
  output reg                    busy,
  input  wire                   miso,
  output reg                    mosi,
  output reg                    sclk,
  output reg                    cs_n
);

  reg [$clog2(CLK_DIV)-1:0] clk_cnt   = 0;
  reg [$clog2(DATA_WIDTH):0] bit_cnt  = 0;
  reg [DATA_WIDTH-1:0]       shift_tx = 0;
  reg [DATA_WIDTH-1:0]       shift_rx = 0;
  reg                        sclk_r   = 0;

  always @(posedge clk) begin
    if (!busy && start) begin
      shift_tx <= tx_data;
      bit_cnt  <= DATA_WIDTH;
      cs_n     <= 0;
      busy     <= 1;
      clk_cnt  <= 0;
      sclk_r   <= 0;
    end else if (busy) begin
      if (clk_cnt == CLK_DIV - 1) begin
        clk_cnt <= 0;
        sclk_r  <= ~sclk_r;
        if (!sclk_r) begin            // SCLK rising — sample MISO
          shift_rx <= {shift_rx[DATA_WIDTH-2:0], miso};
        end else begin                // SCLK falling — shift MOSI
          if (bit_cnt > 0) begin
            mosi     <= shift_tx[DATA_WIDTH-1];
            shift_tx <= shift_tx << 1;
            bit_cnt  <= bit_cnt - 1;
          end else begin
            cs_n    <= 1;
            busy    <= 0;
            rx_data <= shift_rx;
          end
        end
      end else clk_cnt <= clk_cnt + 1;
      sclk <= sclk_r;
    end
  end
endmodule`,
      },
      {
        type: "text",
        value:
          "I2C (Inter-Integrated Circuit, pronounced 'I-squared-C') was developed by Philips in 1982 as a two-wire alternative to the four-wire SPI bus. The two signals are SDA (serial data) and SCL (serial clock), both of which are open-drain with pull-up resistors to the supply voltage. Open-drain means a device can only pull the line low or release it (high-impedance); the resistor pulls it high when nobody is driving it low. This wired-AND topology allows multiple masters and multiple slaves to share the same bus, and it enables the ACK mechanism where the slave stretches SCL low (clock stretching) to signal it needs more time.\n\nAn I2C transaction begins with a START condition: SDA falls while SCL is high — a violation of the normal data-stable rule that uniquely identifies a transaction boundary. The master then clocks out 7 (or 10) address bits followed by a read/write bit. The addressed slave pulls SDA low during the ninth clock pulse to send an ACK. Data bytes follow with the same 9-bit structure: 8 data bits + 1 ACK. The master ends the transaction with a STOP condition: SDA rises while SCL is high.\n\nStandard mode I2C runs at 100 kHz; Fast mode runs at 400 kHz; Fast-mode Plus reaches 1 MHz. These speeds are comfortable for sensors, EEPROMs, and I/O expanders but too slow for bulk data. The Basys 3 has no on-board I2C peripheral, but PMOD expansion boards often carry temperature sensors (TC74, LM75), OLED displays (SSD1306), and IMUs (MPU-6050) that use I2C — making it a useful protocol to master.",
      },
      {
        type: "image",
        value: "i2c-transaction-diagram",
        alt: "I2C bus transaction diagram showing START condition (SDA falls while SCL high), 7-bit address, R/W bit, ACK from slave, one data byte, ACK, then STOP condition (SDA rises while SCL high), with SCL and SDA waveforms labeled",
      },
      {
        type: "code",
        value:
`// ── I2C open-drain output pattern ──
// On Basys 3, PMOD pins are push-pull by default.
// Simulate open-drain by: drive low = assert 0,
// release = tri-state (1'bZ). External 4.7 kΩ pull-up to 3.3 V required.

// In your constraint file (.xdc), declare PMOD pins as LVCMOS33.
// In RTL:
reg  sda_drive; // 1 = pull low, 0 = release
wire sda_pin;   // bidirectional pin (inout port)

assign sda_pin = sda_drive ? 1'b0 : 1'bZ;
wire   sda_in  = sda_pin;   // read bus level (slave ack detection)

// I2C START condition generator
// SCL must already be high before asserting START
task i2c_start;
  begin
    sda_drive = 0; #(SCL_HALF);  // SDA high (released)
    scl_drive = 0; #(SCL_HALF);  // SCL high (released)
    sda_drive = 1; #(SCL_HALF);  // SDA falls while SCL high → START
    scl_drive = 1; #(SCL_HALF);  // SCL falls — ready for data
  end
endtask`,
      },
      {
        type: "note",
        value:
          "On Basys 3, PMOD pins are push-pull LVCMOS33 by default. For I2C you must add external 4.7 kΩ pull-up resistors between each PMOD signal pin and the 3.3 V power pin on the PMOD header. Without pull-ups, SDA and SCL can never return high and all transfers will fail silently. Check your PMOD pinout carefully — PMOD row 1 carries the signal pins and row 2 carries GND and VCC.",
      },
      {
        type: "text",
        value:
          "Comparing SPI and I2C side by side helps you choose the right protocol for each peripheral. SPI wins on raw speed (tens of MHz vs. hundreds of kHz), full-duplex operation, and simplicity of implementation — there are no addresses, no acknowledgements, and no open-drain complications. Its weakness is pin count: each additional slave device needs its own CS# line, which can exhaust available I/O on pin-constrained designs.\n\nI2C wins on pin economy — a single SCL/SDA pair can address up to 112 devices (7-bit) or 1008 devices (10-bit) on one bus. Its software overhead is higher due to address matching, ACK checking, and clock-stretching support. Reliability is also more sensitive to cable quality; at 400 kHz, I2C requires clean PCB traces and correctly valued pull-up resistors. For the Basys 3 lab environment, SPI is generally recommended for high-throughput peripherals (ADCs, displays), while I2C suits low-rate sensors and configuration registers.\n\nA practical hybrid strategy used in professional FPGA designs is to use SPI for data-intensive peripherals and I2C for a 'management bus' that configures and monitors multiple low-speed ICs — power regulators, fan controllers, and temperature sensors — all on the same two wires.",
      },
      {
        type: "warning",
        value:
          "Never leave a CS# line floating on an SPI bus. A floating CS# can randomly assert, causing an unintended transfer that corrupts the slave's internal state. Always tie unused CS# lines high through a resistor or drive them from a constant 1'b1 in your RTL.",
      },
      {
        type: "note",
        value:
          "When debugging SPI or I2C on a Basys 3, use a logic analyser (e.g. Digilent Analog Discovery 2) rather than an oscilloscope. A logic analyser can decode the protocol frames in real time, showing you the exact bytes transferred, making it far easier to identify addressing errors or wrong CPOL/CPHA settings than counting waveform edges manually.",
      },
    ],
    practice: {
      title: "SPI Master: Transfer a Byte via PMOD",
      description:
        "Implement a complete 8-bit SPI master (Mode 0: CPOL=0, CPHA=0) on the Basys 3. When BTNC is pressed, capture the value on SW[7:0] and transmit it via MOSI on PMOD JA pin 1 at 1 MHz SCLK. Simultaneously capture the MISO byte arriving on PMOD JA pin 2. Display the received byte on the 8 rightmost LEDs (LD7–LD0). Use SW15 as a manual CS# override: when SW15=1, CS# is always deasserted (for safe loopback testing). For loopback testing, connect a wire from PMOD JA pin 1 (MOSI) to PMOD JA pin 2 (MISO) — the transmitted byte should appear on the LEDs. Requirements: (1) SCLK must be exactly 1 MHz (100 cycles at 100 MHz). (2) CS# must assert before the first SCLK edge and deassert after the 8th bit. (3) MOSI must be stable before the rising SCLK edge. (4) MISO is sampled on the rising SCLK edge. (5) A tx_done LED (LD15) pulses for 50 ms after each completed transfer.",
      skills: ["SPI protocol", "shift register", "CPOL/CPHA modes", "PMOD GPIO", "clock divider"],
      estimatedTime: "40 min",
      starterCode:
`module spi_master (
  input  wire        clk,       // 100 MHz system clock
  input  wire [15:0] sw,        // SW[7:0]=TX data, SW15=CS# manual override
  input  wire        btnc,      // start transfer (BTNC, already debounced)
  input  wire        miso,      // PMOD JA pin 2
  output reg         mosi,      // PMOD JA pin 1
  output reg         sclk,      // PMOD JA pin 3
  output reg         cs_n,      // PMOD JA pin 4
  output reg  [7:0]  led,       // received byte on LD7-LD0
  output reg         tx_done_led // LD15: transfer complete pulse
);

  // ── Parameters ──
  parameter CLK_DIV  = 50;   // SCLK half-period: 50 cycles → 1 MHz SCLK
  parameter N_BITS   = 8;

  // ── Internal registers ──
  reg [7:0]  tx_shift = 8'b0;  // shift register for MOSI
  reg [7:0]  rx_shift = 8'b0;  // shift register for MISO
  reg [5:0]  clk_cnt  = 6'b0;  // counts up to CLK_DIV
  reg [3:0]  bit_cnt  = 4'b0;  // counts 0–15 (two half-periods per bit)
  reg        active   = 1'b0;  // transfer in progress
  reg        sclk_r   = 1'b0;  // internal SCLK register

  // TX-done LED pulse counter (50 ms = 5_000_000 cycles)
  reg [22:0] done_cnt = 23'b0;

  // ── Button edge detect (assume btnc already debounced externally) ──
  reg btnc_prev = 0;
  wire btnc_rise = btnc & ~btnc_prev;

  always @(posedge clk) begin
    btnc_prev <= btnc;

    // TX-done LED pulse
    if (done_cnt > 0) begin
      tx_done_led <= 1;
      done_cnt    <= done_cnt - 1;
    end else tx_done_led <= 0;

    // CS# override from SW15
    if (sw[15]) begin
      cs_n <= 1'b1;
    end else begin
      // ── Start transfer on button press ──
      if (btnc_rise && !active) begin
        tx_shift <= sw[7:0];
        rx_shift <= 8'b0;
        bit_cnt  <= 0;
        clk_cnt  <= 0;
        sclk_r   <= 0;
        cs_n     <= 0;   // assert CS#
        active   <= 1;
      end

      if (active) begin
        // TODO: count up to CLK_DIV each half-period
        // On each half-period boundary:
        //   - Toggle sclk_r
        //   - On SCLK rising edge (sclk_r going 0→1): sample MISO into rx_shift
        //   - On SCLK falling edge (sclk_r going 1→0): shift MOSI MSB out
        //   - After N_BITS full SCLK cycles (2*N_BITS half-periods):
        //       deassert CS#, latch rx_shift → led, set done_cnt, clear active
        // TODO: assign sclk output from sclk_r
        // TODO: assign mosi from MSB of tx_shift
      end

      if (!active && !sw[15]) cs_n <= 1;
    end
  end

endmodule`,
    },
  },

  // ── Module 3: VGA Controller ────────────────
  {
    id: "vga-controller",
    title: "VGA Display Controller Design",
    duration: "~100 min",
    xp: 240,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "VGA (Video Graphics Array) was introduced by IBM in 1987 and remains one of the most instructive display standards to implement in an FPGA because its timing structure is entirely digital — you generate precise sync pulses and your pixel data must appear at exactly the right clock cycle. The analog RGB signals (0–0.7 V per channel, 75 Ω terminated) are produced on the Basys 3 by a resistor-ladder DAC: 4 bits per colour channel (R, G, B) are combined through precision resistors to produce 16 voltage levels per channel, yielding 4096 total colours (12-bit colour depth).\n\nThe canonical 640×480 at 60 Hz mode requires a 25.175 MHz pixel clock. Each line consists of 640 visible pixels followed by a 16-pixel front porch, a 96-pixel active-low HSYNC pulse, and a 48-pixel back porch — 800 horizontal pixels total. Vertically, 480 visible lines are followed by a 10-line front porch, a 2-line active-low VSYNC pulse, and a 33-line back porch — 525 lines total. Multiplying: 800 × 525 × 60 Hz = 25.2 MHz, closely matching the 25.175 MHz standard pixel clock.\n\nDuring the front porch, sync pulse, and back porch periods — collectively called the blanking interval — the RGB outputs must be driven to zero regardless of what your pixel generator produces. Failure to blank the output during sync causes the monitor to misinterpret the sync signal as a bright horizontal or vertical line, typically resulting in a rolling, unstable image.",
      },
      {
        type: "image",
        value: "vga-horizontal-timing-diagram",
        alt: "VGA horizontal timing diagram for 640x480@60Hz showing one complete 800-pixel scan line: 640 visible pixels, 16-pixel front porch, 96-pixel active-low HSYNC pulse, 48-pixel back porch, with pixel clock cycles labeled under each section",
      },
      {
        type: "code",
        value:
`// ── VGA 640×480 @ 60 Hz timing constants ──
parameter H_VISIBLE = 640;
parameter H_FRONT   = 16;
parameter H_SYNC    = 96;
parameter H_BACK    = 48;
parameter H_TOTAL   = 800;  // H_VISIBLE + H_FRONT + H_SYNC + H_BACK

parameter V_VISIBLE = 480;
parameter V_FRONT   = 10;
parameter V_SYNC    = 2;
parameter V_BACK    = 33;
parameter V_TOTAL   = 525;  // V_VISIBLE + V_FRONT + V_SYNC + V_BACK

// Horizontal counter: 0..799 at pixel clock rate
// Vertical counter:   0..524, increments when hcount wraps

// HSYNC: active-low pulse during columns 656..751
// (H_VISIBLE + H_FRONT) to (H_VISIBLE + H_FRONT + H_SYNC - 1)
assign hsync = ~((hcount >= H_VISIBLE + H_FRONT) &&
                 (hcount <  H_VISIBLE + H_FRONT + H_SYNC));

// VSYNC: active-low pulse during rows 490..491
assign vsync = ~((vcount >= V_VISIBLE + V_FRONT) &&
                 (vcount <  V_VISIBLE + V_FRONT + V_SYNC));

// Blanking: force RGB to 0 outside visible area
wire in_display = (hcount < H_VISIBLE) && (vcount < V_VISIBLE);`,
      },
      {
        type: "text",
        value:
          "Generating an accurate 25 MHz pixel clock from the Basys 3's 100 MHz oscillator is a fundamental challenge. The cleanest solution is to use Xilinx's Mixed-Mode Clock Manager (MMCM) primitive via the Vivado IP Catalog: instantiate a 'Clocking Wizard', set the input to 100 MHz, and configure one output at 25.000 MHz. The MMCM uses a PLL-like architecture to synthesize the exact frequency with sub-picosecond jitter — far better than any toggle-based divider.\n\nFor educational projects where a few hundred ppm of frequency error is acceptable, a simple clock divider works: a 2-bit counter increments every system clock cycle and a register toggles every two counts, producing a 25 MHz square wave from 100 MHz. The resulting pixel clock is exactly 25.000 MHz (not 25.175 MHz), which modern LCD monitors with VGA inputs accept without complaint because they have wide frequency lock ranges. Avoid using this in professional designs — clock jitter from toggle-based dividers causes pixel placement errors at high resolutions.\n\nA critical synthesis consideration: the pixel clock should drive flip-flop clock inputs directly, never through combinational logic. In Xilinx FPGAs, global clock buffers (BUFG primitives) route clock signals with minimal skew across the entire device. Vivado automatically inserts BUFG when it recognises a clock driver; verify this in the post-synthesis schematic. If your design has multiple clock domains (e.g., 100 MHz system + 25 MHz pixel), add proper clock domain crossing (CDC) synchronisers on any signals passed between them.",
      },
      {
        type: "code",
        value:
`// ── VGA sync generator and pixel output ──
module vga_sync_gen (
  input  wire        pclk,      // 25 MHz pixel clock
  output reg  [9:0]  hcount,    // 0..799
  output reg  [9:0]  vcount,    // 0..524
  output wire        hsync,
  output wire        vsync,
  output wire        in_display // 1 during visible area
);

  // Horizontal counter
  always @(posedge pclk) begin
    if (hcount == 799) begin
      hcount <= 0;
      if (vcount == 524) vcount <= 0;
      else               vcount <= vcount + 1;
    end else hcount <= hcount + 1;
  end

  assign hsync      = ~((hcount >= 656) && (hcount < 752));
  assign vsync      = ~((vcount >= 490) && (vcount < 492));
  assign in_display = (hcount < 640) && (vcount < 480);
endmodule

// ── Top-level pixel routing ──
// Your pixel generator receives (hcount, vcount) and produces
// {pixel_r, pixel_g, pixel_b} — gated to zero during blanking.
assign vga_r = in_display ? pixel_r : 4'b0000;
assign vga_g = in_display ? pixel_g : 4'b0000;
assign vga_b = in_display ? pixel_b : 4'b0000;`,
      },
      {
        type: "image",
        value: "vga-frame-structure-diagram",
        alt: "VGA full frame diagram showing 525 total lines by 800 total columns, with the 640x480 visible area highlighted in the top-left, blank intervals shaded around it, HSYNC and VSYNC pulse positions annotated with line and pixel numbers",
      },
      {
        type: "note",
        value:
          "On the Basys 3, the VGA resistor DAC is not calibrated — the resistors have a 5% tolerance and the output impedance is not perfectly 75 Ω. This means colours may appear slightly different from their theoretical values, and you may see minor colour banding at the extremes of each channel. For colour-critical applications, use an external DAC module on a PMOD connector. For educational colour-bar and pattern generators, the built-in DAC is perfectly adequate.",
      },
      {
        type: "text",
        value:
          "With sync generation and blanking in place, you build pixel content generators as separate modules that take (hcount, vcount) as inputs and produce RGB values. This separation of concerns — sync timing vs. pixel content — keeps designs modular and reusable. Common pixel generators for learning projects include: checkerboard patterns (compare hcount[5] XOR vcount[5] for 32×32 squares), colour gradients (map hcount to red intensity and vcount to blue), text rendering (index a ROM containing 8×8 character bitmaps), sprite overlays (compare hcount/vcount against a sprite position register), and BRAM-backed framebuffers (store a full 640×480 image in BRAM and read it out pixel by pixel).\n\nA BRAM framebuffer deserves special attention. The Artix-7 XC7A35T on the Basys 3 contains 50 BRAM18 blocks, each storing 18 Kbits. A full 640×480 framebuffer at 12-bit colour requires 640 × 480 × 12 = 3,686,400 bits — far more than the available BRAM. Practical solutions reduce resolution (320×240 at 12-bit = 921,600 bits ≈ 51 BRAM18s — just within budget) or reduce colour depth (640×480 at 4-bit indexed colour with a 16-entry palette = 1,228,800 bits ≈ 68 BRAM18s — exceeds budget). For pixel animation or games, 320×240 with 12-bit colour is a sweet spot that fits in BRAM and gives visually pleasing results.\n\nFor the VGA controller to display flicker-free images, the BRAM read port must be synchronised to the pixel clock. A dual-port BRAM configuration lets one port be written (by the CPU or a DMA engine) while the other is read by the VGA scan-out engine simultaneously — a classic producer-consumer design that avoids tearing artefacts without explicit frame synchronisation logic.",
      },
      {
        type: "note",
        value:
          "When first bringing up a VGA design, start with a simple full-screen colour: drive vga_r = 4'hF, vga_g = 4'h0, vga_b = 4'h0 (full red) inside the in_display region. If the monitor shows a solid red screen with no rolling or tearing, your sync timing is correct. Then replace the fixed colour with your pattern generator. This 'hello world' approach isolates timing problems from content bugs.",
      },
      {
        type: "text",
        value:
          "Register-based pipelining is essential for high-quality VGA designs. If your pixel computation involves several stages of logic (BRAM lookup + palette conversion + sprite compositing), the combinational path may be too long to meet timing at 25 MHz — or worse, it meets timing marginally and fails at temperature extremes. The solution is to pipeline: register the (hcount, vcount) values at each stage and register the intermediate results. Remember that each pipeline stage adds one pixel clock of latency, so hcount and vcount must be delayed by the same number of stages as the pixel data to keep the sync signals aligned with the correct pixel position.\n\nA common source of VGA bugs is off-by-one errors in the blanking logic. If in_display uses strictly-less-than comparisons (hcount < 640), the 641st pixel in a row (hcount = 640) is correctly blanked. If you accidentally use less-than-or-equal (hcount <= 640), 641 visible pixels appear and the front porch shrinks by one — which may or may not be visible depending on the monitor's tolerance. Always double-check your boundary conditions against the official VGA timing specification.",
      },
    ],
    practice: {
      title: "VGA Color Bar Generator",
      description:
        "Design a VGA colour-bar generator for the Basys 3 that displays 8 equal vertical colour bars across the 640×480 screen at 60 Hz. The 8 bars (80 pixels each) must display in standard SMPTE colour-bar order: white, yellow, cyan, green, magenta, red, blue, black. Use SW[2:0] to shift the starting colour (rotate the colour order left by SW[2:0] positions, wrapping around). Use SW15 to toggle between colour bars and a moving-target mode: in moving-target mode, display a white 16×16 square whose horizontal position is driven by a free-running counter that moves one pixel per frame, bouncing at both edges. Display the frame counter (0–479) on the 7-segment display. Requirements: (1) Generate a 25 MHz pixel clock from 100 MHz using a 2-bit divider. (2) HSYNC and VSYNC must meet 640×480@60 Hz specification exactly. (3) RGB output must be zero during all blanking intervals. (4) SW changes must take effect on the next frame (no mid-frame glitches).",
      skills: ["VGA timing", "sync generation", "pixel addressing", "resistor DAC output", "BRAM-free pattern generation"],
      estimatedTime: "45 min",
      starterCode:
`module vga_color_bars (
  input  wire        clk,        // 100 MHz system clock
  input  wire [15:0] sw,         // SW[2:0]=colour offset, SW15=mode
  output wire        hsync,
  output wire        vsync,
  output wire [3:0]  vga_r,
  output wire [3:0]  vga_g,
  output wire [3:0]  vga_b
);

  // ── 640×480 @ 60 Hz timing parameters ──
  localparam H_VISIBLE = 640; localparam H_FRONT  = 16;
  localparam H_SYNC    = 96;  localparam H_BACK   = 48;
  localparam H_TOTAL   = 800;
  localparam V_VISIBLE = 480; localparam V_FRONT  = 10;
  localparam V_SYNC    = 2;   localparam V_BACK   = 33;
  localparam V_TOTAL   = 525;

  // ── 25 MHz pixel clock from 100 MHz: toggle every 2 system cycles ──
  reg [1:0] clk_div  = 0;
  reg       pclk     = 0;
  always @(posedge clk) begin
    clk_div <= clk_div + 1;
    if (clk_div == 2'd1) pclk <= ~pclk; // toggles at 25 MHz
  end

  // ── Horizontal and vertical counters ──
  reg [9:0] hcount = 0;
  reg [9:0] vcount = 0;

  always @(posedge pclk) begin
    if (hcount == H_TOTAL - 1) begin
      hcount <= 0;
      vcount <= (vcount == V_TOTAL - 1) ? 10'd0 : vcount + 1;
    end else hcount <= hcount + 1;
  end

  // ── Sync signals (active-low) ──
  assign hsync = ~((hcount >= H_VISIBLE + H_FRONT) &&
                   (hcount <  H_VISIBLE + H_FRONT + H_SYNC));
  assign vsync = ~((vcount >= V_VISIBLE + V_FRONT) &&
                   (vcount <  V_VISIBLE + V_FRONT + V_SYNC));

  wire in_display = (hcount < H_VISIBLE) && (vcount < V_VISIBLE);

  // ── SMPTE colour table (12-bit: {R, G, B} 4 bits each) ──
  // Index: 0=white, 1=yellow, 2=cyan, 3=green, 4=magenta, 5=red, 6=blue, 7=black
  reg [11:0] colour_table [0:7];
  initial begin
    colour_table[0] = 12'hFFF; // white
    colour_table[1] = 12'hFF0; // yellow
    colour_table[2] = 12'h0FF; // cyan
    colour_table[3] = 12'h0F0; // green
    colour_table[4] = 12'hF0F; // magenta
    colour_table[5] = 12'hF00; // red
    colour_table[6] = 12'h00F; // blue
    colour_table[7] = 12'h000; // black
  end

  // TODO: compute bar_index = (hcount / 80 + sw[2:0]) % 8
  //       Hint: use hcount[9:0] >> 6 as an approximation for /80,
  //       or use a lookup if you want exact 80-pixel boundaries.
  wire [2:0] bar_raw   = hcount[9:3]; // replace with correct division
  wire [2:0] bar_index = (bar_raw + sw[2:0]) % 8;

  // TODO: moving target mode (SW15=1)
  // - Free-running counter: increments target_x by 1 each frame (each VSYNC)
  // - Bounce at hcount=0 and hcount=624 (so 16-px square stays on screen)
  // - When (hcount >= target_x && hcount < target_x+16 &&
  //          vcount >= target_y && vcount < target_y+16): pixel = white
  // - Else: pixel = colour bar as normal

  reg [9:0]  target_x = 0;
  reg        vsync_prev = 1;
  always @(posedge pclk) begin
    vsync_prev <= vsync;
    // TODO: on vsync rising edge, update target_x with bounce logic
  end

  // ── Pixel colour selection ──
  wire [11:0] bar_colour    = colour_table[bar_index];
  reg  [11:0] pixel_colour;
  always @(*) begin
    if (sw[15]) begin
      // TODO: moving target mode
      pixel_colour = bar_colour; // placeholder — replace with target logic
    end else begin
      pixel_colour = bar_colour;
    end
  end

  // ── RGB output gated by blanking ──
  assign vga_r = in_display ? pixel_colour[11:8] : 4'b0;
  assign vga_g = in_display ? pixel_colour[7:4]  : 4'b0;
  assign vga_b = in_display ? pixel_colour[3:0]  : 4'b0;

endmodule`,
    },
  },
];

// ─────────────────────────────────────────────
// Course 8: Verification & Testbench
// ─────────────────────────────────────────────

export const course8Modules: ModuleData[] = [
  // ── Module 1: Directed & Constrained-Random Testing ──
  {
    id: "directed-random-testing",
    title: "Directed and Constrained-Random Testing",
    duration: "~100 min",
    xp: 230,
    order: 1,
    theory: [
      {
        type: "text",
        value:
          "Verification is the process of proving that your design does what its specification says it should do — in all cases, not just the cases you happened to simulate. It is notoriously difficult: a 16-bit adder has 2³² possible input combinations; even simulating one vector per nanosecond would take over 4 seconds. A 32-bit processor with memory has a functionally infinite state space. Yet hardware bugs that slip through to silicon cost millions of dollars to respin, and bugs that reach FPGA bitstreams in deployed products can be exploited or cause silent data corruption. This is why the semiconductor industry devotes roughly 70% of its engineering effort to verification.\n\nThe two foundational strategies are directed testing and random testing, and every professional verification environment combines both. Directed testing exercises specific, hand-chosen scenarios: the designer thinks 'what are the dangerous corner cases?' and writes vectors to hit them directly. Overflow at arithmetic boundaries, the empty and full states of a FIFO, the exact cycle when two events coincide — these are the scenarios that bugs typically hide in, and a skilled engineer can target them precisely with directed tests. The weakness of directed testing is scalability: as designs grow in complexity, the number of corner cases grows combinatorially and human intuition alone cannot enumerate them all.\n\nRandom testing delegates stimulus generation to an automated random number generator. The testbench applies thousands or millions of random inputs, and a self-checking model verifies the output. Random testing excels at finding bugs in scenarios the designer never imagined — the unexpected interaction between two features, or the edge case that only occurs at a specific arithmetic value the designer never tried manually. Its weakness is coverage blindness: pure random testing may not hit narrow corners (like the one-in-65536 input that triggers overflow) within a reasonable simulation time. The synthesis of both approaches — seeded, constrained random testing with directed corner-case augmentation — is the industry gold standard.",
      },
      {
        type: "image",
        value: "verification-coverage-comparison-diagram",
        alt: "Side-by-side bar chart comparing directed testing vs random testing on two axes: corner case coverage (directed scores higher) and input space coverage (random scores higher), with a third bar showing constrained-random combining both strengths",
      },
      {
        type: "code",
        value:
`// ── Directed test: 8-bit adder corner cases ──
// These 8 vectors target the most dangerous arithmetic boundaries.
\`timescale 1ns/1ps
module tb_adder_directed;
  reg  [7:0] a, b;
  wire [8:0] sum;        // 9-bit output captures carry
  reg  [8:0] expected;
  integer    fail = 0;

  adder_8bit dut (.a(a), .b(b), .sum(sum));

  task check_add;
    input [7:0] ta, tb;
    input [8:0] exp;
    begin
      a = ta; b = tb; #10;
      if (sum !== exp) begin
        $error("FAIL: %0d + %0d = %0d (expected %0d)", ta, tb, sum, exp);
        fail = fail + 1;
      end
    end
  endtask

  initial begin
    // Corner cases: zero, max, overflow, all ones, powers of 2
    check_add(8'h00, 8'h00, 9'h000); // 0 + 0 = 0
    check_add(8'hFF, 8'h00, 9'h0FF); // max + 0 = max
    check_add(8'hFF, 8'h01, 9'h100); // overflow: carry-out
    check_add(8'h80, 8'h80, 9'h100); // MSB + MSB = carry
    check_add(8'h7F, 8'h01, 9'h080); // signed overflow boundary
    check_add(8'h55, 8'hAA, 9'h0FF); // alternating bits
    check_add(8'h01, 8'h01, 9'h002); // minimal non-zero
    check_add(8'hFF, 8'hFF, 9'h1FE); // max + max
    if (fail == 0) $display("All directed tests PASSED");
    $finish;
  end
endmodule`,
      },
      {
        type: "text",
        value:
          "Random testing requires a reference model — a software implementation of the same function that you trust to be correct — against which DUT outputs are compared. For simple arithmetic units, the reference model is trivial: the expected sum of a and b is just a + b in the testbench language (Verilog integer arithmetic). For more complex blocks like FIFOs, memories, or protocol engines, the reference model may be a higher-level behavioral description written in Verilog tasks, or even a C model linked via DPI (Direct Programming Interface in SystemVerilog).\n\nThe random stimulus loop applies N test vectors, calling the DUT and the reference model for each, and compares results. An integer pass counter and fail counter accumulate results; a final `$display` reports statistics. This structure scales easily: changing 500 to 50000 in the loop bound gives ten times more coverage with zero additional engineering effort. When a failure is found, the testbench should print the exact inputs, actual output, and expected output — enough information to reproduce the failure and understand the bug without re-running the simulation.\n\nSeed control is essential for productive random testing. Verilog's `$urandom(seed)` initialises the pseudo-random number generator to a specific starting point; every subsequent `$urandom` call produces a deterministic sequence from that seed. When your nightly regression run finds a failure, the build system logs the seed. Your debug session the next morning can replay the exact sequence of random vectors that exposed the bug, turning a seemingly non-reproducible failure into a completely deterministic one. Always log the seed at the start of every simulation run.",
      },
      {
        type: "code",
        value:
`// ── Self-checking constrained-random testbench ──
// Tests all 5 ALU ops; constrains b to avoid division-by-zero
integer i, seed;
reg [7:0]  a_r, b_r;
reg [2:0]  op_r;
reg [7:0]  exp_r;
reg [7:0]  got_r;
integer    pass_cnt, fail_cnt;

function [7:0] ref_alu;
  input [7:0] fa, fb;
  input [2:0] fop;
  case (fop)
    3'd0: ref_alu = fa + fb;
    3'd1: ref_alu = fa - fb;
    3'd2: ref_alu = fa & fb;
    3'd3: ref_alu = fa | fb;
    3'd4: ref_alu = fa ^ fb;
    default: ref_alu = 8'hXX;
  endcase
endfunction

initial begin
  seed = 42;  // fixed seed — log this in your CI system
  $urandom(seed);
  pass_cnt = 0; fail_cnt = 0;
  $display("Random seed: %0d", seed);

  for (i = 0; i < 2000; i = i + 1) begin
    a_r  = $urandom_range(0, 255);
    b_r  = $urandom_range(0, 255);
    op_r = $urandom_range(0, 4);   // only valid opcodes
    a = a_r; b = b_r; op = op_r;
    #10;
    exp_r = ref_alu(a_r, b_r, op_r);
    got_r = result;
    if (got_r === exp_r) pass_cnt = pass_cnt + 1;
    else begin
      $error("[%0d] FAIL op=%0d a=0x%02h b=0x%02h got=0x%02h exp=0x%02h",
             i, op_r, a_r, b_r, got_r, exp_r);
      fail_cnt = fail_cnt + 1;
    end
  end
  $display("RESULT: %0d/%0d passed", pass_cnt, pass_cnt + fail_cnt);
  if (fail_cnt == 0) $display("ALL TESTS PASSED");
  $finish;
end`,
      },
      {
        type: "note",
        value:
          "Always log your random seed at the start of every simulation run. When a CI pipeline reports a failure, the logged seed lets you reproduce the exact sequence of random vectors locally for debugging. Without seed logging, a random test failure becomes nearly impossible to reproduce — and an irreproducible bug is nearly impossible to fix.",
      },
      {
        type: "text",
        value:
          "Constrained-random testing narrows the random space to regions that are more likely to contain interesting behaviour. Pure random testing of a 16-bit accumulator might test values 1000 through 64000 thousands of times while almost never hitting 0, 1, 65534, or 65535 — precisely the values most likely to expose arithmetic bugs. Constrained random testing uses `$urandom_range(min, max)` to target boundary regions: generate 30% of values in [0, 10], 30% in [245, 255], and 40% uniformly across [11, 244]. This biasing strategy, sometimes called 'corner-weight', dramatically improves the efficiency of random testing.\n\nFor more complex scenarios, you can build a constraint solver in plain Verilog by structuring your randomisation loop. For a FIFO testbench, you might constrain: 20% chance of filling the FIFO to capacity, 20% chance of draining to empty, 60% chance of random partial fill/drain. This ensures the critical corner states (full, empty, one-from-full, one-from-empty) are exercised regularly even across billions of random transactions. In SystemVerilog, the `rand` and `constraint` keywords automate this process using a built-in constraint solver, but the principle is the same whether you implement it manually or use language features.\n\nA final important technique is coverage closure: after running your random testbench, measure which inputs, opcodes, or state transitions were actually exercised. If your coverage report shows that opcode 3 (OR) was only tested 12 times in 2000 vectors, add directed tests that specifically exercise OR with all interesting operand combinations. Coverage measurement transforms 'I ran a lot of tests' into 'I can prove which scenarios were tested and which were not'.",
      },
      {
        type: "warning",
        value:
          "Do not use `$random` (the older 32-bit signed Verilog function) for new testbenches — it has poor statistical properties and produces negative values that require masking. Use `$urandom` (unsigned, 32-bit) or `$urandom_range(max, min)` instead. In Icarus Verilog, both are available. In Vivado simulator (xsim), `$urandom_range` is the recommended form.",
      },
    ],
    practice: {
      title: "Testbench: ALU Directed + Random Verification",
      description:
        "Write a complete testbench for a provided 8-bit ALU module that supports five operations: ADD (op=0), SUB (op=1), AND (op=2), OR (op=3), XOR (op=4). The ALU has an 8-bit result output and a carry_out flag. Your testbench must: (1) Run at least 15 directed corner-case vectors covering zero operands, max values, carry-out conditions, and signed overflow boundaries for each operation. (2) Run 1000 constrained-random vectors with seed 42, with 25% of operands drawn from the boundary set {0, 1, 127, 128, 254, 255}. (3) Be fully self-checking using a Verilog reference model function, printing PASS or detailed FAIL messages for each vector. (4) Report final statistics: total vectors, pass count, fail count, and percentage pass. (5) Track opcode coverage — how many times each of the 5 opcodes was tested — and print the count at the end. No hardware synthesis required; this is a pure simulation exercise.",
      skills: [
        "testbench authoring",
        "directed testing",
        "constrained-random stimulus",
        "self-checking verification",
        "reference model",
        "opcode coverage tracking",
      ],
      estimatedTime: "40 min",
      starterCode:
`// ── DUT: simple_alu.v (provided — do not modify) ──
// module simple_alu(
//   input  [7:0] a, b,
//   input  [2:0] op,         // 0=ADD, 1=SUB, 2=AND, 3=OR, 4=XOR
//   output reg [7:0] result,
//   output reg       carry_out
// );

// ── Testbench ──
\`timescale 1ns/1ps
module tb_simple_alu;

  // ── DUT signals ──
  reg  [7:0] a, b;
  reg  [2:0] op;
  wire [7:0] result;
  wire       carry_out;

  simple_alu dut (.a(a), .b(b), .op(op),
                  .result(result), .carry_out(carry_out));

  // ── Reference model ──
  // Returns {carry_out_expected, result_expected} as a 9-bit value
  function [8:0] ref_model;
    input [7:0] fa, fb;
    input [2:0] fop;
    reg [8:0] tmp;
    begin
      case (fop)
        3'd0: tmp = {1'b0, fa} + {1'b0, fb};        // ADD with carry
        3'd1: tmp = {1'b0, fa} - {1'b0, fb};        // SUB (borrow in carry_out)
        3'd2: tmp = {1'b0, fa & fb};                // AND (no carry)
        3'd3: tmp = {1'b0, fa | fb};                // OR  (no carry)
        3'd4: tmp = {1'b0, fa ^ fb};                // XOR (no carry)
        default: tmp = 9'bx;
      endcase
      ref_model = tmp;
    end
  endfunction

  // ── Statistics ──
  integer pass_cnt, fail_cnt;
  integer op_count [0:4];    // opcode coverage
  integer i, j;

  // ── Boundary value set for constrained-random ──
  reg [7:0] boundaries [0:5];
  initial begin
    boundaries[0] = 8'd0;
    boundaries[1] = 8'd1;
    boundaries[2] = 8'd127;
    boundaries[3] = 8'd128;
    boundaries[4] = 8'd254;
    boundaries[5] = 8'd255;
  end

  // ── Check task ──
  task check;
    input [7:0] ta, tb;
    input [2:0] top;
    reg [8:0] exp, got;
    begin
      a = ta; b = tb; op = top; #10;
      exp = ref_model(ta, tb, top);
      got = {carry_out, result};
      op_count[top] = op_count[top] + 1;
      if (got === exp) begin
        pass_cnt = pass_cnt + 1;
      end else begin
        $error("FAIL op=%0d a=0x%02h b=0x%02h | got={co=%b,r=0x%02h} exp={co=%b,r=0x%02h}",
               top, ta, tb, got[8], got[7:0], exp[8], exp[7:0]);
        fail_cnt = fail_cnt + 1;
      end
    end
  endtask

  // ── Helper: pick a value — 25% chance from boundary set ──
  function [7:0] pick_val;
    input dummy; // Verilog requires at least one input
    reg [7:0] v;
    begin
      if ($urandom_range(0, 3) == 0)       // 25% boundary
        v = boundaries[$urandom_range(0, 5)];
      else
        v = $urandom_range(0, 255);         // 75% uniform
      pick_val = v;
    end
  endfunction

  initial begin
    // Initialise
    $urandom(42);   // fixed seed — always log this!
    $display("Seed: 42");
    pass_cnt = 0; fail_cnt = 0;
    for (i = 0; i < 5; i = i + 1) op_count[i] = 0;

    // ── DIRECTED TESTS (at least 15) ──
    // ADD corner cases
    check(8'h00, 8'h00, 3'd0); // 0 + 0
    check(8'hFF, 8'h01, 3'd0); // overflow: carry-out
    check(8'h7F, 8'h01, 3'd0); // signed overflow boundary
    check(8'hFF, 8'hFF, 3'd0); // max + max
    // SUB corner cases
    check(8'h00, 8'h00, 3'd1); // 0 - 0
    check(8'h00, 8'h01, 3'd1); // borrow: 0 - 1
    check(8'hFF, 8'hFF, 3'd1); // max - max = 0
    check(8'h80, 8'h01, 3'd1); // MSB boundary subtract
    // AND corner cases
    check(8'hFF, 8'h00, 3'd2); // all-ones AND all-zeros
    check(8'hAA, 8'h55, 3'd2); // alternating-bits AND complement
    // OR corner cases
    check(8'h00, 8'h00, 3'd3); // OR zeros
    check(8'hAA, 8'h55, 3'd3); // OR complements → all ones
    // XOR corner cases
    check(8'hFF, 8'hFF, 3'd4); // XOR self → zero
    check(8'h00, 8'hFF, 3'd4); // XOR with all-ones → invert
    check(8'hA5, 8'h5A, 3'd4); // XOR alternating patterns

    // ── CONSTRAINED-RANDOM TESTS (1000 vectors) ──
    for (i = 0; i < 1000; i = i + 1) begin
      check(pick_val(0), pick_val(0), $urandom_range(0, 4));
    end

    // ── RESULTS ──
    $display("─────────────────────────────────");
    $display("RESULT: %0d pass, %0d fail / %0d total (%0d%%)",
             pass_cnt, fail_cnt, pass_cnt + fail_cnt,
             pass_cnt * 100 / (pass_cnt + fail_cnt));
    $display("Opcode coverage:");
    for (j = 0; j < 5; j = j + 1)
      $display("  op[%0d]: %0d tests", j, op_count[j]);
    if (fail_cnt == 0) $display("*** ALL TESTS PASSED ***");
    $finish;
  end

endmodule`,
    },
  },

  // ── Module 2: Assertions & Coverage ─────────
  {
    id: "assertions-coverage",
    title: "Assertions and Coverage-Driven Verification",
    duration: "~100 min",
    xp: 230,
    order: 2,
    theory: [
      {
        type: "text",
        value:
          "An assertion is an executable specification: a statement embedded in your RTL or testbench that checks a condition which must always (or never) be true. If the condition is violated during simulation, the assertion fires an error, halting the simulation or logging a failure. Assertions serve three distinct purposes: they document design intent in machine-checkable form (a comment that can never be outdated), they catch bugs at the point of failure rather than downstream when symptoms become visible, and they accelerate debug by precisely identifying which invariant was violated rather than requiring the engineer to trace backward from corrupted output.\n\nVerilog 2001 lacks formal assertion syntax, so in pure Verilog we simulate assertions using `always` blocks with `$error` calls. The pattern is: on every clock edge, check the condition; if it fails, call `$error` with a descriptive message including the simulation time. This is called an immediate assertion — it is evaluated at a specific point in simulation time and checks a combinational expression, not a temporal sequence. Immediate assertions are sufficient for checking steady-state invariants: 'the FIFO's full and empty flags must never both be asserted simultaneously', or 'the counter must never exceed MAX'.\n\nSystemVerilog introduced concurrent assertions — written with `assert property` — which are evaluated on every clock edge and can express temporal sequences. A concurrent assertion like `req |-> ##[1:3] ack` states that whenever req is high, ack must become high within 1 to 3 clock cycles. These are synthesisable (in tools like Cadence JasperGold or Synopsys VC Formal) and form the basis of formal verification. Even in simulation, concurrent assertions provide much richer protocol checking than immediate assertions alone. Vivado's xsim simulator supports a subset of SVA (SystemVerilog Assertions), and Icarus Verilog supports basic immediate assertion syntax.",
      },
      {
        type: "image",
        value: "assertion-firing-timeline-diagram",
        alt: "Waveform diagram showing req signal going high at cycle 5, then ack going high at cycle 7 (within the 1-3 cycle window), with a green check annotation. A second scenario shows ack not arriving until cycle 9 (outside the window), with a red assertion-failure annotation at cycle 9",
      },
      {
        type: "code",
        value:
`// ── Immediate assertions in Verilog testbench ──
// Pattern: check invariants on every clock edge

// Example 1: FIFO full/empty mutual exclusion
always @(posedge clk) begin
  if (fifo_full && fifo_empty)
    $error("[%0t] ASSERTION FAILED: full and empty both asserted", $time);
end

// Example 2: counter never exceeds MAX
always @(posedge clk) begin
  if (counter > MAX_VALUE)
    $error("[%0t] ASSERTION FAILED: counter=%0d exceeds MAX=%0d",
           $time, counter, MAX_VALUE);
end

// Example 3: valid data stability (data must not change while valid && !ready)
reg [7:0] prev_data;
always @(posedge clk) begin
  if (valid && !ready && (data !== prev_data) && ($time > 0))
    $error("[%0t] ASSERTION FAILED: data changed while valid=1 ready=0", $time);
  prev_data <= data;
end

// Example 4: SystemVerilog concurrent assertion (if tool supports SVA)
// assert property (@(posedge clk) disable iff (rst)
//   valid |-> ##[1:5] ready)
// else $error("Handshake timeout: ready not received within 5 cycles");`,
      },
      {
        type: "text",
        value:
          "Code coverage is a metric that quantifies how much of the design's RTL was exercised during simulation. The most commonly reported coverage types are: line coverage (what percentage of Verilog statements were executed), branch coverage (what percentage of if/else and case branches were taken in both directions), expression coverage (what percentage of sub-expressions evaluated to both 0 and 1), toggle coverage (what percentage of signals switched from 0→1 and from 1→0 at least once), and FSM state/transition coverage (what percentage of state machine states and arcs were visited). Vivado's xsim reports all of these; open-source tools like Icarus Verilog + GTKWave require external scripts or third-party tools (e.g., Verilator with `--coverage`).\n\nCode coverage measures what was simulated, not what is correct. 100% line coverage with zero assertions would mean every line ran but nobody checked whether the outputs were right. Conversely, a thorough self-checking testbench with only 40% branch coverage means half the design's control logic was never exercised — bugs hiding in untested branches will reach production. Professional verification uses both: assertions and a reference model prove correctness for tested scenarios, while coverage metrics prove that the right scenarios were tested.\n\nCoverage closure is the iterative process of running tests, measuring coverage, identifying gaps, writing targeted tests to close gaps, and repeating until all coverage goals are met. A typical project sets a coverage goal (e.g., 95% branch coverage, 100% FSM transition coverage) in a verification plan before coding begins. The plan lists which scenarios must be covered by directed tests vs. random tests, what the pass criteria are, and who signs off on verification completion before the design is submitted for fabrication or deployment.",
      },
      {
        type: "code",
        value:
`// ── Functional coverage: manual counting in Verilog ──
// Track interesting scenarios; report at end of simulation.
// This approximates SystemVerilog covergroups in plain Verilog.

// Coverage bins for opcode testing
integer cov_op    [0:4];   // count per opcode
integer cov_a_zero;        // count when a==0
integer cov_b_zero;        // count when b==0
integer cov_carry_out;     // count when carry_out fired
integer cov_both_max;      // count when a==FF && b==FF

initial begin
  cov_a_zero = 0; cov_b_zero = 0;
  cov_carry_out = 0; cov_both_max = 0;
  cov_op[0]=0; cov_op[1]=0; cov_op[2]=0; cov_op[3]=0; cov_op[4]=0;
end

always @(posedge clk) begin
  if (test_valid) begin
    if (op <= 4) cov_op[op]     <= cov_op[op] + 1;
    if (a == 0)  cov_a_zero     <= cov_a_zero + 1;
    if (b == 0)  cov_b_zero     <= cov_b_zero + 1;
    if (carry_out) cov_carry_out <= cov_carry_out + 1;
    if (a == 8'hFF && b == 8'hFF) cov_both_max <= cov_both_max + 1;
  end
end

// Print coverage report at simulation end
final begin
  $display("\\n── Functional Coverage Report ──");
  $display("Op coverage: ADD=%0d SUB=%0d AND=%0d OR=%0d XOR=%0d",
           cov_op[0], cov_op[1], cov_op[2], cov_op[3], cov_op[4]);
  $display("a==0: %0d | b==0: %0d | carry_out: %0d | both_max: %0d",
           cov_a_zero, cov_b_zero, cov_carry_out, cov_both_max);
end`,
      },
      {
        type: "note",
        value:
          "Aim for 100% FSM transition coverage before committing any state machine to synthesis. Every unvisited transition is a control-flow path that was never verified. These paths often harbour the 'impossible' bugs that only manifest in field deployments when a rare input sequence drives the machine into an unverified state.",
      },
      {
        type: "text",
        value:
          "Interface assertions are a powerful application of assertion-based verification specifically targeted at protocol correctness. Instead of checking individual signals in isolation, you write assertions that verify the complete handshake protocol between two modules. A ready/valid handshake protocol, for example, has several invariants: (1) once valid is asserted, data must not change until ready is asserted; (2) if the receiver is not ready, valid must remain asserted; (3) a transfer only occurs when both valid and ready are high simultaneously; (4) after a transfer, the sender may deassert valid immediately or hold it for the next transaction. Writing assertions for all four invariants and binding them to both the sender and receiver simultaneously catches any module that violates its protocol contract, regardless of which side introduced the bug.\n\nIn a Basys 3 design, interface assertions are most valuable for verifying the handshake between your application logic and a UART TX module (ensuring you don't send a new byte while the previous one is still transmitting), or between your pixel generator and the VGA sync module (ensuring no pixel data is output during blanking). These boundaries are where subtle timing bugs hide, and assertions make the protocol contract explicit and machine-checkable.\n\nAssertion libraries are collections of pre-written protocol checkers for standard interfaces (AHB, AXI, APB, Wishbone, etc.) that you can instantiate in your testbench or bind to DUT ports. Even without a formal library, spending 30 minutes writing 5-10 assertions for your key interfaces is one of the highest-leverage investments in any verification effort. Each assertion you write is a bug you will catch automatically rather than discovering in hardware bring-up.",
      },
      {
        type: "warning",
        value:
          "Coverage numbers can be misleading. 100% line coverage means every line of Verilog ran at least once — but it does not mean every line ran with the correct data. A bug in an adder that only manifests when both operands are zero might be hidden by 100% coverage if your testbench drove zero values through the adder while checking the output against a broken reference model. Coverage is a necessary but not sufficient condition for correctness. Pair high coverage with a mathematically correct reference model and comprehensive assertions.",
      },
    ],
    practice: {
      title: "Assertion-Based Testbench for UART TX",
      description:
        "Write a complete assertion-based testbench for the UART TX module from Course 7 (Module 1). The UART TX module has ports: clk (100 MHz), send (1-cycle pulse), data[7:0] (byte to send), tx (serial output), tx_done (completion strobe). Your testbench must: (1) Assert that the start bit (tx=0) lasts exactly CLKS_PER_BIT clock cycles — no more, no less. (2) Assert that each of the 8 data bits lasts exactly CLKS_PER_BIT clock cycles and matches the corresponding bit of the input byte (LSB-first). (3) Assert that the stop bit (tx=1) lasts at least CLKS_PER_BIT cycles. (4) Assert that tx_done pulses for exactly 1 clock cycle per transmitted byte. (5) Assert that the TX line remains high (idle) between frames. (6) Send at least 12 directed byte values: 0x00, 0xFF, 0xAA, 0x55, 0x0F, 0xF0, 0x01, 0x80, 0x7F, 0xFE, 0xA5, 0x3C. (7) Send 30 random bytes (seed 99). (8) Track byte-value coverage: how many distinct values (0x00–0xFF) were transmitted, and report as a percentage at the end.",
      skills: [
        "assertion writing",
        "temporal sequence checking",
        "bit-level protocol verification",
        "functional coverage tracking",
        "UART protocol verification",
      ],
      estimatedTime: "45 min",
      starterCode:
`\`timescale 1ns/1ps
module tb_uart_tx;

  // ── Parameters ──
  parameter CLKS_PER_BIT  = 10416;         // 9600 baud @ 100 MHz
  parameter CLK_PERIOD_NS = 10;            // 100 MHz → 10 ns per cycle
  parameter BIT_PERIOD_NS = CLKS_PER_BIT * CLK_PERIOD_NS; // 104160 ns

  // ── DUT signals ──
  reg        clk      = 0;
  reg        send     = 0;
  reg  [7:0] tx_byte  = 0;
  wire       uart_tx;
  wire       tx_done;

  always #(CLK_PERIOD_NS/2) clk = ~clk;   // 100 MHz clock

  uart_tx #(.CLKS_PER_BIT(CLKS_PER_BIT))
    dut (.clk(clk), .send(send), .data(tx_byte),
         .tx(uart_tx), .done(tx_done));

  // ── Coverage: track which byte values were transmitted ──
  reg       byte_hit  [0:255];
  integer   i, j;
  initial for (i = 0; i < 256; i = i + 1) byte_hit[i] = 0;

  // ── Assertion: TX idle high between frames ──
  // After tx_done, tx must return to 1 within 2 cycles
  reg  tx_done_prev = 0;
  always @(posedge clk) begin
    tx_done_prev <= tx_done;
    // After done, give 2 cycles grace then check idle
    if (tx_done_prev && !send) begin
      // TX should be high (idle) now
      if (uart_tx !== 1'b1)
        $error("[%0t] ASSERTION FAILED: TX not idle after tx_done", $time);
    end
  end

  // ── Task: send one byte and verify all frame timing assertions ──
  task send_and_verify;
    input [7:0] data_in;
    integer     bit_i;
    integer     cnt;
    reg [7:0]   expected_bits;
    begin
      expected_bits = data_in;

      // ── Trigger TX ──
      tx_byte = data_in;
      @(posedge clk); #1;
      send = 1;
      @(posedge clk); #1;
      send = 0;

      // ── Wait for start bit (TX falls low) ──
      // TX should go low within 2 clock cycles of send
      cnt = 0;
      while (uart_tx !== 1'b0 && cnt < 5) begin
        @(posedge clk); cnt = cnt + 1;
      end
      if (uart_tx !== 1'b0)
        $error("[%0t] ASSERTION FAILED: start bit never asserted for data=0x%02h",
               $time, data_in);

      // ── Assert start bit lasts exactly CLKS_PER_BIT cycles ──
      // TODO: count clock cycles while uart_tx==0 (the start bit)
      // Assert count == CLKS_PER_BIT (±1 cycle tolerance for sampling)
      cnt = 0;
      while (uart_tx === 1'b0) begin
        @(posedge clk); cnt = cnt + 1;
        if (cnt > CLKS_PER_BIT + 2)
          $error("[%0t] ASSERTION FAILED: start bit too long (%0d cycles), data=0x%02h",
                 $time, cnt, data_in);
      end
      if (cnt < CLKS_PER_BIT - 2 || cnt > CLKS_PER_BIT + 2)
        $error("[%0t] ASSERTION FAILED: start bit width=%0d, expected=%0d, data=0x%02h",
               $time, cnt, CLKS_PER_BIT, data_in);

      // ── Assert each data bit ──
      // TODO: for each of 8 bits (LSB first):
      //   - sample uart_tx at center of bit period
      //   - assert uart_tx === expected_bits[bit_i]
      //   - count width of each bit and assert == CLKS_PER_BIT ± 2
      for (bit_i = 0; bit_i < 8; bit_i = bit_i + 1) begin
        // TODO: implement bit verification for bit bit_i
        // Hint: wait CLKS_PER_BIT/2 cycles, sample, then wait CLKS_PER_BIT/2 more
        @(posedge clk); // placeholder — replace with full implementation
      end

      // ── Assert stop bit (TX high) for at least CLKS_PER_BIT cycles ──
      // TODO: verify uart_tx === 1'b1 for at least CLKS_PER_BIT cycles

      // ── Assert tx_done pulses exactly once ──
      // TODO: wait for tx_done, assert it lasts exactly 1 cycle

      // ── Update coverage ──
      byte_hit[data_in] = 1;

    end
  endtask

  // ── Directed byte values ──
  reg [7:0] directed_bytes [0:11];
  initial begin
    directed_bytes[0]  = 8'h00;
    directed_bytes[1]  = 8'hFF;
    directed_bytes[2]  = 8'hAA;
    directed_bytes[3]  = 8'h55;
    directed_bytes[4]  = 8'h0F;
    directed_bytes[5]  = 8'hF0;
    directed_bytes[6]  = 8'h01;
    directed_bytes[7]  = 8'h80;
    directed_bytes[8]  = 8'h7F;
    directed_bytes[9]  = 8'hFE;
    directed_bytes[10] = 8'hA5;
    directed_bytes[11] = 8'h3C;
  end

  integer covered;
  initial begin
    $urandom(99);   // fixed seed — log this
    $display("Seed: 99 | CLKS_PER_BIT=%0d", CLKS_PER_BIT);

    // ── Directed tests ──
    $display("Running 12 directed byte tests...");
    for (i = 0; i < 12; i = i + 1)
      send_and_verify(directed_bytes[i]);

    // ── Random tests ──
    $display("Running 30 random byte tests...");
    for (i = 0; i < 30; i = i + 1)
      send_and_verify($urandom_range(0, 255));

    // ── Coverage report ──
    covered = 0;
    for (i = 0; i < 256; i = i + 1)
      if (byte_hit[i]) covered = covered + 1;
    $display("─────────────────────────────────");
    $display("Byte-value coverage: %0d / 256 (%0d%%)",
             covered, covered * 100 / 256);
    $display("Total unique values transmitted: %0d", covered);
    $display("Simulation complete.");
    $finish;
  end

endmodule`,
    },
  },

  // ── Module 3: Simulation vs. Synthesis Mismatches ──
  {
    id: "sim-synth-mismatch",
    title: "Simulation vs. Synthesis Mismatches",
    duration: "~100 min",
    xp: 240,
    order: 3,
    theory: [
      {
        type: "text",
        value:
          "Simulation and synthesis are two fundamentally different processes applied to the same Verilog source code, and they can produce radically different behaviour. A simulator is a software interpreter that models every aspect of Verilog semantics — including undefined values (X), high-impedance states (Z), delta-cycle scheduling, and `initial` blocks. A synthesis tool is a compiler that translates Verilog into a netlist of real logic gates and flip-flops. Real hardware has no concept of 'simulation time', 'initial values' (except FPGA-specific init attributes), or 'X propagation'. When the simulator's idealised model diverges from the synthesiser's hardware model, you have a simulation-synthesis mismatch — your simulation passes but your hardware fails, or vice versa.\n\nMismatches are particularly insidious because they pass your verification step and only manifest on real hardware. On a Basys 3, a mismatch might mean: a counter that simulates correctly but starts in a random state after programming (because `initial` blocks are not honoured by the Artix-7 flip-flops without proper reset), an FSM that simulates clean transitions but infers latches in hardware causing glitchy state hold behaviour, or an arithmetic unit where blocking vs. non-blocking assignment differences cause the synthesised circuit to compute a different value than simulated. These bugs can take days to diagnose if you don't know where to look.\n\nFortunately, every class of sim/synth mismatch has a known cause and a known cure. Learning to recognise the four major categories — blocking/non-blocking mixing, incomplete sensitivity lists, incomplete case/if statements, and X-initialisation — and always applying the corresponding fix is the single most effective habit a digital designer can develop. The Verilog coding guidelines that prevent mismatches are not arbitrary style rules; they reflect decades of hard-won experience from designs that failed in silicon.",
      },
      {
        type: "image",
        value: "sim-synth-mismatch-categories-diagram",
        alt: "Four-quadrant diagram showing the main simulation-synthesis mismatch categories: top-left shows blocking vs non-blocking assignment with a clock edge and two flip-flops; top-right shows incomplete sensitivity list with combinational logic; bottom-left shows incomplete case statement inferring a latch; bottom-right shows X initialisation with an FSM in an unknown starting state",
      },
      {
        type: "code",
        value:
`// ── MISMATCH 1: Blocking vs. non-blocking in clocked always ──
// The root cause: blocking assignments (=) update variables immediately
// within the current time step. Non-blocking assignments (<=) schedule
// their update for the end of the current time step.
// In a clocked always block, NEVER mix them.

// BAD — sim and synth see different hardware:
always @(posedge clk) begin
  a = b;          // blocking: 'a' updates immediately in this time step
  c <= a + 1;     // non-blocking: reads the NEW 'a' in sim,
                  // but synthesised flop for 'c' sees OLD 'a' (before edge)
end
// Result: simulation has one pipe stage; synthesis has zero (c = b+1)

// GOOD — use only non-blocking in clocked blocks:
always @(posedge clk) begin
  a <= b;         // registered: a gets b at next clock edge
  c <= b + 1;     // c gets b+1 at next clock edge (consistent with synthesis)
end
// Both sim and synth see: a' = b, c' = b+1 (two independent registers)`,
      },
      {
        type: "text",
        value:
          "Incomplete sensitivity lists are a legacy issue from Verilog-1995. In that standard, combinational `always` blocks must explicitly list every signal they read: `always @(a or b or sel)`. If you forget a signal — say, you write `always @(a or b)` but the block also reads `sel` — the simulator will only re-evaluate the block when `a` or `b` changes. If `sel` changes while `a` and `b` are stable, the simulator will not update the output. The synthesiser, however, always builds combinational logic sensitive to all its inputs — it physically cannot ignore an input. The resulting mismatch is that your simulation shows a stale output but hardware immediately updates.\n\nThe fix is universal and trivial: always use `always @(*)` (Verilog-2001) or `always_comb` (SystemVerilog). The `@(*)` construct tells the simulator to automatically infer the sensitivity list from all signals read within the block — exactly what the synthesiser does. There is no reason to ever write an explicit sensitivity list in modern Verilog. If you inherit legacy code with explicit lists, consider it a code smell worth fixing even if the specific logic happens to work correctly.\n\nSimilarly, sequential always blocks should always be written as `always @(posedge clk)` or `always @(posedge clk or posedge rst)` for asynchronous reset. Never put data signals in a clocked sensitivity list — this creates level-sensitive latches, not flip-flops, and is a synthesis mismatch waiting to happen.",
      },
      {
        type: "code",
        value:
`// ── MISMATCH 2: Incomplete sensitivity list ──

// BAD: missing 'mode' and 'load_val' in sensitivity list
always @(count) begin         // only triggers when count changes!
  case (mode)
    2'd0: display = count;
    2'd1: display = count + 1;
    2'd2: display = count - 1;
    2'd3: display = load_val;  // load_val not in sensitivity list
  endcase
end
// Sim bug: changing SW (mode/load_val) doesn't update display until count changes
// Synth result: correct combinational logic (ignores sensitivity list)

// GOOD: use always @(*) — simulator infers complete sensitivity list
always @(*) begin
  case (mode)
    2'd0: display = count;
    2'd1: display = count + 1;
    2'd2: display = count - 1;
    2'd3: display = load_val;
    default: display = 4'd0;  // also needed — see next section
  endcase
end

// ── MISMATCH 3: Incomplete case → latch inferred ──

// BAD: 2 of 4 cases handled → synthesis infers a latch for 'y'
// (must hold value when sel is 2'b10 or 2'b11)
always @(*) begin
  case (sel)
    2'b00: y = a;
    2'b01: y = b;
    // 2'b10, 2'b11 unhandled → latch!
  endcase
end
// Sim: y is X for unhandled cases (may hide bugs)
// Synth: latch inferred — Vivado will warn "1 latch inferred"

// GOOD: always include default
always @(*) begin
  case (sel)
    2'b00:   y = a;
    2'b01:   y = b;
    default: y = 4'b0;  // explicit don't-care assignment → no latch
  endcase
end`,
      },
      {
        type: "text",
        value:
          "The `initial` block mismatch is frequently misunderstood. In simulation, `initial` blocks run at time zero and can assign any value to any register — they are the standard way to initialise testbench stimulus. In synthesis, `initial` blocks are ignored by almost all synthesis tools for ASIC targets. However, Xilinx Vivado does honour `initial` blocks for FPGA targets when they initialise registers to 0 or 1 — these are mapped to the INIT property of Artix-7 flip-flops. The catch is that this works only for constant values. `initial count = some_input` is silently ignored in synthesis; `initial count = 4'd0` works correctly on the Basys 3.\n\nThe safe universal practice is to use an explicit synchronous or asynchronous reset for all registers that need a known starting value. An asynchronous reset `always @(posedge clk or posedge rst)` with `if (rst) reg <= 0` works correctly in both simulation and synthesis and is portable across FPGA families and ASIC flows. Do not rely on `initial` blocks to initialise state machine states or counter values in synthesised designs — always provide a reset.\n\nX (unknown) values deserve special mention. In simulation, X propagates through logic in a well-defined pessimistic way: 0 AND X = 0, 1 AND X = X, 0 OR X = X, 1 OR X = 1. An X reaching an output may indicate a design bug (reading uninitialized register) or a simulation artifact (bus contention). In synthesis, X does not exist — every signal in hardware is either 0 or 1 (or floating, which is effectively random). Code that assigns X in RTL (`if (rst) count <= 4'bx`) may simulate as 'don't-care optimise this', but the synthesiser will assign a specific value (usually 0) that may differ from simulation. Always use 0 or an explicit constant, never X or Z, in synthesised register assignments.",
      },
      {
        type: "code",
        value:
`// ── MISMATCH 4: X and 'initial' initialisation ──

// BAD: X assignment in reset — sim sees X, hardware gets 0 (or random)
always @(posedge clk) begin
  if (rst) count <= 4'bx;   // 'bx is synthesis don't-care → actual value unknown
  else     count <= count + 1;
end
// Simulation: count is X after reset → X propagates to outputs
// Hardware: count may be 0 or any value depending on synthesis optimisation

// GOOD: always reset to an explicit constant
always @(posedge clk) begin
  if (rst) count <= 4'd0;
  else     count <= count + 1;
end

// BAD: initial block for register initialisation (not reliable across all flows)
reg [3:0] state;
initial state = 4'd0;  // Works on Xilinx FPGA, fails silently on ASIC

// GOOD: explicit asynchronous reset (portable, always works)
always @(posedge clk or posedge rst) begin
  if (rst) state <= 4'd0;   // guaranteed starting state in sim AND hardware
  else     state <= next_state;
end`,
      },
      {
        type: "warning",
        value:
          "Never use `X` or `Z` in synthesised register resets or initialisations. `4'bx` in a reset expression is legal Verilog but produces unpredictable hardware — the synthesiser may optimise assuming any value, or assign 0, leading to a discrepancy between simulation and board behaviour. Always reset to an explicit constant value. Similarly, never drive a tri-state `Z` value to a non-IOB signal; Z can only be realised by actual FPGA I/O buffers, not internal routing.",
      },
      {
        type: "note",
        value:
          "After fixing any sim/synth mismatch, always: (1) re-run your RTL simulation and verify it passes, (2) synthesise in Vivado and check for 0 latch warnings in the synthesis log, (3) open the post-synthesis schematic (Schematic view in Vivado) and visually confirm the intended hardware was inferred — especially that FSMs are flip-flop based, not latch based, and that no unintended logic-level feedback paths exist.",
      },
    ],
    practice: {
      title: "Find and Fix Sim/Synth Mismatches",
      description:
        "You are given a 4-bit counter module (`buggy_counter.v`) that contains exactly four deliberate simulation-synthesis mismatch bugs, one from each major category: (1) blocking/non-blocking mixing in a clocked block, (2) an incomplete sensitivity list in a combinational block, (3) a latch inferred from an incomplete case statement, and (4) an X-initialisation in a reset path. Your task is to: (a) Identify all four bugs and describe the mismatch each causes (simulation behavior vs. synthesis behavior). (b) Fix all four bugs with minimal changes to preserve the module's intended function. (c) Write a testbench that verifies the fixed module: test all four counter modes (hold, up, down, load), verify reset brings count to 0, and run 200 random operation sequences checking count against a Verilog reference model. (d) Synthesise the fixed module in Vivado and confirm: zero latch warnings, no X-state warnings, all flip-flops have synchronous or asynchronous reset. (e) Implement on Basys 3: count value shown on LEDs LD3–LD0, SW[1:0] selects mode, SW[7:4] provides load value, BTNC is reset.",
      skills: [
        "mismatch identification",
        "non-blocking assignment discipline",
        "sensitivity list correction",
        "latch avoidance",
        "X-initialisation removal",
        "synthesis log analysis",
      ],
      estimatedTime: "50 min",
      starterCode:
`// ── buggy_counter.v ──
// Find and fix all 4 simulation-synthesis mismatch bugs.
// Do NOT change port names, parameter names, or module name.
// Preserve the counter's intended behaviour:
//   mode=0: hold (count unchanged)
//   mode=1: count up
//   mode=2: count down
//   mode=3: load load_val into count

module buggy_counter (
  input  wire       clk,        // 100 MHz (Basys 3 W5)
  input  wire       rst,        // synchronous reset (BTNC)
  input  wire [1:0] mode,       // SW[1:0]: 0=hold,1=up,2=down,3=load
  input  wire [3:0] load_val,   // SW[7:4]: value to load in mode=3
  output reg  [3:0] count,      // LD3-LD0
  output wire [3:0] led         // = display_val (see below)
);

  // ─── BUG 1: Blocking and non-blocking mixed in clocked block ───
  // Intent: compute next_count combinationally, register it.
  // Bug: blocking assignment makes sim see updated next_count
  //      but synthesis infers count = count+1 directly (no tmp reg).
  reg [3:0] next_count;
  always @(posedge clk) begin
    if (rst) begin
      next_count = 4'd0;   // BUG: blocking in clocked block
      count      <= 4'd0;
    end else begin
      next_count = count + 1;  // BUG: blocking — sim reads this immediately below
      if (mode == 2'd1)
        count <= next_count;   // sees updated next_count in sim,
                               // but synthesis flop for count sees OLD count
      else
        count <= count;
    end
  end

  // ─── BUG 2: Incomplete sensitivity list ───
  // Intent: combinational display mux based on mode and load_val.
  // Bug: only 'count' is listed; mode and load_val changes
  //      won't trigger re-evaluation in simulation.
  reg [3:0] display_val;
  always @(count) begin        // BUG: missing 'mode' and 'load_val'
    case (mode)
      2'd0: display_val = count;
      2'd1: display_val = count + 1;
      2'd2: display_val = count - 1;
      2'd3: display_val = load_val;
    endcase
  end

  // ─── BUG 3: Incomplete case → latch inferred ───
  // Intent: clamp the display value to [1,14] (exclude 0 and 15).
  // Bug: only 0 and 15 are handled; all other values are missing
  //      → synthesis infers a latch to hold clamped value.
  reg [3:0] clamped;
  always @(*) begin
    case (display_val)
      4'd0:  clamped = 4'd1;    // clamp low
      4'd15: clamped = 4'd14;   // clamp high
      // BUG: 14 other values unhandled → latch inferred!
    endcase
  end

  // ─── BUG 4: X-initialisation in reset ───
  // Intent: reset count to 0 on rst.
  // Bug: 4'bx is assigned, which is legal Verilog but:
  //   - Simulation: count becomes X (unknown), propagates through adder
  //   - Synthesis: X is 'don't care' → synthesiser may assign 0 or optimise away
  // This conflicts with BUG 1's reset; this block will win in simulation
  // due to non-deterministic always block ordering — another bug in itself!
  always @(posedge clk) begin
    if (rst) count <= 4'bx;    // BUG: X initialisation
  end

  assign led = clamped;

endmodule

// ─────────────────────────────────────────────────────
// ── tb_buggy_counter.v — write your testbench here ──
// ─────────────────────────────────────────────────────
\`timescale 1ns/1ps
module tb_buggy_counter;

  reg        clk      = 0;
  reg        rst      = 0;
  reg [1:0]  mode     = 0;
  reg [3:0]  load_val = 0;
  wire [3:0] count;
  wire [3:0] led;

  always #5 clk = ~clk;  // 100 MHz

  // Instantiate FIXED module (rename your fixed module if needed)
  buggy_counter dut (
    .clk(clk), .rst(rst), .mode(mode),
    .load_val(load_val), .count(count), .led(led)
  );

  // ── Reference model ──
  // Tracks the expected count value in software
  reg [3:0] ref_count = 0;
  task ref_step;
    input [1:0] m;
    input [3:0] lv;
    input       r;
    begin
      if (r)         ref_count = 4'd0;
      else case (m)
        2'd0: ;                        // hold
        2'd1: ref_count = ref_count + 1;
        2'd2: ref_count = ref_count - 1;
        2'd3: ref_count = lv;
      endcase
    end
  endtask

  integer pass_cnt, fail_cnt, i;

  task step_and_check;
    input [1:0] m;
    input [3:0] lv;
    input       r;
    begin
      mode = m; load_val = lv; rst = r;
      @(posedge clk); #1;
      ref_step(m, lv, r);
      @(posedge clk); #1;
      if (count !== ref_count) begin
        $error("FAIL mode=%0d lv=%0d rst=%0d | count=%0d exp=%0d",
               m, lv, r, count, ref_count);
        fail_cnt = fail_cnt + 1;
      end else pass_cnt = pass_cnt + 1;
    end
  endtask

  initial begin
    $urandom(7);
    pass_cnt = 0; fail_cnt = 0;

    // ── Reset test ──
    rst = 1; repeat(3) @(posedge clk); rst = 0; #1;
    ref_count = 0;

    // ── Directed tests ──
    // TODO: test all 4 modes with directed values
    // mode=1 (count up) for 16 steps — verify wrap-around
    // mode=2 (count down) for 5 steps
    // mode=3 (load) with several load_val values
    // mode=0 (hold) verify count stays stable for 10 cycles
    // reset mid-sequence and verify recovery

    // ── Random tests (200 vectors) ──
    // TODO: loop 200 times with random mode, load_val, and occasional rst

    $display("─────────────────────────────────");
    $display("RESULT: %0d pass, %0d fail", pass_cnt, fail_cnt);
    if (fail_cnt == 0) $display("*** ALL TESTS PASSED — safe to synthesise ***");
    $finish;
  end

endmodule`,
    },
  },
];
