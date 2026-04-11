import type { ComponentDef } from "@/types/circuitLab";

// ---------------------------------------------------------------------------
// Helpers to build standard Pmod 6-pin and 12-pin headers
// ---------------------------------------------------------------------------

function pmod6Pins(isSPI = true): ComponentDef["pins"] {
  // Standard Pmod Type-2 (SPI) top-row: CS, MOSI, MISO, SCK, GND, VCC
  // Positions along bottom edge, evenly spaced
  const labels = isSPI
    ? ["CS", "MOSI", "MISO", "SCK", "GND", "VCC3V3"]
    : ["P1", "P2", "P3", "P4", "GND", "VCC3V3"];
  const elecTypes: ComponentDef["pins"][number]["electricalType"][] = isSPI
    ? ["signal", "signal", "signal", "signal", "ground", "power"]
    : ["signal", "signal", "signal", "signal", "ground", "power"];
  const dirs: ComponentDef["pins"][number]["direction"][] = isSPI
    ? ["output", "output", "input", "output", "bidirectional", "bidirectional"]
    : ["bidirectional", "bidirectional", "bidirectional", "bidirectional", "bidirectional", "bidirectional"];

  return labels.map((label, i) => ({
    id: `pin${i + 1}`,
    label,
    type: "female-header" as const,
    side: "bottom" as const,
    offset: (i + 0.5) / 6,
    electricalType: elecTypes[i],
    voltage: label.startsWith("VCC") ? 3.3 : label === "GND" ? 0 : undefined,
    direction: dirs[i],
    maxCurrent_mA: label.startsWith("VCC") ? 100 : undefined,
  }));
}

function pmod12Pins(): ComponentDef["pins"] {
  const topRow = ["P1", "P2", "P3", "P4", "GND", "VCC3V3"];
  const botRow = ["P7", "P8", "P9", "P10", "GND", "VCC3V3"];
  const pins: ComponentDef["pins"] = [];

  topRow.forEach((label, i) => {
    const isGnd = label === "GND";
    const isVcc = label.startsWith("VCC");
    pins.push({
      id: `pin${i + 1}`,
      label,
      type: "female-header",
      side: "bottom",
      offset: (i + 0.5) / 6,
      electricalType: isVcc ? "power" : isGnd ? "ground" : "signal",
      voltage: isVcc ? 3.3 : isGnd ? 0 : undefined,
      direction: isVcc || isGnd ? "bidirectional" : "bidirectional",
      maxCurrent_mA: isVcc ? 100 : undefined,
    });
  });

  botRow.forEach((label, i) => {
    const isGnd = label === "GND";
    const isVcc = label.startsWith("VCC");
    pins.push({
      id: `pin${i + 7}`,
      label,
      type: "female-header",
      side: "bottom",
      offset: (i + 0.5) / 6,
      electricalType: isVcc ? "power" : isGnd ? "ground" : "signal",
      voltage: isVcc ? 3.3 : isGnd ? 0 : undefined,
      direction: isVcc || isGnd ? "bidirectional" : "bidirectional",
      maxCurrent_mA: isVcc ? 100 : undefined,
    });
  });

  return pins;
}

// ---------------------------------------------------------------------------
// Standard Pmod PCB geometry (8 x 3.5 3D units, green PCB)
// ---------------------------------------------------------------------------

function pmodGeometry(
  extraParts: ComponentDef["geometry"]["parts"] = [],
): ComponentDef["geometry"] {
  return {
    width: 8,
    height: 0.6,
    depth: 3.5,
    bodyColor: "#1a5c2a",
    bodyMaterial: "pcb",
    parts: [
      {
        type: "box",
        position: [0, 0, 0],
        size: [8, 0.6, 3.5],
        color: "#1a5c2a",
        roughness: 0.8,
      },
      {
        type: "header-row",
        position: [1, -0.3, 1.75],
        size: [6, 0.6, 0.5],
        color: "#222222",
        metalness: 0.3,
      },
      ...extraParts,
    ],
  };
}

// ---------------------------------------------------------------------------
// COMPONENT REGISTRY
// ---------------------------------------------------------------------------

