import * as Blockly from 'blockly';
import type { TargetBoard } from '../types/ide';

const Order = {
  ATOMIC: 0,
  UNARY_POSTFIX: 1,
  UNARY_PREFIX: 2,
  MULTIPLICATIVE: 3,
  ADDITIVE: 4,
  RELATIONAL: 6,
  EQUALITY: 7,
  LOGICAL_AND: 11,
  LOGICAL_OR: 12,
  NONE: 99,
} as const;

class Esp32CppGenerator extends Blockly.CodeGenerator {
  includes = new Set<string>();
  definitions = new Map<string, string>();
  setups = new Map<string, string>();
  variables = new Set<string>();
  targetBoard: TargetBoard = 'esp32';

  constructor() {
    super('CPP');
    this.INDENT = '  ';
    this.isInitialized = false;
  }

  setTargetBoard(board: TargetBoard): void {
    this.targetBoard = board;
  }

  init(workspace: Blockly.Workspace): void {
    super.init(workspace);
    this.includes.clear();
    this.definitions.clear();
    this.setups.clear();
    this.variables.clear();

    if (this.targetBoard === 'microbit') {
      this.includes.add('#include "MicroBit.h"');
      this.definitions.set('ubit', 'MicroBit uBit;');
      this.setups.set('ubit_init', 'uBit.init();');
    } else {
      this.includes.add('#include <Arduino.h>');
    }

    const varModels = workspace.getVariableMap().getAllVariables();
    for (const v of varModels) {
      this.variables.add(this.sanitizeIdentifier(v.getName()));
    }
    this.isInitialized = true;
  }

  sanitizeIdentifier(name: string): string {
    const cleaned = name.replace(/[^a-zA-Z0-9_]/g, '_');
    return /^[0-9]/.test(cleaned) ? `v_${cleaned}` : cleaned || 'var_0';
  }

  ensureOled(): void {
    if (this.targetBoard === 'nano' || this.targetBoard === 'uno') return;
    this.includes.add('#include <Wire.h>');
    this.includes.add('#include <Adafruit_GFX.h>');
    this.includes.add('#include <Adafruit_SSD1306.h>');
    this.definitions.set(
      'oled_display',
      'Adafruit_SSD1306 display(128, 64, &Wire, -1);'
    );
    this.definitions.set(
      'oledPrintLine',
      `void oledPrintLine(int line, const String& label, const String& value) {
  display.setCursor(0, (line - 1) * 16);
  display.print(label);
  display.print(" ");
  display.println(value);
}`
    );
    this.setups.set(
      'oled_begin',
      `display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.display();`
    );
  }

  ensureUltrasonicHelper(): void {
    this.definitions.set(
      'readUltrasonicCm',
      `float readUltrasonicCm(int trigPin, int echoPin) {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long duration = pulseIn(echoPin, HIGH, 30000);
  return duration * 0.034f / 2.0f;
}`
    );
  }

  ensureBuzzerAlarmHelper(): void {
    this.definitions.set(
      'buzzerAlarm',
      `void buzzerAlarm(int pin) {
  tone(pin, 1800, 150);
  delay(180);
  tone(pin, 1200, 150);
  delay(180);
}`
    );
  }

  scrub_(block: Blockly.Block, code: string, opt_thisOnly?: boolean): string {
    const nextBlock = block.nextConnection && block.nextConnection.targetBlock();
    const nextCode = opt_thisOnly ? '' : this.blockToCode(nextBlock);
    return code + nextCode;
  }

  finish(code: string): string {
    const includesBlock = Array.from(this.includes).join('\n');
    const varsBlock = Array.from(this.variables)
      .map((v) => `double ${v} = 0;`)
      .join('\n');
    const defsBlock = Array.from(this.definitions.values()).join('\n\n');

    if (this.targetBoard === 'microbit') {
      const setupBody = Array.from(this.setups.values())
        .map((s) => `  ${s}`)
        .join('\n');
      if (code.includes('int main()')) {
        return (
          [includesBlock, varsBlock, defsBlock, code]
            .filter((s) => s.trim().length > 0)
            .join('\n\n')
            .trimEnd() + '\n'
        );
      }
      const loopBody = this.prefixLines(code.trimEnd(), '    ');
      const mainFn = `int main() {\n${setupBody ? setupBody + '\n' : ''}  while (true) {\n${loopBody ? loopBody + '\n' : ''}    uBit.sleep(50);\n  }\n  release_fiber();\n}`;
      return (
        [includesBlock, varsBlock, defsBlock, mainFn]
          .filter((s) => s.trim().length > 0)
          .join('\n\n') + '\n'
      );
    }

    if (code.includes('void setup()') && code.includes('void loop()')) {
      const autoSetup = Array.from(this.setups.values())
        .map((s) => `  ${s}`)
        .join('\n');

      const injectedCode = autoSetup
        ? code.replace('void setup() {\n', `void setup() {\n${autoSetup}\n`)
        : code;

      return (
        [includesBlock, varsBlock, defsBlock, injectedCode]
          .filter((s) => s.trim().length > 0)
          .join('\n\n')
          .trimEnd() + '\n'
      );
    }

    const setupBody = Array.from(this.setups.values())
      .map((s) => `  ${s}`)
      .join('\n');
    const loopBody = this.prefixLines(code.trimEnd(), '  ');

    const fullProgram = [
      includesBlock,
      varsBlock,
      defsBlock,
      `void setup() {\n${setupBody ? setupBody + '\n' : ''}}`,
      `void loop() {\n${loopBody ? loopBody + '\n' : ''}}`,
    ]
      .filter((s) => s.trim().length > 0)
      .join('\n\n');

    return fullProgram + '\n';
  }
}

