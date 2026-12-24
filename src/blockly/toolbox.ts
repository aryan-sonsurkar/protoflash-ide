import type { TargetBoard } from '../types/ide';

const LOGIC_CATEGORY = {
  kind: 'category',
  name: 'Logic',
  colour: '#3B82F6',
  contents: [
    { kind: 'block', type: 'controls_if' },
    { kind: 'block', type: 'logic_compare' },
    { kind: 'block', type: 'logic_operation' },
    { kind: 'block', type: 'logic_negate' },
    { kind: 'block', type: 'logic_boolean' },
  ],
};

const LOOPS_CATEGORY = {
  kind: 'category',
  name: 'Loops',
  colour: '#6366F1',
  contents: [
    { kind: 'block', type: 'esp32_program' },
    {
      kind: 'block',
      type: 'controls_repeat_ext',
      inputs: {
        TIMES: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
      },
    },
    { kind: 'block', type: 'controls_whileUntil' },
    {
      kind: 'block',
      type: 'controls_for',
      inputs: {
        FROM: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
        TO: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
        BY: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
      },
    },
    { kind: 'block', type: 'controls_flow_statements' },
  ],
};

const TIME_CATEGORY = (includeMicros: boolean) => ({
  kind: 'category',
  name: 'Time',
  colour: '#EAB308',
  contents: [
    {
      kind: 'block',
      type: 'esp32_delay_ms',
      inputs: {
        MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } },
      },
    },
    ...(includeMicros
      ? [
          {
            kind: 'block',
            type: 'esp32_delay_us',
            inputs: {
              US: { shadow: { type: 'math_number', fields: { NUM: 100 } } },
            },
          },
        ]
      : []),
    { kind: 'block', type: 'esp32_millis' },
  ],
});

const MATH_AND_VARS = [
  { kind: 'sep' },
  {
    kind: 'category',
    name: 'Math',
    colour: '#64748B',
    contents: [
      { kind: 'block', type: 'math_number', fields: { NUM: 0 } },
      { kind: 'block', type: 'math_arithmetic' },
      { kind: 'block', type: 'text', fields: { TEXT: '' } },
      { kind: 'block', type: 'text_join' },
    ],
  },
  {
    kind: 'category',
    name: 'Vars',
    colour: '#EC4899',
    custom: 'VARIABLE',
  },
];

export const ESP32_TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Onboard',
      colour: '#F59E0B',
      contents: [
        { kind: 'block', type: 'esp32_onboard_relay' },
        { kind: 'block', type: 'esp32_onboard_buzzer' },
      ],
    },
    {
      kind: 'category',
      name: 'Sensors (IN)',
      colour: '#10B981',
      contents: [
        { kind: 'block', type: 'esp32_sensor_dht22' },
        { kind: 'block', type: 'esp32_sensor_ldr' },
        { kind: 'block', type: 'esp32_sensor_rain' },
        { kind: 'block', type: 'esp32_sensor_mq135' },
        { kind: 'block', type: 'esp32_sensor_mq2' },
        { kind: 'block', type: 'esp32_sensor_soil' },
        { kind: 'block', type: 'esp32_sensor_water_level' },
        { kind: 'block', type: 'esp32_sensor_pir' },
        { kind: 'block', type: 'esp32_sensor_ir_obstacle' },
        { kind: 'block', type: 'esp32_sensor_ir_flame' },
        { kind: 'block', type: 'esp32_sensor_ky037' },
        { kind: 'block', type: 'esp32_sensor_ultrasonic' },
      ],
    },
    {
      kind: 'category',
      name: 'Actuators (OUT)',
      colour: '#F97316',
      contents: [
        { kind: 'block', type: 'esp32_oled_init' },
        { kind: 'block', type: 'esp32_oled_clear' },
        {
          kind: 'block',
          type: 'esp32_oled_print_line',
          inputs: {
            LABEL: { shadow: { type: 'text', fields: { TEXT: 'Temp:' } } },
            VALUE: { shadow: { type: 'math_number', fields: { NUM: 25 } } },
          },
        },
        { kind: 'block', type: 'esp32_oled_display' },
        {
          kind: 'block',
          type: 'esp32_actuator_servo',
          inputs: {
            ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } },
          },
        },
        { kind: 'block', type: 'esp32_external_relay' },
        { kind: 'block', type: 'esp32_actuator_led' },
        {
          kind: 'block',
          type: 'esp32_actuator_rgb_led',
          inputs: {
            R_VAL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            G_VAL: { shadow: { type: 'math_number', fields: { NUM: 255 } } },
            B_VAL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
      ],
    },
    {
      kind: 'category',
      name: 'GPIO',
      colour: '#0EA5E9',
      contents: [
        { kind: 'block', type: 'esp32_pin_mode' },
        { kind: 'block', type: 'esp32_digital_write' },
        { kind: 'block', type: 'esp32_digital_read' },
        { kind: 'block', type: 'esp32_analog_read' },
        {
          kind: 'block',
          type: 'esp32_analog_write',
          inputs: {
            VALUE: { shadow: { type: 'math_number', fields: { NUM: 128 } } },
          },
        },
      ],
    },
    LOGIC_CATEGORY,
    LOOPS_CATEGORY,
    TIME_CATEGORY(true),
    {
      kind: 'category',
      name: 'Serial',
      colour: '#8B5CF6',
      contents: [
        { kind: 'block', type: 'esp32_serial_begin' },
        {
          kind: 'block',
          type: 'esp32_serial_print',
          inputs: {
            VALUE: { shadow: { type: 'text', fields: { TEXT: 'Hello IOT-FUNDA!' } } },
          },
        },
        { kind: 'block', type: 'esp32_serial_available' },
        { kind: 'block', type: 'esp32_serial_read_string' },
        {
          kind: 'block',
          type: 'esp32_wifi_connect',
          inputs: {
            SSID: { shadow: { type: 'text', fields: { TEXT: 'MyWiFi' } } },
            PASSWORD: { shadow: { type: 'text', fields: { TEXT: 'password123' } } },
          },
        },
        { kind: 'block', type: 'esp32_wifi_is_connected' },
      ],
    },
    ...MATH_AND_VARS,
  ],
};

