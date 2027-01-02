// Board definitions, starter code, and TinyML resources for ProtoFlash IDE.

import type { TargetBoard } from '../types/ide';

export type HardwareMode = 'blocks' | 'python' | 'cpp' | 'ml';
export type SoftwareLang = 'python' | 'cpp' | 'ml';
export type BoardIconKey = 'cpu' | 'circuit' | 'microchip' | 'grid' | 'zap';

export type BoardFamilyId = 'esp32-family' | 'uno-family' | 'nano-family' | 'microbit-family';

export interface Board {
  id: string;
  familyId: BoardFamilyId;
  familyName: string;
  variantLabel: string;
  targetBoard: TargetBoard;
  name: string;
  icon: BoardIconKey;
  fqbn: string;
  desc: string;
  bestFor: string;
  voltage: string;
  ledPin: string;
  tinyMLCapable?: boolean;
  wiringTips: { part: string; pin: string; note: string }[];
}

export const BOARD_FAMILIES: Array<{
  id: BoardFamilyId;
  name: string;
  icon: BoardIconKey;
  voltage: string;
  bestFor: string;
  desc: string;
  variantPrompt?: string;
}> = [
  {
    id: 'esp32-family',
    name: 'ESP32',
    icon: 'cpu',
    voltage: '3.3V',
    bestFor: 'Wi-Fi, IoT & TinyML',
    desc: 'Choose ESP32, ESP32-S3, or XIAO ESP32S3',
    variantPrompt: 'Select ESP32 Model',
  },
  {
    id: 'uno-family',
    name: 'Arduino Uno',
    icon: 'circuit',
    voltage: '5V',
    bestFor: 'First Blink, Motors & Robots',
    desc: 'Classic ATmega328P 5V board',
  },
  {
    id: 'nano-family',
    name: 'Arduino Nano',
    icon: 'microchip',
    voltage: '5V',
    bestFor: 'Breadboards & Small Bots',
    desc: 'Choose New / Old Bootloader or ATmega168',
    variantPrompt: 'Select Processor / Bootloader',
  },
  {
    id: 'microbit-family',
    name: 'micro:bit',
    icon: 'grid',
    voltage: '3.3V',
    bestFor: 'Games, Wearables & 5×5 LEDs',
    desc: '5×5 LED matrix & onboard sensors',
  },
];