export const cppGenerator = new Esp32CppGenerator();

export function generateCppCode(
  workspace: Blockly.Workspace,
  board: TargetBoard = 'esp32'
): string {
  cppGenerator.setTargetBoard(board);
  return cppGenerator.workspaceToCode(workspace);
}

// --- Root Program Block ---
cppGenerator.forBlock['esp32_program'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const setupCode = generator.statementToCode(block, 'SETUP');
  const loopCode = generator.statementToCode(block, 'LOOP');

  if (gen.targetBoard === 'microbit') {
    const autoSetup = Array.from(gen.setups.values())
      .map((s) => `  ${s}`)
      .join('\n');
    const indentedLoop = gen.prefixLines(loopCode.trimEnd(), '  ');
    return `int main() {\n${autoSetup ? autoSetup + '\n' : ''}${setupCode}  while (true) {\n${indentedLoop ? indentedLoop + '\n' : ''}  }\n  release_fiber();\n}\n`;
  }

  return `void setup() {\n${setupCode}}\n\nvoid loop() {\n${loopCode}}\n`;
};

// --- ESP32 Onboard ---
cppGenerator.forBlock['esp32_onboard_relay'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `digitalWrite(${pin}, ${state});\n`;
};

cppGenerator.forBlock['esp32_onboard_buzzer'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const mode = block.getFieldValue('MODE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  if (mode === 'BEEP') return `tone(${pin}, 1000, 180);\n`;
  if (mode === 'ALARM') {
    gen.ensureBuzzerAlarmHelper();
    return `buzzerAlarm(${pin});\n`;
  }
  if (mode === 'ON') return `digitalWrite(${pin}, HIGH);\n`;
  return `noTone(${pin});\ndigitalWrite(${pin}, LOW);\n`;
};

// --- ESP32 Pins / GPIO ---
cppGenerator.forBlock['esp32_pin_mode'] = (block) => {
  const pin = block.getFieldValue('PIN');
  const mode = block.getFieldValue('MODE');
  return `pinMode(${pin}, ${mode});\n`;
};

cppGenerator.forBlock['esp32_digital_write'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `digitalWrite(${pin}, ${state});\n`;
};

cppGenerator.forBlock['esp32_digital_read'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, INPUT);`);
  return [`(digitalRead(${pin}) == HIGH)`, Order.EQUALITY];
};

cppGenerator.forBlock['esp32_analog_read'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_analog_write'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const val = generator.valueToCode(block, 'VALUE', Order.NONE) || '0';
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `analogWrite(${pin}, constrain((int)(${val}), 0, 255));\n`;
};

// --- Arduino Nano Blocks ---
cppGenerator.forBlock['nano_pin_mode'] = (block) => {
  const pin = block.getFieldValue('PIN');
  const mode = block.getFieldValue('MODE');
  return `pinMode(${pin}, ${mode});\n`;
};

cppGenerator.forBlock['nano_digital_write'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `digitalWrite(${pin}, ${state});\n`;
};

cppGenerator.forBlock['nano_digital_read'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, INPUT);`);
  return [`(digitalRead(${pin}) == HIGH)`, Order.EQUALITY];
};

cppGenerator.forBlock['nano_analog_read'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order.ATOMIC];
};

cppGenerator.forBlock['nano_pwm_write'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const val = generator.valueToCode(block, 'VALUE', Order.NONE) || '0';
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `analogWrite(${pin}, constrain((int)(${val}), 0, 255));\n`;
};

cppGenerator.forBlock['nano_ultrasonic'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const trig = block.getFieldValue('TRIG');
  const echo = block.getFieldValue('ECHO');
  gen.setups.set(`pinMode_${trig}`, `pinMode(${trig}, OUTPUT);`);
  gen.setups.set(`pinMode_${echo}`, `pinMode(${echo}, INPUT);`);
  gen.ensureUltrasonicHelper();
  return [`readUltrasonicCm(${trig}, ${echo})`, Order.ATOMIC];
};

cppGenerator.forBlock['nano_soil'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`map(constrain(analogRead(${pin}), 300, 1023), 1023, 300, 0, 100)`, Order.ATOMIC];
};