export const NANO_TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Sensors (IN)',
      colour: '#10B981',
      contents: [
        { kind: 'block', type: 'nano_ultrasonic' },
        { kind: 'block', type: 'nano_soil' },
        { kind: 'block', type: 'nano_ldr' },
        { kind: 'block', type: 'esp32_sensor_pir' },
        { kind: 'block', type: 'esp32_sensor_ir_obstacle' },
        { kind: 'block', type: 'esp32_sensor_dht22' },
      ],
    },
    {
      kind: 'category',
      name: 'Actuators (OUT)',
      colour: '#F97316',
      contents: [
        {
          kind: 'block',
          type: 'nano_servo',
          inputs: {
            ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } },
          },
        },
        { kind: 'block', type: 'nano_relay' },
        { kind: 'block', type: 'nano_led' },
        { kind: 'block', type: 'nano_buzzer' },
      ],
    },
    {
      kind: 'category',
      name: 'GPIO',
      colour: '#0EA5E9',
      contents: [
        { kind: 'block', type: 'nano_pin_mode' },
        { kind: 'block', type: 'nano_digital_write' },
        { kind: 'block', type: 'nano_digital_read' },
        { kind: 'block', type: 'nano_analog_read' },
        {
          kind: 'block',
          type: 'nano_pwm_write',
          inputs: {
            VALUE: { shadow: { type: 'math_number', fields: { NUM: 128 } } },
          },
        },
      ],
    },
    LOGIC_CATEGORY,
    LOOPS_CATEGORY,
    TIME_CATEGORY(true),
    {
      kind: 'category',
      name: 'Serial',
      colour: '#8B5CF6',
      contents: [
        { kind: 'block', type: 'esp32_serial_begin' },
        {
          kind: 'block',
          type: 'esp32_serial_print',
          inputs: {
            VALUE: { shadow: { type: 'text', fields: { TEXT: 'Hello Nano!' } } },
          },
        },
        { kind: 'block', type: 'esp32_serial_available' },
        { kind: 'block', type: 'esp32_serial_read_string' },
      ],
    },
    ...MATH_AND_VARS,
  ],
};

export const MICROBIT_TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Matrix',
      colour: '#F97316',
      contents: [
        { kind: 'block', type: 'microbit_show_icon' },
        {
          kind: 'block',
          type: 'microbit_show_text',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hi!' } } },
          },
        },
        {
          kind: 'block',
          type: 'microbit_show_number',
          inputs: {
            NUM: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        { kind: 'block', type: 'microbit_clear_display' },
      ],
    },
    {
      kind: 'category',
      name: 'Sensors',
      colour: '#10B981',
      contents: [
        { kind: 'block', type: 'microbit_button_pressed' },
        { kind: 'block', type: 'microbit_tilt_gesture' },
        { kind: 'block', type: 'microbit_compass_heading' },
        { kind: 'block', type: 'microbit_temperature' },
        { kind: 'block', type: 'microbit_light_level' },
      ],
    },
    {
      kind: 'category',
      name: 'Edge Pins',
      colour: '#0EA5E9',
      contents: [
        { kind: 'block', type: 'microbit_pin_read_digital' },
        { kind: 'block', type: 'microbit_pin_write_digital' },
        { kind: 'block', type: 'microbit_pin_read_analog' },
      ],
    },
    LOGIC_CATEGORY,
    LOOPS_CATEGORY,
    TIME_CATEGORY(false),
    {
      kind: 'category',
      name: 'Serial',
      colour: '#8B5CF6',
      contents: [
        {
          kind: 'block',
          type: 'esp32_serial_print',
          inputs: {
            VALUE: { shadow: { type: 'text', fields: { TEXT: 'Hello micro:bit!' } } },
          },
        },
      ],
    },
    ...MATH_AND_VARS,
  ],
};

/** XIAO ESP32S3 reuses the ESP32 block set (Arduino/ESP32Servo/WiFi APIs are
 *  identical); only the board metadata/default pins differ (LED = GPIO21).
 *  Kept as its own export so the XIAO palette can diverge later without
 *  touching the ESP32 toolbox. */
export const XIAO_ESP32_TOOLBOX = ESP32_TOOLBOX;

export function getToolboxForTarget(board: TargetBoard) {
  switch (board) {
    case 'nano':
      return NANO_TOOLBOX;
    case 'microbit':
      return MICROBIT_TOOLBOX;
    case 'xiao-esp32':
      return XIAO_ESP32_TOOLBOX;
    case 'esp32':
    default:
      return ESP32_TOOLBOX;
  }
}

export const PROTOFLASH_TOOLBOX = ESP32_TOOLBOX;
