/**
 * VPI Bridge for VFEP Interactive Simulation — Basys3 Board + VGA
 *
 * Registers TWO system tasks:
 *   $vpi_bridge_init  — resolve signal handles, set stdin non-blocking, return immediately
 *   $vpi_bridge_tick  — called every posedge clk by wrapper; samples VGA, reads stdin, dumps state
 *
 * The wrapper drives time advancement:
 *   initial $vpi_bridge_init;
 *   always @(posedge clk) $vpi_bridge_tick;
 *
 * This allows the simulator clock to advance naturally, enabling sequential logic
 * (VGA controllers, counters, FSMs) to run correctly.
 *
 * Basys3 IO:
 *   - 16 LEDs:     led[15:0]
 *   - 16 switches: sw[15:0]
 *   - 5 buttons:   btnU, btnC, btnD, btnL, btnR
 *   - 1 reset:     btnReset
 *   - 7-segment:   seg[6:0], an[3:0]
 *   - Clock:       clk (100 MHz, driven by wrapper)
 *
 * VGA output (640x480 @ 60Hz, 25 MHz pixel clock):
 *   - hsync, vsync
 *   - vgaRed[3:0], vgaGreen[3:0], vgaBlue[3:0]
 *
 * Protocol:
 *   stdin:  SET sw[3] 1    — set switch 3 high
 *           SET btnU 1     — press button U
 *           QUIT           — end simulation
 *
 *   stdout: STATE {"led":[...],"seg":45,"an":14,"time":1500}
 *           STATE {"ready":true,"vga":true}
 *           VGAFRAME <base64 RGB565>
 */

#include <vpi_user.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Cross-platform non-blocking stdin */
#ifdef _WIN32
#include <windows.h>
#include <io.h>
#include <fcntl.h>
static void make_stdin_nonblocking(void) {
    /* On Windows with pipes, we use PeekNamedPipe in stdin_ready() */
}
static int stdin_ready(void) {
    HANDLE h = GetStdHandle(STD_INPUT_HANDLE);
    DWORD avail = 0;
    if (PeekNamedPipe(h, NULL, 0, NULL, &avail, NULL)) {
        return avail > 0;
    }
    return 0;
}
#else
#include <fcntl.h>
#include <unistd.h>
static void make_stdin_nonblocking(void) {
    int flags = fcntl(STDIN_FILENO, F_GETFL, 0);
    if (flags != -1) {
        fcntl(STDIN_FILENO, F_SETFL, flags | O_NONBLOCK);
    }
}
static int stdin_ready(void) {
    fd_set fds;
    struct timeval tv = {0, 0};
    FD_ZERO(&fds);
    FD_SET(STDIN_FILENO, &fds);
    return select(STDIN_FILENO + 1, &fds, NULL, NULL, &tv) > 0;
}
#endif

/* Basys3 IO counts */
#define NUM_LEDS   16
#define NUM_SW     16
#define NUM_BTNS   6
#define MAX_LINE   256

/* VGA timing constants (640x480 @ 60Hz) */
#define VGA_H_VISIBLE    640
#define VGA_V_VISIBLE    480
#define VGA_FB_SIZE      (VGA_H_VISIBLE * VGA_V_VISIBLE)

/* Frame buffer: RGB565, 2 bytes per pixel */
static unsigned short vga_framebuf[VGA_FB_SIZE];

/* VGA scan tracking */
static int vga_hcount = 0;
static int vga_vcount = 0;
static int vga_prev_hsync = 0;
static int vga_prev_vsync = 0;
static int vga_frame_ready = 0;
static int vga_has_signals = 0;

/* Tick counter for rate-limiting state dumps */
static unsigned long tick_counter = 0;
/* Dump state every N ticks (now called at 25MHz rate, so 12500 = 500us → ~2000 dumps/sec) */
#define STATE_DUMP_INTERVAL 12500
/* Sample VGA every tick (ticks are already at 25MHz pixel clock rate) */
#define VGA_SAMPLE_INTERVAL 1

/* Signal handles */
static vpiHandle h_led;
static vpiHandle h_led_bit[NUM_LEDS];
static vpiHandle h_sw;
static vpiHandle h_sw_bit[NUM_SW];
static vpiHandle h_btn[NUM_BTNS];
static vpiHandle h_seg;
static vpiHandle h_an;
static vpiHandle h_clk;

