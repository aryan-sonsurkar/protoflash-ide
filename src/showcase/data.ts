// Mock data for the clickable ProtoFlash UI showcase (src/showcase/).
// Nothing here touches the real IDE (src/App.tsx) or the compile/flash path.

export type HardwareMode = 'blocks' | 'python' | 'cpp' | 'ml';
export type SoftwareLang = 'python' | 'cpp' | 'ml';
export type BoardIconKey = 'cpu' | 'circuit' | 'microchip' | 'grid' | 'zap';

export interface Board {
  id: string;
  name: string;
  icon: BoardIconKey;
  fqbn: string;
  desc: string;
}

export const BOARDS: Board[] = [
  { id: 'esp32', name: 'ESP32', icon: 'cpu', fqbn: 'esp32:esp32:esp32', desc: 'WiFi + BLE · dual-core' },
  { id: 'uno', name: 'Arduino Uno', icon: 'circuit', fqbn: 'arduino:avr:uno', desc: 'ATmega328P · 5V logic' },
  { id: 'nano', name: 'Arduino Nano', icon: 'microchip', fqbn: 'arduino:avr:nano', desc: 'Compact ATmega328P' },
  { id: 'microbit', name: 'micro:bit', icon: 'grid', fqbn: 'microbit:nrf51:microbit', desc: '5×5 LED · onboard sensors' },
  { id: 'xiao', name: 'XIAO ESP32S3', icon: 'zap', fqbn: 'esp32:esp32:XIAO_ESP32S3', desc: 'Tiny WiFi + BLE board' },
];

export const COM_PORTS = ['COM3 (USB-SERIAL)', 'COM5 (CH340)', 'Auto-Detect'];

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

// ---------------------------------------------------------------------------
// Simulated serial monitor lines
// ---------------------------------------------------------------------------

export const SERIAL_TEMPLATES: string[] = [
  'A0 = 512 -> relay ON',
  'A0 = 318 -> relay OFF',
  'temp=24.6C humidity=61%',
  'wifi: connected  rssi=-48dBm',
  'heap free: 214532 bytes',
  'loop tick 12345 ms',
  'A0 = 487 -> relay ON',
  'mqtt: heartbeat ok',
];

export const BAUD_RATES = ['9600', '115200'];
