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

export const PICTOBLOX_DEFAULT_CATEGORIES = [
  {
    kind: 'category',
    name: 'Motion',
    colour: '#4C97FF',
    contents: [
      { kind: 'block', type: 'pb_move_steps', inputs: { STEPS: { shadow: { type: 'math_number', fields: { NUM: 10 } } } } },
      { kind: 'block', type: 'pb_turn_right', inputs: { DEGREES: { shadow: { type: 'math_number', fields: { NUM: 15 } } } } },
      { kind: 'block', type: 'pb_turn_left', inputs: { DEGREES: { shadow: { type: 'math_number', fields: { NUM: 15 } } } } },
      {
        kind: 'block',
        type: 'pb_goto_xy',
        inputs: {
          X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
          Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
        },
      },
      {
        kind: 'block',
        type: 'pb_glide_xy',
        inputs: {
          SECS: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
          Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
        },
      },
      { kind: 'block', type: 'pb_point_direction', inputs: { DIRECTION: { shadow: { type: 'math_number', fields: { NUM: 90 } } } } },
      { kind: 'block', type: 'pb_change_x', inputs: { DX: { shadow: { type: 'math_number', fields: { NUM: 10 } } } } },
      { kind: 'block', type: 'pb_set_x', inputs: { X: { shadow: { type: 'math_number', fields: { NUM: 0 } } } } },
      { kind: 'block', type: 'pb_change_y', inputs: { DY: { shadow: { type: 'math_number', fields: { NUM: 10 } } } } },
      { kind: 'block', type: 'pb_set_y', inputs: { Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } } } },
      { kind: 'block', type: 'pb_if_on_edge_bounce' },
      { kind: 'block', type: 'pb_x_position' },
      { kind: 'block', type: 'pb_y_position' },
      { kind: 'block', type: 'pb_direction' },
    ],
  },
  {
    kind: 'category',
    name: 'Looks',
    colour: '#9966FF',
    contents: [
      {
        kind: 'block',
        type: 'pb_say_for',
        inputs: {
          MSG: { shadow: { type: 'text', fields: { TEXT: 'Hello!' } } },
          SECS: { shadow: { type: 'math_number', fields: { NUM: 2 } } },
        },
      },
      { kind: 'block', type: 'pb_say', inputs: { MSG: { shadow: { type: 'text', fields: { TEXT: 'Hello!' } } } } },
      { kind: 'block', type: 'pb_show' },
      { kind: 'block', type: 'pb_hide' },
      { kind: 'block', type: 'pb_change_size', inputs: { SIZE: { shadow: { type: 'math_number', fields: { NUM: 10 } } } } },
      { kind: 'block', type: 'pb_set_size', inputs: { SIZE: { shadow: { type: 'math_number', fields: { NUM: 100 } } } } },
    ],
  },
  {
    kind: 'category',
    name: 'Sound',
    colour: '#CF63CF',
    contents: [
      {
        kind: 'block',
        type: 'pb_play_tone',
        inputs: {
          FREQ: { shadow: { type: 'math_number', fields: { NUM: 440 } } },
          SECS: { shadow: { type: 'math_number', fields: { NUM: 0.5 } } },
        },
      },
      { kind: 'block', type: 'pb_stop_all_sounds' },
      { kind: 'block', type: 'pb_set_volume', inputs: { VOL: { shadow: { type: 'math_number', fields: { NUM: 100 } } } } },
    ],
  },
  {
    kind: 'category',
    name: 'Events',
    colour: '#FFBF00',
    contents: [
      { kind: 'block', type: 'pb_when_flag_clicked' },
      { kind: 'block', type: 'pb_when_key_pressed' },
      { kind: 'block', type: 'pb_broadcast' },
      { kind: 'block', type: 'esp32_program' },
    ],
  },
  {
    kind: 'category',
    name: 'Control',
    colour: '#FFAB19',
    contents: [
      { kind: 'block', type: 'pb_wait_secs', inputs: { SECS: { shadow: { type: 'math_number', fields: { NUM: 1 } } } } },
      {
        kind: 'block',
        type: 'controls_repeat_ext',
        inputs: { TIMES: { shadow: { type: 'math_number', fields: { NUM: 10 } } } },
      },
      { kind: 'block', type: 'pb_forever' },
      { kind: 'block', type: 'controls_if' },
      { kind: 'block', type: 'pb_wait_until' },
      { kind: 'block', type: 'controls_whileUntil' },
      { kind: 'block', type: 'pb_stop' },
    ],
  },
  {
    kind: 'category',
    name: 'Sensing',
    colour: '#5CB1D6',
    contents: [
      { kind: 'block', type: 'pb_ask_and_wait', inputs: { QUESTION: { shadow: { type: 'text', fields: { TEXT: "What's your name?" } } } } },
      { kind: 'block', type: 'pb_answer' },
      { kind: 'block', type: 'pb_key_pressed' },
      { kind: 'block', type: 'pb_timer' },
      { kind: 'block', type: 'pb_reset_timer' },
    ],
  },
  {
    kind: 'category',
    name: 'Operators',
    colour: '#59C059',
    contents: [
      { kind: 'block', type: 'math_arithmetic' },
      {
        kind: 'block',
        type: 'math_random_int',
        inputs: {
          FROM: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          TO: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
        },
      },
      { kind: 'block', type: 'logic_compare' },
      { kind: 'block', type: 'logic_operation' },
      { kind: 'block', type: 'logic_negate' },
      { kind: 'block', type: 'text_join' },
      { kind: 'block', type: 'text_length', inputs: { VALUE: { shadow: { type: 'text', fields: { TEXT: 'apple' } } } } },
      {
        kind: 'block',
        type: 'math_modulo',
        inputs: {
          DIVIDEND: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
          DIVISOR: { shadow: { type: 'math_number', fields: { NUM: 3 } } },
        },
      },
      { kind: 'block', type: 'math_round', inputs: { NUM: { shadow: { type: 'math_number', fields: { NUM: 3.5 } } } } },
    ],
  },
  {
    kind: 'category',
    name: 'Variables',
    colour: '#FF8C1A',
    custom: 'VARIABLE',
  },
  {
    kind: 'category',
    name: 'My Blocks',
    colour: '#FF6680',
    custom: 'PROCEDURE',
  },
  { kind: 'sep' },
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
        { kind: 'block', type: 'esp32_sensor_print_serial' },
        { kind: 'block', type: 'esp32_sensor_if_trigger' },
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
        { kind: 'block', type: 'esp32_oled_13_init' },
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
      name: 'Motors',
      colour: '#EC4899',
      contents: [
        {
          kind: 'block',
          type: 'esp32_actuator_servo',
          inputs: {
            ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } },
          },
        },
        {
          kind: 'block',
          type: 'esp32_motor_dc',
          inputs: {
            SPEED: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
          },
        },
        {
          kind: 'block',
          type: 'esp32_motor_stepper',
          inputs: {
            STEPS: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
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
        {
          kind: 'block',
          type: 'esp32_wifi_ap_start',
          inputs: { SSID: { shadow: { type: 'text', fields: { TEXT: 'ProtoFlash-Demo' } } } },
        },
        { kind: 'block', type: 'esp32_wifi_ap_ip' },
        {
          kind: 'block',
          type: 'esp32_webserver_on',
          inputs: { ROUTE: { shadow: { type: 'text', fields: { TEXT: '/on' } } } },
        },
        { kind: 'block', type: 'esp32_webserver_begin' },
        { kind: 'block', type: 'esp32_webserver_handle' },
        {
          kind: 'block',
          type: 'esp32_ota_begin',
          inputs: { HOSTNAME: { shadow: { type: 'text', fields: { TEXT: 'protoflash-esp32' } } } },
        },
        { kind: 'block', type: 'esp32_ota_handle' },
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

export function getBoardExtensionCategory(board: TargetBoard) {
  switch (board) {
    case 'uno':
      return {
        kind: 'category',
        name: 'Arduino Uno',
        colour: '#0F766E',
        contents: [
          { kind: 'block', type: 'board_startup', fields: { BOARD: 'Arduino Uno' } },
          { kind: 'block', type: 'esp32_program' },
          { kind: 'block', type: 'nano_led' },
          { kind: 'block', type: 'nano_buzzer' },
          { kind: 'block', type: 'nano_pin_mode' },
          { kind: 'block', type: 'nano_digital_write' },
          { kind: 'block', type: 'nano_digital_read' },
          { kind: 'block', type: 'nano_analog_read' },
          {
            kind: 'block',
            type: 'nano_pwm_write',
            inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 128 } } } },
          },
        ],
      };
    case 'nano':
      return {
        kind: 'category',
        name: 'Arduino Nano',
        colour: '#1D4ED8',
        contents: [
          { kind: 'block', type: 'board_startup', fields: { BOARD: 'Arduino Nano' } },
          { kind: 'block', type: 'esp32_program' },
          { kind: 'block', type: 'nano_led' },
          { kind: 'block', type: 'nano_buzzer' },
          { kind: 'block', type: 'nano_pin_mode' },
          { kind: 'block', type: 'nano_digital_write' },
          { kind: 'block', type: 'nano_digital_read' },
          { kind: 'block', type: 'nano_analog_read' },
          {
            kind: 'block',
            type: 'nano_pwm_write',
            inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 128 } } } },
          },
        ],
      };
    case 'microbit':
      return {
        kind: 'category',
        name: 'micro:bit',
        colour: '#6D28D9',
        contents: [
          { kind: 'block', type: 'board_startup', fields: { BOARD: 'micro:bit' } },
          { kind: 'block', type: 'esp32_program' },
          { kind: 'block', type: 'microbit_show_icon' },
          {
            kind: 'block',
            type: 'microbit_show_text',
            inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hi!' } } } },
          },
          {
            kind: 'block',
            type: 'microbit_show_number',
            inputs: { NUM: { shadow: { type: 'math_number', fields: { NUM: 0 } } } },
          },
          { kind: 'block', type: 'microbit_clear_display' },
          { kind: 'block', type: 'microbit_button_pressed' },
          { kind: 'block', type: 'microbit_pin_read_digital' },
          { kind: 'block', type: 'microbit_pin_write_digital' },
        ],
      };
    case 'esp32s3':
      return {
        kind: 'category',
        name: 'ESP32-S3',
        colour: '#0EA5E9',
        contents: [
          { kind: 'block', type: 'board_startup', fields: { BOARD: 'ESP32-S3' } },
          { kind: 'block', type: 'esp32_pin_mode' },
          { kind: 'block', type: 'esp32_digital_write' },
          { kind: 'block', type: 'esp32_digital_read' },
          { kind: 'block', type: 'esp32_analog_read' },
          {
            kind: 'block',
            type: 'esp32_analog_write',
            inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 128 } } } },
          },
          {
            kind: 'block',
            type: 'esp32_wifi_connect',
            inputs: {
              SSID: { shadow: { type: 'text', fields: { TEXT: 'MyWiFi' } } },
              PASSWORD: { shadow: { type: 'text', fields: { TEXT: 'password123' } } },
            },
          },
          { kind: 'block', type: 'esp32_wifi_is_connected' },
          {
            kind: 'block',
            type: 'esp32_wifi_ap_start',
            inputs: { SSID: { shadow: { type: 'text', fields: { TEXT: 'ProtoFlash-Demo' } } } },
          },
          { kind: 'block', type: 'esp32_wifi_ap_ip' },
          {
            kind: 'block',
            type: 'esp32_webserver_on',
            inputs: { ROUTE: { shadow: { type: 'text', fields: { TEXT: '/on' } } } },
          },
          { kind: 'block', type: 'esp32_webserver_begin' },
          { kind: 'block', type: 'esp32_webserver_handle' },
          {
            kind: 'block',
            type: 'esp32_ota_begin',
            inputs: { HOSTNAME: { shadow: { type: 'text', fields: { TEXT: 'protoflash-esp32' } } } },
          },
          { kind: 'block', type: 'esp32_ota_handle' },
        ],
      };
    case 'xiao-esp32':
      return {
        kind: 'category',
        name: 'XIAO ESP32S3',
        colour: '#EA580C',
        contents: [
          { kind: 'block', type: 'board_startup', fields: { BOARD: 'XIAO ESP32S3' } },
          { kind: 'block', type: 'esp32_pin_mode' },
          { kind: 'block', type: 'esp32_digital_write' },
          { kind: 'block', type: 'esp32_digital_read' },
          { kind: 'block', type: 'esp32_analog_read' },
          {
            kind: 'block',
            type: 'esp32_analog_write',
            inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 128 } } } },
          },
          {
            kind: 'block',
            type: 'esp32_wifi_connect',
            inputs: {
              SSID: { shadow: { type: 'text', fields: { TEXT: 'MyWiFi' } } },
              PASSWORD: { shadow: { type: 'text', fields: { TEXT: 'password123' } } },
            },
          },
          { kind: 'block', type: 'esp32_wifi_is_connected' },
          {
            kind: 'block',
            type: 'esp32_wifi_ap_start',
            inputs: { SSID: { shadow: { type: 'text', fields: { TEXT: 'ProtoFlash-Demo' } } } },
          },
          { kind: 'block', type: 'esp32_wifi_ap_ip' },
          {
            kind: 'block',
            type: 'esp32_webserver_on',
            inputs: { ROUTE: { shadow: { type: 'text', fields: { TEXT: '/on' } } } },
          },
          { kind: 'block', type: 'esp32_webserver_begin' },
          { kind: 'block', type: 'esp32_webserver_handle' },
          {
            kind: 'block',
            type: 'esp32_ota_begin',
            inputs: { HOSTNAME: { shadow: { type: 'text', fields: { TEXT: 'protoflash-esp32' } } } },
          },
          { kind: 'block', type: 'esp32_ota_handle' },
        ],
      };
    case 'esp32':
    default:
      return {
        kind: 'category',
        name: 'ESP32',
        colour: '#FF7700',
        contents: [
          { kind: 'block', type: 'board_startup', fields: { BOARD: 'ESP32' } },
          { kind: 'block', type: 'esp32_pin_mode' },
          { kind: 'block', type: 'esp32_digital_write' },
          { kind: 'block', type: 'esp32_digital_read' },
          { kind: 'block', type: 'esp32_analog_read' },
          {
            kind: 'block',
            type: 'esp32_analog_write',
            inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 128 } } } },
          },
          { kind: 'block', type: 'esp32_onboard_relay' },
          { kind: 'block', type: 'esp32_onboard_buzzer' },
          {
            kind: 'block',
            type: 'esp32_wifi_connect',
            inputs: {
              SSID: { shadow: { type: 'text', fields: { TEXT: 'MyWiFi' } } },
              PASSWORD: { shadow: { type: 'text', fields: { TEXT: 'password123' } } },
            },
          },
          { kind: 'block', type: 'esp32_wifi_is_connected' },
          {
            kind: 'block',
            type: 'esp32_wifi_ap_start',
            inputs: { SSID: { shadow: { type: 'text', fields: { TEXT: 'ProtoFlash-Demo' } } } },
          },
          { kind: 'block', type: 'esp32_wifi_ap_ip' },
          {
            kind: 'block',
            type: 'esp32_webserver_on',
            inputs: { ROUTE: { shadow: { type: 'text', fields: { TEXT: '/on' } } } },
          },
          { kind: 'block', type: 'esp32_webserver_begin' },
          { kind: 'block', type: 'esp32_webserver_handle' },
          {
            kind: 'block',
            type: 'esp32_ota_begin',
            inputs: { HOSTNAME: { shadow: { type: 'text', fields: { TEXT: 'protoflash-esp32' } } } },
          },
          { kind: 'block', type: 'esp32_ota_handle' },
        ],
      };
  }
}