export const BOARDS: Board[] = [
  {
    id: 'esp32',
    familyId: 'esp32-family',
    familyName: 'ESP32',
    variantLabel: 'ESP32 (Normal)',
    targetBoard: 'esp32',
    name: 'ESP32',
    icon: 'cpu',
    fqbn: 'esp32:esp32:esp32',
    desc: 'WiFi + BLE · classic dual-core DevKit',
    bestFor: 'Wi-Fi, Smart Home & IoT',
    voltage: '3.3V',
    ledPin: 'GPIO 2',
    wiringTips: [
      { part: 'Built-in LED', pin: 'GPIO 2', note: 'No wires needed — blinks onboard!' },
      { part: 'Relay / Buzzer', pin: 'GPIO 5 / 13', note: 'Connect VCC → 3.3V or 5V, GND → GND' },
      { part: 'Ultrasonic Sensor', pin: 'TRIG 5 · ECHO 18', note: 'Power VCC → 5V (VIN), GND → GND' },
      { part: 'OLED Screen (I2C)', pin: 'SDA 21 · SCL 22', note: 'Standard I2C pins on ESP32' },
    ],
  },
  {
    id: 'esp32s3',
    familyId: 'esp32-family',
    familyName: 'ESP32',
    variantLabel: 'ESP32-S3 (TinyML)',
    targetBoard: 'esp32s3',
    name: 'ESP32-S3',
    icon: 'cpu',
    fqbn: 'esp32:esp32:esp32s3',
    desc: 'AI vector instructions · native USB · TinyML ready',
    bestFor: 'TinyML, Camera AI & Smart IoT',
    voltage: '3.3V',
    ledPin: 'GPIO 48',
    tinyMLCapable: true,
    wiringTips: [
      { part: 'Built-in RGB LED', pin: 'GPIO 48', note: 'Onboard status/RGB LED on ESP32-S3' },
      { part: 'I2C OLED / Sensors', pin: 'SDA 8 · SCL 9', note: 'Default I2C pins on ESP32-S3 DevKit' },
      { part: 'USB-OTG Port', pin: 'Native USB', note: 'Plug into USB port for fast upload & serial' },
      { part: 'TinyML Audio/Cam', pin: 'SPI / I2S', note: 'Supports Edge Impulse & ESP-DL' },
    ],
  },
  {
    id: 'xiao',
    familyId: 'esp32-family',
    familyName: 'ESP32',
    variantLabel: 'XIAO ESP32S3 (TinyML)',
    targetBoard: 'xiao-esp32',
    name: 'XIAO ESP32S3',
    icon: 'zap',
    fqbn: 'esp32:esp32:XIAO_ESP32S3',
    desc: 'Thumb-sized ESP32-S3 · WiFi + BLE',
    bestFor: 'TinyML, Wearables & Edge AI',
    voltage: '3.3V',
    ledPin: 'GPIO 21',
    tinyMLCapable: true,
    wiringTips: [
      { part: 'Built-in LED', pin: 'GPIO 21', note: 'User LED on tiny XIAO board' },
      { part: 'Analog Pins', pin: 'A0 – A5 (GPIO 1–6)', note: 'Compact 14-pin thumb-sized layout' },
      { part: 'I2C OLED', pin: 'D4 (SDA) · D5 (SCL)', note: 'GPIO 5 and GPIO 6' },
      { part: 'USB-C Port', pin: 'Native USB', note: 'Plug directly — no external adapter' },
    ],
  },
  {
    id: 'uno',
    familyId: 'uno-family',
    familyName: 'Arduino Uno',
    variantLabel: 'ATmega328P',
    targetBoard: 'uno',
    name: 'Arduino Uno',
    icon: 'circuit',
    fqbn: 'arduino:avr:uno',
    desc: 'ATmega328P · 5V logic',
    bestFor: 'First Blink, Motors & Robots',
    voltage: '5V',
    ledPin: 'Pin 13',
    wiringTips: [
      { part: 'Built-in LED', pin: 'D13', note: 'Labeled "L" right on the board' },
      { part: 'Servo Motor', pin: 'D9 (PWM)', note: 'Red → 5V, Brown → GND, Orange → D9' },
      { part: 'Ultrasonic Sensor', pin: 'TRIG 9 · ECHO 10', note: 'VCC → 5V, GND → GND' },
      { part: 'Light / Soil Sensor', pin: 'A0 (Analog)', note: 'Reads 0 to 1023 brightness/moisture' },
    ],
  },
  {
    id: 'nano',
    familyId: 'nano-family',
    familyName: 'Arduino Nano',
    variantLabel: 'ATmega328P (New Bootloader)',
    targetBoard: 'nano',
    name: 'Arduino Nano (New Bootloader)',
    icon: 'microchip',
    fqbn: 'arduino:avr:nano',
    desc: 'Compact ATmega328P · standard bootloader',
    bestFor: 'Breadboards & Small Bots',
    voltage: '5V',
    ledPin: 'Pin 13',
    wiringTips: [
      { part: 'Built-in LED', pin: 'D13', note: 'Great for testing your first upload' },
      { part: 'Buzzer', pin: 'D8', note: 'Long leg (+) → D8, Short leg (-) → GND' },
      { part: 'Relay Module', pin: 'D7', note: 'IN → D7, VCC → 5V, GND → GND' },
      { part: 'Analog Sensors', pin: 'A0 – A7', note: 'Plug directly into breadboard rows' },
    ],
  },
  {
    id: 'nano-old',
    familyId: 'nano-family',
    familyName: 'Arduino Nano',
    variantLabel: 'ATmega328P (Old Bootloader)',
    targetBoard: 'nano',
    name: 'Arduino Nano (Old Bootloader)',
    icon: 'microchip',
    fqbn: 'arduino:avr:nano:cpu=atmega328old',
    desc: 'For clone / older Nano boards (57600 baud)',
    bestFor: 'Older & Clone Nano Boards',
    voltage: '5V',
    ledPin: 'Pin 13',
    wiringTips: [
      { part: 'Built-in LED', pin: 'D13', note: 'Use if normal Nano upload fails to sync' },
      { part: 'Buzzer', pin: 'D8', note: 'Long leg (+) → D8, Short leg (-) → GND' },
      { part: 'Relay Module', pin: 'D7', note: 'IN → D7, VCC → 5V, GND → GND' },
      { part: 'Analog Sensors', pin: 'A0 – A7', note: 'Plug directly into breadboard rows' },
    ],
  },
  {
    id: 'nano-168',
    familyId: 'nano-family',
    familyName: 'Arduino Nano',
    variantLabel: 'ATmega168',
    targetBoard: 'nano',
    name: 'Arduino Nano (ATmega168)',
    icon: 'microchip',
    fqbn: 'arduino:avr:nano:cpu=atmega168',
    desc: 'Compact ATmega168 Nano variant',
    bestFor: 'Legacy ATmega168 Nano',
    voltage: '5V',
    ledPin: 'Pin 13',
    wiringTips: [
      { part: 'Built-in LED', pin: 'D13', note: '16 KB flash memory Nano board' },
      { part: 'Buzzer', pin: 'D8', note: 'Long leg (+) → D8, Short leg (-) → GND' },
    ],
  },
  {
    id: 'microbit',
    familyId: 'microbit-family',
    familyName: 'micro:bit',
    variantLabel: 'v1 / v2',
    targetBoard: 'microbit',
    name: 'micro:bit',
    icon: 'grid',
    fqbn: 'microbit:nrf51:microbit',
    desc: '5×5 LED · onboard sensors',
    bestFor: 'Games, Wearables & 5×5 LEDs',
    voltage: '3.3V',
    ledPin: '5×5 Matrix',
    wiringTips: [
      { part: '5×5 LED Screen', pin: 'Built-in', note: 'Show hearts, numbers & scrolling text' },
      { part: 'Buttons A & B', pin: 'Built-in', note: 'No external wiring required!' },
      { part: 'Temp & Compass', pin: 'Built-in', note: 'Sensors are already on the back' },
      { part: 'External Pins', pin: 'P0, P1, P2', note: 'Use alligator clips for buzzers/LEDs' },
    ],
  },
];