/* VGA signal handles */
static vpiHandle h_hsync;
static vpiHandle h_vsync;
static vpiHandle h_vga_red;
static vpiHandle h_vga_green;
static vpiHandle h_vga_blue;

static const char *btn_names[NUM_BTNS] = {
    "btnU", "btnC", "btnD", "btnL", "btnR", "btnReset"
};

static int running = 1;

/* ── Base64 encoding ─────────────────────────────────────────────── */

static const char b64_table[] =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

static void base64_encode(const unsigned char *data, int len, char *out) {
    int i, j = 0;
    for (i = 0; i < len - 2; i += 3) {
        out[j++] = b64_table[(data[i] >> 2) & 0x3f];
        out[j++] = b64_table[((data[i] & 0x03) << 4) | ((data[i+1] >> 4) & 0x0f)];
        out[j++] = b64_table[((data[i+1] & 0x0f) << 2) | ((data[i+2] >> 6) & 0x03)];
        out[j++] = b64_table[data[i+2] & 0x3f];
    }
    if (i < len) {
        out[j++] = b64_table[(data[i] >> 2) & 0x3f];
        if (i + 1 < len) {
            out[j++] = b64_table[((data[i] & 0x03) << 4) | ((data[i+1] >> 4) & 0x0f)];
            out[j++] = b64_table[((data[i+1] & 0x0f) << 2)];
        } else {
            out[j++] = b64_table[((data[i] & 0x03) << 4)];
            out[j++] = '=';
        }
        out[j++] = '=';
    }
    out[j] = '\0';
}

/* ── Helpers ─────────────────────────────────────────────────────── */

static vpiHandle find_signal(const char *name) {
    vpiHandle h = vpi_handle_by_name((PLI_BYTE8 *)name, NULL);
    if (!h) {
        vpi_printf("VPI_BRIDGE: signal '%s' not found\n", name);
    }
    return h;
}

static int read_int(vpiHandle h) {
    if (!h) return 0;
    s_vpi_value val;
    val.format = vpiIntVal;
    vpi_get_value(h, &val);
    return val.value.integer;
}

static void write_int(vpiHandle h, int v) {
    if (!h) return;
    s_vpi_value val;
    val.format = vpiIntVal;
    val.value.integer = v;
    vpi_put_value(h, &val, NULL, vpiNoDelay);
}

static int read_bit(vpiHandle h) {
    if (!h) return 0;
    s_vpi_value val;
    val.format = vpiScalarVal;
    vpi_get_value(h, &val);
    return (val.value.scalar == vpi1) ? 1 : 0;
}

/* ── VGA pixel capture ────────────────────────────────────────────── */

static void vga_sample_pixel(void) {
    if (!vga_has_signals) return;

    int hsync = h_hsync ? read_bit(h_hsync) : 0;
    int vsync = h_vsync ? read_bit(h_vsync) : 0;

    /* Detect vsync falling edge → new frame starts */
    if (vga_prev_vsync && !vsync) {
        if (vga_vcount >= VGA_V_VISIBLE) {
            vga_frame_ready = 1;
        }
        vga_vcount = 0;
        vga_hcount = 0;
    }

    /* Detect hsync falling edge → new line */
    if (vga_prev_hsync && !hsync) {
        if (vga_hcount > 0) {
            vga_vcount++;
        }
        vga_hcount = 0;
    }

    vga_prev_hsync = hsync;
    vga_prev_vsync = vsync;

    /* In visible area: capture pixel */
    if (vga_hcount < VGA_H_VISIBLE && vga_vcount < VGA_V_VISIBLE) {
        int r = h_vga_red   ? (read_int(h_vga_red)   & 0x0f) : 0;
        int g = h_vga_green ? (read_int(h_vga_green)  & 0x0f) : 0;
        int b = h_vga_blue  ? (read_int(h_vga_blue)   & 0x0f) : 0;

        /* Convert 4-bit per channel → RGB565 */
        unsigned short r5 = (r << 1) | (r >> 3);
        unsigned short g6 = (g << 2) | (g >> 2);
        unsigned short b5 = (b << 1) | (b >> 3);
        unsigned short pixel = (r5 << 11) | (g6 << 5) | b5;

        int idx = vga_vcount * VGA_H_VISIBLE + vga_hcount;
        if (idx >= 0 && idx < VGA_FB_SIZE) {
            vga_framebuf[idx] = pixel;
        }
    }

    vga_hcount++;
}