cppGenerator.forBlock['nano_ldr'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order.ATOMIC];
};

cppGenerator.forBlock['nano_servo'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const angle = generator.valueToCode(block, 'ANGLE', Order.NONE) || '90';
  const servoName = `servo_${pin}`;

  gen.includes.add(gen.targetBoard === 'nano' || gen.targetBoard === 'uno' ? '#include <Servo.h>' : '#include <ESP32Servo.h>');
  gen.definitions.set(servoName, `Servo ${servoName};`);
  gen.setups.set(`${servoName}_attach`, `${servoName}.attach(${pin});`);

  return `${servoName}.write(constrain((int)(${angle}), 0, 180));\n`;
};

cppGenerator.forBlock['nano_relay'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `digitalWrite(${pin}, ${state});\n`;
};

cppGenerator.forBlock['nano_led'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `digitalWrite(${pin}, ${state});\n`;
};

cppGenerator.forBlock['nano_buzzer'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const mode = block.getFieldValue('MODE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  if (mode === 'BEEP') return `tone(${pin}, 1000, 180);\n`;
  if (mode === 'ALARM') {
    gen.ensureBuzzerAlarmHelper();
    return `buzzerAlarm(${pin});\n`;
  }
  return `noTone(${pin});\ndigitalWrite(${pin}, LOW);\n`;
};

// --- BBC micro:bit Blocks (CODAL C++) ---
const MICROBIT_IMAGES: Record<string, string> = {
  HEART: 'MicroBitImage("0,1,0,1,0\\n1,1,1,1,1\\n1,1,1,1,1\\n0,1,1,1,0\\n0,0,1,0,0\\n")',
  HAPPY: 'MicroBitImage("0,1,0,1,0\\n0,0,0,0,0\\n1,0,0,0,1\\n0,1,1,1,0\\n0,0,0,0,0\\n")',
  SAD: 'MicroBitImage("0,1,0,1,0\\n0,0,0,0,0\\n0,1,1,1,0\\n1,0,0,0,1\\n0,0,0,0,0\\n")',
  YES: 'MicroBitImage("0,0,0,0,0\\n0,0,0,0,1\\n0,0,0,1,0\\n1,0,1,0,0\\n0,1,0,0,0\\n")',
  NO: 'MicroBitImage("1,0,0,0,1\\n0,1,0,1,0\\n0,0,1,0,0\\n0,1,0,1,0\\n1,0,0,0,1\\n")',
  ARROW_N: 'MicroBitImage("0,0,1,0,0\\n0,1,1,1,0\\n1,0,1,0,1\\n0,0,1,0,0\\n0,0,1,0,0\\n")',
};

cppGenerator.forBlock['microbit_show_icon'] = (block) => {
  const icon = block.getFieldValue('ICON');
  const img = MICROBIT_IMAGES[icon] || MICROBIT_IMAGES.HEART;
  return `uBit.display.print(${img});\n`;
};

cppGenerator.forBlock['microbit_show_text'] = (block, generator) => {
  const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
  return `uBit.display.scroll(${text});\n`;
};

cppGenerator.forBlock['microbit_show_number'] = (block, generator) => {
  const num = generator.valueToCode(block, 'NUM', Order.NONE) || '0';
  return `uBit.display.scroll((int)(${num}));\n`;
};

cppGenerator.forBlock['microbit_clear_display'] = () => {
  return 'uBit.display.clear();\n';
};

cppGenerator.forBlock['microbit_button_pressed'] = (block) => {
  const btn = block.getFieldValue('BUTTON');
  if (btn === 'A') return ['uBit.buttonA.isPressed()', Order.ATOMIC];
  if (btn === 'B') return ['uBit.buttonB.isPressed()', Order.ATOMIC];
  return ['(uBit.buttonA.isPressed() && uBit.buttonB.isPressed())', Order.LOGICAL_AND];
};

cppGenerator.forBlock['microbit_tilt_gesture'] = (block) => {
  const gesture = block.getFieldValue('GESTURE');
  if (gesture === 'left') return ['(uBit.accelerometer.getX() < -350)', Order.RELATIONAL];
  if (gesture === 'right') return ['(uBit.accelerometer.getX() > 350)', Order.RELATIONAL];
  if (gesture === 'face up') return ['(uBit.accelerometer.getZ() < -600)', Order.RELATIONAL];
  return ['(uBit.accelerometer.getStrength() > 1600)', Order.RELATIONAL];
};

cppGenerator.forBlock['microbit_compass_heading'] = () => {
  return ['uBit.compass.heading()', Order.ATOMIC];
};

cppGenerator.forBlock['microbit_temperature'] = () => {
  return ['uBit.thermometer.getTemperature()', Order.ATOMIC];
};

cppGenerator.forBlock['microbit_light_level'] = () => {
  return ['uBit.display.readLightLevel()', Order.ATOMIC];
};

cppGenerator.forBlock['microbit_pin_read_digital'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`(uBit.io.P${pin}.getDigitalValue() == 1)`, Order.EQUALITY];
};