export const TINYML_CATEGORY = {
  kind: 'category',
  name: 'TinyML (AI)',
  colour: '#9333EA',
  contents: [
    { kind: 'block', type: 'ml_init_model' },
    {
      kind: 'block',
      type: 'ml_set_threshold',
      inputs: { PCT: { shadow: { type: 'math_number', fields: { NUM: 70 } } } },
    },
    { kind: 'block', type: 'ml_capture_camera' },
    {
      kind: 'block',
      type: 'ml_capture_mic',
      inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 1000 } } } },
    },
    { kind: 'block', type: 'ml_run_inference' },
    { kind: 'block', type: 'ml_detected_label' },
    {
      kind: 'block',
      type: 'ml_is_label',
      inputs: { LABEL: { shadow: { type: 'text', fields: { TEXT: 'class1' } } } },
    },
    { kind: 'block', type: 'ml_confidence' },
    {
      kind: 'block',
      type: 'ml_is_confident',
      inputs: { PCT: { shadow: { type: 'math_number', fields: { NUM: 70 } } } },
    },
    {
      kind: 'block',
      type: 'ml_get_class_prob',
      inputs: { LABEL: { shadow: { type: 'text', fields: { TEXT: 'class1' } } } },
    },
    { kind: 'block', type: 'ml_oled_show_prediction' },
    { kind: 'block', type: 'ml_serial_log_prediction' },
    { kind: 'block', type: 'ml_reset_model' },
  ],
};