/* ── VGA frame output ────────────────────────────────────────────── */

static void vga_flush_frame(void) {
    if (!vga_frame_ready) return;
    vga_frame_ready = 0;

    int raw_bytes = VGA_FB_SIZE * 2;
    int b64_len = ((raw_bytes + 2) / 3) * 4 + 1;
    char *b64_buf = (char *)malloc(b64_len);
    if (!b64_buf) return;

    base64_encode((const unsigned char *)vga_framebuf, raw_bytes, b64_buf);

    printf("VGAFRAME %s\n", b64_buf);
    fflush(stdout);

    free(b64_buf);
}

/* ── Dump Basys3 board state ─────────────────────────────────────── */

static void dump_state(void) {
    s_vpi_time t;
    t.type = vpiSimTime;
    vpi_get_time(NULL, &t);
    unsigned long long sim_time = ((unsigned long long)t.high << 32) | t.low;

    int led_vec = h_led ? read_int(h_led) : 0;
    printf("STATE {\"led\":[");
    for (int i = 0; i < NUM_LEDS; i++) {
        int bit;
        if (h_led) {
            bit = (led_vec >> i) & 1;
        } else {
            bit = read_bit(h_led_bit[i]);
        }
        printf("%d%s", bit, i < NUM_LEDS - 1 ? "," : "");
    }

    int seg = h_seg ? read_int(h_seg) : 0;
    int an = h_an ? read_int(h_an) : 0;

    printf("],\"seg\":%d,\"an\":%d", seg & 0x7f, an & 0x0f);

    int sw_vec = h_sw ? read_int(h_sw) : 0;
    printf(",\"sw\":[");
    for (int i = 0; i < NUM_SW; i++) {
        int bit;
        if (h_sw) {
            bit = (sw_vec >> i) & 1;
        } else {
            bit = read_bit(h_sw_bit[i]);
        }
        printf("%d%s", bit, i < NUM_SW - 1 ? "," : "");
    }

    printf("],\"btn\":[");
    for (int i = 0; i < NUM_BTNS; i++) {
        printf("%d%s", read_bit(h_btn[i]), i < NUM_BTNS - 1 ? "," : "");
    }

    printf("],\"time\":%llu}\n", sim_time);
    fflush(stdout);
}

/* ── Process one stdin command ───────────────────────────────────── */

static void process_command(const char *line) {
    char sig[64];
    int val, idx;

    if (sscanf(line, "SET %63s %d", sig, &val) == 2) {
        if (sscanf(sig, "sw[%d]", &idx) == 1 && idx >= 0 && idx < NUM_SW) {
            if (h_sw) {
                int cur = read_int(h_sw);
                if (val) cur |= (1 << idx); else cur &= ~(1 << idx);
                write_int(h_sw, cur);
            } else if (h_sw_bit[idx]) {
                write_int(h_sw_bit[idx], val);
            }
            return;
        }

        for (int i = 0; i < NUM_BTNS; i++) {
            if (strcmp(sig, btn_names[i]) == 0) {
                write_int(h_btn[i], val);
                return;
            }
        }

        vpiHandle h = find_signal(sig);
        if (h) write_int(h, val);
        return;
    }

    if (strncmp(line, "QUIT", 4) == 0) {
        running = 0;
        vpi_control(vpiFinish, 0);
        return;
    }

    /* TICK is now a no-op (time advances via wrapper clock) but still triggers state dump */
    int ticks;
    if (sscanf(line, "TICK %d", &ticks) == 1) {
        dump_state();
        return;
    }

    if (strncmp(line, "QUERY", 5) == 0) {
        dump_state();
        return;
    }
}

/* ── Read all pending stdin commands (non-blocking) ──────────────── */

static void process_pending_commands(void) {
    char buf[MAX_LINE];
    int max_cmds = 32; /* process at most 32 commands per tick to avoid blocking */

    while (max_cmds-- > 0 && stdin_ready()) {
        if (fgets(buf, MAX_LINE, stdin) == NULL) {
            clearerr(stdin);
            break;
        }
        size_t len = strlen(buf);
        if (len > 0 && buf[len - 1] == '\n') buf[len - 1] = '\0';
        if (len > 1 && buf[len - 2] == '\r') buf[len - 2] = '\0';
        if (strlen(buf) == 0) continue;
        process_command(buf);
    }
    clearerr(stdin); /* clear EOF flag from non-blocking reads */
}

