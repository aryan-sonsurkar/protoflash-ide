import * as Blockly from 'blockly';
import type { TargetBoard } from '../types/ide';

let blocksRegistered = false;

export const BLOCK_BOARD_SUPPORT: Record<string, TargetBoard[]> = {
  // Program root
  esp32_program: ['esp32', 'xiao-esp32', 'esp32s3', 'uno', 'nano', 'microbit'],
  board_startup: ['esp32', 'xiao-esp32', 'esp32s3', 'uno', 'nano', 'microbit'],

  // ESP32 Onboard & IOT-FUNDA
  esp32_onboard_relay: ['esp32'],
  esp32_onboard_buzzer: ['esp32'],
  esp32_pin_mode: ['esp32', 'xiao-esp32'],
  esp32_digital_write: ['esp32', 'xiao-esp32'],
  esp32_digital_read: ['esp32', 'xiao-esp32'],
  esp32_analog_read: ['esp32', 'xiao-esp32'],
  esp32_analog_write: ['esp32', 'xiao-esp32'],
  esp32_sensor_dht22: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_sensor_ldr: ['esp32', 'xiao-esp32'],
  esp32_sensor_rain: ['esp32', 'xiao-esp32'],
  esp32_sensor_mq135: ['esp32', 'xiao-esp32'],
  esp32_sensor_mq2: ['esp32', 'xiao-esp32'],
  esp32_sensor_soil: ['esp32', 'xiao-esp32'],
  esp32_sensor_water_level: ['esp32', 'xiao-esp32'],
  esp32_sensor_pir: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_sensor_ir_obstacle: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_sensor_ir_flame: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_sensor_ky037: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_sensor_ultrasonic: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_sensor_potentiometer: ['esp32', 'xiao-esp32'],
  esp32_sensor_button: ['esp32', 'xiao-esp32'],
  esp32_sensor_dht_read: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_oled_init: ['esp32', 'xiao-esp32'],
  esp32_oled_13_init: ['esp32', 'esp32s3', 'xiao-esp32'],
  esp32_oled_clear: ['esp32', 'xiao-esp32'],
  esp32_oled_print_line: ['esp32', 'xiao-esp32'],
  esp32_oled_display: ['esp32', 'xiao-esp32'],
  esp32_actuator_servo: ['esp32', 'esp32s3', 'xiao-esp32'],
  esp32_motor_dc: ['esp32', 'esp32s3', 'xiao-esp32', 'uno', 'nano'],
  esp32_motor_stepper: ['esp32', 'esp32s3', 'xiao-esp32', 'uno', 'nano'],
  esp32_sensor_print_serial: ['esp32', 'esp32s3', 'xiao-esp32', 'uno', 'nano'],
  esp32_sensor_if_trigger: ['esp32', 'esp32s3', 'xiao-esp32', 'uno', 'nano'],
  esp32_external_relay: ['esp32', 'xiao-esp32'],
  esp32_actuator_led: ['esp32', 'xiao-esp32'],
  esp32_actuator_rgb_led: ['esp32', 'xiao-esp32'],
  esp32_actuator_buzzer: ['esp32', 'xiao-esp32'],
  esp32_actuator_relay: ['esp32', 'xiao-esp32'],
  esp32_serial_begin: ['esp32', 'xiao-esp32', 'uno', 'nano', 'microbit'],
  esp32_serial_print: ['esp32', 'xiao-esp32', 'uno', 'nano', 'microbit'],
  esp32_serial_available: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_serial_read_string: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_wifi_connect: ['esp32', 'xiao-esp32', 'esp32s3'],
  esp32_wifi_is_connected: ['esp32', 'xiao-esp32', 'esp32s3'],
  esp32_wifi_ap_start: ['esp32', 'xiao-esp32', 'esp32s3'],
  esp32_wifi_ap_ip: ['esp32', 'xiao-esp32', 'esp32s3'],
  esp32_webserver_on: ['esp32', 'xiao-esp32', 'esp32s3'],
  esp32_webserver_begin: ['esp32', 'xiao-esp32', 'esp32s3'],
  esp32_webserver_handle: ['esp32', 'xiao-esp32', 'esp32s3'],
  esp32_ota_begin: ['esp32', 'xiao-esp32', 'esp32s3'],
  esp32_ota_handle: ['esp32', 'xiao-esp32', 'esp32s3'],

  // TinyML (ESP32-S3 & XIAO ESP32S3)
  ml_init_model: ['xiao-esp32', 'esp32s3'],
  ml_capture_camera: ['xiao-esp32', 'esp32s3'],
  ml_capture_mic: ['xiao-esp32', 'esp32s3'],
  ml_run_inference: ['xiao-esp32', 'esp32s3'],
  ml_detected_label: ['xiao-esp32', 'esp32s3'],
  ml_is_label: ['xiao-esp32', 'esp32s3'],
  ml_confidence: ['xiao-esp32', 'esp32s3'],
  ml_set_threshold: ['xiao-esp32', 'esp32s3'],
  ml_is_confident: ['xiao-esp32', 'esp32s3'],
  ml_get_class_prob: ['xiao-esp32', 'esp32s3'],
  ml_oled_show_prediction: ['xiao-esp32', 'esp32s3'],
  ml_serial_log_prediction: ['xiao-esp32', 'esp32s3'],
  ml_reset_model: ['xiao-esp32', 'esp32s3'],
  esp32_delay_ms: ['esp32', 'xiao-esp32', 'uno', 'nano', 'microbit'],
  esp32_delay_us: ['esp32', 'xiao-esp32', 'uno', 'nano'],
  esp32_millis: ['esp32', 'xiao-esp32', 'uno', 'nano', 'microbit'],

  // Arduino Uno / Nano
  nano_pin_mode: ['uno', 'nano'],
  nano_digital_write: ['uno', 'nano'],
  nano_digital_read: ['uno', 'nano'],
  nano_analog_read: ['uno', 'nano'],
  nano_pwm_write: ['uno', 'nano'],
  nano_ultrasonic: ['uno', 'nano'],
  nano_soil: ['uno', 'nano'],
  nano_ldr: ['uno', 'nano'],
  nano_servo: ['uno', 'nano'],
  nano_relay: ['uno', 'nano'],
  nano_led: ['uno', 'nano'],
  nano_buzzer: ['uno', 'nano'],

  // BBC micro:bit
  microbit_show_icon: ['microbit'],
  microbit_show_text: ['microbit'],
  microbit_show_number: ['microbit'],
  microbit_clear_display: ['microbit'],
  microbit_button_pressed: ['microbit'],
  microbit_tilt_gesture: ['microbit'],
  microbit_compass_heading: ['microbit'],
  microbit_temperature: ['microbit'],
  microbit_light_level: ['microbit'],
  microbit_pin_read_digital: ['microbit'],
  microbit_pin_write_digital: ['microbit'],
  microbit_pin_read_analog: ['microbit'],
};