export function getToolboxForTarget(board: TargetBoard) {
  let boardToolbox;
  switch (board) {
    case 'uno':
    case 'nano':
      boardToolbox = NANO_TOOLBOX;
      break;
    case 'microbit':
      boardToolbox = MICROBIT_TOOLBOX;
      break;
    case 'esp32s3':
    case 'xiao-esp32':
      boardToolbox = XIAO_ESP32_TOOLBOX;
      break;
    case 'esp32':
    default:
      boardToolbox = ESP32_TOOLBOX;
      break;
  }

  // Filter out duplicate generic Math / Vars / Logic / Loops categories
  // since PictoBlox default categories already provide them above.
  const hardwareOnly = boardToolbox.contents.filter(
    (cat: { name?: string; kind?: string }) =>
      cat.kind === 'category' &&
      !['Logic', 'Loops', 'Math', 'Vars'].includes(cat.name || '')
  );

  const mlCategories =
    board === 'esp32s3' || board === 'xiao-esp32' ? [TINYML_CATEGORY] : [];

  return {
    kind: 'categoryToolbox',
    contents: [
      ...PICTOBLOX_DEFAULT_CATEGORIES,
      getBoardExtensionCategory(board),
      ...mlCategories,
      ...hardwareOnly,
    ],
  };
}

export const PROTOFLASH_TOOLBOX = ESP32_TOOLBOX;
