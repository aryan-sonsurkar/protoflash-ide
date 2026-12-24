# ProtoFlash IDE

Cross-platform desktop IDE prototype for **ProtoFlash**, targeting the **IOT-FUNDA ESP32** modular student board. Built with **Tauri v2**, **React + TypeScript + Vite**, **Google Blockly**, and a bundled/configurable **`arduino-cli`** backend.

## Features

- **Visual Blockly Workspace (`src/blockly/`)**
  - Custom IOT-FUNDA ESP32 toolbox categories: **Logic**, **Loops**, **Pins/GPIO**, **Sensors**, **Actuators/Outputs**, **Wi-Fi/Serial**, **Timing** (`delay`, `delayMicroseconds`, `millis`), **Math & Text**, and **Variables**.
  - **Mode B Live C++ Generator (`src/generators/cppGenerator.ts`)**: Syntax-highlighted `.ino` C++ preview that updates on every block change, plus an **Edit C++** override toggle for manual tweaks.
  - Save & load `.protoflash.json` projects (Blockly workspace JSON + board/port/baud metadata).
- **Hardware & Serial Backend (`src-tauri/src/`)**
  - Automatic USB serial port detection (`serialport` crate), prioritizing common ESP32 USB-UART bridges (CP210x, CH340, FTDI, Espressif Native USB).
  - Real-time streaming `arduino-cli` compile & upload runner (`src-tauri/src/cli/mod.rs`) with status states: `Idle`, `Compiling`, `Uploading`, `Success`, `Error`.
  - Built-in **Serial Monitor** (`src-tauri/src/serial/mod.rs`) with baud rate selector (`115200` default), auto-scroll, clear, and line-send.
  - **Dry-Run / Mock CLI** toggle so you can test code generation, compile/upload logs, and serial monitor output without ESP32 hardware attached.
- **Starter Templates (`src/templates/starterTemplates.ts`)**
  - **Blink LED**
  - **Read Sensor + Serial Monitor**
  - **Button -> Output**

---

## Prerequisites

- **Node.js** >= 20 and **npm**
- **Rust & Cargo** (stable toolchain, e.g., via [rustup](https://rustup.rs/))
- **Tauri v2 OS prerequisites**:
  - **Windows**: Microsoft Edge WebView2 + Visual Studio C++ Build Tools
  - **macOS**: Xcode Command Line Tools (`xcode-select --install`)
  - **Linux**: `libwebkit2gtk-4.1-dev`, `libudev-dev`, `libssl-dev`, `pkg-config` (Debian/Ubuntu)
- **`arduino-cli`** (for real hardware compilation/flashing; optional if using Mock CLI mode)

---

## Wiring `arduino-cli` (Bundled or System PATH)

ProtoFlash IDE resolves the `arduino-cli` binary in the following order (`src-tauri/src/cli/mod.rs`):

1. **Custom path** configured in the IDE **Settings** modal (stored in `localStorage`).
2. **Bundled binary** inside `src-tauri/binaries/arduino-cli.exe` (Windows) or `src-tauri/binaries/arduino-cli` (macOS/Linux), or in the Tauri `resource_dir`.
3. **System `PATH`** (`arduino-cli` installed globally).

### Installing `arduino-cli` & the ESP32 Core

1. Download `arduino-cli` from [arduino.github.io/arduino-cli](https://arduino.github.io/arduino-cli/latest/installation/) or install via package manager (`winget install ArduinoSA.CLI`, `brew install arduino-cli`).
   - *(Optional)* To bundle it with the app, copy the binary into `src-tauri/binaries/arduino-cli.exe` (Windows) or `src-tauri/binaries/arduino-cli` (macOS/Linux).
2. Install the Espressif ESP32 board core (run once in your terminal):

```bash
arduino-cli config init
arduino-cli config add board_manager.additional_urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core update-index
arduino-cli core install esp32:esp32
```

3. If using DHT or Servo blocks, install the corresponding Arduino libraries:

```bash
arduino-cli lib install "DHT sensor library"
arduino-cli lib install "ESP32Servo"
```

---

## Running Locally

```bash
# Install frontend dependencies
npm install

# Run in Tauri desktop window (recommended)
npm run tauri dev

# Or run frontend-only in browser (automatically uses Mock CLI mode)
npm run dev
```

To build a production desktop installer:

```bash
npm run tauri build
```

---

## Troubleshooting USB Permissions

### Windows
- **CP2102 / CH340 drivers:** If your IOT-FUNDA ESP32 doesn't appear under `COM*` ports, install the Silicon Labs CP210x VCP driver or WCH CH340 driver.
- **Port busy:** Close other serial monitors (Arduino IDE, PuTTY). ProtoFlash automatically disconnects its own Serial Monitor before flashing.

### macOS
- Check `/dev/cu.usbserial-*` or `/dev/cu.SLAB_USBtoUART`.
- On Apple Silicon / recent macOS, allow the USB driver extension in **System Settings → Privacy & Security** if prompted.

### Linux
- Serial devices (`/dev/ttyUSB0`, `/dev/ttyACM0`) require `dialout` (Debian/Ubuntu) or `uucp` (Arch) group membership:
  ```bash
  sudo usermod -aG dialout $USER
  ```
  Log out and log back in for the group change to take effect.
- If ModemManager probes the ESP32 port during upload, disable it or add a udev rule for your USB-UART VID/PID.

### Flashing Fails with "Failed to connect to ESP32"
- Hold the **BOOT** (IO0) button on the IOT-FUNDA ESP32 board when `Connecting....` appears in the Console drawer, then release once writing starts.