export const TINYML_EXTERNAL_LINKS = [
  {
    name: 'Google Teachable Machine',
    desc: 'Train image, sound, or pose models in 2 minutes (no code)',
    url: 'https://teachablemachine.withgoogle.com/',
  },
  {
    name: 'Edge Impulse Studio',
    desc: 'Export TinyML models directly for ESP32 & XIAO ESP32S3',
    url: 'https://edgeimpulse.com/',
  },
];

export interface HardwareTinyMlProject {
  title: string;
  boardTag: string;
  desc: string;
  url: string;
}

export const HARDWARE_TINYML_PROJECTS: HardwareTinyMlProject[] = [
  {
    title: 'Google Teachable Machine',
    boardTag: 'No-Code Training',
    desc: 'Train an image, audio, or pose model right in your browser.',
    url: 'https://teachablemachine.withgoogle.com/',
  },
  {
    title: 'Edge Impulse Studio',
    boardTag: 'ESP32S3 & XIAO',
    desc: 'Collect sensor/camera data and export a ready Arduino library.',
    url: 'https://edgeimpulse.com/',
  },
  {
    title: 'XIAO ESP32S3 Sense TinyML',
    boardTag: 'XIAO ESP32S3',
    desc: 'Official Seeed guide for camera & voice AI on XIAO ESP32S3.',
    url: 'https://wiki.seeedstudio.com/xiao_esp32s3_getting_started/',
  },
  {
    title: 'ESP-DL Face & Object Detection',
    boardTag: 'ESP32S3',
    desc: 'Espressif deep learning examples for ESP32-S3.',
    url: 'https://github.com/espressif/esp-dl',
  },
  {
    title: 'TFLite Micro for ESP32',
    boardTag: 'ESP32 / S3',
    desc: 'Person detection & wake-word TensorFlow Lite Micro examples.',
    url: 'https://github.com/espressif/tflite-micro-esp-examples',
  },
  {
    title: 'Arduino TinyML Guide',
    boardTag: 'Tutorial',
    desc: 'Step-by-step introduction to running ML on microcontrollers.',
    url: 'https://docs.arduino.cc/tutorials/nano-33-ble-sense/get-started-with-machine-learning/',
  },
];

export interface SoftwareMlTemplate {
  id: string;
  title: string;
  desc: string;
  depsSize: string;
  accent: string;
}

