import type { StarterTemplate } from '../types/ide';

type BlockJson = {
  type: string;
  fields?: Record<string, string | number>;
  inputs?: Record<string, { block?: BlockJson; shadow?: BlockJson }>;
  extraState?: Record<string, unknown>;
  next?: { block: BlockJson };
};

function chain(blocks: BlockJson[]): BlockJson | undefined {
  if (blocks.length === 0) return undefined;
  const cloned = blocks.map((b) => ({ ...b }));
  for (let i = 0; i < cloned.length - 1; i++) {
    cloned[i].next = { block: cloned[i + 1] };
  }
  return cloned[0];
}

function program(setupBlocks: BlockJson[], loopBlocks: BlockJson[]): Record<string, unknown> {
  const setupHead = chain(setupBlocks);
  const loopHead = chain(loopBlocks);
  const inputs: Record<string, { block: BlockJson }> = {};
  if (setupHead) inputs.SETUP = { block: setupHead };
  if (loopHead) inputs.LOOP = { block: loopHead };

  return {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'esp32_program',
          x: 36,
          y: 28,
          inputs,
        },
      ],
    },
  };
}

const num = (n: number): { shadow: BlockJson } => ({
  shadow: { type: 'math_number', fields: { NUM: n } },
});

const txt = (s: string): { shadow: BlockJson } => ({
  shadow: { type: 'text', fields: { TEXT: s } },
});

const blockVal = (b: BlockJson): { block: BlockJson } => ({ block: b });

const cmp = (op: 'LT' | 'LTE' | 'GT' | 'GTE' | 'EQ', a: BlockJson, b: number): BlockJson => ({
  type: 'logic_compare',
  fields: { OP: op },
  inputs: { A: blockVal(a), B: num(b) },
});

const logicOr = (a: BlockJson, b: BlockJson): BlockJson => ({
  type: 'logic_operation',
  fields: { OP: 'OR' },
  inputs: { A: blockVal(a), B: blockVal(b) },
});

const logicAnd = (a: BlockJson, b: BlockJson): BlockJson => ({
  type: 'logic_operation',
  fields: { OP: 'AND' },
  inputs: { A: blockVal(a), B: blockVal(b) },
});

function ifElse(cond: BlockJson, doBlocks: BlockJson[], elseBlocks?: BlockJson[]): BlockJson {
  const inputs: Record<string, { block: BlockJson }> = {
    IF0: { block: cond },
  };
  const doHead = chain(doBlocks);
  if (doHead) inputs.DO0 = { block: doHead };
  const elseHead = elseBlocks ? chain(elseBlocks) : undefined;
  if (elseHead) inputs.ELSE = { block: elseHead };

  return {
    type: 'controls_if',
    extraState: elseHead ? { hasElse: true } : undefined,
    inputs,
  };
}

function oledScreen(lines: Array<{ label: string; value: BlockJson | string }>): BlockJson[] {
  const blocks: BlockJson[] = [{ type: 'esp32_oled_clear' }];
  lines.slice(0, 4).forEach((l, idx) => {
    blocks.push({
      type: 'esp32_oled_print_line',
      fields: { LINE: String(idx + 1) },
      inputs: {
        LABEL: txt(l.label),
        VALUE: typeof l.value === 'string' ? txt(l.value) : blockVal(l.value),
      },
    });
  });
  blocks.push({ type: 'esp32_oled_display' });
  return blocks;
}

const delayMs = (ms: number): BlockJson => ({
  type: 'esp32_delay_ms',
  inputs: { MS: num(ms) },
});