let activeBlockTargetBoard: TargetBoard = 'esp32';

export function setActiveBlockTargetBoard(board: TargetBoard): void {
  activeBlockTargetBoard = board;
}

const ESP32_DIGITAL_PINS: [string, string][] = [
  ['2 (Status LED)', '2'],
  ['0', '0'],
  ['1 (TX0)', '1'],
  ['3 (RX0)', '3'],
  ['4', '4'],
  ['5', '5'],
  ['8', '8'],
  ['9', '9'],
  ['10', '10'],
  ['11', '11'],
  ['12', '12'],
  ['13', '13'],
  ['14', '14'],
  ['15', '15'],
  ['16', '16'],
  ['17', '17'],
  ['18', '18'],
  ['19', '19'],
  ['21 (I2C SDA)', '21'],
  ['22 (I2C SCL)', '22'],
  ['23', '23'],
  ['25 (Buzzer)', '25'],
  ['26 (Onboard Relay)', '26'],
  ['27', '27'],
  ['32', '32'],
  ['33', '33'],
  ['34 (Input Only)', '34'],
  ['35 (Input Only)', '35'],
  ['36 (VP / Input Only)', '36'],
  ['39 (VN / Input Only)', '39'],
];

const ESP32S3_DIGITAL_PINS: [string, string][] = [
  ['48 (RGB LED)', '48'],
  ['1', '1'],
  ['2', '2'],
  ['3', '3'],
  ['4', '4'],
  ['5', '5'],
  ['6', '6'],
  ['7', '7'],
  ['8 (SDA)', '8'],
  ['9 (SCL)', '9'],
  ['10', '10'],
  ['11', '11'],
  ['12', '12'],
  ['13', '13'],
  ['14', '14'],
  ['15', '15'],
  ['16', '16'],
  ['17', '17'],
  ['18', '18'],
  ['19', '19'],
  ['20', '20'],
  ['21', '21'],
  ['35', '35'],
  ['36', '36'],
  ['37', '37'],
  ['38', '38'],
  ['39', '39'],
  ['40', '40'],
  ['41', '41'],
  ['42', '42'],
  ['43 (TX)', '43'],
  ['44 (RX)', '44'],
  ['45', '45'],
  ['46', '46'],
  ['47', '47'],
];

const XIAO_DIGITAL_PINS: [string, string][] = [
  ['21 (Built-in LED)', '21'],
  ['1 (XIAO D0/A0)', '1'],
  ['2 (XIAO D1/A1)', '2'],
  ['3 (XIAO D2/A2)', '3'],
  ['4 (XIAO D3/A3)', '4'],
  ['5 (XIAO D4/A4/SDA)', '5'],
  ['6 (XIAO D5/A5/SCL)', '6'],
  ['7 (XIAO D6/TX)', '7'],
  ['8 (XIAO D7/RX)', '8'],
  ['9 (XIAO D8/SCK)', '9'],
  ['10 (XIAO D9/MISO)', '10'],
  ['11 (XIAO D10/MOSI)', '11'],
  ['43 (TX)', '43'],
  ['44 (RX)', '44'],
];

const ESP32_ADC_PINS: [string, string][] = [
  ['34 (ADC1_6)', '34'],
  ['35 (ADC1_7)', '35'],
  ['32 (ADC1_4)', '32'],
  ['33 (ADC1_5)', '33'],
  ['36 (VP / ADC1_0)', '36'],
  ['39 (VN / ADC1_3)', '39'],
  ['0 (ADC2_1)', '0'],
  ['2 (ADC2_2)', '2'],
  ['4 (ADC2_0)', '4'],
  ['12 (ADC2_5)', '12'],
  ['13 (ADC2_4)', '13'],
  ['14 (ADC2_6)', '14'],
  ['15 (ADC2_3)', '15'],
  ['25 (ADC2_8)', '25'],
  ['26 (ADC2_9)', '26'],
  ['27 (ADC2_7)', '27'],
];

const ESP32S3_ADC_PINS: [string, string][] = [
  ['1 (ADC1_0)', '1'],
  ['2 (ADC1_1)', '2'],
  ['3 (ADC1_2)', '3'],
  ['4 (ADC1_3)', '4'],
  ['5 (ADC1_4)', '5'],
  ['6 (ADC1_5)', '6'],
  ['7 (ADC1_6)', '7'],
  ['8 (ADC1_7)', '8'],
  ['9 (ADC1_8)', '9'],
  ['10 (ADC1_9)', '10'],
];

const XIAO_ADC_PINS: [string, string][] = [
  ['1 (XIAO A0)', '1'],
  ['2 (XIAO A1)', '2'],
  ['3 (XIAO A2)', '3'],
  ['4 (XIAO A3)', '4'],
  ['5 (XIAO A4)', '5'],
  ['6 (XIAO A5)', '6'],
  ['7 (XIAO A6)', '7'],
  ['8 (XIAO A7)', '8'],
  ['9 (XIAO A8)', '9'],
  ['10 (XIAO A9)', '10'],
];

const NANO_DIGITAL_PINS: [string, string][] = [
  ['D0 (RX)', '0'],
  ['D1 (TX)', '1'],
  ['D2', '2'],
  ['D3 (PWM)', '3'],
  ['D4', '4'],
  ['D5 (PWM)', '5'],
  ['D6 (PWM)', '6'],
  ['D7', '7'],
  ['D8', '8'],
  ['D9 (PWM)', '9'],
  ['D10 (PWM)', '10'],
  ['D11 (PWM)', '11'],
  ['D12', '12'],
  ['D13 (LED)', '13'],
  ['A0 (D14)', 'A0'],
  ['A1 (D15)', 'A1'],
  ['A2 (D16)', 'A2'],
  ['A3 (D17)', 'A3'],
  ['A4 (D18/SDA)', 'A4'],
  ['A5 (D19/SCL)', 'A5'],
];

const UNO_ANALOG_PINS: [string, string][] = [
  ['A0', 'A0'],
  ['A1', 'A1'],
  ['A2', 'A2'],
  ['A3', 'A3'],
  ['A4 (SDA)', 'A4'],
  ['A5 (SCL)', 'A5'],
];

const NANO_PWM_PINS: [string, string][] = [
  ['D3', '3'],
  ['D5', '5'],
  ['D6', '6'],
  ['D9', '9'],
  ['D10', '10'],
  ['D11', '11'],
];