export const SOFTWARE_ML_TEMPLATES: SoftwareMlTemplate[] = [
  { id: 'image', title: 'Image Classifier', desc: 'Sort photos or webcam frames into classes', depsSize: '106 MB', accent: '#3B82F6' },
  { id: 'object', title: 'Object Detection', desc: 'Find & label objects in real time', depsSize: '142 MB', accent: '#F59E0B' },
  { id: 'pose', title: 'Pose Classifier', desc: 'Detect full-body poses from webcam', depsSize: '94 MB', accent: '#10B981' },
  { id: 'hand', title: 'Hand Pose Classifier', desc: 'Recognize hand signs & gestures', depsSize: '88 MB', accent: '#EC4899' },
  { id: 'audio', title: 'Audio Classifier', desc: 'Classify claps, speech & sounds', depsSize: '76 MB', accent: '#8B5CF6' },
  { id: 'text', title: 'Text Classifier', desc: 'Categorize sentences & sentiment', depsSize: '64 MB', accent: '#06B6D4' },
];

export const MODE_BADGES: Record<HardwareMode, string> = {
  blocks: 'Blocks',
  python: 'MicroPython',
  cpp: 'Embedded C++',
  ml: 'TinyML',
};

export const LANG_BADGES: Record<SoftwareLang, string> = {
  python: 'Python',
  cpp: 'Embedded C++',
  ml: 'Machine Learning (ML)',
};

// ---------------------------------------------------------------------------
// Blocks workspace
// ---------------------------------------------------------------------------

export interface BlockDef {
  id: string;
  label: string;
  color: string;
  indent?: boolean;
}

export const BLOCK_CATEGORIES: { name: string; blocks: BlockDef[] }[] = [
  {
    name: 'Events',
    blocks: [
      { id: 'when-started', label: 'When Started', color: '#F59E0B' },
      { id: 'on-button', label: 'On Button Pressed', color: '#F59E0B' },
    ],
  },
  {
    name: 'Pins / IO',
    blocks: [
      { id: 'read-analog', label: 'Read Analog Pin A0', color: '#3B82F6' },
      { id: 'set-digital', label: 'Set Digital Pin HIGH', color: '#3B82F6' },
      { id: 'read-digital', label: 'Read Digital Pin', color: '#3B82F6' },
    ],
  },
  {
    name: 'Sensors',
    blocks: [
      { id: 'dht', label: 'Read DHT11 (temp / humidity)', color: '#14B8A6' },
      { id: 'ultrasonic', label: 'Read Ultrasonic Distance', color: '#14B8A6' },
    ],
  },
  {
    name: 'Relay & Buzzer',
    blocks: [
      { id: 'relay-on', label: 'Turn ON Relay', color: '#EF4444' },
      { id: 'relay-off', label: 'Turn OFF Relay', color: '#EF4444' },
      { id: 'beep', label: 'Buzzer Beep 200 ms', color: '#EF4444' },
    ],
  },
  {
    name: 'OLED / Display',
    blocks: [
      { id: 'oled-text', label: 'Show Text on OLED', color: '#8B5CF6' },
      { id: 'oled-number', label: 'Show Number on OLED', color: '#8B5CF6' },
    ],
  },
  {
    name: 'Motors / Servo',
    blocks: [
      { id: 'servo-angle', label: 'Set Servo Angle 90°', color: '#F97316' },
      { id: 'motor-forward', label: 'Motor Forward', color: '#F97316' },
    ],
  },
  {
    name: 'Logic / Loops',
    blocks: [
      { id: 'if-greater', label: 'If value > 500', color: '#64748B' },
      { id: 'repeat', label: 'Repeat 10 times', color: '#64748B' },
      { id: 'wait', label: 'Wait 500 ms', color: '#64748B' },
    ],
  },
];

// Sample fast-prototyping flow: When Started → Read Analog → If > 500 → Relay ON
export const INITIAL_CANVAS: BlockDef[] = [
  { id: 'when-started', label: 'When Started', color: '#F59E0B' },
  { id: 'read-analog', label: 'Read Analog Pin A0', color: '#3B82F6' },
  { id: 'if-greater', label: 'If value > 500', color: '#64748B' },
  { id: 'relay-on', label: 'Turn ON Relay', color: '#EF4444', indent: true },
];