export const COMPONENT_REGISTRY: ComponentDef[] = [
  // ========================================================================
  // 1. Pmod OLEDrgb — 96x64 RGB OLED display (SPI)
  // ========================================================================
  {
    id: "pmod-oledrgb",
    name: "Pmod OLEDrgb",
    category: "pmod",
    description:
      "96x64 pixel RGB OLED display module. Uses SPI interface for fast screen updates. Ideal for status readouts and small graphics.",
    pins: [
      { id: "pin1", label: "CS", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "MOSI", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "NC", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "SCK", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
      { id: "pin7", label: "D/C", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin8", label: "RES", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin9", label: "VCCEN", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin10", label: "PMODEN", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin11", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin12", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "box", position: [1.5, 0.6, 0.5], size: [5, 0.3, 2.5], color: "#111111", metalness: 0.1, roughness: 0.3 },
      { type: "box", position: [2, 0.9, 0.75], size: [4, 0.05, 2], color: "#000022", emissive: "#222266", metalness: 0.5, roughness: 0.1 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 40,
    maxFrequency_Hz: 10_000_000,
    tags: ["oled", "display", "spi", "rgb", "screen", "graphics", "pmod"],
  },

  // ========================================================================
  // 2. Pmod AMP2 — Audio amplifier (I2S)
  // ========================================================================
  {
    id: "pmod-amp2",
    name: "Pmod AMP2",
    category: "pmod",
    description:
      "3W mono audio amplifier with SSM2518 Class-D amp. I2S digital audio input. Drives 4-8 ohm speakers directly.",
    pins: [
      { id: "pin1", label: "AIN", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "GAIN", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "SHUTDOWN", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "NC", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 200 },
    ],
    geometry: pmodGeometry([
      { type: "ic-chip", position: [3, 0.6, 1.2], size: [2, 0.4, 1.5], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
      { type: "capacitor", position: [6, 0.6, 1.5], size: [0.6, 0.5, 0.6], color: "#b87333", metalness: 0.6, roughness: 0.3 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 120,
    maxFrequency_Hz: 96_000,
    tags: ["audio", "amplifier", "i2s", "speaker", "sound", "pmod"],
  },

  // ========================================================================
  // 3. Pmod DA2 — 2-channel 12-bit DAC (SPI)
  // ========================================================================
  {
    id: "pmod-da2",
    name: "Pmod DA2",
    category: "pmod",
    description:
      "2-channel 12-bit digital-to-analog converter using DAC121S101. SPI interface, 0-3.3V output range.",
    pins: [
      { id: "pin1", label: "SYNC", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "D1", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "D0", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "SCK", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "ic-chip", position: [2.5, 0.6, 1], size: [1.5, 0.3, 1], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
      { type: "ic-chip", position: [5, 0.6, 1], size: [1.5, 0.3, 1], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 5,
    maxFrequency_Hz: 30_000_000,
    tags: ["dac", "analog", "spi", "digital-to-analog", "2-channel", "pmod"],
  },

  // ========================================================================
  // 4. Pmod DA4 — 8-channel 12-bit DAC (SPI)
  // ========================================================================
  {
    id: "pmod-da4",
    name: "Pmod DA4",
    category: "pmod",
    description:
      "8-channel 12-bit digital-to-analog converter using AD5628. SPI interface, 0-2.5V output range with internal reference.",
    pins: pmod12Pins(),
    geometry: pmodGeometry([
      { type: "ic-chip", position: [3, 0.6, 1.2], size: [2.5, 0.35, 1.5], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
      { type: "capacitor", position: [6.5, 0.6, 1], size: [0.4, 0.4, 0.4], color: "#b87333", metalness: 0.6, roughness: 0.3 },
      { type: "capacitor", position: [6.5, 0.6, 2], size: [0.4, 0.4, 0.4], color: "#b87333", metalness: 0.6, roughness: 0.3 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 10,
    maxFrequency_Hz: 30_000_000,
    tags: ["dac", "analog", "spi", "digital-to-analog", "8-channel", "pmod"],
  },

  // ========================================================================
  // 5. Pmod AD1 — 2-channel 12-bit ADC (SPI)
  // ========================================================================
  {
    id: "pmod-ad1",
    name: "Pmod AD1",
    category: "pmod",
    description:
      "2-channel 12-bit analog-to-digital converter using AD7476A. SPI interface, 0-3.3V input range.",
    pins: [
      { id: "pin1", label: "CS", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "output" },
      { id: "pin2", label: "D0", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "output" },
      { id: "pin3", label: "D1", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "output" },
      { id: "pin4", label: "SCK", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "ic-chip", position: [2.5, 0.6, 1], size: [1.2, 0.3, 0.8], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
      { type: "ic-chip", position: [5, 0.6, 1], size: [1.2, 0.3, 0.8], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 3,
    maxFrequency_Hz: 1_000_000,
    tags: ["adc", "analog", "spi", "analog-to-digital", "2-channel", "pmod"],
  },

  // ========================================================================
  // 6. Pmod NAV — 9-axis IMU + altimeter (SPI/I2C)
  // ========================================================================
  {
    id: "pmod-nav",
    name: "Pmod NAV",
    category: "pmod",
    description:
      "9-axis IMU (accelerometer, gyroscope, magnetometer) plus barometric altimeter. LSM9DS1 + LPS25HB. SPI or I2C.",
    pins: pmod12Pins(),
    geometry: pmodGeometry([
      { type: "ic-chip", position: [2, 0.6, 1.2], size: [1.5, 0.3, 1.5], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
      { type: "ic-chip", position: [5, 0.6, 1.2], size: [1.2, 0.25, 1.2], color: "#2a2a2a", metalness: 0.2, roughness: 0.5 },
      { type: "capacitor", position: [7, 0.6, 1.5], size: [0.3, 0.3, 0.3], color: "#b87333", metalness: 0.6, roughness: 0.3 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 15,
    maxFrequency_Hz: 10_000_000,
    tags: ["imu", "accelerometer", "gyroscope", "magnetometer", "barometer", "altimeter", "spi", "i2c", "navigation", "pmod"],
  },

  // ========================================================================
  // 7. Pmod HYGRO — Humidity/temperature sensor (I2C)
  // ========================================================================
  {
    id: "pmod-hygro",
    name: "Pmod HYGRO",
    category: "pmod",
    description:
      "Relative humidity and temperature sensor using TI HDC1080. I2C interface, 14-bit resolution.",
    pins: [
      { id: "pin1", label: "NC", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "NC", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "SCL", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "SDA", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "bidirectional" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "ic-chip", position: [3.5, 0.6, 1.3], size: [1.2, 0.25, 1], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 1,
    maxFrequency_Hz: 400_000,
    tags: ["humidity", "temperature", "sensor", "i2c", "weather", "environment", "pmod"],
  },

  // ========================================================================
  // 8. Pmod TC1 — K-type thermocouple (SPI)
  // ========================================================================
  {
    id: "pmod-tc1",
    name: "Pmod TC1",
    category: "pmod",
    description:
      "K-type thermocouple interface with MAX31855 cold-junction compensated converter. SPI interface, -200 to +1350 deg C range.",
    pins: [
      { id: "pin1", label: "CS", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "NC", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "MISO", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "output" },
      { id: "pin4", label: "SCK", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "ic-chip", position: [3, 0.6, 1.2], size: [1.5, 0.3, 1], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
      { type: "box", position: [6.5, 0.6, 1.2], size: [1.2, 0.8, 1], color: "#cccccc", metalness: 0.8, roughness: 0.2 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 2,
    maxFrequency_Hz: 5_000_000,
    tags: ["thermocouple", "temperature", "sensor", "spi", "k-type", "pmod"],
  },

  // ========================================================================
  // 9. Pmod ALS — Ambient light sensor (SPI)
  // ========================================================================
  {
    id: "pmod-als",
    name: "Pmod ALS",
    category: "pmod",
    description:
      "Ambient light sensor using Texas Instruments ADC081S021. SPI interface, 8-bit ADC, 0 to 1000 lux range.",
    pins: [
      { id: "pin1", label: "CS", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "NC", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "MISO", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "output" },
      { id: "pin4", label: "SCK", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "ic-chip", position: [3, 0.6, 1.2], size: [1, 0.25, 0.8], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
      { type: "box", position: [5.5, 0.6, 1.3], size: [0.8, 0.4, 0.8], color: "#f5f5dc", metalness: 0.1, roughness: 0.3 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 1,
    maxFrequency_Hz: 4_000_000,
    tags: ["light", "sensor", "ambient", "spi", "lux", "photosensor", "pmod"],
  },

  // ========================================================================
  // 10. Pmod DPOT — Digital potentiometer (SPI)
  // ========================================================================
  {
    id: "pmod-dpot",
    name: "Pmod DPOT",
    category: "pmod",
    description:
      "Digital potentiometer using AD5160. SPI interface, 256-position, 10k ohm end-to-end resistance.",
    pins: [
      { id: "pin1", label: "CS", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "MOSI", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "NC", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "SCK", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "ic-chip", position: [3.5, 0.6, 1.2], size: [1.2, 0.3, 0.8], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 3,
    maxFrequency_Hz: 25_000_000,
    tags: ["potentiometer", "digital", "spi", "resistance", "variable", "pmod"],
  },

  // ========================================================================
  // 11. Pmod CON1 — Servo connector (PWM)
  // ========================================================================
  {
    id: "pmod-con1",
    name: "Pmod CON1",
    category: "pmod",
    description:
      "Single servo motor connector. Accepts standard 3-pin servo header (signal, VCC, GND). 3.3V logic, 5V servo power.",
    pins: [
      { id: "pin1", label: "SIG", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "output" },
      { id: "pin2", label: "NC", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "NC", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "NC", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
      { id: "servo-sig", label: "SERVO_SIG", type: "male-header", side: "top", offset: 0.25, electricalType: "signal", direction: "output" },
      { id: "servo-vcc", label: "SERVO_5V", type: "male-header", side: "top", offset: 0.5, electricalType: "power", voltage: 5, direction: "bidirectional", maxCurrent_mA: 500 },
      { id: "servo-gnd", label: "SERVO_GND", type: "male-header", side: "top", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
    ],
    geometry: pmodGeometry([
      { type: "box", position: [4, 0.6, 0.5], size: [2, 0.8, 1], color: "#222222", metalness: 0.3, roughness: 0.5 },
    ]),
    voltageRange: { min: 3.3, max: 5 },
    maxCurrent_mA: 200,
    maxFrequency_Hz: 50,
    tags: ["servo", "motor", "pwm", "connector", "actuator", "pmod"],
  },

  // ========================================================================
  // 12. Pmod CON3 — DC motor driver (PWM)
  // ========================================================================
  {
    id: "pmod-con3",
    name: "Pmod CON3",
    category: "pmod",
    description:
      "Dual H-bridge DC motor driver. Drives two DC motors with PWM speed and direction control. 3.3V logic, 5-12V motor supply.",
    pins: [
      { id: "pin1", label: "DIR_A", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "EN_A", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "DIR_B", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "EN_B", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
      { id: "mot-a-pos", label: "MOT_A+", type: "wire-lead", side: "top", offset: 0.2, electricalType: "power", direction: "output", maxCurrent_mA: 600 },
      { id: "mot-a-neg", label: "MOT_A-", type: "wire-lead", side: "top", offset: 0.4, electricalType: "power", direction: "output", maxCurrent_mA: 600 },
      { id: "mot-b-pos", label: "MOT_B+", type: "wire-lead", side: "top", offset: 0.6, electricalType: "power", direction: "output", maxCurrent_mA: 600 },
      { id: "mot-b-neg", label: "MOT_B-", type: "wire-lead", side: "top", offset: 0.8, electricalType: "power", direction: "output", maxCurrent_mA: 600 },
    ],
    geometry: pmodGeometry([
      { type: "ic-chip", position: [3, 0.6, 1], size: [2.5, 0.5, 1.5], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
      { type: "box", position: [6, 0.6, 0.5], size: [1.5, 0.6, 2.5], color: "#003399", metalness: 0.1, roughness: 0.6 },
    ]),
    voltageRange: { min: 3.3, max: 12 },
    maxCurrent_mA: 600,
    maxFrequency_Hz: 100_000,
    tags: ["motor", "dc", "h-bridge", "driver", "pwm", "actuator", "pmod"],
  },

  // ========================================================================
  // 13. Pmod SSD — 2-digit 7-segment display (parallel)
  // ========================================================================
  {
    id: "pmod-ssd",
    name: "Pmod SSD",
    category: "pmod",
    description:
      "Two-digit seven-segment display. Directly driven by parallel GPIO. Common cathode, active high segments.",
    pins: [
      { id: "pin1", label: "AA", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "AB", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "AC", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "AD", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
      { id: "pin7", label: "AE", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin8", label: "AF", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin9", label: "AG", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin10", label: "CAT", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin11", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin12", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "box", position: [1.5, 0.6, 0.5], size: [2.2, 1, 2.5], color: "#111111", metalness: 0.1, roughness: 0.4 },
      { type: "box", position: [1.8, 1.0, 0.8], size: [0.8, 0.05, 1.4], color: "#ff2200", emissive: "#ff2200", metalness: 0.1, roughness: 0.2 },
      { type: "box", position: [3, 1.0, 0.8], size: [0.8, 0.05, 1.4], color: "#ff2200", emissive: "#ff2200", metalness: 0.1, roughness: 0.2 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 80,
    maxFrequency_Hz: 1_000,
    tags: ["display", "7-segment", "seven-segment", "digits", "parallel", "pmod"],
  },

  // ========================================================================
  // 14. Pmod KYPD — 4x4 keypad matrix (parallel)
  // ========================================================================
  {
    id: "pmod-kypd",
    name: "Pmod KYPD",
    category: "pmod",
    description:
      "16-key matrix keypad (4x4). Keys labeled 0-9, A-F. Row/column scanning via parallel GPIO. Active low.",
    pins: [
      { id: "pin1", label: "COL1", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "output" },
      { id: "pin2", label: "COL2", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "output" },
      { id: "pin3", label: "COL3", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "output" },
      { id: "pin4", label: "COL4", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "output" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
      { id: "pin7", label: "ROW1", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin8", label: "ROW2", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin9", label: "ROW3", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin10", label: "ROW4", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin11", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin12", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: {
      width: 8,
      height: 1.2,
      depth: 8,
      bodyColor: "#f0f0f0",
      bodyMaterial: "plastic",
      parts: [
        { type: "box", position: [0, 0, 0], size: [8, 0.6, 8], color: "#1a5c2a", roughness: 0.8 },
        { type: "header-row", position: [1, -0.3, 7], size: [6, 0.6, 0.5], color: "#222222", metalness: 0.3 },
        { type: "box", position: [0.5, 0.6, 0.5], size: [7, 0.6, 6], color: "#e8e8e8", roughness: 0.6 },
        { type: "box", position: [1, 0.9, 1], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [2.5, 0.9, 1], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [4, 0.9, 1], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [5.5, 0.9, 1], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [1, 0.9, 2.5], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [2.5, 0.9, 2.5], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [4, 0.9, 2.5], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [5.5, 0.9, 2.5], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [1, 0.9, 4], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [2.5, 0.9, 4], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [4, 0.9, 4], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [5.5, 0.9, 4], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [1, 0.9, 5.5], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [2.5, 0.9, 5.5], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [4, 0.9, 5.5], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
        { type: "box", position: [5.5, 0.9, 5.5], size: [1.2, 0.3, 1.2], color: "#cccccc", roughness: 0.5 },
      ],
    },
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 5,
    maxFrequency_Hz: 100,
    tags: ["keypad", "matrix", "buttons", "input", "4x4", "hex", "parallel", "pmod"],
  },

  // ========================================================================
  // 15. Pmod 8LD — 8 LEDs (parallel)
  // ========================================================================
  {
    id: "pmod-8ld",
    name: "Pmod 8LD",
    category: "pmod",
    description:
      "Eight individual high-brightness green LEDs. Each driven directly by a single GPIO pin. Active high.",
    pins: [
      { id: "pin1", label: "LD0", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin2", label: "LD1", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin3", label: "LD2", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin4", label: "LD3", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 200 },
      { id: "pin7", label: "LD4", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "input" },
      { id: "pin8", label: "LD5", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "input" },
      { id: "pin9", label: "LD6", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "input" },
      { id: "pin10", label: "LD7", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "input" },
      { id: "pin11", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin12", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 200 },
    ],
    geometry: pmodGeometry([
      { type: "cylinder", position: [1, 0.6, 1.5], size: [0.4, 0.5, 0.4], color: "#00cc44", emissive: "#00cc44", metalness: 0.3, roughness: 0.2 },
      { type: "cylinder", position: [2, 0.6, 1.5], size: [0.4, 0.5, 0.4], color: "#00cc44", emissive: "#00cc44", metalness: 0.3, roughness: 0.2 },
      { type: "cylinder", position: [3, 0.6, 1.5], size: [0.4, 0.5, 0.4], color: "#00cc44", emissive: "#00cc44", metalness: 0.3, roughness: 0.2 },
      { type: "cylinder", position: [4, 0.6, 1.5], size: [0.4, 0.5, 0.4], color: "#00cc44", emissive: "#00cc44", metalness: 0.3, roughness: 0.2 },
      { type: "cylinder", position: [5, 0.6, 1.5], size: [0.4, 0.5, 0.4], color: "#00cc44", emissive: "#00cc44", metalness: 0.3, roughness: 0.2 },
      { type: "cylinder", position: [6, 0.6, 1.5], size: [0.4, 0.5, 0.4], color: "#00cc44", emissive: "#00cc44", metalness: 0.3, roughness: 0.2 },
      { type: "cylinder", position: [7, 0.6, 1.5], size: [0.4, 0.5, 0.4], color: "#00cc44", emissive: "#00cc44", metalness: 0.3, roughness: 0.2 },
      { type: "cylinder", position: [0.5, 0.6, 1.5], size: [0.4, 0.5, 0.4], color: "#00cc44", emissive: "#00cc44", metalness: 0.3, roughness: 0.2 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 160,
    maxFrequency_Hz: 10_000_000,
    tags: ["led", "indicator", "light", "parallel", "gpio", "8-led", "pmod"],
  },

  // ========================================================================
  // 16. Pmod BTN — 4 push buttons (parallel)
  // ========================================================================
  {
    id: "pmod-btn",
    name: "Pmod BTN",
    category: "pmod",
    description:
      "Four push buttons with debounce circuitry. Active high output when pressed. Directly connected to GPIO.",
    pins: [
      { id: "pin1", label: "BTN0", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "output" },
      { id: "pin2", label: "BTN1", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "output" },
      { id: "pin3", label: "BTN2", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "output" },
      { id: "pin4", label: "BTN3", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "output" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "box", position: [1.5, 0.6, 1], size: [1, 0.6, 1], color: "#444444", roughness: 0.6 },
      { type: "box", position: [3, 0.6, 1], size: [1, 0.6, 1], color: "#444444", roughness: 0.6 },
      { type: "box", position: [4.5, 0.6, 1], size: [1, 0.6, 1], color: "#444444", roughness: 0.6 },
      { type: "box", position: [6, 0.6, 1], size: [1, 0.6, 1], color: "#444444", roughness: 0.6 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 1,
    maxFrequency_Hz: 50,
    tags: ["button", "push", "input", "debounce", "parallel", "gpio", "pmod"],
  },

  // ========================================================================
  // 17. Pmod SWT — 4 slide switches (parallel)
  // ========================================================================
  {
    id: "pmod-swt",
    name: "Pmod SWT",
    category: "pmod",
    description:
      "Four SPDT slide switches. High when ON, low when OFF. Directly connected to GPIO with pull-down resistors.",
    pins: [
      { id: "pin1", label: "SW0", type: "female-header", side: "bottom", offset: 0.083, electricalType: "signal", direction: "output" },
      { id: "pin2", label: "SW1", type: "female-header", side: "bottom", offset: 0.25, electricalType: "signal", direction: "output" },
      { id: "pin3", label: "SW2", type: "female-header", side: "bottom", offset: 0.417, electricalType: "signal", direction: "output" },
      { id: "pin4", label: "SW3", type: "female-header", side: "bottom", offset: 0.583, electricalType: "signal", direction: "output" },
      { id: "pin5", label: "GND", type: "female-header", side: "bottom", offset: 0.75, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "pin6", label: "VCC", type: "female-header", side: "bottom", offset: 0.917, electricalType: "power", voltage: 3.3, direction: "bidirectional", maxCurrent_mA: 100 },
    ],
    geometry: pmodGeometry([
      { type: "box", position: [1.5, 0.6, 1], size: [0.8, 0.5, 1.2], color: "#333333", roughness: 0.5 },
      { type: "box", position: [3, 0.6, 1], size: [0.8, 0.5, 1.2], color: "#333333", roughness: 0.5 },
      { type: "box", position: [4.5, 0.6, 1], size: [0.8, 0.5, 1.2], color: "#333333", roughness: 0.5 },
      { type: "box", position: [6, 0.6, 1], size: [0.8, 0.5, 1.2], color: "#333333", roughness: 0.5 },
      { type: "box", position: [1.5, 1.0, 0.7], size: [0.3, 0.3, 0.3], color: "#ffffff", roughness: 0.3 },
      { type: "box", position: [3, 1.0, 0.7], size: [0.3, 0.3, 0.3], color: "#ffffff", roughness: 0.3 },
      { type: "box", position: [4.5, 1.0, 0.7], size: [0.3, 0.3, 0.3], color: "#ffffff", roughness: 0.3 },
      { type: "box", position: [6, 1.0, 0.7], size: [0.3, 0.3, 0.3], color: "#ffffff", roughness: 0.3 },
    ]),
    voltageRange: { min: 3.3, max: 3.3 },
    maxCurrent_mA: 1,
    maxFrequency_Hz: 10,
    tags: ["switch", "slide", "toggle", "input", "parallel", "gpio", "pmod"],
  },

  // ========================================================================
  // 18. Red LED
  // ========================================================================
  {
    id: "led-red",
    name: "Red LED",
    category: "basic",
    description:
      "Standard 5mm through-hole red LED. Forward voltage 1.8-2.2V, 20mA typical forward current.",
    pins: [
      { id: "anode", label: "Anode (+)", type: "wire-lead", side: "bottom", offset: 0.35, electricalType: "signal", direction: "input", voltage: 2.0, maxCurrent_mA: 20 },
      { id: "cathode", label: "Cathode (-)", type: "wire-lead", side: "bottom", offset: 0.65, electricalType: "signal", direction: "output" },
    ],
    geometry: {
      width: 1.2,
      height: 1.5,
      depth: 1.2,
      bodyColor: "#cc0000",
      bodyMaterial: "plastic",
      parts: [
        { type: "cylinder", position: [0.6, 0, 0.6], size: [1.2, 0.4, 1.2], color: "#cc0000", roughness: 0.4 },
        { type: "sphere", position: [0.6, 0.4, 0.6], size: [1.2, 1.1, 1.2], color: "#ff0000", emissive: "#ff0000", metalness: 0.1, roughness: 0.15 },
        { type: "cylinder", position: [0.35, -0.8, 0.6], size: [0.08, 0.8, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.85, -0.8, 0.6], size: [0.08, 0.6, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 1.8, max: 2.2 },
    maxCurrent_mA: 20,
    tags: ["led", "red", "light", "indicator", "through-hole"],
  },

  // ========================================================================
  // 19. Green LED
  // ========================================================================
  {
    id: "led-green",
    name: "Green LED",
    category: "basic",
    description:
      "Standard 5mm through-hole green LED. Forward voltage 2.0-2.4V, 20mA typical forward current.",
    pins: [
      { id: "anode", label: "Anode (+)", type: "wire-lead", side: "bottom", offset: 0.35, electricalType: "signal", direction: "input", voltage: 2.2, maxCurrent_mA: 20 },
      { id: "cathode", label: "Cathode (-)", type: "wire-lead", side: "bottom", offset: 0.65, electricalType: "signal", direction: "output" },
    ],
    geometry: {
      width: 1.2,
      height: 1.5,
      depth: 1.2,
      bodyColor: "#00aa00",
      bodyMaterial: "plastic",
      parts: [
        { type: "cylinder", position: [0.6, 0, 0.6], size: [1.2, 0.4, 1.2], color: "#00aa00", roughness: 0.4 },
        { type: "sphere", position: [0.6, 0.4, 0.6], size: [1.2, 1.1, 1.2], color: "#00ff00", emissive: "#00ff00", metalness: 0.1, roughness: 0.15 },
        { type: "cylinder", position: [0.35, -0.8, 0.6], size: [0.08, 0.8, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.85, -0.8, 0.6], size: [0.08, 0.6, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 2.0, max: 2.4 },
    maxCurrent_mA: 20,
    tags: ["led", "green", "light", "indicator", "through-hole"],
  },

  // ========================================================================
  // 20. Yellow LED
  // ========================================================================
  {
    id: "led-yellow",
    name: "Yellow LED",
    category: "basic",
    description:
      "Standard 5mm through-hole yellow LED. Forward voltage 1.8-2.2V, 20mA typical forward current.",
    pins: [
      { id: "anode", label: "Anode (+)", type: "wire-lead", side: "bottom", offset: 0.35, electricalType: "signal", direction: "input", voltage: 2.0, maxCurrent_mA: 20 },
      { id: "cathode", label: "Cathode (-)", type: "wire-lead", side: "bottom", offset: 0.65, electricalType: "signal", direction: "output" },
    ],
    geometry: {
      width: 1.2,
      height: 1.5,
      depth: 1.2,
      bodyColor: "#ccaa00",
      bodyMaterial: "plastic",
      parts: [
        { type: "cylinder", position: [0.6, 0, 0.6], size: [1.2, 0.4, 1.2], color: "#ccaa00", roughness: 0.4 },
        { type: "sphere", position: [0.6, 0.4, 0.6], size: [1.2, 1.1, 1.2], color: "#ffdd00", emissive: "#ffdd00", metalness: 0.1, roughness: 0.15 },
        { type: "cylinder", position: [0.35, -0.8, 0.6], size: [0.08, 0.8, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.85, -0.8, 0.6], size: [0.08, 0.6, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 1.8, max: 2.2 },
    maxCurrent_mA: 20,
    tags: ["led", "yellow", "light", "indicator", "through-hole"],
  },

  // ========================================================================
  // 21. Blue LED
  // ========================================================================
  {
    id: "led-blue",
    name: "Blue LED",
    category: "basic",
    description:
      "Standard 5mm through-hole blue LED. Forward voltage 3.0-3.4V, 20mA typical forward current.",
    pins: [
      { id: "anode", label: "Anode (+)", type: "wire-lead", side: "bottom", offset: 0.35, electricalType: "signal", direction: "input", voltage: 3.2, maxCurrent_mA: 20 },
      { id: "cathode", label: "Cathode (-)", type: "wire-lead", side: "bottom", offset: 0.65, electricalType: "signal", direction: "output" },
    ],
    geometry: {
      width: 1.2,
      height: 1.5,
      depth: 1.2,
      bodyColor: "#0000aa",
      bodyMaterial: "plastic",
      parts: [
        { type: "cylinder", position: [0.6, 0, 0.6], size: [1.2, 0.4, 1.2], color: "#0000aa", roughness: 0.4 },
        { type: "sphere", position: [0.6, 0.4, 0.6], size: [1.2, 1.1, 1.2], color: "#0044ff", emissive: "#0044ff", metalness: 0.1, roughness: 0.15 },
        { type: "cylinder", position: [0.35, -0.8, 0.6], size: [0.08, 0.8, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.85, -0.8, 0.6], size: [0.08, 0.6, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 3.0, max: 3.4 },
    maxCurrent_mA: 20,
    tags: ["led", "blue", "light", "indicator", "through-hole"],
  },

  // ========================================================================
  // 22. RGB LED (common cathode)
  // ========================================================================
  {
    id: "led-rgb",
    name: "RGB LED",
    category: "basic",
    description:
      "5mm through-hole RGB LED with common cathode. Three independent channels (R, G, B), each rated at 20mA.",
    pins: [
      { id: "red", label: "Red Anode", type: "wire-lead", side: "bottom", offset: 0.15, electricalType: "signal", direction: "input", voltage: 2.0, maxCurrent_mA: 20 },
      { id: "cathode", label: "Cathode (-)", type: "wire-lead", side: "bottom", offset: 0.38, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "green", label: "Green Anode", type: "wire-lead", side: "bottom", offset: 0.62, electricalType: "signal", direction: "input", voltage: 2.2, maxCurrent_mA: 20 },
      { id: "blue", label: "Blue Anode", type: "wire-lead", side: "bottom", offset: 0.85, electricalType: "signal", direction: "input", voltage: 3.2, maxCurrent_mA: 20 },
    ],
    geometry: {
      width: 1.4,
      height: 1.5,
      depth: 1.4,
      bodyColor: "#dddddd",
      bodyMaterial: "plastic",
      parts: [
        { type: "cylinder", position: [0.7, 0, 0.7], size: [1.4, 0.4, 1.4], color: "#cccccc", roughness: 0.4 },
        { type: "sphere", position: [0.7, 0.4, 0.7], size: [1.4, 1.1, 1.4], color: "#ffffff", emissive: "#ffffff", metalness: 0.1, roughness: 0.1 },
        { type: "cylinder", position: [0.2, -0.8, 0.7], size: [0.08, 0.8, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.5, -0.8, 0.7], size: [0.08, 1.0, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.9, -0.8, 0.7], size: [0.08, 0.8, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [1.2, -0.8, 0.7], size: [0.08, 0.8, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 1.8, max: 3.4 },
    maxCurrent_mA: 60,
    tags: ["led", "rgb", "color", "light", "indicator", "common-cathode", "through-hole"],
  },

  // ========================================================================
  // 23. Resistor 100 ohm
  // ========================================================================
  {
    id: "resistor-100",
    name: "Resistor 100\u03A9",
    category: "basic",
    description:
      "100 ohm through-hole carbon film resistor. 1/4W rated. Color bands: brown-black-brown-gold.",
    pins: [
      { id: "lead1", label: "Lead 1", type: "wire-lead", side: "left", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
      { id: "lead2", label: "Lead 2", type: "wire-lead", side: "right", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
    ],
    geometry: {
      width: 3,
      height: 0.6,
      depth: 0.6,
      bodyColor: "#d2b48c",
      bodyMaterial: "ceramic",
      parts: [
        { type: "cylinder", position: [1.5, 0.3, 0.3], size: [1.8, 0.55, 0.55], color: "#d2b48c", roughness: 0.7 },
        { type: "cylinder", position: [0, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [2.2, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "box", position: [0.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#8B4513" },
        { type: "box", position: [1.2, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#000000" },
        { type: "box", position: [1.5, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#8B4513" },
        { type: "box", position: [1.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FFD700" },
      ],
    },
    voltageRange: { min: 0, max: 50 },
    maxCurrent_mA: 50,
    tags: ["resistor", "100", "ohm", "passive", "through-hole"],
  },

  // ========================================================================
  // 24. Resistor 330 ohm
  // ========================================================================
  {
    id: "resistor-330",
    name: "Resistor 330\u03A9",
    category: "basic",
    description:
      "330 ohm through-hole carbon film resistor. 1/4W rated. Color bands: orange-orange-brown-gold. Common LED current-limiting resistor for 3.3V.",
    pins: [
      { id: "lead1", label: "Lead 1", type: "wire-lead", side: "left", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
      { id: "lead2", label: "Lead 2", type: "wire-lead", side: "right", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
    ],
    geometry: {
      width: 3,
      height: 0.6,
      depth: 0.6,
      bodyColor: "#d2b48c",
      bodyMaterial: "ceramic",
      parts: [
        { type: "cylinder", position: [1.5, 0.3, 0.3], size: [1.8, 0.55, 0.55], color: "#d2b48c", roughness: 0.7 },
        { type: "cylinder", position: [0, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [2.2, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "box", position: [0.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FF6600" },
        { type: "box", position: [1.2, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FF6600" },
        { type: "box", position: [1.5, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#8B4513" },
        { type: "box", position: [1.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FFD700" },
      ],
    },
    voltageRange: { min: 0, max: 50 },
    maxCurrent_mA: 27,
    tags: ["resistor", "330", "ohm", "passive", "through-hole", "led-limiting"],
  },

  // ========================================================================
  // 25. Resistor 470 ohm
  // ========================================================================
  {
    id: "resistor-470",
    name: "Resistor 470\u03A9",
    category: "basic",
    description:
      "470 ohm through-hole carbon film resistor. 1/4W rated. Color bands: yellow-violet-brown-gold.",
    pins: [
      { id: "lead1", label: "Lead 1", type: "wire-lead", side: "left", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
      { id: "lead2", label: "Lead 2", type: "wire-lead", side: "right", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
    ],
    geometry: {
      width: 3,
      height: 0.6,
      depth: 0.6,
      bodyColor: "#d2b48c",
      bodyMaterial: "ceramic",
      parts: [
        { type: "cylinder", position: [1.5, 0.3, 0.3], size: [1.8, 0.55, 0.55], color: "#d2b48c", roughness: 0.7 },
        { type: "cylinder", position: [0, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [2.2, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "box", position: [0.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FFFF00" },
        { type: "box", position: [1.2, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#9400D3" },
        { type: "box", position: [1.5, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#8B4513" },
        { type: "box", position: [1.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FFD700" },
      ],
    },
    voltageRange: { min: 0, max: 50 },
    maxCurrent_mA: 23,
    tags: ["resistor", "470", "ohm", "passive", "through-hole"],
  },

  // ========================================================================
  // 26. Resistor 1k ohm
  // ========================================================================
  {
    id: "resistor-1k",
    name: "Resistor 1k\u03A9",
    category: "basic",
    description:
      "1 kilohm through-hole carbon film resistor. 1/4W rated. Color bands: brown-black-red-gold.",
    pins: [
      { id: "lead1", label: "Lead 1", type: "wire-lead", side: "left", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
      { id: "lead2", label: "Lead 2", type: "wire-lead", side: "right", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
    ],
    geometry: {
      width: 3,
      height: 0.6,
      depth: 0.6,
      bodyColor: "#d2b48c",
      bodyMaterial: "ceramic",
      parts: [
        { type: "cylinder", position: [1.5, 0.3, 0.3], size: [1.8, 0.55, 0.55], color: "#d2b48c", roughness: 0.7 },
        { type: "cylinder", position: [0, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [2.2, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "box", position: [0.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#8B4513" },
        { type: "box", position: [1.2, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#000000" },
        { type: "box", position: [1.5, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FF0000" },
        { type: "box", position: [1.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FFD700" },
      ],
    },
    voltageRange: { min: 0, max: 50 },
    maxCurrent_mA: 15,
    tags: ["resistor", "1k", "1000", "ohm", "passive", "through-hole"],
  },

  // ========================================================================
  // 27. Resistor 10k ohm
  // ========================================================================
  {
    id: "resistor-10k",
    name: "Resistor 10k\u03A9",
    category: "basic",
    description:
      "10 kilohm through-hole carbon film resistor. 1/4W rated. Color bands: brown-black-orange-gold. Common pull-up/pull-down value.",
    pins: [
      { id: "lead1", label: "Lead 1", type: "wire-lead", side: "left", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
      { id: "lead2", label: "Lead 2", type: "wire-lead", side: "right", offset: 0.5, electricalType: "signal", direction: "bidirectional" },
    ],
    geometry: {
      width: 3,
      height: 0.6,
      depth: 0.6,
      bodyColor: "#d2b48c",
      bodyMaterial: "ceramic",
      parts: [
        { type: "cylinder", position: [1.5, 0.3, 0.3], size: [1.8, 0.55, 0.55], color: "#d2b48c", roughness: 0.7 },
        { type: "cylinder", position: [0, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [2.2, 0.3, 0.3], size: [0.8, 0.06, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "box", position: [0.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#8B4513" },
        { type: "box", position: [1.2, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#000000" },
        { type: "box", position: [1.5, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FF6600" },
        { type: "box", position: [1.9, 0.1, 0.1], size: [0.12, 0.45, 0.45], color: "#FFD700" },
      ],
    },
    voltageRange: { min: 0, max: 50 },
    maxCurrent_mA: 5,
    tags: ["resistor", "10k", "10000", "ohm", "passive", "through-hole", "pull-up", "pull-down"],
  },

  // ========================================================================
  // 28. Potentiometer 10k ohm
  // ========================================================================
  {
    id: "potentiometer-10k",
    name: "Potentiometer 10k\u03A9",
    category: "basic",
    description:
      "10 kilohm through-hole rotary potentiometer. 3-pin (CW, wiper, CCW). Linear taper, 1/2W rated.",
    pins: [
      { id: "pin1", label: "CW (High)", type: "wire-lead", side: "bottom", offset: 0.2, electricalType: "analog", direction: "bidirectional" },
      { id: "wiper", label: "Wiper (Output)", type: "wire-lead", side: "bottom", offset: 0.5, electricalType: "analog", direction: "output" },
      { id: "pin3", label: "CCW (Low)", type: "wire-lead", side: "bottom", offset: 0.8, electricalType: "analog", direction: "bidirectional" },
    ],
    geometry: {
      width: 2.5,
      height: 2,
      depth: 2.5,
      bodyColor: "#1a6699",
      bodyMaterial: "plastic",
      parts: [
        { type: "cylinder", position: [1.25, 0, 1.25], size: [2.5, 0.8, 2.5], color: "#1a6699", roughness: 0.6 },
        { type: "cylinder", position: [1.25, 0.8, 1.25], size: [0.8, 1.2, 0.8], color: "#c0c0c0", metalness: 0.8, roughness: 0.3 },
        { type: "box", position: [1.1, 1.5, 1.1], size: [0.3, 0.5, 0.3], color: "#888888", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.5, -0.5, 1.25], size: [0.08, 0.5, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [1.25, -0.5, 1.25], size: [0.08, 0.5, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [2.0, -0.5, 1.25], size: [0.08, 0.5, 0.08], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 0, max: 50 },
    maxCurrent_mA: 10,
    tags: ["potentiometer", "variable", "resistor", "10k", "knob", "analog", "through-hole"],
  },

  // ========================================================================
  // 29. Ceramic capacitor 100nF
  // ========================================================================
  {
    id: "capacitor-100nf",
    name: "Ceramic Capacitor 100nF",
    category: "basic",
    description:
      "100nF (0.1uF) ceramic disc capacitor. 50V rated. Common decoupling/bypass capacitor for digital circuits.",
    pins: [
      { id: "lead1", label: "Lead 1", type: "wire-lead", side: "bottom", offset: 0.35, electricalType: "signal", direction: "bidirectional" },
      { id: "lead2", label: "Lead 2", type: "wire-lead", side: "bottom", offset: 0.65, electricalType: "signal", direction: "bidirectional" },
    ],
    geometry: {
      width: 1.2,
      height: 1.4,
      depth: 0.5,
      bodyColor: "#e8a020",
      bodyMaterial: "ceramic",
      parts: [
        { type: "box", position: [0.2, 0.3, 0.1], size: [0.8, 1.0, 0.3], color: "#e8a020", roughness: 0.5 },
        { type: "cylinder", position: [0.4, -0.5, 0.25], size: [0.06, 0.8, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.8, -0.5, 0.25], size: [0.06, 0.8, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 0, max: 50 },
    maxCurrent_mA: 100,
    tags: ["capacitor", "100nf", "0.1uf", "ceramic", "decoupling", "bypass", "passive", "through-hole"],
  },

  // ========================================================================
  // 30. Piezo buzzer
  // ========================================================================
  {
    id: "piezo-buzzer",
    name: "Piezo Buzzer",
    category: "basic",
    description:
      "Active piezoelectric buzzer. 3-5V operating, produces ~2.7kHz tone when powered. 30mA typical current draw.",
    pins: [
      { id: "positive", label: "Positive (+)", type: "wire-lead", side: "bottom", offset: 0.35, electricalType: "signal", direction: "input", maxCurrent_mA: 30 },
      { id: "negative", label: "Negative (-)", type: "wire-lead", side: "bottom", offset: 0.65, electricalType: "ground", voltage: 0, direction: "bidirectional" },
    ],
    geometry: {
      width: 2.5,
      height: 1.5,
      depth: 2.5,
      bodyColor: "#1a1a1a",
      bodyMaterial: "plastic",
      parts: [
        { type: "cylinder", position: [1.25, 0, 1.25], size: [2.5, 1.0, 2.5], color: "#1a1a1a", roughness: 0.5 },
        { type: "cylinder", position: [1.25, 1.0, 1.25], size: [0.6, 0.3, 0.6], color: "#333333", roughness: 0.4 },
        { type: "cylinder", position: [0.85, -0.5, 1.25], size: [0.06, 0.5, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [1.65, -0.5, 1.25], size: [0.06, 0.5, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 3, max: 5 },
    maxCurrent_mA: 30,
    maxFrequency_Hz: 2700,
    tags: ["buzzer", "piezo", "audio", "sound", "speaker", "alert"],
  },

  // ========================================================================
  // 31. DC motor
  // ========================================================================
  {
    id: "dc-motor",
    name: "DC Motor",
    category: "basic",
    description:
      "Small hobby DC motor (FA-130 type). 5-12V operating range, ~300mA typical, ~16000 RPM no-load at 6V.",
    pins: [
      { id: "positive", label: "Motor +", type: "wire-lead", side: "left", offset: 0.3, electricalType: "power", direction: "input", maxCurrent_mA: 500 },
      { id: "negative", label: "Motor -", type: "wire-lead", side: "left", offset: 0.7, electricalType: "power", direction: "input" },
    ],
    geometry: {
      width: 3,
      height: 2.5,
      depth: 2.5,
      bodyColor: "#c0c0c0",
      bodyMaterial: "metal",
      parts: [
        { type: "cylinder", position: [1.5, 1.25, 1.25], size: [2.5, 2.2, 2.2], color: "#c0c0c0", metalness: 0.7, roughness: 0.4 },
        { type: "cylinder", position: [2.8, 1.25, 1.25], size: [0.8, 0.2, 0.2], color: "#888888", metalness: 0.9, roughness: 0.2 },
        { type: "box", position: [0, 0.5, 0.5], size: [0.4, 1.5, 1.5], color: "#997700", metalness: 0.3, roughness: 0.5 },
      ],
    },
    voltageRange: { min: 5, max: 12 },
    maxCurrent_mA: 300,
    tags: ["motor", "dc", "actuator", "spinning", "hobby"],
  },

  // ========================================================================
  // 32. Servo motor SG90
  // ========================================================================
  {
    id: "servo-sg90",
    name: "Servo Motor SG90",
    category: "basic",
    description:
      "Micro servo motor SG90. 4.8-6V operating, ~200mA running current, 180 degree rotation, 1.8kg-cm torque.",
    pins: [
      { id: "signal", label: "Signal (Orange)", type: "wire-lead", side: "left", offset: 0.2, electricalType: "signal", direction: "input" },
      { id: "vcc", label: "VCC (Red)", type: "wire-lead", side: "left", offset: 0.5, electricalType: "power", voltage: 5, direction: "input", maxCurrent_mA: 500 },
      { id: "gnd", label: "GND (Brown)", type: "wire-lead", side: "left", offset: 0.8, electricalType: "ground", voltage: 0, direction: "bidirectional" },
    ],
    geometry: {
      width: 3.2,
      height: 2.8,
      depth: 1.5,
      bodyColor: "#2266cc",
      bodyMaterial: "plastic",
      parts: [
        { type: "box", position: [0, 0, 0], size: [3.2, 2.2, 1.5], color: "#2266cc", roughness: 0.5 },
        { type: "box", position: [-0.2, 2.2, 0], size: [3.6, 0.3, 1.5], color: "#2266cc", roughness: 0.5 },
        { type: "cylinder", position: [2.4, 2.5, 0.75], size: [0.8, 0.4, 0.8], color: "#ffffff", roughness: 0.3 },
        { type: "box", position: [2, 2.9, 0.5], size: [1.5, 0.15, 0.5], color: "#ffffff", roughness: 0.4 },
      ],
    },
    voltageRange: { min: 4.8, max: 6 },
    maxCurrent_mA: 200,
    maxFrequency_Hz: 50,
    tags: ["servo", "motor", "sg90", "micro", "actuator", "pwm", "hobby"],
  },

  // ========================================================================
  // 33. Photoresistor / LDR
  // ========================================================================
  {
    id: "photoresistor",
    name: "Photoresistor (LDR)",
    category: "basic",
    description:
      "Light-dependent resistor. Resistance varies from ~1k ohm (bright) to ~10M ohm (dark). Used in voltage dividers for light sensing.",
    pins: [
      { id: "lead1", label: "Lead 1", type: "wire-lead", side: "bottom", offset: 0.35, electricalType: "analog", direction: "bidirectional" },
      { id: "lead2", label: "Lead 2", type: "wire-lead", side: "bottom", offset: 0.65, electricalType: "analog", direction: "bidirectional" },
    ],
    geometry: {
      width: 1.5,
      height: 1.2,
      depth: 1.5,
      bodyColor: "#cc6633",
      bodyMaterial: "ceramic",
      parts: [
        { type: "cylinder", position: [0.75, 0.2, 0.75], size: [1.3, 0.4, 1.3], color: "#cc6633", roughness: 0.6 },
        { type: "cylinder", position: [0.75, 0.5, 0.75], size: [1.0, 0.15, 1.0], color: "#e8c060", roughness: 0.3 },
        { type: "box", position: [0.3, 0.5, 0.3], size: [0.9, 0.05, 0.1], color: "#aa4400", roughness: 0.4 },
        { type: "box", position: [0.3, 0.5, 0.5], size: [0.9, 0.05, 0.1], color: "#aa4400", roughness: 0.4 },
        { type: "box", position: [0.3, 0.5, 0.7], size: [0.9, 0.05, 0.1], color: "#aa4400", roughness: 0.4 },
        { type: "box", position: [0.3, 0.5, 0.9], size: [0.9, 0.05, 0.1], color: "#aa4400", roughness: 0.4 },
        { type: "cylinder", position: [0.5, -0.5, 0.75], size: [0.06, 0.7, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [1.0, -0.5, 0.75], size: [0.06, 0.7, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 0, max: 50 },
    maxCurrent_mA: 5,
    tags: ["photoresistor", "ldr", "light", "sensor", "analog", "variable", "resistor"],
  },

  // ========================================================================
  // 34. Relay module (5V)
  // ========================================================================
  {
    id: "relay-module",
    name: "Relay Module 5V",
    category: "basic",
    description:
      "5V single-channel relay module with optocoupler isolation. Coil draws 70mA. Switches up to 10A at 250VAC / 30VDC.",
    pins: [
      { id: "vcc", label: "VCC", type: "wire-lead", side: "left", offset: 0.2, electricalType: "power", voltage: 5, direction: "input", maxCurrent_mA: 80 },
      { id: "gnd", label: "GND", type: "wire-lead", side: "left", offset: 0.5, electricalType: "ground", voltage: 0, direction: "bidirectional" },
      { id: "signal", label: "IN (Signal)", type: "wire-lead", side: "left", offset: 0.8, electricalType: "signal", direction: "input" },
      { id: "com", label: "COM", type: "wire-lead", side: "right", offset: 0.2, electricalType: "power", direction: "bidirectional" },
      { id: "no", label: "NO", type: "wire-lead", side: "right", offset: 0.5, electricalType: "power", direction: "bidirectional" },
      { id: "nc", label: "NC", type: "wire-lead", side: "right", offset: 0.8, electricalType: "power", direction: "bidirectional" },
    ],
    geometry: {
      width: 5,
      height: 2.5,
      depth: 3,
      bodyColor: "#003399",
      bodyMaterial: "plastic",
      parts: [
        { type: "box", position: [0, 0, 0], size: [5, 0.6, 3], color: "#1a5c2a", roughness: 0.8 },
        { type: "box", position: [1, 0.6, 0.5], size: [3, 1.8, 2], color: "#003399", roughness: 0.5 },
        { type: "ic-chip", position: [0.2, 0.6, 0.5], size: [0.8, 0.4, 0.8], color: "#1a1a1a", metalness: 0.2, roughness: 0.5 },
        { type: "cylinder", position: [4.2, 0.6, 1.5], size: [0.5, 0.8, 0.5], color: "#00cc44", emissive: "#00cc44", metalness: 0.1, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 5, max: 5 },
    maxCurrent_mA: 70,
    maxFrequency_Hz: 10_000,
    tags: ["relay", "switch", "module", "isolation", "power", "high-voltage", "optocoupler"],
  },

  // ========================================================================
  // 35. Push button (momentary)
  // ========================================================================
  {
    id: "push-button",
    name: "Push Button",
    category: "basic",
    description:
      "6mm tactile momentary push button switch. 4-pin (2 pairs internally connected). Rated 50mA at 12V.",
    pins: [
      { id: "pin1a", label: "Pin 1A", type: "wire-lead", side: "left", offset: 0.3, electricalType: "signal", direction: "bidirectional" },
      { id: "pin1b", label: "Pin 1B", type: "wire-lead", side: "right", offset: 0.3, electricalType: "signal", direction: "bidirectional" },
      { id: "pin2a", label: "Pin 2A", type: "wire-lead", side: "left", offset: 0.7, electricalType: "signal", direction: "bidirectional" },
      { id: "pin2b", label: "Pin 2B", type: "wire-lead", side: "right", offset: 0.7, electricalType: "signal", direction: "bidirectional" },
    ],
    geometry: {
      width: 1.5,
      height: 1.2,
      depth: 1.5,
      bodyColor: "#333333",
      bodyMaterial: "plastic",
      parts: [
        { type: "box", position: [0, 0, 0], size: [1.5, 0.6, 1.5], color: "#333333", roughness: 0.5 },
        { type: "cylinder", position: [0.75, 0.6, 0.75], size: [0.8, 0.5, 0.8], color: "#ffffff", roughness: 0.3 },
        { type: "cylinder", position: [0.2, -0.5, 0.3], size: [0.06, 0.5, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [1.3, -0.5, 0.3], size: [0.06, 0.5, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [0.2, -0.5, 1.2], size: [0.06, 0.5, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
        { type: "cylinder", position: [1.3, -0.5, 1.2], size: [0.06, 0.5, 0.06], color: "#c0c0c0", metalness: 0.9, roughness: 0.2 },
      ],
    },
    voltageRange: { min: 0, max: 12 },
    maxCurrent_mA: 50,
    tags: ["button", "push", "tactile", "momentary", "switch", "input", "through-hole"],
  },
];

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------

/**
 * Find a component definition by its unique ID.
 */
export function findComponentDef(id: string): ComponentDef | undefined {
  return COMPONENT_REGISTRY.find((c) => c.id === id);
}

/**
 * Search components by case-insensitive matching against name, description,
 * tags, and id fields.
 */
export function searchComponents(query: string): ComponentDef[] {
  const lower = query.toLowerCase();
  return COMPONENT_REGISTRY.filter((c) => {
    if (c.id.toLowerCase().includes(lower)) return true;
    if (c.name.toLowerCase().includes(lower)) return true;
    if (c.description.toLowerCase().includes(lower)) return true;
    if (c.tags.some((t) => t.toLowerCase().includes(lower))) return true;
    return false;
  });
}