const serialBegin = (): BlockJson => ({
  type: 'esp32_serial_begin',
  fields: { BAUD: '115200' },
});

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'weather-station',
    title: '1. Complete IoT Weather Station',
    subtitle: 'DHT22, LDR, Rain, MQ-135 → OLED, Buzzer, Green/Red LED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
          { label: 'Hum %:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'HUM' } } },
          { label: 'Light:', value: { type: 'esp32_sensor_ldr', fields: { PIN: '34' } } },
          { label: 'AQI:', value: { type: 'esp32_sensor_mq135', fields: { PIN: '32' } } },
        ]),
        ifElse(
          logicOr(
            cmp('LT', { type: 'esp32_sensor_rain', fields: { PIN: '35' } }, 1800),
            cmp('GT', { type: 'esp32_sensor_mq135', fields: { PIN: '32' } }, 2200)
          ),
          [
            { type: 'esp32_actuator_led', fields: { PIN: '16', STATE: 'LOW' } },
            { type: 'esp32_actuator_led', fields: { PIN: '17', STATE: 'HIGH' } },
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'BEEP' } },
          ],
          [
            { type: 'esp32_actuator_led', fields: { PIN: '16', STATE: 'HIGH' } },
            { type: 'esp32_actuator_led', fields: { PIN: '17', STATE: 'LOW' } },
          ]
        ),
        delayMs(1500),
      ]
    ),
  },
  {
    id: 'smart-plant-care',
    title: '2. Smart Plant Care & Auto Irrigation',
    subtitle: 'Soil, DHT22, LDR, Water Level → Pump Relay, OLED, Buzzer, LED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Soil %:', value: { type: 'esp32_sensor_soil', fields: { PIN: '36' } } },
          { label: 'Tank %:', value: { type: 'esp32_sensor_water_level', fields: { PIN: '39' } } },
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
          { label: 'Light:', value: { type: 'esp32_sensor_ldr', fields: { PIN: '34' } } },
        ]),
        ifElse(
          logicAnd(
            cmp('LT', { type: 'esp32_sensor_soil', fields: { PIN: '36' } }, 35),
            cmp('GT', { type: 'esp32_sensor_water_level', fields: { PIN: '39' } }, 15)
          ),
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } },
            { type: 'esp32_actuator_led', fields: { PIN: '2', STATE: 'HIGH' } },
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'BEEP' } },
          ],
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } },
            { type: 'esp32_actuator_led', fields: { PIN: '2', STATE: 'LOW' } },
          ]
        ),
        delayMs(1500),
      ]
    ),
  },
  {
    id: 'home-security',
    title: '3. Smart Home Security System',
    subtitle: 'PIR, IR Obstacle, KY-037, Ultrasonic → Siren, OLED, Relay Light, Red LED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Dist cm:', value: { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } } },
          { label: 'PIR:', value: { type: 'esp32_sensor_pir', fields: { PIN: '13' } } },
          { label: 'Door IR:', value: { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } } },
          { label: 'Sound:', value: { type: 'esp32_sensor_ky037', fields: { PIN: '27', ACTIVE: 'HIGH' } } },
        ]),
        ifElse(
          logicOr(
            { type: 'esp32_sensor_pir', fields: { PIN: '13' } },
            logicOr(
              { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } },
              cmp('LT', { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } }, 40)
            )
          ),
          [
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'ALARM' } },
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } },
            { type: 'esp32_actuator_led', fields: { PIN: '17', STATE: 'HIGH' } },
          ],
          [
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'OFF' } },
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } },
            { type: 'esp32_actuator_led', fields: { PIN: '17', STATE: 'LOW' } },
          ]
        ),
        delayMs(300),
      ]
    ),
  },
  {
    id: 'lpg-fire-safety',
    title: '4. LPG Gas Leak & Fire Safety Rig',
    subtitle: 'MQ-2, IR Flame, DHT22, MQ-135 → Alarm, Exhaust Fan Relay, OLED, Red LED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Gas MQ2:', value: { type: 'esp32_sensor_mq2', fields: { PIN: '33' } } },
          { label: 'Flame:', value: { type: 'esp32_sensor_ir_flame', fields: { PIN: '15', ACTIVE: 'LOW' } } },
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
          { label: 'MQ-135:', value: { type: 'esp32_sensor_mq135', fields: { PIN: '32' } } },
        ]),
        ifElse(
          logicOr(
            cmp('GT', { type: 'esp32_sensor_mq2', fields: { PIN: '33' } }, 1800),
            { type: 'esp32_sensor_ir_flame', fields: { PIN: '15', ACTIVE: 'LOW' } }
          ),
          [
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'ALARM' } },
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } },
            { type: 'esp32_actuator_led', fields: { PIN: '17', STATE: 'HIGH' } },
          ],
          [
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'OFF' } },
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } },
            { type: 'esp32_actuator_led', fields: { PIN: '17', STATE: 'LOW' } },
          ]
        ),
        delayMs(500),
      ]
    ),
  },
  {
    id: 'smart-dustbin',
    title: '5. Smart Dustbin & Waste Monitor',
    subtitle: '2x Ultrasonic, IR Obstacle, MQ-135 → Servo Lid, OLED, Buzzer, RGB LED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Hand cm:', value: { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } } },
          { label: 'Fill cm:', value: { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '12', ECHO: '13' } } },
          { label: 'Odor:', value: { type: 'esp32_sensor_mq135', fields: { PIN: '32' } } },
          { label: 'Lid IR:', value: { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } } },
        ]),
        ifElse(
          logicOr(
            cmp('LT', { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } }, 25),
            { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } }
          ),
          [
            { type: 'esp32_actuator_servo', fields: { PIN: '19' }, inputs: { ANGLE: num(110) } },
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'BEEP' } },
            {
              type: 'esp32_actuator_rgb_led',
              fields: { R_PIN: '16', G_PIN: '17', B_PIN: '23' },
              inputs: { R_VAL: num(0), G_VAL: num(255), B_VAL: num(0) },
            },
          ],
          [
            { type: 'esp32_actuator_servo', fields: { PIN: '19' }, inputs: { ANGLE: num(0) } },
            {
              type: 'esp32_actuator_rgb_led',
              fields: { R_PIN: '16', G_PIN: '17', B_PIN: '23' },
              inputs: { R_VAL: num(255), G_VAL: num(80), B_VAL: num(0) },
            },
          ]
        ),
        delayMs(400),
      ]
    ),
  },
  {
    id: 'smart-water-tank',
    title: '6. Smart Water Tank Controller',
    subtitle: 'Ultrasonic, Water Level, Rain, DHT22 → Motor Relay, OLED, Buzzer, LED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Level %:', value: { type: 'esp32_sensor_water_level', fields: { PIN: '39' } } },
          { label: 'Dist cm:', value: { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } } },
          { label: 'Rain:', value: { type: 'esp32_sensor_rain', fields: { PIN: '35' } } },
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
        ]),
        ifElse(
          cmp('LT', { type: 'esp32_sensor_water_level', fields: { PIN: '39' } }, 25),
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } },
            { type: 'esp32_actuator_led', fields: { PIN: '2', STATE: 'HIGH' } },
          ],
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } },
            { type: 'esp32_actuator_led', fields: { PIN: '2', STATE: 'LOW' } },
            ifElse(
              cmp('GT', { type: 'esp32_sensor_water_level', fields: { PIN: '39' } }, 92),
              [{ type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'BEEP' } }]
            ),
          ]
        ),
        delayMs(1000),
      ]
    ),
  },
  {
    id: 'street-light-traffic',
    title: '7. Smart Street Light & Traffic Node',
    subtitle: 'LDR, PIR, IR Obstacle, KY-037 → Relay Light, Traffic LED, OLED, Buzzer',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'LDR:', value: { type: 'esp32_sensor_ldr', fields: { PIN: '34' } } },
          { label: 'Motion:', value: { type: 'esp32_sensor_pir', fields: { PIN: '13' } } },
          { label: 'Vehicle:', value: { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } } },
          { label: 'Noise:', value: { type: 'esp32_sensor_ky037', fields: { PIN: '27', ACTIVE: 'HIGH' } } },
        ]),
        ifElse(
          logicAnd(
            cmp('LT', { type: 'esp32_sensor_ldr', fields: { PIN: '34' } }, 1500),
            logicOr(
              { type: 'esp32_sensor_pir', fields: { PIN: '13' } },
              { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } }
            )
          ),
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } },
            { type: 'esp32_actuator_led', fields: { PIN: '16', STATE: 'HIGH' } },
          ],
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } },
            { type: 'esp32_actuator_led', fields: { PIN: '16', STATE: 'LOW' } },
          ]
        ),
        ifElse(
          { type: 'esp32_sensor_ky037', fields: { PIN: '27', ACTIVE: 'HIGH' } },
          [{ type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'BEEP' } }]
        ),
        delayMs(400),
      ]
    ),
  },
  {
    id: 'smart-greenhouse',
    title: '8. Smart Greenhouse Controller',
    subtitle: 'DHT22, Soil, LDR, MQ-135 → Pump Relay, Fan Relay, Servo Vent, OLED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
          { label: 'Soil %:', value: { type: 'esp32_sensor_soil', fields: { PIN: '36' } } },
          { label: 'Light:', value: { type: 'esp32_sensor_ldr', fields: { PIN: '34' } } },
          { label: 'CO2:', value: { type: 'esp32_sensor_mq135', fields: { PIN: '32' } } },
        ]),
        ifElse(
          cmp('LT', { type: 'esp32_sensor_soil', fields: { PIN: '36' } }, 40),
          [{ type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } }],
          [{ type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } }]
        ),
        ifElse(
          cmp('GT', { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } }, 30),
          [
            { type: 'esp32_external_relay', fields: { PIN: '23', STATE: 'HIGH' } },
            { type: 'esp32_actuator_servo', fields: { PIN: '19' }, inputs: { ANGLE: num(90) } },
          ],
          [
            { type: 'esp32_external_relay', fields: { PIN: '23', STATE: 'LOW' } },
            { type: 'esp32_actuator_servo', fields: { PIN: '19' }, inputs: { ANGLE: num(0) } },
          ]
        ),
        delayMs(1500),
      ]
    ),
  },
  {
    id: 'rain-smart-window',
    title: '9. Rain Alert & Smart Window',
    subtitle: 'Rain Drop, LDR, DHT22, IR Obstacle → Servo Window, Buzzer, LED, OLED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Rain:', value: { type: 'esp32_sensor_rain', fields: { PIN: '35' } } },
          { label: 'Light:', value: { type: 'esp32_sensor_ldr', fields: { PIN: '34' } } },
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
          { label: 'Safety:', value: { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } } },
        ]),
        ifElse(
          cmp('LT', { type: 'esp32_sensor_rain', fields: { PIN: '35' } }, 1800),
          [
            { type: 'esp32_actuator_servo', fields: { PIN: '19' }, inputs: { ANGLE: num(0) } },
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'BEEP' } },
            { type: 'esp32_actuator_led', fields: { PIN: '2', STATE: 'HIGH' } },
          ],
          [
            { type: 'esp32_actuator_servo', fields: { PIN: '19' }, inputs: { ANGLE: num(90) } },
            { type: 'esp32_actuator_led', fields: { PIN: '2', STATE: 'LOW' } },
          ]
        ),
        delayMs(800),
      ]
    ),
  },
  {
    id: 'room-automation-hub',
    title: '10. Smart Room Automation Hub',
    subtitle: 'PIR, DHT22, LDR, KY-037 → Relay Light, Relay Fan, OLED, Buzzer',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
          { label: 'LDR:', value: { type: 'esp32_sensor_ldr', fields: { PIN: '34' } } },
          { label: 'Room:', value: { type: 'esp32_sensor_pir', fields: { PIN: '13' } } },
          { label: 'Clap:', value: { type: 'esp32_sensor_ky037', fields: { PIN: '27', ACTIVE: 'HIGH' } } },
        ]),
        ifElse(
          logicAnd(
            { type: 'esp32_sensor_pir', fields: { PIN: '13' } },
            cmp('LT', { type: 'esp32_sensor_ldr', fields: { PIN: '34' } }, 1600)
          ),
          [{ type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } }],
          [{ type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } }]
        ),
        ifElse(
          cmp('GT', { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } }, 28),
          [{ type: 'esp32_external_relay', fields: { PIN: '23', STATE: 'HIGH' } }],
          [{ type: 'esp32_external_relay', fields: { PIN: '23', STATE: 'LOW' } }]
        ),
        ifElse(
          { type: 'esp32_sensor_ky037', fields: { PIN: '27', ACTIVE: 'HIGH' } },
          [{ type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'BEEP' } }]
        ),
        delayMs(500),
      ]
    ),
  },
  {
    id: 'parking-slot-counter',
    title: '11. Smart Parking Lot Slot Counter',
    subtitle: '2x IR Obstacle, 2x Ultrasonic → Servo Gate, OLED, Traffic LED, Buzzer',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Entry IR:', value: { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } } },
          { label: 'Exit IR:', value: { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '15', ACTIVE: 'LOW' } } },
          { label: 'Slot 1:', value: { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } } },
          { label: 'Slot 2:', value: { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '12', ECHO: '13' } } },
        ]),
        ifElse(
          logicAnd(
            { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '14', ACTIVE: 'LOW' } },
            logicOr(
              cmp('GT', { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } }, 15),
              cmp('GT', { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '12', ECHO: '13' } }, 15)
            )
          ),
          [
            { type: 'esp32_actuator_servo', fields: { PIN: '19' }, inputs: { ANGLE: num(90) } },
            { type: 'esp32_actuator_led', fields: { PIN: '16', STATE: 'HIGH' } },
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'BEEP' } },
          ],
          [
            { type: 'esp32_actuator_servo', fields: { PIN: '19' }, inputs: { ANGLE: num(0) } },
            { type: 'esp32_actuator_led', fields: { PIN: '16', STATE: 'LOW' } },
          ]
        ),
        delayMs(400),
      ]
    ),
  },
  {
    id: 'classroom-energy-saver',
    title: '12. Smart Classroom Energy Saver',
    subtitle: 'PIR, LDR, DHT22, KY-037 → Relay Lights, Relay Fans, OLED, Buzzer',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Occupied:', value: { type: 'esp32_sensor_pir', fields: { PIN: '13' } } },
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
          { label: 'Light:', value: { type: 'esp32_sensor_ldr', fields: { PIN: '34' } } },
          { label: 'Sound:', value: { type: 'esp32_sensor_ky037', fields: { PIN: '27', ACTIVE: 'HIGH' } } },
        ]),
        ifElse(
          { type: 'esp32_sensor_pir', fields: { PIN: '13' } },
          [
            ifElse(
              cmp('LT', { type: 'esp32_sensor_ldr', fields: { PIN: '34' } }, 1700),
              [{ type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } }],
              [{ type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } }]
            ),
            ifElse(
              cmp('GT', { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } }, 27),
              [{ type: 'esp32_external_relay', fields: { PIN: '23', STATE: 'HIGH' } }],
              [{ type: 'esp32_external_relay', fields: { PIN: '23', STATE: 'LOW' } }]
            ),
          ],
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } },
            { type: 'esp32_external_relay', fields: { PIN: '23', STATE: 'LOW' } },
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'OFF' } },
          ]
        ),
        delayMs(1000),
      ]
    ),
  },
  {
    id: 'industrial-machine-health',
    title: '13. Industrial Machine Health Monitor',
    subtitle: 'DHT22, KY-037, MQ-2, Ultrasonic → Cutoff Relay, Alarm, Red LED, OLED',
    badge: '4-IN / 4-OUT',
    boardId: 'esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_oled_init' }],
      [
        ...oledScreen([
          { label: 'Temp C:', value: { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } } },
          { label: 'Smoke:', value: { type: 'esp32_sensor_mq2', fields: { PIN: '33' } } },
          { label: 'Vib/Snd:', value: { type: 'esp32_sensor_ky037', fields: { PIN: '27', ACTIVE: 'HIGH' } } },
          { label: 'Prox cm:', value: { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } } },
        ]),
        ifElse(
          logicOr(
            cmp('GT', { type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } }, 45),
            logicOr(
              cmp('GT', { type: 'esp32_sensor_mq2', fields: { PIN: '33' } }, 1900),
              { type: 'esp32_sensor_ky037', fields: { PIN: '27', ACTIVE: 'HIGH' } }
            )
          ),
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'LOW' } },
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'ALARM' } },
            { type: 'esp32_actuator_led', fields: { PIN: '17', STATE: 'HIGH' } },
          ],
          [
            { type: 'esp32_onboard_relay', fields: { PIN: '26', STATE: 'HIGH' } },
            { type: 'esp32_onboard_buzzer', fields: { PIN: '25', MODE: 'OFF' } },
            { type: 'esp32_actuator_led', fields: { PIN: '17', STATE: 'LOW' } },
          ]
        ),
        delayMs(500),
      ]
    ),
  },
  // --- Arduino Nano C++ Examples ---
  {
    id: 'uno-blink-led',
    title: 'Arduino 1. Blink Built-in LED',
    subtitle: 'Blink onboard LED (D13) every 500 ms + Serial Monitor message',
    badge: 'Arduino · C++',
    boardId: 'uno',
    language: 'cpp',
    workspaceState: program(
      [serialBegin()],
      [
        { type: 'nano_led', fields: { PIN: '13', STATE: 'HIGH' } },
        delayMs(500),
        { type: 'nano_led', fields: { PIN: '13', STATE: 'LOW' } },
        delayMs(500),
      ]
    ),
  },
  {
    id: 'nano-ultrasonic-buzzer',
    title: 'Nano 1. Ultrasonic Distance & Buzzer Alert',
    subtitle: 'HC-SR04 (D9/D10) → Buzzer (D8), Status LED (D13), Serial Monitor',
    badge: 'Nano · C++',
    boardId: 'nano',
    language: 'cpp',
    workspaceState: program(
      [serialBegin()],
      [
        {
          type: 'esp32_serial_print',
          fields: { NEWLINE: 'PRINTLN' },
          inputs: {
            VALUE: blockVal({ type: 'nano_ultrasonic', fields: { TRIG: '9', ECHO: '10' } }),
          },
        },
        ifElse(
          cmp('LT', { type: 'nano_ultrasonic', fields: { TRIG: '9', ECHO: '10' } }, 25),
          [
            { type: 'nano_buzzer', fields: { PIN: '8', MODE: 'ALARM' } },
            { type: 'nano_led', fields: { PIN: '13', STATE: 'HIGH' } },
          ],
          [
            { type: 'nano_buzzer', fields: { PIN: '8', MODE: 'OFF' } },
            { type: 'nano_led', fields: { PIN: '13', STATE: 'LOW' } },
          ]
        ),
        delayMs(300),
      ]
    ),
  },
  {
    id: 'nano-auto-watering',
    title: 'Nano 2. Auto Plant Watering',
    subtitle: 'Soil Moisture (A0) → Pump Relay (D7), LED (D13), Serial',
    badge: 'Nano · C++',
    boardId: 'nano',
    language: 'cpp',
    workspaceState: program(
      [serialBegin()],
      [
        {
          type: 'esp32_serial_print',
          fields: { NEWLINE: 'PRINTLN' },
          inputs: {
            VALUE: blockVal({ type: 'nano_soil', fields: { PIN: 'A0' } }),
          },
        },
        ifElse(
          cmp('LT', { type: 'nano_soil', fields: { PIN: 'A0' } }, 35),
          [
            { type: 'nano_relay', fields: { PIN: '7', STATE: 'HIGH' } },
            { type: 'nano_led', fields: { PIN: '13', STATE: 'HIGH' } },
          ],
          [
            { type: 'nano_relay', fields: { PIN: '7', STATE: 'LOW' } },
            { type: 'nano_led', fields: { PIN: '13', STATE: 'LOW' } },
          ]
        ),
        delayMs(1000),
      ]
    ),
  },
  {
    id: 'nano-servo-gate',
    title: 'Nano 3. Servo Gate Controller',
    subtitle: 'IR Obstacle (D4) → SG90 Servo (D9), Buzzer (D8), LED (D13)',
    badge: 'Nano · C++',
    boardId: 'nano',
    language: 'cpp',
    workspaceState: program(
      [serialBegin()],
      [
        ifElse(
          { type: 'esp32_sensor_ir_obstacle', fields: { PIN: '4', ACTIVE: 'LOW' } },
          [
            { type: 'nano_servo', fields: { PIN: '9' }, inputs: { ANGLE: num(90) } },
            { type: 'nano_buzzer', fields: { PIN: '8', MODE: 'BEEP' } },
            { type: 'nano_led', fields: { PIN: '13', STATE: 'HIGH' } },
          ],
          [
            { type: 'nano_servo', fields: { PIN: '9' }, inputs: { ANGLE: num(0) } },
            { type: 'nano_led', fields: { PIN: '13', STATE: 'LOW' } },
          ]
        ),
        delayMs(300),
      ]
    ),
  },
  // --- BBC micro:bit Python & C++ Examples ---
  {
    id: 'microbit-tilt-compass',
    title: 'micro:bit 1. Tilt Compass & Matrix Meter',
    subtitle: 'Shake Gesture + Compass Heading → 5x5 LED Matrix & Icon',
    badge: 'micro:bit · Py',
    boardId: 'microbit',
    language: 'python',
    workspaceState: program(
      [{ type: 'microbit_show_icon', fields: { ICON: 'ARROW_N' } }],
      [
        ifElse(
          { type: 'microbit_tilt_gesture', fields: { GESTURE: 'shake' } },
          [
            {
              type: 'microbit_show_number',
              inputs: { NUM: blockVal({ type: 'microbit_compass_heading' }) },
            },
          ],
          [{ type: 'microbit_show_icon', fields: { ICON: 'HAPPY' } }]
        ),
        delayMs(300),
      ]
    ),
  },
  {
    id: 'microbit-nightlight',
    title: 'micro:bit 2. Button A/B Smart Nightlight',
    subtitle: 'Button A/B + Light Level → 5x5 Matrix Heart & Edge Pin P0 LED',
    badge: 'micro:bit · Py',
    boardId: 'microbit',
    language: 'python',
    workspaceState: program(
      [{ type: 'microbit_show_text', inputs: { TEXT: txt('Ready') } }],
      [
        ifElse(
          logicOr(
            { type: 'microbit_button_pressed', fields: { BUTTON: 'A' } },
            cmp('LT', { type: 'microbit_light_level' }, 60)
          ),
          [
            { type: 'microbit_show_icon', fields: { ICON: 'HEART' } },
            { type: 'microbit_pin_write_digital', fields: { PIN: '0', STATE: '1' } },
          ],
          [
            { type: 'microbit_clear_display' },
            { type: 'microbit_pin_write_digital', fields: { PIN: '0', STATE: '0' } },
          ]
        ),
        delayMs(250),
      ]
    ),
  },
  {
    id: 'microbit-edge-telemetry',
    title: 'micro:bit 3. Soil / Edge Pin Telemetry',
    subtitle: 'Edge Pin P1 Analog + Onboard Temp → Matrix & Serial Telemetry',
    badge: 'micro:bit · C++',
    boardId: 'microbit',
    language: 'cpp',
    workspaceState: program(
      [{ type: 'microbit_show_icon', fields: { ICON: 'YES' } }],
      [
        {
          type: 'esp32_serial_print',
          fields: { NEWLINE: 'PRINTLN' },
          inputs: {
            VALUE: blockVal({ type: 'microbit_pin_read_analog', fields: { PIN: '1' } }),
          },
        },
        ifElse(
          cmp('LT', { type: 'microbit_pin_read_analog', fields: { PIN: '1' } }, 350),
          [
            { type: 'microbit_show_icon', fields: { ICON: 'SAD' } },
            { type: 'microbit_pin_write_digital', fields: { PIN: '0', STATE: '1' } },
          ],
          [
            { type: 'microbit_show_icon', fields: { ICON: 'HAPPY' } },
            { type: 'microbit_pin_write_digital', fields: { PIN: '0', STATE: '0' } },
          ]
        ),
        delayMs(500),
      ]
    ),
  },
  // --- Seeed XIAO ESP32S3 Examples ---
  {
    id: 'xiao-esp32-blink-serial',
    title: 'XIAO 1. Onboard LED Blink + Serial (GPIO21)',
    subtitle: 'XIAO ESP32S3 onboard LED (GPIO21 / LED_BUILTIN) → Serial Monitor @115200',
    badge: 'XIAO · C++',
    boardId: 'xiao-esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin(), { type: 'esp32_actuator_led', fields: { PIN: '21', STATE: 'LOW' } }],
      [
        { type: 'esp32_actuator_led', fields: { PIN: '21', STATE: 'HIGH' } },
        {
          type: 'esp32_serial_print',
          fields: { NEWLINE: 'PRINTLN' },
          inputs: {
            VALUE: txt('XIAO ESP32S3 alive'),
          },
        },
        delayMs(500),
        { type: 'esp32_actuator_led', fields: { PIN: '21', STATE: 'LOW' } },
        delayMs(500),
      ]
    ),
  },
  {
    id: 'xiao-esp32-motion-light',
    title: 'XIAO 2. PIR Motion + LDR Night Light',
    subtitle: 'PIR (D1/GPIO2) + LDR (A0/GPIO1) → Onboard LED (GPIO21), Serial telemetry',
    badge: 'XIAO · C++',
    boardId: 'xiao-esp32',
    language: 'cpp',
    workspaceState: program(
      [serialBegin()],
      [
        {
          type: 'esp32_serial_print',
          fields: { NEWLINE: 'PRINTLN' },
          inputs: {
            VALUE: blockVal({ type: 'esp32_sensor_ldr', fields: { PIN: '1' } }),
          },
        },
        ifElse(
          logicAnd(
            { type: 'esp32_sensor_pir', fields: { PIN: '2' } },
            cmp('LT', { type: 'esp32_sensor_ldr', fields: { PIN: '1' } }, 1600)
          ),
          [
            { type: 'esp32_actuator_led', fields: { PIN: '21', STATE: 'HIGH' } },
          ],
          [
            { type: 'esp32_actuator_led', fields: { PIN: '21', STATE: 'LOW' } },
          ]
        ),
        delayMs(300),
      ]
    ),
  },
];