// ---------------------------------------------------------------------------
// Text-mode starters ({BOARD} is substituted at render time)
// ---------------------------------------------------------------------------

const CPP_STARTER = `// {BOARD} — fast prototyping starter
#include <Arduino.h>

const int LED_PIN = 2;
const int SENSOR_PIN = 34;

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int value = analogRead(SENSOR_PIN);
  if (value > 500) {
    digitalWrite(LED_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);
  }
  Serial.println(value);
  delay(200);
}
`;

const PYTHON_STARTER = `# {BOARD} — MicroPython starter
from machine import ADC, Pin
import time

adc = ADC(Pin(34))
relay = Pin(26, Pin.OUT)

while True:
    value = adc.read()
    relay.value(1 if value > 500 else 0)
    print("sensor:", value)
    time.sleep_ms(200)
`;

const ML_STARTER = `// {BOARD} — TinyML inference starter
#include <TensorFlowLite_ESP32.h>
#include "model_data.h"

void setup() {
  Serial.begin(115200);
  resolver.AddAll();
}

void loop() {
  float features[4] = { analogRead(34), 0.0f, 0.0f, 0.0f };
  float score = runInference(features);
  Serial.print("class: ");
  Serial.println(score > 0.5 ? "ON" : "OFF");
  delay(500);
}
`;

export function starterCode(mode: HardwareMode, boardName: string): string {
  const src =
    mode === 'python' ? PYTHON_STARTER : mode === 'ml' ? ML_STARTER : CPP_STARTER;
  return src.replaceAll('{BOARD}', boardName);
}

// ---------------------------------------------------------------------------
// Software workspace
// ---------------------------------------------------------------------------

export interface SwFile {
  name: string;
  badge: string;
  lang: SoftwareLang;
  code: string;
  runOutput: string[];
}

export const SOFTWARE_FILES: SwFile[] = [
  {
    name: 'main.py',
    badge: 'Python',
    lang: 'python',
    code: `"""ProtoFlash — data pipeline entry point."""
from utils import load_dataset, split
from model import train

def main():
    data = load_dataset("sensors.csv")
    train_x, test_x, train_y, test_y = split(data, ratio=0.2)
    weights = train(train_x, train_y, epochs=20)
    print("test accuracy:", evaluate(weights, test_x, test_y))

if __name__ == "__main__":
    main()
`,
    runOutput: [
      '$ python main.py',
      '[load]  sensors.csv — 1200 rows, 4 features',
      '[train] epoch 1/20  loss=0.4123',
      '[train] epoch 10/20 loss=0.0871',
      '[train] epoch 20/20 loss=0.0312',
      'test accuracy: 0.9640',
      'Process finished with exit code 0',
    ],
  },
  {
    name: 'model.py',
    badge: 'Machine Learning (ML)',
    lang: 'ml',
    code: `import numpy as np

EPOCHS = 20
LR = 0.01

def train(x, y, epochs=EPOCHS):
    """Plain gradient descent — tiny, embeddable model."""
    weights = np.zeros(x.shape[1])
    for epoch in range(epochs):
        pred = x @ weights
        grad = x.T @ (pred - y) / len(y)
        weights -= LR * grad
        loss = np.mean((pred - y) ** 2)
        print(f"epoch {epoch + 1}/{epochs} loss={loss:.4f}")
    return weights
`,
    runOutput: [
      '$ python model.py',
      '[init] weights: 4 features',
      '[fit]  epoch 1/20  loss=0.5102',
      '[fit]  epoch 20/20 loss=0.0298',
      'saved → model.tflite (14.2 KB)',
      'Process finished with exit code 0',
    ],
  },
  {
    name: 'utils.cpp',
    badge: 'Embedded C++',
    lang: 'cpp',
    code: `#include "utils.h"

// Rolling average filter for noisy sensor readings.
float rollingAverage(const float* samples, int count) {
  float sum = 0.0f;
  for (int i = 0; i < count; i++) {
    sum += samples[i];
  }
  return sum / count;
}

int mapRange(int value, int fromLow, int fromHigh, int toLow, int toHigh) {
  int unused = 0;
  return (value - fromLow) * (toHigh - toLow) / (fromHigh - fromLow) + toLow;
}
`,
    runOutput: [
      '$ g++ -std=c++17 -Wall -c utils.cpp -o utils.o',
      'utils.cpp:15:7: warning: unused variable ‘unused’ [-Wunused-variable]',
      '$ ar rcs libutils.a utils.o',
      'build ok — 0 errors, 1 warning',
    ],
  },
];