const NANO_ANALOG_PINS: [string, string][] = [
  ['A0', 'A0'],
  ['A1', 'A1'],
  ['A2', 'A2'],
  ['A3', 'A3'],
  ['A4 (SDA)', 'A4'],
  ['A5 (SCL)', 'A5'],
  ['A6 (Nano Analog)', 'A6'],
  ['A7 (Nano Analog)', 'A7'],
];

function getDigitalPinsForActiveBoard(): [string, string][] {
  if (activeBlockTargetBoard === 'xiao-esp32') return XIAO_DIGITAL_PINS;
  if (activeBlockTargetBoard === 'esp32s3') return ESP32S3_DIGITAL_PINS;
  if (activeBlockTargetBoard === 'uno' || activeBlockTargetBoard === 'nano') return NANO_DIGITAL_PINS;
  return ESP32_DIGITAL_PINS;
}

function getAdcPinsForActiveBoard(): [string, string][] {
  if (activeBlockTargetBoard === 'xiao-esp32') return XIAO_ADC_PINS;
  if (activeBlockTargetBoard === 'esp32s3') return ESP32S3_ADC_PINS;
  if (activeBlockTargetBoard === 'uno') return UNO_ANALOG_PINS;
  if (activeBlockTargetBoard === 'nano') return NANO_ANALOG_PINS;
  return ESP32_ADC_PINS;
}

const dynamicDigitalPins = (defaultPin?: string) => (): [string, string][] => {
  const base = getDigitalPinsForActiveBoard();
  return defaultPin ? pinOptionsWithDefault(base, defaultPin) : base;
};

const dynamicAdcPins = (defaultPin?: string) => (): [string, string][] => {
  const base = getAdcPinsForActiveBoard();
  return defaultPin ? pinOptionsWithDefault(base, defaultPin) : base;
};

const dynamicNanoAnalogPins = (defaultPin?: string) => (): [string, string][] => {
  const base = activeBlockTargetBoard === 'uno' ? UNO_ANALOG_PINS : NANO_ANALOG_PINS;
  return defaultPin ? pinOptionsWithDefault(base, defaultPin) : base;
};

const MICROBIT_EDGE_PINS: [string, string][] = [
  ['P0', '0'],
  ['P1', '1'],
  ['P2', '2'],
];

function pinOptionsWithDefault(
  base: [string, string][],
  defaultPin: string
): [string, string][] {
  const idx = base.findIndex(([, val]) => val === defaultPin);
  if (idx <= 0) return base;
  const copy = [...base];
  const [item] = copy.splice(idx, 1);
  return [item, ...copy];
}