cppGenerator.forBlock['microbit_pin_write_digital'] = (block) => {
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  return `uBit.io.P${pin}.setDigitalValue(${state});\n`;
};

cppGenerator.forBlock['microbit_pin_read_analog'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`uBit.io.P${pin}.getAnalogValue()`, Order.ATOMIC];
};

// --- ESP32 Sensors (IN) ---
cppGenerator.forBlock['esp32_sensor_dht22'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const metric = block.getFieldValue('METRIC');
  const instanceName = `dht_${pin}`;

  gen.includes.add('#include <DHT.h>');
  gen.definitions.set(instanceName, `DHT ${instanceName}(${pin}, DHT22);`);
  gen.setups.set(`${instanceName}_begin`, `${instanceName}.begin();`);

  const call =
    metric === 'TEMP'
      ? `${instanceName}.readTemperature()`
      : `${instanceName}.readHumidity()`;
  return [call, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_ldr'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_rain'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_mq135'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_mq2'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_soil'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`map(constrain(analogRead(${pin}), 1200, 4095), 4095, 1200, 0, 100)`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_water_level'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`map(constrain(analogRead(${pin}), 0, 3200), 0, 3200, 0, 100)`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_pir'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, INPUT);`);
  return [`(digitalRead(${pin}) == HIGH)`, Order.EQUALITY];
};

cppGenerator.forBlock['esp32_sensor_ir_obstacle'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const active = block.getFieldValue('ACTIVE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, INPUT);`);
  return [`(digitalRead(${pin}) == ${active})`, Order.EQUALITY];
};

cppGenerator.forBlock['esp32_sensor_ir_flame'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const active = block.getFieldValue('ACTIVE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, INPUT);`);
  return [`(digitalRead(${pin}) == ${active})`, Order.EQUALITY];
};

cppGenerator.forBlock['esp32_sensor_ky037'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const active = block.getFieldValue('ACTIVE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, INPUT);`);
  return [`(digitalRead(${pin}) == ${active})`, Order.EQUALITY];
};

cppGenerator.forBlock['esp32_sensor_ultrasonic'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const trig = block.getFieldValue('TRIG');
  const echo = block.getFieldValue('ECHO');

  gen.setups.set(`pinMode_${trig}`, `pinMode(${trig}, OUTPUT);`);
  gen.setups.set(`pinMode_${echo}`, `pinMode(${echo}, INPUT);`);
  gen.ensureUltrasonicHelper();
  return [`readUltrasonicCm(${trig}, ${echo})`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_potentiometer'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order.ATOMIC];
};

cppGenerator.forBlock['esp32_sensor_button'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const active = block.getFieldValue('ACTIVE');
  const mode = active === 'LOW' ? 'INPUT_PULLUP' : 'INPUT';
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, ${mode});`);
  return [`(digitalRead(${pin}) == ${active})`, Order.EQUALITY];
};

cppGenerator.forBlock['esp32_sensor_dht_read'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const type = block.getFieldValue('TYPE');
  const pin = block.getFieldValue('PIN');
  const metric = block.getFieldValue('METRIC');
  const instanceName = `dht_${pin}`;

  gen.includes.add('#include <DHT.h>');
  gen.definitions.set(instanceName, `DHT ${instanceName}(${pin}, ${type});`);
  gen.setups.set(`${instanceName}_begin`, `${instanceName}.begin();`);

  const call =
    metric === 'TEMP'
      ? `${instanceName}.readTemperature()`
      : `${instanceName}.readHumidity()`;
  return [call, Order.ATOMIC];
};

// --- ESP32 Actuators (OUT) ---
cppGenerator.forBlock['esp32_oled_init'] = (_block, generator) => {
  const gen = generator as Esp32CppGenerator;
  gen.ensureOled();
  return '';
};

cppGenerator.forBlock['esp32_oled_clear'] = (_block, generator) => {
  const gen = generator as Esp32CppGenerator;
  if (gen.targetBoard === 'nano' || gen.targetBoard === 'uno') return '// OLED block not supported on AVR default config\n';
  gen.ensureOled();
  return 'display.clearDisplay();\n';
};

cppGenerator.forBlock['esp32_oled_print_line'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  if (gen.targetBoard === 'nano' || gen.targetBoard === 'uno') return '';
  gen.ensureOled();
  const line = block.getFieldValue('LINE');
  const label = generator.valueToCode(block, 'LABEL', Order.NONE) || '""';
  const value = generator.valueToCode(block, 'VALUE', Order.NONE) || '""';
  return `oledPrintLine(${line}, String(${label}), String(${value}));\n`;
};

cppGenerator.forBlock['esp32_oled_display'] = (_block, generator) => {
  const gen = generator as Esp32CppGenerator;
  if (gen.targetBoard === 'nano' || gen.targetBoard === 'uno') return '';
  gen.ensureOled();
  return 'display.display();\n';
};

cppGenerator.forBlock['esp32_actuator_servo'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const angle = generator.valueToCode(block, 'ANGLE', Order.NONE) || '90';
  const servoName = `servo_${pin}`;

  gen.includes.add(gen.targetBoard === 'nano' || gen.targetBoard === 'uno' ? '#include <Servo.h>' : '#include <ESP32Servo.h>');
  gen.definitions.set(servoName, `Servo ${servoName};`);
  gen.setups.set(`${servoName}_attach`, `${servoName}.attach(${pin});`);

  return `${servoName}.write(constrain((int)(${angle}), 0, 180));\n`;
};

cppGenerator.forBlock['esp32_external_relay'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `digitalWrite(${pin}, ${state});\n`;
};

cppGenerator.forBlock['esp32_actuator_led'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `digitalWrite(${pin}, ${state});\n`;
};

cppGenerator.forBlock['esp32_actuator_rgb_led'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const rPin = block.getFieldValue('R_PIN');
  const gPin = block.getFieldValue('G_PIN');
  const bPin = block.getFieldValue('B_PIN');
  const rVal = generator.valueToCode(block, 'R_VAL', Order.NONE) || '0';
  const gVal = generator.valueToCode(block, 'G_VAL', Order.NONE) || '0';
  const bVal = generator.valueToCode(block, 'B_VAL', Order.NONE) || '0';

  gen.setups.set(`pinMode_${rPin}`, `pinMode(${rPin}, OUTPUT);`);
  gen.setups.set(`pinMode_${gPin}`, `pinMode(${gPin}, OUTPUT);`);
  gen.setups.set(`pinMode_${bPin}`, `pinMode(${bPin}, OUTPUT);`);

  return `analogWrite(${rPin}, constrain((int)(${rVal}), 0, 255));\nanalogWrite(${gPin}, constrain((int)(${gVal}), 0, 255));\nanalogWrite(${bPin}, constrain((int)(${bVal}), 0, 255));\n`;
};

cppGenerator.forBlock['esp32_actuator_buzzer'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const freq = generator.valueToCode(block, 'FREQ', Order.NONE) || '1000';
  const duration = generator.valueToCode(block, 'DURATION', Order.NONE) || '200';
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `tone(${pin}, (unsigned int)(${freq}), (unsigned long)(${duration}));\n`;
};

cppGenerator.forBlock['esp32_actuator_relay'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  gen.setups.set(`pinMode_${pin}`, `pinMode(${pin}, OUTPUT);`);
  return `digitalWrite(${pin}, ${state});\n`;
};

// --- Wi-Fi / Serial ---
cppGenerator.forBlock['esp32_serial_begin'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  if (gen.targetBoard === 'microbit') return '';
  const baud = block.getFieldValue('BAUD');
  return `Serial.begin(${baud});\n`;
};

cppGenerator.forBlock['esp32_serial_print'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const value = generator.valueToCode(block, 'VALUE', Order.NONE) || '""';
  const newline = block.getFieldValue('NEWLINE');
  if (gen.targetBoard === 'microbit') {
    return `uBit.serial.send(${value});\n`;
  }
  if (!gen.setups.has('serial_begin')) {
    gen.setups.set('serial_begin', 'Serial.begin(115200);');
  }
  const fn = newline === 'PRINTLN' ? 'Serial.println' : 'Serial.print';
  return `${fn}(${value});\n`;
};

cppGenerator.forBlock['esp32_serial_available'] = () => {
  return ['(Serial.available() > 0)', Order.RELATIONAL];
};

cppGenerator.forBlock['esp32_serial_read_string'] = () => {
  return ["Serial.readStringUntil('\\n')", Order.ATOMIC];
};

cppGenerator.forBlock['esp32_wifi_connect'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  if (gen.targetBoard !== 'esp32' && gen.targetBoard !== 'xiao-esp32') {
    return '// Wi-Fi is only supported on ESP32-family boards\n';
  }
  const ssid = generator.valueToCode(block, 'SSID', Order.NONE) || '""';
  const pass = generator.valueToCode(block, 'PASSWORD', Order.NONE) || '""';
  gen.includes.add('#include <WiFi.h>');
  return `WiFi.begin(${ssid}, ${pass});\nwhile (WiFi.status() != WL_CONNECTED) {\n  delay(500);\n}\n`;
};

cppGenerator.forBlock['esp32_wifi_is_connected'] = (_block, generator) => {
  const gen = generator as Esp32CppGenerator;
  if (gen.targetBoard !== 'esp32' && gen.targetBoard !== 'xiao-esp32') {
    return ['false', Order.ATOMIC];
  }
  gen.includes.add('#include <WiFi.h>');
  return ['(WiFi.status() == WL_CONNECTED)', Order.EQUALITY];
};

// --- Timing ---
cppGenerator.forBlock['esp32_delay_ms'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const ms = generator.valueToCode(block, 'MS', Order.NONE) || '500';
  if (gen.targetBoard === 'microbit') {
    return `uBit.sleep((int)(${ms}));\n`;
  }
  return `delay((unsigned long)(${ms}));\n`;
};

cppGenerator.forBlock['esp32_delay_us'] = (block, generator) => {
  const us = generator.valueToCode(block, 'US', Order.NONE) || '100';
  return `delayMicroseconds((unsigned int)(${us}));\n`;
};

cppGenerator.forBlock['esp32_millis'] = (_block, generator) => {
  const gen = generator as Esp32CppGenerator;
  if (gen.targetBoard === 'microbit') {
    return ['uBit.systemTime()', Order.ATOMIC];
  }
  return ['millis()', Order.ATOMIC];
};

// --- Standard Logic ---
cppGenerator.forBlock['controls_if'] = (block, generator) => {
  let n = 0;
  let code = '';
  do {
    const condition = generator.valueToCode(block, `IF${n}`, Order.NONE) || 'false';
    const branch = generator.statementToCode(block, `DO${n}`);
    code += `${n === 0 ? 'if' : ' else if'} (${condition}) {\n${branch}}`;
    n++;
  } while (block.getInput(`IF${n}`));

  if (block.getInput('ELSE')) {
    const elseBranch = generator.statementToCode(block, 'ELSE');
    code += ` else {\n${elseBranch}}`;
  }
  return code + '\n';
};

cppGenerator.forBlock['logic_compare'] = (block, generator) => {
  const ops: Record<string, [string, number]> = {
    EQ: ['==', Order.EQUALITY],
    NEQ: ['!=', Order.EQUALITY],
    LT: ['<', Order.RELATIONAL],
    LTE: ['<=', Order.RELATIONAL],
    GT: ['>', Order.RELATIONAL],
    GTE: ['>=', Order.RELATIONAL],
  };
  const [op, order] = ops[block.getFieldValue('OP')] ?? ['==', Order.EQUALITY];
  const a = generator.valueToCode(block, 'A', order) || '0';
  const b = generator.valueToCode(block, 'B', order) || '0';
  return [`(${a} ${op} ${b})`, order];
};

cppGenerator.forBlock['logic_operation'] = (block, generator) => {
  const op = block.getFieldValue('OP') === 'AND' ? '&&' : '||';
  const order = op === '&&' ? Order.LOGICAL_AND : Order.LOGICAL_OR;
  const a = generator.valueToCode(block, 'A', order) || 'false';
  const b = generator.valueToCode(block, 'B', order) || 'false';
  return [`(${a} ${op} ${b})`, order];
};

cppGenerator.forBlock['logic_negate'] = (block, generator) => {
  const arg = generator.valueToCode(block, 'BOOL', Order.UNARY_PREFIX) || 'true';
  return [`(!${arg})`, Order.UNARY_PREFIX];
};

cppGenerator.forBlock['logic_boolean'] = (block) => {
  const val = block.getFieldValue('BOOL') === 'TRUE' ? 'true' : 'false';
  return [val, Order.ATOMIC];
};

// --- Standard Loops ---
cppGenerator.forBlock['controls_repeat_ext'] = (block, generator) => {
  const times = generator.valueToCode(block, 'TIMES', Order.NONE) || '0';
  const branch = generator.statementToCode(block, 'DO');
  return `for (int _i = 0; _i < (int)(${times}); _i++) {\n${branch}}\n`;
};

cppGenerator.forBlock['controls_whileUntil'] = (block, generator) => {
  const until = block.getFieldValue('MODE') === 'UNTIL';
  const arg = generator.valueToCode(block, 'BOOL', Order.NONE) || 'false';
  const cond = until ? `!(${arg})` : arg;
  const branch = generator.statementToCode(block, 'DO');
  return `while (${cond}) {\n${branch}}\n`;
};

cppGenerator.forBlock['controls_for'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const varName = gen.sanitizeIdentifier(block.getField('VAR')?.getText() || 'i');
  const from = generator.valueToCode(block, 'FROM', Order.NONE) || '0';
  const to = generator.valueToCode(block, 'TO', Order.NONE) || '10';
  const by = generator.valueToCode(block, 'BY', Order.NONE) || '1';
  const branch = generator.statementToCode(block, 'DO');
  return `for (int ${varName} = (int)(${from}); ${varName} <= (int)(${to}); ${varName} += (int)(${by})) {\n${branch}}\n`;
};

cppGenerator.forBlock['controls_flow_statements'] = (block) => {
  return block.getFieldValue('FLOW') === 'BREAK' ? 'break;\n' : 'continue;\n';
};

// --- Math & Text & Variables ---
cppGenerator.forBlock['math_number'] = (block) => {
  const num = Number(block.getFieldValue('NUM'));
  return [String(num), Order.ATOMIC];
};

cppGenerator.forBlock['math_arithmetic'] = (block, generator) => {
  const ops: Record<string, [string, number]> = {
    ADD: ['+', Order.ADDITIVE],
    MINUS: ['-', Order.ADDITIVE],
    MULTIPLY: ['*', Order.MULTIPLICATIVE],
    DIVIDE: ['/', Order.MULTIPLICATIVE],
  };
  const mode = block.getFieldValue('OP');
  if (mode === 'POWER') {
    const a = generator.valueToCode(block, 'A', Order.NONE) || '0';
    const b = generator.valueToCode(block, 'B', Order.NONE) || '1';
    return [`pow(${a}, ${b})`, Order.ATOMIC];
  }
  const [op, order] = ops[mode] ?? ['+', Order.ADDITIVE];
  const a = generator.valueToCode(block, 'A', order) || '0';
  const b = generator.valueToCode(block, 'B', order) || '0';
  return [`(${a} ${op} ${b})`, order];
};

cppGenerator.forBlock['text'] = (block) => {
  const raw = String(block.getFieldValue('TEXT') ?? '');
  const escaped = raw
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
  return [`"${escaped}"`, Order.ATOMIC];
};

cppGenerator.forBlock['text_join'] = (block, generator) => {
  const itemCount = (block as Blockly.Block & { itemCount_?: number }).itemCount_ ?? 2;
  const parts: string[] = [];
  for (let i = 0; i < itemCount; i++) {
    const val = generator.valueToCode(block, `ADD${i}`, Order.NONE) || '""';
    parts.push(`String(${val})`);
  }
  return [parts.length > 0 ? `(${parts.join(' + ')})` : 'String("")', Order.ADDITIVE];
};

cppGenerator.forBlock['variables_get'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const varName = gen.sanitizeIdentifier(block.getField('VAR')?.getText() || 'item');
  return [varName, Order.ATOMIC];
};

cppGenerator.forBlock['variables_set'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  const varName = gen.sanitizeIdentifier(block.getField('VAR')?.getText() || 'item');
  const val = generator.valueToCode(block, 'VALUE', Order.NONE) || '0';
  return `${varName} = ${val};\n`;
};

// --- PictoBlox Default Blocks (C++ mapping) ---
cppGenerator.forBlock['pb_move_steps'] = (block, generator) => {
  const steps = generator.valueToCode(block, 'STEPS', Order.NONE) || '10';
  return `// move ${steps} steps\n`;
};
cppGenerator.forBlock['pb_turn_right'] = (block, generator) => {
  const deg = generator.valueToCode(block, 'DEGREES', Order.NONE) || '15';
  return `// turn right ${deg} deg\n`;
};
cppGenerator.forBlock['pb_turn_left'] = (block, generator) => {
  const deg = generator.valueToCode(block, 'DEGREES', Order.NONE) || '15';
  return `// turn left ${deg} deg\n`;
};
cppGenerator.forBlock['pb_goto_xy'] = (block, generator) => {
  const x = generator.valueToCode(block, 'X', Order.NONE) || '0';
  const y = generator.valueToCode(block, 'Y', Order.NONE) || '0';
  return `// go to x:${x} y:${y}\n`;
};
cppGenerator.forBlock['pb_glide_xy'] = (block, generator) => {
  const secs = generator.valueToCode(block, 'SECS', Order.NONE) || '1';
  const x = generator.valueToCode(block, 'X', Order.NONE) || '0';
  const y = generator.valueToCode(block, 'Y', Order.NONE) || '0';
  return `delay((unsigned long)((${secs}) * 1000)); // glide to x:${x} y:${y}\n`;
};
cppGenerator.forBlock['pb_point_direction'] = (block, generator) => {
  const dir = generator.valueToCode(block, 'DIRECTION', Order.NONE) || '90';
  return `// point direction ${dir}\n`;
};
cppGenerator.forBlock['pb_change_x'] = (block, generator) => {
  const dx = generator.valueToCode(block, 'DX', Order.NONE) || '10';
  return `// change x by ${dx}\n`;
};
cppGenerator.forBlock['pb_set_x'] = (block, generator) => {
  const x = generator.valueToCode(block, 'X', Order.NONE) || '0';
  return `// set x to ${x}\n`;
};
cppGenerator.forBlock['pb_change_y'] = (block, generator) => {
  const dy = generator.valueToCode(block, 'DY', Order.NONE) || '10';
  return `// change y by ${dy}\n`;
};
cppGenerator.forBlock['pb_set_y'] = (block, generator) => {
  const y = generator.valueToCode(block, 'Y', Order.NONE) || '0';
  return `// set y to ${y}\n`;
};
cppGenerator.forBlock['pb_if_on_edge_bounce'] = () => '// if on edge, bounce\n';
cppGenerator.forBlock['pb_x_position'] = () => ['0', Order.ATOMIC];
cppGenerator.forBlock['pb_y_position'] = () => ['0', Order.ATOMIC];
cppGenerator.forBlock['pb_direction'] = () => ['90', Order.ATOMIC];

cppGenerator.forBlock['pb_say_for'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  gen.setups.set('serial_begin', 'Serial.begin(115200);');
  const msg = generator.valueToCode(block, 'MSG', Order.NONE) || '""';
  const secs = generator.valueToCode(block, 'SECS', Order.NONE) || '2';
  return `Serial.println(${msg});\ndelay((unsigned long)((${secs}) * 1000));\n`;
};
cppGenerator.forBlock['pb_say'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  gen.setups.set('serial_begin', 'Serial.begin(115200);');
  const msg = generator.valueToCode(block, 'MSG', Order.NONE) || '""';
  return `Serial.println(${msg});\n`;
};
cppGenerator.forBlock['pb_show'] = () => '// show\n';
cppGenerator.forBlock['pb_hide'] = () => '// hide\n';
cppGenerator.forBlock['pb_change_size'] = () => '// change size\n';
cppGenerator.forBlock['pb_set_size'] = () => '// set size\n';

cppGenerator.forBlock['pb_play_tone'] = (block, generator) => {
  const freq = generator.valueToCode(block, 'FREQ', Order.NONE) || '440';
  const secs = generator.valueToCode(block, 'SECS', Order.NONE) || '0.5';
  return `tone(8, (int)(${freq}), (unsigned long)((${secs}) * 1000));\n`;
};
cppGenerator.forBlock['pb_stop_all_sounds'] = () => 'noTone(8);\n';
cppGenerator.forBlock['pb_set_volume'] = () => '// set volume\n';

cppGenerator.forBlock['pb_when_flag_clicked'] = () => '// when flag clicked\n';
cppGenerator.forBlock['pb_when_key_pressed'] = (block) =>
  `// when ${block.getFieldValue('KEY')} key pressed\n`;
cppGenerator.forBlock['pb_broadcast'] = (block) =>
  `// broadcast ${block.getFieldValue('MSG')}\n`;

cppGenerator.forBlock['pb_wait_secs'] = (block, generator) => {
  const secs = generator.valueToCode(block, 'SECS', Order.NONE) || '1';
  return `delay((unsigned long)((${secs}) * 1000));\n`;
};
cppGenerator.forBlock['pb_forever'] = (block, generator) => {
  const body = generator.statementToCode(block, 'DO');
  return `while (true) {\n${body}}\n`;
};
cppGenerator.forBlock['pb_wait_until'] = (block, generator) => {
  const cond = generator.valueToCode(block, 'COND', Order.NONE) || 'true';
  return `while (!(${cond})) { delay(10); }\n`;
};
cppGenerator.forBlock['pb_stop'] = () => 'while (true) { delay(1000); }\n';

cppGenerator.forBlock['pb_ask_and_wait'] = (block, generator) => {
  const gen = generator as Esp32CppGenerator;
  gen.setups.set('serial_begin', 'Serial.begin(115200);');
  const q = generator.valueToCode(block, 'QUESTION', Order.NONE) || '""';
  return `Serial.println(${q});\n`;
};
cppGenerator.forBlock['pb_answer'] = () => ['Serial.readString()', Order.ATOMIC];
cppGenerator.forBlock['pb_key_pressed'] = () => ['false', Order.ATOMIC];
cppGenerator.forBlock['pb_timer'] = () => ['(millis() / 1000.0)', Order.ATOMIC];
cppGenerator.forBlock['pb_reset_timer'] = () => '// reset timer\n';

cppGenerator.forBlock['math_random_int'] = (block, generator) => {
  const from = generator.valueToCode(block, 'FROM', Order.NONE) || '1';
  const to = generator.valueToCode(block, 'TO', Order.NONE) || '10';
  return [`random(${from}, (${to}) + 1)`, Order.ATOMIC];
};
cppGenerator.forBlock['math_modulo'] = (block, generator) => {
  const a = generator.valueToCode(block, 'DIVIDEND', Order.MULTIPLICATIVE) || '10';
  const b = generator.valueToCode(block, 'DIVISOR', Order.MULTIPLICATIVE) || '3';
  return [`((int)(${a}) % (int)(${b}))`, Order.MULTIPLICATIVE];
};
cppGenerator.forBlock['math_round'] = (block, generator) => {
  const num = generator.valueToCode(block, 'NUM', Order.NONE) || '0';
  return [`round(${num})`, Order.ATOMIC];
};
cppGenerator.forBlock['text_length'] = (block, generator) => {
  const val = generator.valueToCode(block, 'VALUE', Order.NONE) || '""';
  return [`String(${val}).length()`, Order.ATOMIC];
};