/* ── Resolve Basys3 signal handles ───────────────────────────────── */

static void resolve_handles(void) {
    char name[128];

    h_led = find_signal("wrapper.led");
    if (!h_led) {
        for (int i = 0; i < NUM_LEDS; i++) {
            snprintf(name, sizeof(name), "wrapper.led[%d]", i);
            h_led_bit[i] = find_signal(name);
        }
    }

    h_sw = find_signal("wrapper.sw");
    if (!h_sw) {
        for (int i = 0; i < NUM_SW; i++) {
            snprintf(name, sizeof(name), "wrapper.sw[%d]", i);
            h_sw_bit[i] = find_signal(name);
        }
    }

    for (int i = 0; i < NUM_BTNS; i++) {
        snprintf(name, sizeof(name), "wrapper.%s", btn_names[i]);
        h_btn[i] = find_signal(name);
    }

    h_seg = find_signal("wrapper.dut.seg");
    if (!h_seg) h_seg = find_signal("wrapper.seg");
    h_an = find_signal("wrapper.dut.an");
    if (!h_an) h_an = find_signal("wrapper.an");

    h_clk = find_signal("wrapper.clk");

    /* VGA signals */
    h_hsync = find_signal("wrapper.dut.hsync");
    if (!h_hsync) h_hsync = find_signal("wrapper.hsync");

    h_vsync = find_signal("wrapper.dut.vsync");
    if (!h_vsync) h_vsync = find_signal("wrapper.vsync");

    h_vga_red = find_signal("wrapper.dut.vgaRed");
    if (!h_vga_red) h_vga_red = find_signal("wrapper.vgaRed");

    h_vga_green = find_signal("wrapper.dut.vgaGreen");
    if (!h_vga_green) h_vga_green = find_signal("wrapper.vgaGreen");

    h_vga_blue = find_signal("wrapper.dut.vgaBlue");
    if (!h_vga_blue) h_vga_blue = find_signal("wrapper.vgaBlue");

    vga_has_signals = (h_hsync && h_vsync && h_vga_red && h_vga_green && h_vga_blue) ? 1 : 0;

    memset(vga_framebuf, 0, sizeof(vga_framebuf));
}

/* ── $vpi_bridge_init — resolve handles, return immediately ──────── */

static PLI_INT32 bridge_init_calltf(PLI_BYTE8 *user_data) {
    (void)user_data;

    make_stdin_nonblocking();
    resolve_handles();

    printf("STATE {\"ready\":true,\"vga\":%s}\n", vga_has_signals ? "true" : "false");
    fflush(stdout);

    if (vga_has_signals) {
        vpi_printf("VPI_BRIDGE: VGA signals detected — sampling at 25MHz pixel clock\n");
    }

    return 0;
}

/* ── $vpi_bridge_tick — called every posedge clk by wrapper ──────── */

static PLI_INT32 bridge_tick_calltf(PLI_BYTE8 *user_data) {
    (void)user_data;
    if (!running) return 0;

    tick_counter++;

    /* Sample VGA at pixel clock rate (every 4th 100MHz edge = 25MHz) */
    if (vga_has_signals && (tick_counter % VGA_SAMPLE_INTERVAL == 0)) {
        vga_sample_pixel();
        if (vga_frame_ready) {
            vga_flush_frame();
        }
    }

    /* Process stdin commands + dump state periodically */
    if (tick_counter % STATE_DUMP_INTERVAL == 0) {
        process_pending_commands();
        dump_state();
        tick_counter = 0;
    }

    return 0;
}

/* ── Registration ────────────────────────────────────────────────── */

static void bridge_register(void) {
    s_vpi_systf_data tf;

    /* $vpi_bridge_init */
    memset(&tf, 0, sizeof(tf));
    tf.type      = vpiSysTask;
    tf.tfname    = "$vpi_bridge_init";
    tf.calltf    = bridge_init_calltf;
    tf.compiletf = NULL;
    tf.sizetf    = NULL;
    vpi_register_systf(&tf);

    /* $vpi_bridge_tick */
    memset(&tf, 0, sizeof(tf));
    tf.type      = vpiSysTask;
    tf.tfname    = "$vpi_bridge_tick";
    tf.calltf    = bridge_tick_calltf;
    tf.compiletf = NULL;
    tf.sizetf    = NULL;
    vpi_register_systf(&tf);
}

void (*vlog_startup_routines[])(void) = {
    bridge_register,
    NULL
};
