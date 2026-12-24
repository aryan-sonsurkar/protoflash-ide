use serde::Serialize;
use serialport::SerialPortType;
use std::io::{Read, Write};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter, State};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SerialPortInfoDto {
    pub port_name: String,
    pub port_type: String,
    pub manufacturer: Option<String>,
    pub product: Option<String>,
    pub vid: Option<u16>,
    pub pid: Option<u16>,
    pub is_esp32_likely: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SerialDataEvent {
    pub port: String,
    pub data: String,
}

pub struct ActiveSerial {
    pub stop_flag: Arc<AtomicBool>,
    pub writer: Arc<Mutex<Box<dyn serialport::SerialPort>>>,
    pub reader_handle: Option<thread::JoinHandle<()>>,
}

pub struct SerialState {
    pub active: Mutex<Option<ActiveSerial>>,
}

pub fn release_serial_port(state: &SerialState) -> Result<(), String> {
    let prev = {
        let mut guard = state.active.lock().map_err(|e| e.to_string())?;
        guard.take()
    };
    if let Some(mut active) = prev {
        active.stop_flag.store(true, Ordering::Relaxed);
        drop(active.writer);
        if let Some(handle) = active.reader_handle.take() {
            let _ = handle.join();
        }
    }
    Ok(())
}

impl Default for SerialState {
    fn default() -> Self {
        Self {
            active: Mutex::new(None),
        }
    }
}

fn is_esp32_usb_vid(vid: u16) -> bool {
    // Silicon Labs CP210x (0x10C4), QinHeng CH340/CH9102 (0x1A86),
    // Espressif Native USB (0x303A), FTDI (0x0403)
    matches!(vid, 0x10C4 | 0x1A86 | 0x303A | 0x0403)
}

#[tauri::command]
pub fn list_serial_ports() -> Result<Vec<SerialPortInfoDto>, String> {
    let ports = serialport::available_ports()
        .map_err(|e| format!("Failed to enumerate serial ports: {}", e))?;

    let mut result: Vec<SerialPortInfoDto> = ports
        .into_iter()
        .map(|p| match p.port_type {
            SerialPortType::UsbPort(usb) => SerialPortInfoDto {
                port_name: p.port_name,
                port_type: "USB".to_string(),
                manufacturer: usb.manufacturer,
                product: usb.product,
                vid: Some(usb.vid),
                pid: Some(usb.pid),
                is_esp32_likely: is_esp32_usb_vid(usb.vid),
            },
            SerialPortType::BluetoothPort => SerialPortInfoDto {
                port_name: p.port_name,
                port_type: "Bluetooth".to_string(),
                manufacturer: None,
                product: None,
                vid: None,
                pid: None,
                is_esp32_likely: false,
            },
            SerialPortType::PciPort => SerialPortInfoDto {
                port_name: p.port_name,
                port_type: "PCI".to_string(),
                manufacturer: None,
                product: None,
                vid: None,
                pid: None,
                is_esp32_likely: false,
            },
            SerialPortType::Unknown => SerialPortInfoDto {
                port_name: p.port_name,
                port_type: "Unknown".to_string(),
                manufacturer: None,
                product: None,
                vid: None,
                pid: None,
                is_esp32_likely: false,
            },
        })
        .collect();

    // Sort likely ESP32 USB ports first, then alphabetically
    result.sort_by(|a, b| {
        b.is_esp32_likely
            .cmp(&a.is_esp32_likely)
            .then_with(|| a.port_name.cmp(&b.port_name))
    });

    Ok(result)
}

#[tauri::command]
pub fn open_serial_monitor(
    app: AppHandle,
    state: State<'_, SerialState>,
    port: String,
    baud_rate: u32,
) -> Result<(), String> {
    if port.trim().is_empty() {
        return Err("No serial port selected.".to_string());
    }

    // Close existing monitor if open
    release_serial_port(&state)?;

    let serial = serialport::new(&port, baud_rate)
        .timeout(Duration::from_millis(100))
        .open()
        .map_err(|e| format!("Failed to open {} at {} baud: {}", port, baud_rate, e))?;

    let mut reader = serial
        .try_clone()
        .map_err(|e| format!("Failed to clone serial handle: {}", e))?;

    let writer = Arc::new(Mutex::new(serial));
    let stop_flag = Arc::new(AtomicBool::new(false));

    let port_label = port.clone();
    let reader_stop = Arc::clone(&stop_flag);
    let reader_handle = thread::spawn(move || {
        let mut buf = [0u8; 1024];
        while !reader_stop.load(Ordering::Relaxed) {
            match reader.read(&mut buf) {
                Ok(n) if n > 0 => {
                    let text = String::from_utf8_lossy(&buf[..n]).to_string();
                    let _ = app.emit(
                        "serial-data",
                        SerialDataEvent {
                            port: port_label.clone(),
                            data: text,
                        },
                    );
                }
                Ok(_) => {}
                Err(ref e) if e.kind() == std::io::ErrorKind::TimedOut => {}
                Err(e) => {
                    let _ = app.emit(
                        "serial-data",
                        SerialDataEvent {
                            port: port_label.clone(),
                            data: format!("\n[Serial error: {}]\n", e),
                        },
                    );
                    break;
                }
            }
        }
    });

    {
        let mut guard = state.active.lock().map_err(|e| e.to_string())?;
        *guard = Some(ActiveSerial {
            stop_flag,
            writer,
            reader_handle: Some(reader_handle),
        });
    }

    Ok(())
}

#[tauri::command]
pub fn close_serial_monitor(state: State<'_, SerialState>) -> Result<(), String> {
    release_serial_port(&state)
}

#[tauri::command]
pub fn send_serial_line(state: State<'_, SerialState>, line: String) -> Result<(), String> {
    let guard = state.active.lock().map_err(|e| e.to_string())?;
    let active = guard
        .as_ref()
        .ok_or_else(|| "Serial monitor is not connected.".to_string())?;

    let mut writer = active.writer.lock().map_err(|e| e.to_string())?;
    let payload = format!("{}\n", line);
    writer
        .write_all(payload.as_bytes())
        .map_err(|e| format!("Failed to write to serial port: {}", e))?;
    writer
        .flush()
        .map_err(|e| format!("Failed to flush serial port: {}", e))?;

    Ok(())
}