export function registerProtoFlashBlocks(): void {
  if (blocksRegistered) return;
  blocksRegistered = true;

  Blockly.defineBlocksWithJsonArray([
    // Program root block
    {
      type: 'esp32_program',
      message0: 'Program',
      message1: 'setup (runs once) %1',
      args1: [{ type: 'input_statement', name: 'SETUP' }],
      message2: 'loop (runs forever) %1',
      args2: [{ type: 'input_statement', name: 'LOOP' }],
      inputsInline: false,
      previousStatement: null,
      colour: '#FF7700',
      tooltip: 'Main program structure with setup() and loop().',
      helpUrl: '',
    },

    // --- ESP32 Onboard (Base Board) ---
    {
      type: 'esp32_onboard_relay',
      message0: 'Onboard Relay (pin %1) %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('26'),
        },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['ON', 'HIGH'],
            ['OFF', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F59E0B',
      tooltip: 'Control the IOT-FUNDA onboard relay (default GPIO 26).',
    },
    {
      type: 'esp32_onboard_buzzer',
      message0: 'Onboard Buzzer (pin %1) %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('25'),
        },
        {
          type: 'field_dropdown',
          name: 'MODE',
          options: [
            ['Beep (1000 Hz)', 'BEEP'],
            ['Alarm Pattern', 'ALARM'],
            ['ON', 'ON'],
            ['OFF', 'OFF'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F59E0B',
      tooltip: 'Control the IOT-FUNDA onboard buzzer (default GPIO 25).',
    },

    // --- ESP32 Pins / GPIO ---
    {
      type: 'esp32_pin_mode',
      message0: 'set pin %1 mode %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: dynamicDigitalPins() },
        {
          type: 'field_dropdown',
          name: 'MODE',
          options: [
            ['OUTPUT', 'OUTPUT'],
            ['INPUT', 'INPUT'],
            ['INPUT_PULLUP', 'INPUT_PULLUP'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0EA5E9',
      tooltip: 'Configure an ESP32 GPIO pin as OUTPUT, INPUT, or INPUT_PULLUP.',
    },
    {
      type: 'esp32_digital_write',
      message0: 'digital write pin %1 to %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: dynamicDigitalPins() },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['HIGH', 'HIGH'],
            ['LOW', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0EA5E9',
      tooltip: 'Set a digital GPIO pin HIGH (3.3V) or LOW (0V).',
    },
    {
      type: 'esp32_digital_read',
      message0: 'digital read pin %1',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: dynamicDigitalPins() }],
      output: 'Boolean',
      colour: '#0EA5E9',
      tooltip: 'Read digital state (HIGH/LOW) from a GPIO pin.',
    },
    {
      type: 'esp32_analog_read',
      message0: 'analog read (ADC) pin %1',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: dynamicAdcPins() }],
      output: 'Number',
      colour: '#0EA5E9',
      tooltip: 'Read 12-bit analog value (0-4095) from an ESP32 ADC1 pin.',
    },
    {
      type: 'esp32_analog_write',
      message0: 'PWM write pin %1 duty %2 (0-255)',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: dynamicDigitalPins() },
        { type: 'input_value', name: 'VALUE', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0EA5E9',
      tooltip: 'Write an 8-bit PWM duty cycle (0-255) to an ESP32 pin.',
    },

    // --- Arduino Nano GPIO & Hardware Blocks ---
    {
      type: 'nano_pin_mode',
      message0: 'Nano set pin %1 mode %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: NANO_DIGITAL_PINS },
        {
          type: 'field_dropdown',
          name: 'MODE',
          options: [
            ['OUTPUT', 'OUTPUT'],
            ['INPUT', 'INPUT'],
            ['INPUT_PULLUP', 'INPUT_PULLUP'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0EA5E9',
      tooltip: 'Configure an Arduino Nano digital pin.',
    },
    {
      type: 'nano_digital_write',
      message0: 'Nano digital write pin %1 to %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: pinOptionsWithDefault(NANO_DIGITAL_PINS, '13') },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['HIGH', 'HIGH'],
            ['LOW', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0EA5E9',
      tooltip: 'Write HIGH (5V) or LOW (0V) to an Arduino Nano pin.',
    },
    {
      type: 'nano_digital_read',
      message0: 'Nano digital read pin %1',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: NANO_DIGITAL_PINS }],
      output: 'Boolean',
      colour: '#0EA5E9',
      tooltip: 'Read digital state from an Arduino Nano pin.',
    },
    {
      type: 'nano_analog_read',
      message0: 'Nano analog read pin %1 (0-1023)',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: dynamicNanoAnalogPins() }],
      output: 'Number',
      colour: '#0EA5E9',
      tooltip: 'Read 10-bit analog value (0-1023) from an Arduino Nano analog pin.',
    },
    {
      type: 'nano_pwm_write',
      message0: 'Nano PWM write pin %1 duty %2 (0-255)',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: NANO_PWM_PINS },
        { type: 'input_value', name: 'VALUE', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0EA5E9',
      tooltip: 'Write PWM duty cycle (0-255) on an Arduino Nano PWM pin.',
    },
    {
      type: 'nano_ultrasonic',
      message0: 'Nano Ultrasonic (cm) trig %1 echo %2',
      args0: [
        { type: 'field_dropdown', name: 'TRIG', options: pinOptionsWithDefault(NANO_DIGITAL_PINS, '9') },
        { type: 'field_dropdown', name: 'ECHO', options: pinOptionsWithDefault(NANO_DIGITAL_PINS, '10') },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Measure distance in cm using HC-SR04 on Arduino Nano.',
    },
    {
      type: 'nano_soil',
      message0: 'Nano Soil Moisture (%) on %1',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: dynamicNanoAnalogPins('A0') }],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read soil moisture percentage (0-100%) on Arduino Nano.',
    },
    {
      type: 'nano_ldr',
      message0: 'Nano LDR Light on %1 (0-1023)',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: dynamicNanoAnalogPins('A1') }],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read LDR light level (0-1023) on Arduino Nano.',
    },
    {
      type: 'nano_servo',
      message0: 'Nano Servo on pin %1 angle %2 °',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: pinOptionsWithDefault(NANO_PWM_PINS, '9') },
        { type: 'input_value', name: 'ANGLE', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Move servo motor (0-180°) using Arduino Nano <Servo.h>.',
    },
    {
      type: 'nano_relay',
      message0: 'Nano Relay on pin %1 %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: pinOptionsWithDefault(NANO_DIGITAL_PINS, '7') },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['ON', 'HIGH'],
            ['OFF', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Control a relay module on Arduino Nano.',
    },
    {
      type: 'nano_led',
      message0: 'Nano LED on pin %1 %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: pinOptionsWithDefault(NANO_DIGITAL_PINS, '13') },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['ON', 'HIGH'],
            ['OFF', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Turn an LED ON or OFF on Arduino Nano.',
    },
    {
      type: 'nano_buzzer',
      message0: 'Nano Buzzer on pin %1 %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: pinOptionsWithDefault(NANO_DIGITAL_PINS, '8') },
        {
          type: 'field_dropdown',
          name: 'MODE',
          options: [
            ['Beep (1000 Hz)', 'BEEP'],
            ['Alarm Pattern', 'ALARM'],
            ['OFF', 'OFF'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Play a beep or alarm on a Nano buzzer.',
    },

    // --- BBC micro:bit Blocks ---
    {
      type: 'microbit_show_icon',
      message0: 'micro:bit show icon %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'ICON',
          options: [
            ['Heart', 'HEART'],
            ['Happy', 'HAPPY'],
            ['Sad', 'SAD'],
            ['Yes (Check)', 'YES'],
            ['No (Cross)', 'NO'],
            ['Arrow North', 'ARROW_N'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Display a built-in icon on the micro:bit 5x5 LED matrix.',
    },
    {
      type: 'microbit_show_text',
      message0: 'micro:bit scroll text %1',
      args0: [{ type: 'input_value', name: 'TEXT' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Scroll text across the micro:bit 5x5 LED matrix.',
    },
    {
      type: 'microbit_show_number',
      message0: 'micro:bit show number %1',
      args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Display a number on the micro:bit 5x5 LED matrix.',
    },
    {
      type: 'microbit_clear_display',
      message0: 'micro:bit clear matrix',
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Turn off all LEDs on the micro:bit 5x5 matrix.',
    },
    {
      type: 'microbit_button_pressed',
      message0: 'micro:bit button %1 is pressed',
      args0: [
        {
          type: 'field_dropdown',
          name: 'BUTTON',
          options: [
            ['A', 'A'],
            ['B', 'B'],
            ['A+B', 'AB'],
          ],
        },
      ],
      output: 'Boolean',
      colour: '#10B981',
      tooltip: 'Returns true when micro:bit button A, B, or both are pressed.',
    },
    {
      type: 'microbit_tilt_gesture',
      message0: 'micro:bit gesture %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'GESTURE',
          options: [
            ['shake', 'shake'],
            ['tilt left', 'left'],
            ['tilt right', 'right'],
            ['face up', 'face up'],
          ],
        },
      ],
      output: 'Boolean',
      colour: '#10B981',
      tooltip: 'Detect accelerometer tilt or shake gesture on micro:bit.',
    },
    {
      type: 'microbit_compass_heading',
      message0: 'micro:bit compass heading (°)',
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read compass heading (0-359°) from the micro:bit magnetometer.',
    },
    {
      type: 'microbit_temperature',
      message0: 'micro:bit temperature (°C)',
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read onboard temperature sensor in °C.',
    },
    {
      type: 'microbit_light_level',
      message0: 'micro:bit light level (0-255)',
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read ambient light level using the micro:bit LED matrix.',
    },
    {
      type: 'microbit_pin_read_digital',
      message0: 'micro:bit edge pin %1 digital read',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: MICROBIT_EDGE_PINS }],
      output: 'Boolean',
      colour: '#0EA5E9',
      tooltip: 'Read digital HIGH/LOW from micro:bit edge connector pin P0, P1, or P2.',
    },
    {
      type: 'microbit_pin_write_digital',
      message0: 'micro:bit edge pin %1 digital write %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: MICROBIT_EDGE_PINS },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['ON (1)', '1'],
            ['OFF (0)', '0'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0EA5E9',
      tooltip: 'Write digital 1 or 0 to micro:bit edge connector pin P0, P1, or P2.',
    },
    {
      type: 'microbit_pin_read_analog',
      message0: 'micro:bit edge pin %1 analog read (0-1023)',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: MICROBIT_EDGE_PINS }],
      output: 'Number',
      colour: '#0EA5E9',
      tooltip: 'Read analog value (0-1023) from micro:bit edge connector pin P0, P1, or P2.',
    },

    // --- ESP32 Sensors (IN) ---
    {
      type: 'esp32_sensor_dht22',
      message0: 'DHT22 on pin %1 read %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('4'),
        },
        {
          type: 'field_dropdown',
          name: 'METRIC',
          options: [
            ['Temperature (°C)', 'TEMP'],
            ['Humidity (%)', 'HUM'],
          ],
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read Temperature (°C) or Humidity (%) from a DHT22 sensor.',
    },
    {
      type: 'esp32_sensor_ldr',
      message0: 'LDR light level on pin %1 (0-4095)',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicAdcPins('34'),
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read ambient light level (0-4095) from an LDR module.',
    },
    {
      type: 'esp32_sensor_rain',
      message0: 'Rain Drop sensor on pin %1 (0-4095)',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicAdcPins('35'),
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read analog rain sensor value (lower value = wetter).',
    },
    {
      type: 'esp32_sensor_mq135',
      message0: 'MQ-135 Air Quality / CO2 on pin %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicAdcPins('32'),
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read analog air quality / CO2 level (0-4095) from MQ-135.',
    },
    {
      type: 'esp32_sensor_mq2',
      message0: 'MQ-2 Gas / Smoke on pin %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicAdcPins('33'),
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read analog LPG/smoke gas level (0-4095) from MQ-2.',
    },
    {
      type: 'esp32_sensor_soil',
      message0: 'Soil Moisture (%) on pin %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicAdcPins('36'),
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read capacitive/resistive soil moisture percentage (0-100%).',
    },
    {
      type: 'esp32_sensor_water_level',
      message0: 'Water Level (%) on pin %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicAdcPins('39'),
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read tank water level percentage (0-100%).',
    },
    {
      type: 'esp32_sensor_pir',
      message0: 'PIR Motion detected on pin %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('13'),
        },
      ],
      output: 'Boolean',
      colour: '#10B981',
      tooltip: 'Returns true when PIR sensor detects motion (HIGH).',
    },
    {
      type: 'esp32_sensor_ir_obstacle',
      message0: 'IR Obstacle detected on pin %1 (active %2)',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('14'),
        },
        {
          type: 'field_dropdown',
          name: 'ACTIVE',
          options: [
            ['LOW', 'LOW'],
            ['HIGH', 'HIGH'],
          ],
        },
      ],
      output: 'Boolean',
      colour: '#10B981',
      tooltip: 'Returns true when IR obstacle sensor detects an object/hand/vehicle.',
    },
    {
      type: 'esp32_sensor_ir_flame',
      message0: 'IR Flame detected on pin %1 (active %2)',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('15'),
        },
        {
          type: 'field_dropdown',
          name: 'ACTIVE',
          options: [
            ['LOW', 'LOW'],
            ['HIGH', 'HIGH'],
          ],
        },
      ],
      output: 'Boolean',
      colour: '#10B981',
      tooltip: 'Returns true when IR flame sensor detects fire.',
    },
    {
      type: 'esp32_sensor_ky037',
      message0: 'KY-037 Sound/Clap detected on pin %1 (active %2)',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('27'),
        },
        {
          type: 'field_dropdown',
          name: 'ACTIVE',
          options: [
            ['HIGH', 'HIGH'],
            ['LOW', 'LOW'],
          ],
        },
      ],
      output: 'Boolean',
      colour: '#10B981',
      tooltip: 'Returns true when KY-037 sound/vibration sensor triggers.',
    },
    {
      type: 'esp32_sensor_ultrasonic',
      message0: 'HC-SR04 Ultrasonic (cm) trig %1 echo %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'TRIG',
          options: dynamicDigitalPins('5'),
        },
        {
          type: 'field_dropdown',
          name: 'ECHO',
          options: dynamicDigitalPins('18'),
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Measure distance in centimeters using an HC-SR04 ultrasonic sensor.',
    },
    {
      type: 'esp32_sensor_potentiometer',
      message0: 'read potentiometer on pin %1',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: dynamicAdcPins() }],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read analog potentiometer value (0-4095).',
    },
    {
      type: 'esp32_sensor_button',
      message0: 'button on pin %1 is pressed (active %2)',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: dynamicDigitalPins() },
        {
          type: 'field_dropdown',
          name: 'ACTIVE',
          options: [
            ['LOW (Pull-up)', 'LOW'],
            ['HIGH (Pull-down)', 'HIGH'],
          ],
        },
      ],
      output: 'Boolean',
      colour: '#10B981',
      tooltip: 'Returns true when the connected push button is pressed.',
    },
    {
      type: 'esp32_sensor_dht_read',
      message0: 'read %1 on pin %2 (%3)',
      args0: [
        {
          type: 'field_dropdown',
          name: 'TYPE',
          options: [
            ['DHT22', 'DHT22'],
            ['DHT11', 'DHT11'],
          ],
        },
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('4'),
        },
        {
          type: 'field_dropdown',
          name: 'METRIC',
          options: [
            ['Temperature °C', 'TEMP'],
            ['Humidity %', 'HUM'],
          ],
        },
      ],
      output: 'Number',
      colour: '#10B981',
      tooltip: 'Read temperature or humidity from a DHT11/DHT22 sensor.',
    },
    {
      type: 'esp32_sensor_print_serial',
      message0: 'read %1 on pin %2 & print to Serial',
      args0: [
        {
          type: 'field_dropdown',
          name: 'SENSOR',
          options: [
            ['LDR Light', 'LDR'],
            ['Soil Moisture', 'SOIL'],
            ['Rain Sensor', 'RAIN'],
            ['MQ135 Air Quality', 'MQ135'],
            ['MQ2 Gas', 'MQ2'],
            ['Potentiometer', 'POT'],
            ['PIR Motion', 'PIR'],
            ['IR Obstacle', 'IR'],
            ['Flame Sensor', 'FLAME'],
          ],
        },
        { type: 'field_dropdown', name: 'PIN', options: dynamicDigitalPins('34') },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#10B981',
      tooltip: 'Attachable block: reads the sensor and prints its value to Serial Monitor.',
    },
    {
      type: 'esp32_sensor_if_trigger',
      message0: 'if %1 on pin %2 detected %3 %4',
      args0: [
        {
          type: 'field_dropdown',
          name: 'SENSOR',
          options: [
            ['PIR Motion (HIGH)', 'HIGH'],
            ['IR Obstacle (LOW)', 'LOW'],
            ['Flame (LOW)', 'LOW'],
            ['Button (LOW)', 'LOW'],
            ['Sound Trigger (HIGH)', 'HIGH'],
          ],
        },
        { type: 'field_dropdown', name: 'PIN', options: dynamicDigitalPins('13') },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DO' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#10B981',
      tooltip: 'Attachable sensor block: runs the inner blocks when the sensor triggers.',
    },

    // --- ESP32 Actuators (OUT) ---
    {
      type: 'esp32_oled_init',
      message0: 'OLED 0.96" I2C Init (0x3C)',
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Initialize the 128x64 I2C SSD1306 OLED display (SDA=21, SCL=22).',
    },
    {
      type: 'esp32_oled_13_init',
      message0: 'OLED 1.3" I2C Init (SH1106 0x3C)',
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Initialize the 1.3" 128x64 I2C SH1106 OLED display (SDA=21, SCL=22).',
    },
    {
      type: 'esp32_motor_dc',
      message0: 'DC Motor IN1 %1 IN2 %2 %3 speed %4',
      args0: [
        { type: 'field_dropdown', name: 'IN1', options: dynamicDigitalPins('12') },
        { type: 'field_dropdown', name: 'IN2', options: dynamicDigitalPins('14') },
        {
          type: 'field_dropdown',
          name: 'DIR',
          options: [
            ['Forward', 'FWD'],
            ['Backward', 'BWD'],
            ['Stop', 'STOP'],
          ],
        },
        { type: 'input_value', name: 'SPEED', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Drive a DC motor (L298N / L293D) forward, backward, or stop with PWM speed (0-255).',
    },
    {
      type: 'esp32_motor_stepper',
      message0: 'Stepper pins %1 %2 %3 %4 steps %5',
      args0: [
        { type: 'field_dropdown', name: 'P1', options: dynamicDigitalPins('14') },
        { type: 'field_dropdown', name: 'P2', options: dynamicDigitalPins('27') },
        { type: 'field_dropdown', name: 'P3', options: dynamicDigitalPins('26') },
        { type: 'field_dropdown', name: 'P4', options: dynamicDigitalPins('25') },
        { type: 'input_value', name: 'STEPS', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Rotate a 4-wire stepper motor (28BYJ-48 / NEMA17) by N steps.',
    },
    {
      type: 'esp32_oled_clear',
      message0: 'OLED Clear Screen',
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Clear the OLED display buffer.',
    },
    {
      type: 'esp32_oled_print_line',
      message0: 'OLED Line %1 label %2 value %3',
      args0: [
        {
          type: 'field_dropdown',
          name: 'LINE',
          options: [
            ['1', '1'],
            ['2', '2'],
            ['3', '3'],
            ['4', '4'],
          ],
        },
        { type: 'input_value', name: 'LABEL' },
        { type: 'input_value', name: 'VALUE' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Draw a label and value on line 1-4 of the 0.96" OLED.',
    },
    {
      type: 'esp32_oled_display',
      message0: 'OLED Show / Refresh',
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Push the drawn buffer onto the OLED screen.',
    },
    {
      type: 'esp32_actuator_servo',
      message0: 'SG90 Servo on pin %1 angle %2 °',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('19'),
        },
        { type: 'input_value', name: 'ANGLE', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Move an SG90 servo motor to an angle between 0 and 180 degrees.',
    },
    {
      type: 'esp32_external_relay',
      message0: 'External Relay (pin %1) %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('23'),
        },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['ON', 'HIGH'],
            ['OFF', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Switch an external relay module (Fan / Pump / Light) ON or OFF.',
    },
    {
      type: 'esp32_actuator_led',
      message0: 'LED on pin %1 %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: dynamicDigitalPins() },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['ON', 'HIGH'],
            ['OFF', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Turn a Green/Red/Status/Traffic LED ON or OFF.',
    },
    {
      type: 'esp32_actuator_rgb_led',
      message0: 'RGB LED (R %1 G %2 B %3) set R %4 G %5 B %6',
      args0: [
        {
          type: 'field_dropdown',
          name: 'R_PIN',
          options: dynamicDigitalPins('16'),
        },
        {
          type: 'field_dropdown',
          name: 'G_PIN',
          options: dynamicDigitalPins('17'),
        },
        {
          type: 'field_dropdown',
          name: 'B_PIN',
          options: dynamicDigitalPins('23'),
        },
        { type: 'input_value', name: 'R_VAL', check: 'Number' },
        { type: 'input_value', name: 'G_VAL', check: 'Number' },
        { type: 'input_value', name: 'B_VAL', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Set RGB LED brightness (0-255 per channel).',
    },
    {
      type: 'esp32_actuator_buzzer',
      message0: 'buzzer on pin %1 tone %2 Hz for %3 ms',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('25'),
        },
        { type: 'input_value', name: 'FREQ', check: 'Number' },
        { type: 'input_value', name: 'DURATION', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Play a tone on a buzzer for the specified duration.',
    },
    {
      type: 'esp32_actuator_relay',
      message0: 'set relay on pin %1 %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: dynamicDigitalPins('26'),
        },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['ON', 'HIGH'],
            ['OFF', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#F97316',
      tooltip: 'Switch a relay module ON or OFF.',
    },

    // --- Wi-Fi / Serial ---
    {
      type: 'esp32_serial_begin',
      message0: 'Serial begin at %1 baud',
      args0: [
        {
          type: 'field_dropdown',
          name: 'BAUD',
          options: [
            ['115200', '115200'],
            ['9600', '9600'],
            ['57600', '57600'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Initialize USB Serial communication at the given baud rate.',
    },
    {
      type: 'esp32_serial_print',
      message0: 'Serial print %1 %2',
      args0: [
        { type: 'input_value', name: 'VALUE' },
        {
          type: 'field_dropdown',
          name: 'NEWLINE',
          options: [
            ['with newline', 'PRINTLN'],
            ['no newline', 'PRINT'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Print text or sensor values to the Serial Monitor.',
    },
    {
      type: 'esp32_serial_available',
      message0: 'Serial data available?',
      output: 'Boolean',
      colour: '#8B5CF6',
      tooltip: 'Returns true if incoming bytes are waiting on Serial.',
    },
    {
      type: 'esp32_serial_read_string',
      message0: 'Serial read line',
      output: 'String',
      colour: '#8B5CF6',
      tooltip: 'Read a line of text from the Serial Monitor.',
    },
    {
      type: 'esp32_wifi_connect',
      message0: 'connect Wi-Fi SSID %1 password %2',
      args0: [
        { type: 'input_value', name: 'SSID', check: 'String' },
        { type: 'input_value', name: 'PASSWORD', check: 'String' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Connect the ESP32 to a Wi-Fi network in Station mode.',
    },
    {
      type: 'esp32_wifi_is_connected',
      message0: 'Wi-Fi is connected?',
      output: 'Boolean',
      colour: '#8B5CF6',
      tooltip: 'Returns true when WiFi.status() == WL_CONNECTED.',
    },
    {
      type: 'esp32_wifi_ap_start',
      message0: 'start Wi-Fi AP SSID %1',
      args0: [{ type: 'input_value', name: 'SSID', check: 'String' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Start an open Wi-Fi Access Point on the ESP32 and print its IP to Serial.',
    },
    {
      type: 'esp32_wifi_ap_ip',
      message0: 'Wi-Fi AP IP address',
      output: 'String',
      colour: '#8B5CF6',
      tooltip: 'Returns the ESP32 Access Point IP address (e.g. 192.168.4.1).',
    },
    {
      type: 'esp32_webserver_on',
      message0: 'when WebServer route %1 requested %2 %3',
      args0: [
        { type: 'input_value', name: 'ROUTE', check: 'String' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DO' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Register an HTTP GET route handler on port 80 (put inside setup).',
    },
    {
      type: 'esp32_webserver_begin',
      message0: 'start WebServer on port 80',
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Start the ESP32 HTTP WebServer after registering routes (put inside setup).',
    },
    {
      type: 'esp32_webserver_handle',
      message0: 'handle WebServer requests',
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Process incoming HTTP client requests (put inside loop).',
    },
    {
      type: 'esp32_ota_begin',
      message0: 'enable Wi-Fi OTA hostname %1',
      args0: [{ type: 'input_value', name: 'HOSTNAME', check: 'String' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Enable wireless ArduinoOTA updates on port 3232 (put inside setup after Wi-Fi connects).',
    },
    {
      type: 'esp32_ota_handle',
      message0: 'handle Wi-Fi OTA',
      previousStatement: null,
      nextStatement: null,
      colour: '#8B5CF6',
      tooltip: 'Listen for incoming wireless OTA flashes (put inside loop).',
    },

    // --- Timing ---
    {
      type: 'esp32_delay_ms',
      message0: 'delay %1 ms',
      args0: [{ type: 'input_value', name: 'MS', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#EAB308',
      tooltip: 'Pause execution for the specified number of milliseconds.',
    },
    {
      type: 'esp32_delay_us',
      message0: 'delay %1 µs',
      args0: [{ type: 'input_value', name: 'US', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#EAB308',
      tooltip: 'Pause execution for the specified number of microseconds.',
    },
    {
      type: 'esp32_millis',
      message0: 'elapsed time (ms)',
      output: 'Number',
      colour: '#EAB308',
      tooltip: 'Returns milliseconds since boot (millis()).',
    },

    // --- PictoBlox Default Blocks: Motion ---
    {
      type: 'pb_move_steps',
      message0: 'move %1 steps',
      args0: [{ type: 'input_value', name: 'STEPS', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Move forward by the specified number of steps.',
    },
    {
      type: 'pb_turn_right',
      message0: 'turn ↻ %1 degrees',
      args0: [{ type: 'input_value', name: 'DEGREES', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Turn clockwise by degrees.',
    },
    {
      type: 'pb_turn_left',
      message0: 'turn ↺ %1 degrees',
      args0: [{ type: 'input_value', name: 'DEGREES', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Turn counter-clockwise by degrees.',
    },
    {
      type: 'pb_goto_xy',
      message0: 'go to x: %1 y: %2',
      args0: [
        { type: 'input_value', name: 'X', check: 'Number' },
        { type: 'input_value', name: 'Y', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Move to X, Y position.',
    },
    {
      type: 'pb_glide_xy',
      message0: 'glide %1 secs to x: %2 y: %3',
      args0: [
        { type: 'input_value', name: 'SECS', check: 'Number' },
        { type: 'input_value', name: 'X', check: 'Number' },
        { type: 'input_value', name: 'Y', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Smoothly glide to X, Y over time.',
    },
    {
      type: 'pb_point_direction',
      message0: 'point in direction %1',
      args0: [{ type: 'input_value', name: 'DIRECTION', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Point in the specified angle.',
    },
    {
      type: 'pb_change_x',
      message0: 'change x by %1',
      args0: [{ type: 'input_value', name: 'DX', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
    },
    {
      type: 'pb_set_x',
      message0: 'set x to %1',
      args0: [{ type: 'input_value', name: 'X', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
    },
    {
      type: 'pb_change_y',
      message0: 'change y by %1',
      args0: [{ type: 'input_value', name: 'DY', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
    },
    {
      type: 'pb_set_y',
      message0: 'set y to %1',
      args0: [{ type: 'input_value', name: 'Y', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
    },
    {
      type: 'pb_if_on_edge_bounce',
      message0: 'if on edge, bounce',
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
    },
    {
      type: 'pb_x_position',
      message0: 'x position',
      output: 'Number',
      colour: '#4C97FF',
    },
    {
      type: 'pb_y_position',
      message0: 'y position',
      output: 'Number',
      colour: '#4C97FF',
    },
    {
      type: 'pb_direction',
      message0: 'direction',
      output: 'Number',
      colour: '#4C97FF',
    },

    // --- PictoBlox Default Blocks: Looks ---
    {
      type: 'pb_say_for',
      message0: 'say %1 for %2 seconds',
      args0: [
        { type: 'input_value', name: 'MSG' },
        { type: 'input_value', name: 'SECS', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#9966FF',
    },
    {
      type: 'pb_say',
      message0: 'say %1',
      args0: [{ type: 'input_value', name: 'MSG' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#9966FF',
    },
    {
      type: 'pb_show',
      message0: 'show',
      previousStatement: null,
      nextStatement: null,
      colour: '#9966FF',
    },
    {
      type: 'pb_hide',
      message0: 'hide',
      previousStatement: null,
      nextStatement: null,
      colour: '#9966FF',
    },
    {
      type: 'pb_change_size',
      message0: 'change size by %1',
      args0: [{ type: 'input_value', name: 'SIZE', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#9966FF',
    },
    {
      type: 'pb_set_size',
      message0: 'set size to %1 %%',
      args0: [{ type: 'input_value', name: 'SIZE', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#9966FF',
    },

    // --- PictoBlox Default Blocks: Sound ---
    {
      type: 'pb_play_tone',
      message0: 'play tone %1 Hz for %2 secs',
      args0: [
        { type: 'input_value', name: 'FREQ', check: 'Number' },
        { type: 'input_value', name: 'SECS', check: 'Number' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#CF63CF',
    },
    {
      type: 'pb_stop_all_sounds',
      message0: 'stop all sounds',
      previousStatement: null,
      nextStatement: null,
      colour: '#CF63CF',
    },
    {
      type: 'pb_set_volume',
      message0: 'set volume to %1 %%',
      args0: [{ type: 'input_value', name: 'VOL', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#CF63CF',
    },

    // --- PictoBlox Default Blocks: Events ---
    {
      type: 'board_startup',
      message0: 'when %1 starts up',
      args0: [
        {
          type: 'field_dropdown',
          name: 'BOARD',
          options: [
            ['ESP32', 'ESP32'],
            ['ESP32-S3', 'ESP32-S3'],
            ['XIAO ESP32S3', 'XIAO ESP32S3'],
            ['Arduino Uno', 'Arduino Uno'],
            ['Arduino Nano', 'Arduino Nano'],
            ['micro:bit', 'micro:bit'],
          ],
        },
      ],
      nextStatement: null,
      colour: '#334155',
      tooltip: 'Runs when the selected board powers on.',
    },
    {
      type: 'pb_when_flag_clicked',
      message0: 'when ⚑ clicked',
      nextStatement: null,
      colour: '#FFBF00',
      tooltip: 'Runs when the program starts.',
    },
    {
      type: 'pb_when_key_pressed',
      message0: 'when %1 key pressed',
      args0: [
        {
          type: 'field_dropdown',
          name: 'KEY',
          options: [
            ['space', 'space'],
            ['up arrow', 'up'],
            ['down arrow', 'down'],
            ['left arrow', 'left'],
            ['right arrow', 'right'],
            ['any', 'any'],
          ],
        },
      ],
      nextStatement: null,
      colour: '#FFBF00',
    },
    {
      type: 'pb_broadcast',
      message0: 'broadcast %1',
      args0: [{ type: 'field_input', name: 'MSG', text: 'message1' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#FFBF00',
    },

    // --- PictoBlox Default Blocks: Control ---
    {
      type: 'pb_wait_secs',
      message0: 'wait %1 seconds',
      args0: [{ type: 'input_value', name: 'SECS', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#FFAB19',
    },
    {
      type: 'pb_forever',
      message0: 'forever %1 %2',
      args0: [
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DO' },
      ],
      previousStatement: null,
      colour: '#FFAB19',
    },
    {
      type: 'pb_wait_until',
      message0: 'wait until %1',
      args0: [{ type: 'input_value', name: 'COND', check: 'Boolean' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#FFAB19',
    },
    {
      type: 'pb_stop',
      message0: 'stop %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'WHAT',
          options: [
            ['all', 'all'],
            ['this script', 'this'],
          ],
        },
      ],
      previousStatement: null,
      colour: '#FFAB19',
    },

    // --- PictoBlox Default Blocks: Sensing ---
    {
      type: 'pb_ask_and_wait',
      message0: 'ask %1 and wait',
      args0: [{ type: 'input_value', name: 'QUESTION' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#5CB1D6',
    },
    {
      type: 'pb_answer',
      message0: 'answer',
      output: 'String',
      colour: '#5CB1D6',
    },
    {
      type: 'pb_key_pressed',
      message0: 'key %1 pressed?',
      args0: [
        {
          type: 'field_dropdown',
          name: 'KEY',
          options: [
            ['space', 'space'],
            ['up arrow', 'up'],
            ['down arrow', 'down'],
            ['left arrow', 'left'],
            ['right arrow', 'right'],
          ],
        },
      ],
      output: 'Boolean',
      colour: '#5CB1D6',
    },
    {
      type: 'pb_timer',
      message0: 'timer',
      output: 'Number',
      colour: '#5CB1D6',
    },
    {
      type: 'pb_reset_timer',
      message0: 'reset timer',
      previousStatement: null,
      nextStatement: null,
      colour: '#5CB1D6',
    },

    // --- TinyML Blocks (ESP32-S3 & XIAO ESP32S3) ---
    {
      type: 'ml_init_model',
      message0: 'load TinyML %1 model',
      args0: [
        {
          type: 'field_dropdown',
          name: 'MODEL_TYPE',
          options: [
            ['Image Classifier', 'IMAGE'],
            ['Audio / Keyword', 'AUDIO'],
            ['Motion / Gesture', 'MOTION'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#9333EA',
      tooltip: 'Initialize the TinyML model on ESP32-S3 / XIAO ESP32S3.',
    },
    {
      type: 'ml_capture_camera',
      message0: 'capture camera frame',
      previousStatement: null,
      nextStatement: null,
      colour: '#9333EA',
      tooltip: 'Capture a frame from the onboard/connected camera.',
    },
    {
      type: 'ml_capture_mic',
      message0: 'record audio sample (%1 ms)',
      args0: [{ type: 'input_value', name: 'MS', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#9333EA',
      tooltip: 'Record an audio window from the PDM/I2S microphone.',
    },
    {
      type: 'ml_run_inference',
      message0: 'run TinyML prediction',
      previousStatement: null,
      nextStatement: null,
      colour: '#9333EA',
      tooltip: 'Run inference on the loaded TinyML model.',
    },
    {
      type: 'ml_detected_label',
      message0: 'detected class label',
      output: 'String',
      colour: '#9333EA',
      tooltip: 'Returns the top predicted class label.',
    },
    {
      type: 'ml_is_label',
      message0: 'detected class is %1 ?',
      args0: [{ type: 'input_value', name: 'LABEL', check: 'String' }],
      output: 'Boolean',
      colour: '#9333EA',
      tooltip: 'True if the predicted class matches the given label.',
    },
    {
      type: 'ml_confidence',
      message0: 'prediction confidence (%)',
      output: 'Number',
      colour: '#9333EA',
      tooltip: 'Returns confidence percentage (0-100) of the top prediction.',
    },
    {
      type: 'ml_set_threshold',
      message0: 'set confidence threshold to %1 %%',
      args0: [{ type: 'input_value', name: 'PCT', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#9333EA',
      tooltip: 'Ignore predictions below this confidence percentage.',
    },
    {
      type: 'ml_is_confident',
      message0: 'confidence > %1 %% ?',
      args0: [{ type: 'input_value', name: 'PCT', check: 'Number' }],
      output: 'Boolean',
      colour: '#9333EA',
      tooltip: 'True when the prediction confidence is above the given percentage.',
    },
    {
      type: 'ml_get_class_prob',
      message0: 'probability of class %1 (%%)',
      args0: [{ type: 'input_value', name: 'LABEL', check: 'String' }],
      output: 'Number',
      colour: '#9333EA',
      tooltip: 'Returns the confidence percentage (0-100) for a specific class.',
    },
    {
      type: 'ml_oled_show_prediction',
      message0: 'show TinyML prediction on OLED',
      previousStatement: null,
      nextStatement: null,
      colour: '#9333EA',
      tooltip: 'Display the detected class and confidence on the OLED screen.',
    },
    {
      type: 'ml_serial_log_prediction',
      message0: 'print TinyML prediction to Serial',
      previousStatement: null,
      nextStatement: null,
      colour: '#9333EA',
      tooltip: 'Print the detected class label and confidence % to Serial Monitor.',
    },
    {
      type: 'ml_reset_model',
      message0: 'clear TinyML prediction',
      previousStatement: null,
      nextStatement: null,
      colour: '#9333EA',
      tooltip: 'Reset the last detected class and confidence back to zero.',
    },
  ]);
}
