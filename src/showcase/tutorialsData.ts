export interface TutorialProject {
  id: string;
  title: string;
  level: 'Mini Project' | 'Project';
  category: string;
  summary: string;
  blockState: (boardName: string, ledPin: string) => Record<string, unknown>;
  cppCode: (boardName: string, ledPin: string) => string;
}

function pinNum(ledPin: string): string {
  const m = ledPin.match(/\d+/);
  return m ? m[0] : '2';
}

export const TUTORIAL_PROJECTS: TutorialProject[] = [
  {
    id: 'blink-led',
    title: 'Blink Onboard LED',
    level: 'Mini Project',
    category: 'Basics',
    summary: 'Turn the built-in LED ON and OFF every 500 ms.',
    blockState: (boardName, ledPin) => {
      const p = pinNum(ledPin);
      return {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'board_startup',
              id: 't_start',
              x: 36,
              y: 28,
              fields: { BOARD: boardName },
              next: {
                block: {
                  type: 'esp32_program',
                  id: 't_prog',
                  inputs: {
                    SETUP: {
                      block: { type: 'esp32_pin_mode', id: 't_pm', fields: { PIN: p, MODE: 'OUTPUT' } },
                    },
                    LOOP: {
                      block: {
                        type: 'esp32_digital_write',
                        id: 't_hi',
                        fields: { PIN: p, STATE: 'HIGH' },
                        next: {
                          block: {
                            type: 'esp32_delay_ms',
                            id: 't_d1',
                            inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } } },
                            next: {
                              block: {
                                type: 'esp32_digital_write',
                                id: 't_lo',
                                fields: { PIN: p, STATE: 'LOW' },
                                next: {
                                  block: {
                                    type: 'esp32_delay_ms',
                                    id: 't_d2',
                                    inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } } },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          ],
        },
      };
    },
    cppCode: (boardName, ledPin) => {
      const p = pinNum(ledPin);
      return `// ${boardName} — Blink Onboard LED
const int LED_PIN = ${p};

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}
`;
    },
  },
  {
    id: 'pir-buzzer-alarm',
    title: 'Motion Sensor Intruder Alarm',
    level: 'Mini Project',
    category: 'Sensors',
    summary: 'Trigger the onboard buzzer and Serial alert when PIR motion is detected.',
    blockState: (boardName) => ({
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'board_startup',
            id: 't_start',
            x: 36,
            y: 28,
            fields: { BOARD: boardName },
            next: {
              block: {
                type: 'esp32_program',
                id: 't_prog',
                inputs: {
                  LOOP: {
                    block: {
                      type: 'esp32_sensor_if_trigger',
                      id: 't_if_pir',
                      fields: { SENSOR: 'HIGH', PIN: '13' },
                      inputs: {
                        DO: {
                          block: {
                            type: 'esp32_onboard_buzzer',
                            id: 't_buz',
                            fields: { PIN: '25', MODE: 'BEEP' },
                          },
                        },
                      },
                      next: {
                        block: {
                          type: 'esp32_delay_ms',
                          id: 't_d',
                          inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 200 } } } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    }),
    cppCode: () => `// Motion Sensor Intruder Alarm (PIR GPIO 13 + Buzzer GPIO 25)
void setup() {
  Serial.begin(115200);
  pinMode(13, INPUT);
  pinMode(25, OUTPUT);
}

void loop() {
  if (digitalRead(13) == HIGH) {
    Serial.println("Motion detected!");
    tone(25, 1000, 200);
  }
  delay(200);
}
`,
  },
  {
    id: 'oled-dht-weather',
    title: 'Weather Station on 1.3" OLED',
    level: 'Project',
    category: 'Display & Sensors',
    summary: 'Read temperature & humidity from DHT22 and display live on a 1.3" I2C OLED.',
    blockState: (boardName) => ({
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'board_startup',
            id: 't_start',
            x: 36,
            y: 28,
            fields: { BOARD: boardName },
            next: {
              block: {
                type: 'esp32_program',
                id: 't_prog',
                inputs: {
                  SETUP: { block: { type: 'esp32_oled_13_init', id: 't_oled_init' } },
                  LOOP: {
                    block: {
                      type: 'esp32_oled_clear',
                      id: 't_clr',
                      next: {
                        block: {
                          type: 'esp32_oled_print_line',
                          id: 't_l1',
                          fields: { LINE: '1' },
                          inputs: {
                            LABEL: { shadow: { type: 'text', fields: { TEXT: 'Temp C:' } } },
                            VALUE: {
                              block: {
                                type: 'esp32_sensor_dht22',
                                id: 't_dht',
                                fields: { PIN: '4', METRIC: 'TEMP' },
                              },
                            },
                          },
                          next: {
                            block: {
                              type: 'esp32_oled_display',
                              id: 't_show',
                              next: {
                                block: {
                                  type: 'esp32_delay_ms',
                                  id: 't_d',
                                  inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 2000 } } } },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    }),
    cppCode: () => `// Weather Station on 1.3" I2C OLED + DHT22
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);
DHT dht(4, DHT22);

void setup() {
  Serial.begin(115200);
  dht.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  display.clearDisplay();
  display.setTextSize(1);
  display.setCursor(0, 8);
  display.printf("Temp: %.1f C\\n", t);
  display.setCursor(0, 24);
  display.printf("Humidity: %.1f %%", h);
  display.display();
  delay(2000);
}
`,
  },
  {
    id: 'dc-motor-rover',
    title: 'DC Motor Rover Drive',
    level: 'Project',
    category: 'Motors',
    summary: 'Drive a DC motor forward, stop, and reverse with PWM speed control.',
    blockState: (boardName) => ({
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'board_startup',
            id: 't_start',
            x: 36,
            y: 28,
            fields: { BOARD: boardName },
            next: {
              block: {
                type: 'esp32_program',
                id: 't_prog',
                inputs: {
                  LOOP: {
                    block: {
                      type: 'esp32_motor_dc',
                      id: 't_fwd',
                      fields: { IN1: '12', IN2: '14', DIR: 'FWD' },
                      inputs: { SPEED: { shadow: { type: 'math_number', fields: { NUM: 200 } } } },
                      next: {
                        block: {
                          type: 'esp32_delay_ms',
                          id: 't_d1',
                          inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 1500 } } } },
                          next: {
                            block: {
                              type: 'esp32_motor_dc',
                              id: 't_stp',
                              fields: { IN1: '12', IN2: '14', DIR: 'STOP' },
                              inputs: { SPEED: { shadow: { type: 'math_number', fields: { NUM: 0 } } } },
                              next: {
                                block: {
                                  type: 'esp32_delay_ms',
                                  id: 't_d2',
                                  inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } } },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    }),
    cppCode: () => `// DC Motor Rover Drive (L298N IN1=12, IN2=14)
void setup() {
  pinMode(12, OUTPUT);
  pinMode(14, OUTPUT);
}

void loop() {
  analogWrite(12, 200);
  digitalWrite(14, LOW);
  delay(1500);
  digitalWrite(12, LOW);
  digitalWrite(14, LOW);
  delay(500);
}
`,
  },
  {
    id: 'wifi-led-ap',
    title: 'Wi-Fi LED Control (Access Point)',
    level: 'Project',
    category: 'Wi-Fi & IoT',
    summary: 'Host ProtoFlash-Demo hotspot with /on and /off routes to toggle the LED.',
    blockState: (boardName, ledPin) => {
      const p = pinNum(ledPin);
      return {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'board_startup',
              id: 't_start',
              x: 36,
              y: 28,
              fields: { BOARD: boardName },
              next: {
                block: {
                  type: 'esp32_program',
                  id: 't_prog',
                  inputs: {
                    SETUP: {
                      block: {
                        type: 'esp32_pin_mode',
                        id: 't_pm',
                        fields: { PIN: p, MODE: 'OUTPUT' },
                        next: {
                          block: {
                            type: 'esp32_wifi_ap_start',
                            id: 't_ap',
                            inputs: { SSID: { shadow: { type: 'text', fields: { TEXT: 'ProtoFlash-Demo' } } } },
                            next: {
                              block: {
                                type: 'esp32_webserver_on',
                                id: 't_on',
                                inputs: {
                                  ROUTE: { shadow: { type: 'text', fields: { TEXT: '/on' } } },
                                  DO: { block: { type: 'esp32_digital_write', id: 't_hi', fields: { PIN: p, STATE: 'HIGH' } } },
                                },
                                next: {
                                  block: {
                                    type: 'esp32_webserver_on',
                                    id: 't_off',
                                    inputs: {
                                      ROUTE: { shadow: { type: 'text', fields: { TEXT: '/off' } } },
                                      DO: { block: { type: 'esp32_digital_write', id: 't_lo', fields: { PIN: p, STATE: 'LOW' } } },
                                    },
                                    next: { block: { type: 'esp32_webserver_begin', id: 't_beg' } },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                    LOOP: { block: { type: 'esp32_webserver_handle', id: 't_hdl' } },
                  },
                },
              },
            },
          ],
        },
      };
    },
    cppCode: (boardName, ledPin) => {
      const p = pinNum(ledPin);
      return `// ${boardName} — Wi-Fi LED Blink AP (ProtoFlash-Demo)
#include <WiFi.h>
#include <WebServer.h>

const int LED_PIN = ${p};
WebServer server(80);

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  WiFi.mode(WIFI_AP);
  WiFi.softAP("ProtoFlash-Demo");
  Serial.print("AP IP: ");
  Serial.println(WiFi.softAPIP());

  server.on("/on", []() { digitalWrite(LED_PIN, HIGH); server.send(200, "text/plain", "LED ON"); });
  server.on("/off", []() { digitalWrite(LED_PIN, LOW); server.send(200, "text/plain", "LED OFF"); });
  server.begin();
}

void loop() {
  server.handleClient();
}
`;
    },
  },
];
