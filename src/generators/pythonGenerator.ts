import * as Blockly from 'blockly';
import type { TargetBoard } from '../types/ide';

const Order = {
  ATOMIC: 0,
  UNARY: 2,
  MULTIPLICATIVE: 3,
  ADDITIVE: 4,
  RELATIONAL: 6,
  NOT: 7,
  AND: 8,
  OR: 9,
  NONE: 99,
} as const;

class MicroPythonGenerator extends Blockly.CodeGenerator {
  imports = new Set<string>();
  definitions = new Map<string, string>();
  setups = new Map<string, string>();
  variables = new Set<string>();
  targetBoard: TargetBoard = 'esp32';

  constructor() {
    super('PYTHON');
    this.INDENT = '    ';
    this.isInitialized = false;
  }

  setTargetBoard(board: TargetBoard): void {
    this.targetBoard = board;
  }

  init(workspace: Blockly.Workspace): void {
    super.init(workspace);
    this.imports.clear();
    this.definitions.clear();
    this.setups.clear();
    this.variables.clear();

    if (this.targetBoard === 'microbit') {
      this.imports.add('from microbit import *');
    } else {
      this.imports.add('import time');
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

  ensurePin(pin: string, mode: 'OUT' | 'IN' | 'IN_PULLUP'): string {
    this.imports.add('from machine import Pin');
    const varName = `pin_${pin}`;
    if (!this.setups.has(varName)) {
      const pyMode =
        mode === 'OUT'
          ? 'Pin.OUT'
          : mode === 'IN_PULLUP'
          ? 'Pin.IN, Pin.PULL_UP'
          : 'Pin.IN';
      this.setups.set(varName, `${varName} = Pin(${pin}, ${pyMode})`);
    }
    return varName;
  }

  ensureAdc(pin: string): string {
    this.imports.add('from machine import Pin, ADC');
    const varName = `adc_${pin}`;
    if (!this.setups.has(varName)) {
      this.setups.set(
        varName,
        `${varName} = ADC(Pin(${pin}))\n${varName}.atten(ADC.ATTN_11DB)`
      );
    }
    return varName;
  }

  ensurePwm(pin: string, freq = 50): string {
    this.imports.add('from machine import Pin, PWM');
    const varName = `pwm_${pin}`;
    if (!this.setups.has(varName)) {
      this.setups.set(varName, `${varName} = PWM(Pin(${pin}), freq=${freq})`);
    }
    return varName;
  }

  ensureOled(): void {
    this.imports.add('from machine import Pin, I2C');
    this.imports.add('import ssd1306');
    this.setups.set(
      'oled_init',
      'i2c = I2C(0, scl=Pin(22), sda=Pin(21))\noled = ssd1306.SSD1306_I2C(128, 64, i2c)'
    );
  }

  ensureUltrasonic(): void {
    this.imports.add('from machine import Pin, time_pulse_us');
    this.imports.add('import time');
    this.definitions.set(
      'read_ultrasonic_cm',
      `def read_ultrasonic_cm(trig_pin, echo_pin):
    trig_pin.off()
    time.sleep_us(2)
    trig_pin.on()
    time.sleep_us(10)
    trig_pin.off()
    duration = time_pulse_us(echo_pin, 1, 30000)
    return max(0.0, (duration * 0.034) / 2.0)`
    );
  }

  scrub_(block: Blockly.Block, code: string, opt_thisOnly?: boolean): string {
    const nextBlock = block.nextConnection && block.nextConnection.targetBlock();
    const nextCode = opt_thisOnly ? '' : this.blockToCode(nextBlock);
    return code + nextCode;
  }

  finish(code: string): string {
    const importsBlock = Array.from(this.imports).join('\n');
    const varsBlock = Array.from(this.variables)
      .map((v) => `${v} = 0`)
      .join('\n');
    const setupsBlock = Array.from(this.setups.values()).join('\n');
    const defsBlock = Array.from(this.definitions.values()).join('\n\n');

    if (code.includes('while True:')) {
      return (
        [importsBlock, varsBlock, setupsBlock, defsBlock, code]
          .filter((s) => s.trim().length > 0)
          .join('\n\n')
          .trimEnd() + '\n'
      );
    }

    const body = this.prefixLines(code.trimEnd() || 'pass', '    ');
    const loopBlock = `while True:\n${body}`;
    return (
      [importsBlock, varsBlock, setupsBlock, defsBlock, loopBlock]
        .filter((s) => s.trim().length > 0)
        .join('\n\n') + '\n'
    );
  }
}

export const pythonGenerator = new MicroPythonGenerator();

export function generatePythonCode(
  workspace: Blockly.Workspace,
  board: TargetBoard = 'esp32'
): string {
  pythonGenerator.setTargetBoard(board);
  return pythonGenerator.workspaceToCode(workspace);
}

// --- Program Root ---
pythonGenerator.forBlock['esp32_program'] = (block, generator) => {
  const setupCode = generator.statementToCode(block, 'SETUP');
  const loopCode = generator.statementToCode(block, 'LOOP');
  // statementToCode indents by 1 level; unindent top-level setup statements
  const unindent = (s: string) =>
    s
      .split('\n')
      .map((line) => (line.startsWith('    ') ? line.slice(4) : line))
      .join('\n')
      .trimEnd();

  const setupTop = unindent(setupCode);
  const loopBody = loopCode.trimEnd() || '    pass';
  return `${setupTop ? setupTop + '\n\n' : ''}while True:\n${loopBody}\n`;
};

// --- ESP32 Onboard ---
pythonGenerator.forBlock['esp32_onboard_relay'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE') === 'HIGH' ? '1' : '0';
  const p = gen.ensurePin(pin, 'OUT');
  return `${p}.value(${state})\n`;
};

pythonGenerator.forBlock['esp32_onboard_buzzer'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const mode = block.getFieldValue('MODE');
  if (mode === 'BEEP') {
    const pwm = gen.ensurePwm(pin, 1000);
    return `${pwm}.duty(512)\ntime.sleep_ms(180)\n${pwm}.duty(0)\n`;
  }
  if (mode === 'ALARM') {
    const pwm = gen.ensurePwm(pin, 1800);
    return `${pwm}.freq(1800)\n${pwm}.duty(512)\ntime.sleep_ms(150)\n${pwm}.freq(1200)\ntime.sleep_ms(150)\n${pwm}.duty(0)\n`;
  }
  const p = gen.ensurePin(pin, 'OUT');
  return `${p}.value(${mode === 'ON' ? '1' : '0'})\n`;
};

// --- ESP32 GPIO ---
pythonGenerator.forBlock['esp32_pin_mode'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const mode = block.getFieldValue('MODE');
  gen.ensurePin(
    pin,
    mode === 'OUTPUT' ? 'OUT' : mode === 'INPUT_PULLUP' ? 'IN_PULLUP' : 'IN'
  );
  return '';
};

pythonGenerator.forBlock['esp32_digital_write'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE') === 'HIGH' ? '1' : '0';
  const p = gen.ensurePin(pin, 'OUT');
  return `${p}.value(${state})\n`;
};

pythonGenerator.forBlock['esp32_digital_read'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const p = gen.ensurePin(pin, 'IN');
  return [`(${p}.value() == 1)`, Order.RELATIONAL];
};

pythonGenerator.forBlock['esp32_analog_read'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const adc = gen.ensureAdc(pin);
  return [`${adc}.read()`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_analog_write'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const val = generator.valueToCode(block, 'VALUE', Order.NONE) || '0';
  const pwm = gen.ensurePwm(pin, 1000);
  return `${pwm}.duty(max(0, min(1023, int(${val}) * 4)))\n`;
};

// --- ESP32 Sensors ---
pythonGenerator.forBlock['esp32_sensor_dht22'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const metric = block.getFieldValue('METRIC');
  gen.imports.add('import dht');
  gen.imports.add('from machine import Pin');
  const varName = `dht_${pin}`;
  gen.setups.set(varName, `${varName} = dht.DHT22(Pin(${pin}))`);
  gen.definitions.set(
    'read_dht',
    `def read_dht(sensor, metric):
    sensor.measure()
    return sensor.temperature() if metric == "TEMP" else sensor.humidity()`
  );
  return [`read_dht(${varName}, "${metric}")`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_dht_read'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const type = block.getFieldValue('TYPE');
  const pin = block.getFieldValue('PIN');
  const metric = block.getFieldValue('METRIC');
  gen.imports.add('import dht');
  gen.imports.add('from machine import Pin');
  const varName = `dht_${pin}`;
  const cls = type === 'DHT11' ? 'DHT11' : 'DHT22';
  gen.setups.set(varName, `${varName} = dht.${cls}(Pin(${pin}))`);
  gen.definitions.set(
    'read_dht',
    `def read_dht(sensor, metric):
    sensor.measure()
    return sensor.temperature() if metric == "TEMP" else sensor.humidity()`
  );
  return [`read_dht(${varName}, "${metric}")`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_ldr'] = (block, generator) => {
  const adc = (generator as MicroPythonGenerator).ensureAdc(block.getFieldValue('PIN'));
  return [`${adc}.read()`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_rain'] = (block, generator) => {
  const adc = (generator as MicroPythonGenerator).ensureAdc(block.getFieldValue('PIN'));
  return [`${adc}.read()`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_mq135'] = (block, generator) => {
  const adc = (generator as MicroPythonGenerator).ensureAdc(block.getFieldValue('PIN'));
  return [`${adc}.read()`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_mq2'] = (block, generator) => {
  const adc = (generator as MicroPythonGenerator).ensureAdc(block.getFieldValue('PIN'));
  return [`${adc}.read()`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_soil'] = (block, generator) => {
  const adc = (generator as MicroPythonGenerator).ensureAdc(block.getFieldValue('PIN'));
  return [`int(max(0, min(100, (4095 - ${adc}.read()) * 100 / 2895)))`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_water_level'] = (block, generator) => {
  const adc = (generator as MicroPythonGenerator).ensureAdc(block.getFieldValue('PIN'));
  return [`int(max(0, min(100, ${adc}.read() * 100 / 3200)))`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_pir'] = (block, generator) => {
  const p = (generator as MicroPythonGenerator).ensurePin(block.getFieldValue('PIN'), 'IN');
  return [`(${p}.value() == 1)`, Order.RELATIONAL];
};

pythonGenerator.forBlock['esp32_sensor_ir_obstacle'] = (block, generator) => {
  const p = (generator as MicroPythonGenerator).ensurePin(block.getFieldValue('PIN'), 'IN');
  const active = block.getFieldValue('ACTIVE') === 'LOW' ? '0' : '1';
  return [`(${p}.value() == ${active})`, Order.RELATIONAL];
};

pythonGenerator.forBlock['esp32_sensor_ir_flame'] = (block, generator) => {
  const p = (generator as MicroPythonGenerator).ensurePin(block.getFieldValue('PIN'), 'IN');
  const active = block.getFieldValue('ACTIVE') === 'LOW' ? '0' : '1';
  return [`(${p}.value() == ${active})`, Order.RELATIONAL];
};

pythonGenerator.forBlock['esp32_sensor_ky037'] = (block, generator) => {
  const p = (generator as MicroPythonGenerator).ensurePin(block.getFieldValue('PIN'), 'IN');
  const active = block.getFieldValue('ACTIVE') === 'LOW' ? '0' : '1';
  return [`(${p}.value() == ${active})`, Order.RELATIONAL];
};

pythonGenerator.forBlock['esp32_sensor_ultrasonic'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const trig = gen.ensurePin(block.getFieldValue('TRIG'), 'OUT');
  const echo = gen.ensurePin(block.getFieldValue('ECHO'), 'IN');
  gen.ensureUltrasonic();
  return [`read_ultrasonic_cm(${trig}, ${echo})`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_potentiometer'] = (block, generator) => {
  const adc = (generator as MicroPythonGenerator).ensureAdc(block.getFieldValue('PIN'));
  return [`${adc}.read()`, Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_sensor_button'] = (block, generator) => {
  const active = block.getFieldValue('ACTIVE');
  const p = (generator as MicroPythonGenerator).ensurePin(
    block.getFieldValue('PIN'),
    active === 'LOW' ? 'IN_PULLUP' : 'IN'
  );
  return [`(${p}.value() == ${active === 'LOW' ? 0 : 1})`, Order.RELATIONAL];
};

// --- ESP32 Actuators ---
pythonGenerator.forBlock['esp32_oled_init'] = (_block, generator) => {
  (generator as MicroPythonGenerator).ensureOled();
  return '';
};

pythonGenerator.forBlock['esp32_oled_clear'] = (_block, generator) => {
  (generator as MicroPythonGenerator).ensureOled();
  return 'oled.fill(0)\n';
};

pythonGenerator.forBlock['esp32_oled_print_line'] = (block, generator) => {
  (generator as MicroPythonGenerator).ensureOled();
  const line = Number(block.getFieldValue('LINE')) || 1;
  const label = generator.valueToCode(block, 'LABEL', Order.NONE) || '""';
  const value = generator.valueToCode(block, 'VALUE', Order.NONE) || '""';
  const y = (line - 1) * 16;
  return `oled.text(str(${label}) + " " + str(${value}), 0, ${y})\n`;
};

pythonGenerator.forBlock['esp32_oled_display'] = (_block, generator) => {
  (generator as MicroPythonGenerator).ensureOled();
  return 'oled.show()\n';
};

pythonGenerator.forBlock['esp32_actuator_servo'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pin = block.getFieldValue('PIN');
  const angle = generator.valueToCode(block, 'ANGLE', Order.NONE) || '90';
  const pwm = gen.ensurePwm(pin, 50);
  return `${pwm}.duty(int(26 + (max(0, min(180, ${angle})) / 180) * 102))\n`;
};

pythonGenerator.forBlock['esp32_external_relay'] = (block, generator) => {
  const p = (generator as MicroPythonGenerator).ensurePin(block.getFieldValue('PIN'), 'OUT');
  const state = block.getFieldValue('STATE') === 'HIGH' ? '1' : '0';
  return `${p}.value(${state})\n`;
};

pythonGenerator.forBlock['esp32_actuator_led'] = (block, generator) => {
  const p = (generator as MicroPythonGenerator).ensurePin(block.getFieldValue('PIN'), 'OUT');
  const state = block.getFieldValue('STATE') === 'HIGH' ? '1' : '0';
  return `${p}.value(${state})\n`;
};

pythonGenerator.forBlock['esp32_actuator_rgb_led'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const rPwm = gen.ensurePwm(block.getFieldValue('R_PIN'), 1000);
  const gPwm = gen.ensurePwm(block.getFieldValue('G_PIN'), 1000);
  const bPwm = gen.ensurePwm(block.getFieldValue('B_PIN'), 1000);
  const rVal = generator.valueToCode(block, 'R_VAL', Order.NONE) || '0';
  const gVal = generator.valueToCode(block, 'G_VAL', Order.NONE) || '0';
  const bVal = generator.valueToCode(block, 'B_VAL', Order.NONE) || '0';
  return `${rPwm}.duty(int(${rVal}) * 4)\n${gPwm}.duty(int(${gVal}) * 4)\n${bPwm}.duty(int(${bVal}) * 4)\n`;
};

pythonGenerator.forBlock['esp32_actuator_buzzer'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const pwm = gen.ensurePwm(block.getFieldValue('PIN'), 1000);
  const freq = generator.valueToCode(block, 'FREQ', Order.NONE) || '1000';
  const duration = generator.valueToCode(block, 'DURATION', Order.NONE) || '200';
  return `${pwm}.freq(int(${freq}))\n${pwm}.duty(512)\ntime.sleep_ms(int(${duration}))\n${pwm}.duty(0)\n`;
};

pythonGenerator.forBlock['esp32_actuator_relay'] = (block, generator) => {
  const p = (generator as MicroPythonGenerator).ensurePin(block.getFieldValue('PIN'), 'OUT');
  const state = block.getFieldValue('STATE') === 'HIGH' ? '1' : '0';
  return `${p}.value(${state})\n`;
};

// --- BBC micro:bit MicroPython Blocks ---
const MICROBIT_PY_IMAGES: Record<string, string> = {
  HEART: 'Image.HEART',
  HAPPY: 'Image.HAPPY',
  SAD: 'Image.SAD',
  YES: 'Image.YES',
  NO: 'Image.NO',
  ARROW_N: 'Image.ARROW_N',
};

pythonGenerator.forBlock['microbit_show_icon'] = (block) => {
  const icon = block.getFieldValue('ICON');
  return `display.show(${MICROBIT_PY_IMAGES[icon] || 'Image.HEART'})\n`;
};

pythonGenerator.forBlock['microbit_show_text'] = (block, generator) => {
  const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
  return `display.scroll(str(${text}))\n`;
};

pythonGenerator.forBlock['microbit_show_number'] = (block, generator) => {
  const num = generator.valueToCode(block, 'NUM', Order.NONE) || '0';
  return `display.scroll(str(${num}))\n`;
};

pythonGenerator.forBlock['microbit_clear_display'] = () => {
  return 'display.clear()\n';
};

pythonGenerator.forBlock['microbit_button_pressed'] = (block) => {
  const btn = block.getFieldValue('BUTTON');
  if (btn === 'A') return ['button_a.is_pressed()', Order.ATOMIC];
  if (btn === 'B') return ['button_b.is_pressed()', Order.ATOMIC];
  return ['(button_a.is_pressed() and button_b.is_pressed())', Order.AND];
};

pythonGenerator.forBlock['microbit_tilt_gesture'] = (block) => {
  const gesture = block.getFieldValue('GESTURE');
  return [`accelerometer.is_gesture("${gesture}")`, Order.ATOMIC];
};

pythonGenerator.forBlock['microbit_compass_heading'] = () => {
  return ['compass.heading()', Order.ATOMIC];
};

pythonGenerator.forBlock['microbit_temperature'] = () => {
  return ['temperature()', Order.ATOMIC];
};

pythonGenerator.forBlock['microbit_light_level'] = () => {
  return ['display.read_light_level()', Order.ATOMIC];
};

pythonGenerator.forBlock['microbit_pin_read_digital'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`(pin${pin}.read_digital() == 1)`, Order.RELATIONAL];
};

pythonGenerator.forBlock['microbit_pin_write_digital'] = (block) => {
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  return `pin${pin}.write_digital(${state})\n`;
};

pythonGenerator.forBlock['microbit_pin_read_analog'] = (block) => {
  const pin = block.getFieldValue('PIN');
  return [`pin${pin}.read_analog()`, Order.ATOMIC];
};

// --- Serial & Wi-Fi ---
pythonGenerator.forBlock['esp32_serial_begin'] = () => {
  return '';
};

pythonGenerator.forBlock['esp32_serial_print'] = (block, generator) => {
  const value = generator.valueToCode(block, 'VALUE', Order.NONE) || '""';
  const newline = block.getFieldValue('NEWLINE');
  return newline === 'PRINTLN'
    ? `print(${value})\n`
    : `print(${value}, end="")\n`;
};

pythonGenerator.forBlock['esp32_serial_available'] = () => {
  return ['False', Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_serial_read_string'] = () => {
  return ['input()', Order.ATOMIC];
};

pythonGenerator.forBlock['esp32_wifi_connect'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  gen.imports.add('import network');
  const ssid = generator.valueToCode(block, 'SSID', Order.NONE) || '""';
  const pass = generator.valueToCode(block, 'PASSWORD', Order.NONE) || '""';
  gen.setups.set('wlan', 'wlan = network.WLAN(network.STA_IF)\nwlan.active(True)');
  return `wlan.connect(${ssid}, ${pass})\nwhile not wlan.isconnected():\n    time.sleep_ms(500)\n`;
};

pythonGenerator.forBlock['esp32_wifi_is_connected'] = (_block, generator) => {
  const gen = generator as MicroPythonGenerator;
  gen.imports.add('import network');
  return ['wlan.isconnected()', Order.ATOMIC];
};

// --- Timing ---
pythonGenerator.forBlock['esp32_delay_ms'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const ms = generator.valueToCode(block, 'MS', Order.NONE) || '500';
  if (gen.targetBoard === 'microbit') {
    return `sleep(int(${ms}))\n`;
  }
  return `time.sleep_ms(int(${ms}))\n`;
};

pythonGenerator.forBlock['esp32_delay_us'] = (block, generator) => {
  const us = generator.valueToCode(block, 'US', Order.NONE) || '100';
  return `time.sleep_us(int(${us}))\n`;
};

pythonGenerator.forBlock['esp32_millis'] = (_block, generator) => {
  const gen = generator as MicroPythonGenerator;
  if (gen.targetBoard === 'microbit') {
    return ['running_time()', Order.ATOMIC];
  }
  return ['time.ticks_ms()', Order.ATOMIC];
};

// --- Standard Logic ---
pythonGenerator.forBlock['controls_if'] = (block, generator) => {
  let n = 0;
  let code = '';
  do {
    const condition = generator.valueToCode(block, `IF${n}`, Order.NONE) || 'False';
    const branch = generator.statementToCode(block, `DO${n}`) || '    pass\n';
    code += `${n === 0 ? 'if' : 'elif'} ${condition}:\n${branch}`;
    n++;
  } while (block.getInput(`IF${n}`));

  if (block.getInput('ELSE')) {
    const elseBranch = generator.statementToCode(block, 'ELSE') || '    pass\n';
    code += `else:\n${elseBranch}`;
  }
  return code;
};

pythonGenerator.forBlock['logic_compare'] = (block, generator) => {
  const ops: Record<string, string> = {
    EQ: '==',
    NEQ: '!=',
    LT: '<',
    LTE: '<=',
    GT: '>',
    GTE: '>=',
  };
  const op = ops[block.getFieldValue('OP')] ?? '==';
  const a = generator.valueToCode(block, 'A', Order.RELATIONAL) || '0';
  const b = generator.valueToCode(block, 'B', Order.RELATIONAL) || '0';
  return [`(${a} ${op} ${b})`, Order.RELATIONAL];
};

pythonGenerator.forBlock['logic_operation'] = (block, generator) => {
  const op = block.getFieldValue('OP') === 'AND' ? 'and' : 'or';
  const order = op === 'and' ? Order.AND : Order.OR;
  const a = generator.valueToCode(block, 'A', order) || 'False';
  const b = generator.valueToCode(block, 'B', order) || 'False';
  return [`(${a} ${op} ${b})`, order];
};

pythonGenerator.forBlock['logic_negate'] = (block, generator) => {
  const arg = generator.valueToCode(block, 'BOOL', Order.NOT) || 'True';
  return [`(not ${arg})`, Order.NOT];
};

pythonGenerator.forBlock['logic_boolean'] = (block) => {
  return [block.getFieldValue('BOOL') === 'TRUE' ? 'True' : 'False', Order.ATOMIC];
};

// --- Standard Loops ---
pythonGenerator.forBlock['controls_repeat_ext'] = (block, generator) => {
  const times = generator.valueToCode(block, 'TIMES', Order.NONE) || '0';
  const branch = generator.statementToCode(block, 'DO') || '    pass\n';
  return `for _i in range(int(${times})):\n${branch}`;
};

pythonGenerator.forBlock['controls_whileUntil'] = (block, generator) => {
  const until = block.getFieldValue('MODE') === 'UNTIL';
  const arg = generator.valueToCode(block, 'BOOL', Order.NONE) || 'False';
  const cond = until ? `not (${arg})` : arg;
  const branch = generator.statementToCode(block, 'DO') || '    pass\n';
  return `while ${cond}:\n${branch}`;
};

pythonGenerator.forBlock['controls_for'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const varName = gen.sanitizeIdentifier(block.getField('VAR')?.getText() || 'i');
  const from = generator.valueToCode(block, 'FROM', Order.NONE) || '0';
  const to = generator.valueToCode(block, 'TO', Order.NONE) || '10';
  const by = generator.valueToCode(block, 'BY', Order.NONE) || '1';
  const branch = generator.statementToCode(block, 'DO') || '    pass\n';
  return `for ${varName} in range(int(${from}), int(${to}) + 1, int(${by})):\n${branch}`;
};

pythonGenerator.forBlock['controls_flow_statements'] = (block) => {
  return block.getFieldValue('FLOW') === 'BREAK' ? 'break\n' : 'continue\n';
};

// --- Math & Text & Variables ---
pythonGenerator.forBlock['math_number'] = (block) => {
  return [String(Number(block.getFieldValue('NUM'))), Order.ATOMIC];
};

pythonGenerator.forBlock['math_arithmetic'] = (block, generator) => {
  const ops: Record<string, [string, number]> = {
    ADD: ['+', Order.ADDITIVE],
    MINUS: ['-', Order.ADDITIVE],
    MULTIPLY: ['*', Order.MULTIPLICATIVE],
    DIVIDE: ['/', Order.MULTIPLICATIVE],
    POWER: ['**', Order.UNARY],
  };
  const [op, order] = ops[block.getFieldValue('OP')] ?? ['+', Order.ADDITIVE];
  const a = generator.valueToCode(block, 'A', order) || '0';
  const b = generator.valueToCode(block, 'B', order) || '0';
  return [`(${a} ${op} ${b})`, order];
};

pythonGenerator.forBlock['text'] = (block) => {
  const raw = String(block.getFieldValue('TEXT') ?? '');
  const escaped = raw
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
  return [`"${escaped}"`, Order.ATOMIC];
};

pythonGenerator.forBlock['text_join'] = (block, generator) => {
  const itemCount = (block as Blockly.Block & { itemCount_?: number }).itemCount_ ?? 2;
  const parts: string[] = [];
  for (let i = 0; i < itemCount; i++) {
    const val = generator.valueToCode(block, `ADD${i}`, Order.NONE) || '""';
    parts.push(`str(${val})`);
  }
  return [parts.length > 0 ? `(${parts.join(' + ')})` : '""', Order.ADDITIVE];
};

pythonGenerator.forBlock['variables_get'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const varName = gen.sanitizeIdentifier(block.getField('VAR')?.getText() || 'item');
  return [varName, Order.ATOMIC];
};

pythonGenerator.forBlock['variables_set'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  const varName = gen.sanitizeIdentifier(block.getField('VAR')?.getText() || 'item');
  const val = generator.valueToCode(block, 'VALUE', Order.NONE) || '0';
  return `${varName} = ${val}\n`;
};

// --- PictoBlox Default Blocks (Python mapping) ---
pythonGenerator.forBlock['pb_move_steps'] = (block, generator) => {
  const steps = generator.valueToCode(block, 'STEPS', Order.NONE) || '10';
  return `# move ${steps} steps\n`;
};
pythonGenerator.forBlock['pb_turn_right'] = (block, generator) => {
  const deg = generator.valueToCode(block, 'DEGREES', Order.NONE) || '15';
  return `# turn right ${deg} deg\n`;
};
pythonGenerator.forBlock['pb_turn_left'] = (block, generator) => {
  const deg = generator.valueToCode(block, 'DEGREES', Order.NONE) || '15';
  return `# turn left ${deg} deg\n`;
};
pythonGenerator.forBlock['pb_goto_xy'] = (block, generator) => {
  const x = generator.valueToCode(block, 'X', Order.NONE) || '0';
  const y = generator.valueToCode(block, 'Y', Order.NONE) || '0';
  return `# go to x:${x} y:${y}\n`;
};
pythonGenerator.forBlock['pb_glide_xy'] = (block, generator) => {
  const secs = generator.valueToCode(block, 'SECS', Order.NONE) || '1';
  return `time.sleep(${secs})\n`;
};
pythonGenerator.forBlock['pb_point_direction'] = () => '# point direction\n';
pythonGenerator.forBlock['pb_change_x'] = () => '# change x\n';
pythonGenerator.forBlock['pb_set_x'] = () => '# set x\n';
pythonGenerator.forBlock['pb_change_y'] = () => '# change y\n';
pythonGenerator.forBlock['pb_set_y'] = () => '# set y\n';
pythonGenerator.forBlock['pb_if_on_edge_bounce'] = () => '# if on edge, bounce\n';
pythonGenerator.forBlock['pb_x_position'] = () => ['0', Order.ATOMIC];
pythonGenerator.forBlock['pb_y_position'] = () => ['0', Order.ATOMIC];
pythonGenerator.forBlock['pb_direction'] = () => ['90', Order.ATOMIC];

pythonGenerator.forBlock['pb_say_for'] = (block, generator) => {
  const msg = generator.valueToCode(block, 'MSG', Order.NONE) || '""';
  const secs = generator.valueToCode(block, 'SECS', Order.NONE) || '2';
  return `print(${msg})\ntime.sleep(${secs})\n`;
};
pythonGenerator.forBlock['pb_say'] = (block, generator) => {
  const msg = generator.valueToCode(block, 'MSG', Order.NONE) || '""';
  return `print(${msg})\n`;
};
pythonGenerator.forBlock['pb_show'] = () => '# show\n';
pythonGenerator.forBlock['pb_hide'] = () => '# hide\n';
pythonGenerator.forBlock['pb_change_size'] = () => '# change size\n';
pythonGenerator.forBlock['pb_set_size'] = () => '# set size\n';

pythonGenerator.forBlock['pb_play_tone'] = (block, generator) => {
  const freq = generator.valueToCode(block, 'FREQ', Order.NONE) || '440';
  const secs = generator.valueToCode(block, 'SECS', Order.NONE) || '0.5';
  return `# play tone ${freq} Hz for ${secs}s\ntime.sleep(${secs})\n`;
};
pythonGenerator.forBlock['pb_stop_all_sounds'] = () => '# stop all sounds\n';
pythonGenerator.forBlock['pb_set_volume'] = () => '# set volume\n';

pythonGenerator.forBlock['board_startup'] = (block) =>
  `# when ${block.getFieldValue('BOARD') || 'board'} starts up\n`;
pythonGenerator.forBlock['pb_when_flag_clicked'] = () => '# when flag clicked\n';
pythonGenerator.forBlock['pb_when_key_pressed'] = (block) =>
  `# when ${block.getFieldValue('KEY')} key pressed\n`;
pythonGenerator.forBlock['pb_broadcast'] = (block) =>
  `# broadcast ${block.getFieldValue('MSG')}\n`;

pythonGenerator.forBlock['pb_wait_secs'] = (block, generator) => {
  const secs = generator.valueToCode(block, 'SECS', Order.NONE) || '1';
  return `time.sleep(${secs})\n`;
};
pythonGenerator.forBlock['pb_forever'] = (block, generator) => {
  const body = generator.statementToCode(block, 'DO') || '    pass\n';
  return `while True:\n${body}`;
};
pythonGenerator.forBlock['pb_wait_until'] = (block, generator) => {
  const cond = generator.valueToCode(block, 'COND', Order.NONE) || 'True';
  return `while not (${cond}):\n    time.sleep(0.01)\n`;
};
pythonGenerator.forBlock['pb_stop'] = () => 'break\n';

pythonGenerator.forBlock['pb_ask_and_wait'] = (block, generator) => {
  const q = generator.valueToCode(block, 'QUESTION', Order.NONE) || '""';
  return `answer = input(${q})\n`;
};
pythonGenerator.forBlock['pb_answer'] = () => ['answer', Order.ATOMIC];
pythonGenerator.forBlock['pb_key_pressed'] = () => ['False', Order.ATOMIC];
pythonGenerator.forBlock['pb_timer'] = () => ['time.ticks_ms() / 1000', Order.ATOMIC];
pythonGenerator.forBlock['pb_reset_timer'] = () => '# reset timer\n';

pythonGenerator.forBlock['math_random_int'] = (block, generator) => {
  const gen = generator as MicroPythonGenerator;
  gen.imports.add('import random');
  const from = generator.valueToCode(block, 'FROM', Order.NONE) || '1';
  const to = generator.valueToCode(block, 'TO', Order.NONE) || '10';
  return [`random.randint(${from}, ${to})`, Order.ATOMIC];
};
pythonGenerator.forBlock['math_modulo'] = (block, generator) => {
  const a = generator.valueToCode(block, 'DIVIDEND', Order.MULTIPLICATIVE) || '10';
  const b = generator.valueToCode(block, 'DIVISOR', Order.MULTIPLICATIVE) || '3';
  return [`(${a} % ${b})`, Order.MULTIPLICATIVE];
};
pythonGenerator.forBlock['math_round'] = (block, generator) => {
  const num = generator.valueToCode(block, 'NUM', Order.NONE) || '0';
  return [`round(${num})`, Order.ATOMIC];
};
pythonGenerator.forBlock['text_length'] = (block, generator) => {
  const val = generator.valueToCode(block, 'VALUE', Order.NONE) || '""';
  return [`len(${val})`, Order.ATOMIC];
};

// --- TinyML Blocks (ESP32-S3 & XIAO ESP32S3) ---
pythonGenerator.forBlock['ml_init_model'] = (block) => {
  const modelType = block.getFieldValue('MODEL_TYPE') || 'IMAGE';
  return `ml_detected_label = "none"\nml_confidence_pct = 0  # TinyML ${modelType} model\n`;
};
pythonGenerator.forBlock['ml_capture_camera'] = () => '# Capture camera frame into TinyML buffer\n';
pythonGenerator.forBlock['ml_capture_mic'] = (block, generator) => {
  const ms = generator.valueToCode(block, 'MS', Order.NONE) || '1000';
  return `# Record ${ms} ms audio window\n`;
};
pythonGenerator.forBlock['ml_run_inference'] = () =>
  'ml_detected_label = "class1"\nml_confidence_pct = 92\n';
pythonGenerator.forBlock['ml_detected_label'] = () => ['ml_detected_label', Order.ATOMIC];
pythonGenerator.forBlock['ml_is_label'] = (block, generator) => {
  const label = generator.valueToCode(block, 'LABEL', Order.NONE) || '"class1"';
  return [`(ml_detected_label == str(${label}))`, Order.RELATIONAL];
};
pythonGenerator.forBlock['ml_confidence'] = () => ['ml_confidence_pct', Order.ATOMIC];
pythonGenerator.forBlock['ml_set_threshold'] = (block, generator) => {
  const pct = generator.valueToCode(block, 'PCT', Order.NONE) || '70';
  return `ml_threshold_pct = max(0, min(100, int(${pct})))\n`;
};
pythonGenerator.forBlock['ml_is_confident'] = (block, generator) => {
  const pct = generator.valueToCode(block, 'PCT', Order.NONE) || '70';
  return [`(ml_confidence_pct > int(${pct}))`, Order.RELATIONAL];
};
pythonGenerator.forBlock['ml_get_class_prob'] = (block, generator) => {
  const label = generator.valueToCode(block, 'LABEL', Order.NONE) || '"class1"';
  return [`(ml_confidence_pct if ml_detected_label == str(${label}) else 0)`, Order.ATOMIC];
};
pythonGenerator.forBlock['ml_oled_show_prediction'] = () =>
  'print("OLED ->", ml_detected_label, str(ml_confidence_pct) + "%")\n';
pythonGenerator.forBlock['ml_serial_log_prediction'] = () =>
  'print("TinyML:", ml_detected_label, "(" + str(ml_confidence_pct) + "%)")\n';
pythonGenerator.forBlock['ml_reset_model'] = () =>
  'ml_detected_label = "none"\nml_confidence_pct = 0\n';