export const BAUD_RATES = ['9600', '115200'];

/**
 * Minimal, beginner-friendly 5-category puzzle-block toolbox for students.
 * Only a few essential blocks per category, all snappable together.
 */
export function getSimpleStudentToolbox(board: TargetBoard) {
  const isAvr = board === 'uno' || board === 'nano';
  const isMicrobit = board === 'microbit';

  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'category',
        name: 'Events',
        colour: '#F59E0B',
        contents: [
          { kind: 'block', type: 'esp32_program' },
          { kind: 'block', type: 'pb_when_flag_clicked' },
        ],
      },
      {
        kind: 'category',
        name: 'Pins & LED',
        colour: '#3B82F6',
        contents: isMicrobit
          ? [
              { kind: 'block', type: 'microbit_show_icon' },
              {
                kind: 'block',
                type: 'microbit_show_text',
                inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hi!' } } } },
              },
              { kind: 'block', type: 'microbit_clear_display' },
              { kind: 'block', type: 'microbit_pin_write_digital' },
            ]
          : isAvr
          ? [
              { kind: 'block', type: 'nano_led' },
              { kind: 'block', type: 'nano_digital_write' },
              { kind: 'block', type: 'nano_analog_read' },
            ]
          : [
              { kind: 'block', type: 'esp32_actuator_led' },
              { kind: 'block', type: 'esp32_digital_write' },
              { kind: 'block', type: 'esp32_analog_read' },
            ],
      },
      {
        kind: 'category',
        name: 'Sensors',
        colour: '#14B8A6',
        contents: isMicrobit
          ? [
              { kind: 'block', type: 'microbit_button_pressed' },
              { kind: 'block', type: 'microbit_temperature' },
              { kind: 'block', type: 'microbit_light_level' },
            ]
          : isAvr
          ? [
              { kind: 'block', type: 'nano_ultrasonic' },
              { kind: 'block', type: 'nano_ldr' },
              { kind: 'block', type: 'esp32_sensor_dht22' },
            ]
          : [
              { kind: 'block', type: 'esp32_sensor_ultrasonic' },
              { kind: 'block', type: 'esp32_sensor_ldr' },
              { kind: 'block', type: 'esp32_sensor_dht22' },
            ],
      },
      {
        kind: 'category',
        name: 'Relay & Buzzer',
        colour: '#EF4444',
        contents: isMicrobit
          ? [
              {
                kind: 'block',
                type: 'pb_play_tone',
                inputs: {
                  FREQ: { shadow: { type: 'math_number', fields: { NUM: 440 } } },
                  SECS: { shadow: { type: 'math_number', fields: { NUM: 0.4 } } },
                },
              },
              { kind: 'block', type: 'pb_stop_all_sounds' },
            ]
          : isAvr
          ? [
              { kind: 'block', type: 'nano_relay' },
              { kind: 'block', type: 'nano_buzzer' },
              {
                kind: 'block',
                type: 'nano_servo',
                inputs: { ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } } },
              },
            ]
          : [
              { kind: 'block', type: 'esp32_onboard_relay' },
              { kind: 'block', type: 'esp32_onboard_buzzer' },
              {
                kind: 'block',
                type: 'esp32_actuator_servo',
                inputs: { ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } } },
              },
            ],
      },
      {
        kind: 'category',
        name: 'Logic & Loops',
        colour: '#6366F1',
        contents: [
          { kind: 'block', type: 'controls_if' },
          { kind: 'block', type: 'logic_compare' },
          {
            kind: 'block',
            type: 'controls_repeat_ext',
            inputs: { TIMES: { shadow: { type: 'math_number', fields: { NUM: 5 } } } },
          },
          {
            kind: 'block',
            type: 'esp32_delay_ms',
            inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } } },
          },
          {
            kind: 'block',
            type: 'esp32_serial_print',
            inputs: { VALUE: { shadow: { type: 'text', fields: { TEXT: 'Hello!' } } } },
          },
        ],
      },
    ],
  };
}
