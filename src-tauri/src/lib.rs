mod cli;
mod serial;

use cli::{check_cli_status, compile_sketch, get_board_profiles, upload_sketch};
use serial::{
    close_serial_monitor, list_serial_ports, open_serial_monitor, send_serial_line, SerialState,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(SerialState::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_board_profiles,
            check_cli_status,
            compile_sketch,
            upload_sketch,
            list_serial_ports,
            open_serial_monitor,
            close_serial_monitor,
            send_serial_line
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
