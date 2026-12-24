use serde::Serialize;
use std::fs;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::thread;
use tauri::{AppHandle, Emitter, Manager};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BoardProfile {
    pub id: String,
    pub name: String,
    pub fqbn: String,
    pub description: String,
    pub default_baud: u32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CliStatus {
    pub available: bool,
    pub resolved_path: Option<String>,
    pub version: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CliLogEvent {
    pub stream: String, // "stdout" | "stderr" | "system"
    pub line: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CliRunResult {
    pub success: bool,
    pub exit_code: Option<i32>,
    pub build_dir: String,
    pub message: String,
}

fn cli_binary_name() -> &'static str {
    if cfg!(target_os = "windows") {
        "arduino-cli.exe"
    } else {
        "arduino-cli"
    }
}

fn emit_log(app: &AppHandle, stream: &str, line: impl Into<String>) {
    let _ = app.emit(
        "cli-log",
        CliLogEvent {
            stream: stream.to_string(),
            line: line.into(),
        },
    );
}

fn emit_status(app: &AppHandle, status: &str) {
    let _ = app.emit("cli-status", status.to_string());
}

/// Resolves the `arduino-cli` binary from:
/// 1. User-configured custom path
/// 2. Bundled Tauri resource / executable directory (`binaries/arduino-cli(.exe)`)
/// 3. System `PATH`
pub fn resolve_arduino_cli(app: &AppHandle, custom_path: Option<String>) -> Result<PathBuf, String> {
    if let Some(raw) = custom_path {
        let trimmed = raw.trim();
        if !trimmed.is_empty() {
            let candidate = PathBuf::from(trimmed);
            if candidate.is_file() {
                return Ok(candidate);
            }
            return Err(format!(
                "Configured arduino-cli path does not exist: {}",
                candidate.display()
            ));
        }
    }

    let bin_name = cli_binary_name();

    // Check bundled resource directory
    if let Ok(resource_dir) = app.path().resource_dir() {
        let bundled = resource_dir.join("binaries").join(bin_name);
        if bundled.is_file() {
            return Ok(bundled);
        }
        let direct = resource_dir.join(bin_name);
        if direct.is_file() {
            return Ok(direct);
        }
    }

    // Check alongside executable (useful in dev/portable builds)
    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            let local_bin = exe_dir.join("binaries").join(bin_name);
            if local_bin.is_file() {
                return Ok(local_bin);
            }
            let direct = exe_dir.join(bin_name);
            if direct.is_file() {
                return Ok(direct);
            }
        }
    }

    // Check dev workspace binaries/ (when cwd is src-tauri) and src-tauri/binaries/ (when cwd is repo root)
    let dev_bundled = PathBuf::from("binaries").join(bin_name);
    if dev_bundled.is_file() {
        return Ok(dev_bundled);
    }
    let repo_dev_bundled = PathBuf::from("src-tauri").join("binaries").join(bin_name);
    if repo_dev_bundled.is_file() {
        return Ok(repo_dev_bundled);
    }

    // Check system PATH
    if let Some(path_var) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&path_var) {
            let candidate = dir.join(bin_name);
            if candidate.is_file() {
                return Ok(candidate);
            }
        }
    }

    Err(format!(
        "arduino-cli binary not found. Place '{}' in src-tauri/binaries/, install it on PATH, configure its path in Settings, or enable Dry-Run / Mock CLI mode.",
        bin_name
    ))
}

fn prepare_sketch_dir(code: &str) -> Result<(PathBuf, PathBuf), String> {
    let base_dir = std::env::temp_dir().join("protoflash-builds");
    let sketch_dir = base_dir.join("protoflash_sketch");
    let build_out_dir = base_dir.join("build_output");

    fs::create_dir_all(&sketch_dir)
        .map_err(|e| format!("Failed to create sketch directory: {}", e))?;
    fs::create_dir_all(&build_out_dir)
        .map_err(|e| format!("Failed to create build output directory: {}", e))?;

    let sketch_file = sketch_dir.join("protoflash_sketch.ino");
    fs::write(&sketch_file, code)
        .map_err(|e| format!("Failed to write sketch file {}: {}", sketch_file.display(), e))?;

    Ok((sketch_dir, build_out_dir))
}

/// Resolve the directory of libraries bundled with the app (installed by
/// scripts/bundle-libraries.ps1 and shipped via Tauri bundle.resources).
/// Returns None when no bundle is present (dev machines / custom CLI paths);
/// arduino-cli then just uses the user's own sketchbook libraries as usual.
fn resolve_bundled_libraries(app: &AppHandle) -> Option<PathBuf> {
    // Packaged app: resources/libraries under the resource dir
    if let Ok(resource_dir) = app.path().resource_dir() {
        let candidate = resource_dir.join("resources").join("libraries");
        if candidate.is_dir() {
            return Some(candidate);
        }
        // Some layouts flatten resources directly into the resource dir
        let flat = resource_dir.join("libraries");
        if flat.is_dir() {
            return Some(flat);
        }
    }
    // Dev checkout: src-tauri/resources/libraries (cwd = src-tauri)
    let dev = PathBuf::from("resources").join("libraries");
    if dev.is_dir() {
        return Some(dev);
    }
    // Dev checkout from repo root: src-tauri/resources/libraries
    let repo_dev = PathBuf::from("src-tauri").join("resources").join("libraries");
    if repo_dev.is_dir() {
        return Some(repo_dev);
    }
    None
}

/// Build the CLI compile argument vector. If the app ships bundled libraries
/// (installed by scripts/bundle-libraries.ps1), pass them via `--libraries`
/// so the compile step works offline; arduino-cli still resolves the user's
/// own sketchbook libraries as a fallback.
fn compile_args<'a>(
    app: &'a AppHandle,
    fqbn: &'a str,
    build_str: &'a str,
    sketch_str: &'a str,
) -> Vec<String> {
    let mut args: Vec<String> = Vec::new();
    args.push("--fqbn".to_string());
    args.push(fqbn.to_string());
    args.push("--output-dir".to_string());
    args.push(build_str.to_string());
    if let Some(libs) = resolve_bundled_libraries(app) {
        args.push("--libraries".to_string());
        args.push(libs.to_string_lossy().to_string());
    }
    args.push(sketch_str.to_string());
    args
}

/// Convert a Vec<String> to a &[&str] for passing to run_streaming_command
fn args_as_str_slice(args: &[String]) -> &[&str] {
    unsafe { std::mem::transmute(args) }
}

fn run_streaming_command(
    app: &AppHandle,
    cli_path: &Path,
    args: &[&str],
) -> Result<Option<i32>, String> {
    emit_log(
        app,
        "system",
        format!("$ {} {}", cli_path.display(), args.join(" ")),
    );

    let mut cmd = Command::new(cli_path);
    cmd.args(args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    // On Windows, ESP32 Arduino core prebuild hooks invoke `cmd /c ...`.
    // Ensure System32 and SystemRoot are present on PATH even in stripped environments.
    #[cfg(target_os = "windows")]
    {
        let system_root = std::env::var("SystemRoot").unwrap_or_else(|_| "C:\\Windows".to_string());
        let sys32 = format!("{}\\System32", system_root);
        let current_path = std::env::var("PATH").unwrap_or_default();
        let mut needs_prepend = false;
        if !current_path.to_ascii_lowercase().contains("\\system32;")
            && !current_path.to_ascii_lowercase().ends_with("\\system32")
        {
            needs_prepend = true;
        }
        if needs_prepend {
            cmd.env("PATH", format!("{};{};{}", sys32, system_root, current_path));
        }
    }

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Failed to spawn arduino-cli: {}", e))?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    let app_out = app.clone();
    let out_handle = thread::spawn(move || {
        if let Some(stream) = stdout {
            let reader = BufReader::new(stream);
            for line in reader.lines().map_while(Result::ok) {
                emit_log(&app_out, "stdout", line);
            }
        }
    });

    let app_err = app.clone();
    let err_handle = thread::spawn(move || {
        if let Some(stream) = stderr {
            let reader = BufReader::new(stream);
            for line in reader.lines().map_while(Result::ok) {
                emit_log(&app_err, "stderr", line);
            }
        }
    });

    let status = child
        .wait()
        .map_err(|e| format!("Failed waiting for arduino-cli: {}", e))?;

    let _ = out_handle.join();
    let _ = err_handle.join();

    Ok(status.code())
}

#[tauri::command]
pub fn get_board_profiles() -> Vec<BoardProfile> {
    vec![
        BoardProfile {
            id: "iot-funda-esp32".to_string(),
            name: "IOT-FUNDA ESP32".to_string(),
            fqbn: "esp32:esp32:esp32".to_string(),
            description: "IOT-FUNDA modular ESP32 student board (CP2102/CH340 USB)".to_string(),
            default_baud: 115200,
        },
        BoardProfile {
            id: "esp32-devkit-v1".to_string(),
            name: "ESP32 Dev Module".to_string(),
            fqbn: "esp32:esp32:esp32".to_string(),
            description: "Standard ESP32-WROOM-32 DevKit".to_string(),
            default_baud: 115200,
        },
        BoardProfile {
            id: "esp32-s3-devkit".to_string(),
            name: "ESP32-S3 Dev Module".to_string(),
            fqbn: "esp32:esp32:esp32s3".to_string(),
            description: "ESP32-S3 USB-OTG / Dual-Core".to_string(),
            default_baud: 115200,
        },
        BoardProfile {
            id: "esp32-c3-devkit".to_string(),
            name: "ESP32-C3 Dev Module".to_string(),
            fqbn: "esp32:esp32:esp32c3".to_string(),
            description: "ESP32-C3 RISC-V Single-Core".to_string(),
            default_baud: 115200,
        },
    ]
}

#[tauri::command]
pub fn check_cli_status(app: AppHandle, custom_path: Option<String>) -> CliStatus {
    match resolve_arduino_cli(&app, custom_path) {
        Ok(path) => {
            let output = Command::new(&path).arg("version").output();
            match output {
                Ok(out) if out.status.success() => {
                    let version_str = String::from_utf8_lossy(&out.stdout).trim().to_string();
                    CliStatus {
                        available: true,
                        resolved_path: Some(path.display().to_string()),
                        version: Some(version_str),
                        error: None,
                    }
                }
                Ok(out) => CliStatus {
                    available: false,
                    resolved_path: Some(path.display().to_string()),
                    version: None,
                    error: Some(String::from_utf8_lossy(&out.stderr).trim().to_string()),
                },
                Err(e) => CliStatus {
                    available: false,
                    resolved_path: Some(path.display().to_string()),
                    version: None,
                    error: Some(e.to_string()),
                },
            }
        }
        Err(err) => CliStatus {
            available: false,
            resolved_path: None,
            version: None,
            error: Some(err),
        },
    }
}

#[tauri::command]
pub async fn compile_sketch(
    app: AppHandle,
    code: String,
    fqbn: String,
    custom_cli_path: Option<String>,
) -> Result<CliRunResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        emit_status(&app, "Compiling");
        let cli_path = match resolve_arduino_cli(&app, custom_cli_path) {
            Ok(p) => p,
            Err(e) => {
                emit_log(&app, "stderr", &e);
                emit_status(&app, "Error");
                return Err(e);
            }
        };

        let (sketch_dir, build_out_dir) = match prepare_sketch_dir(&code) {
            Ok(paths) => paths,
            Err(e) => {
                emit_log(&app, "stderr", &e);
                emit_status(&app, "Error");
                return Err(e);
            }
        };

        emit_log(
            &app,
            "system",
            format!("Compiling sketch for {}...", fqbn),
        );

        let sketch_str = sketch_dir.to_string_lossy().to_string();
        let build_str = build_out_dir.to_string_lossy().to_string();

        let code_res = run_streaming_command(
            &app,
            &cli_path,
            &args_as_str_slice(&compile_args(&app, &fqbn, &build_str, &sketch_str)),
        );

        match code_res {
            Ok(Some(0)) => {
                emit_log(&app, "system", "Compilation succeeded.");
                emit_status(&app, "Success");
                Ok(CliRunResult {
                    success: true,
                    exit_code: Some(0),
                    build_dir: build_str,
                    message: "Compilation succeeded.".to_string(),
                })
            }
            Ok(exit_code) => {
                emit_log(
                    &app,
                    "stderr",
                    format!("Compilation failed (exit code: {:?}).", exit_code),
                );
                emit_status(&app, "Error");
                Ok(CliRunResult {
                    success: false,
                    exit_code,
                    build_dir: build_str,
                    message: "Compilation failed. See Console output for details.".to_string(),
                })
            }
            Err(e) => {
                emit_log(&app, "stderr", &e);
                emit_status(&app, "Error");
                Err(e)
            }
        }
    })
    .await
    .map_err(|e| format!("Compile task panicked: {}", e))?
}

#[tauri::command]
pub async fn upload_sketch(
    app: AppHandle,
    serial_state: tauri::State<'_, crate::serial::SerialState>,
    code: String,
    fqbn: String,
    port: String,
    custom_cli_path: Option<String>,
) -> Result<CliRunResult, String> {
    // Ensure any open Serial Monitor handle is fully closed before flashing
    if let Err(e) = crate::serial::release_serial_port(&serial_state) {
        emit_log(
            &app,
            "system",
            format!("Warning releasing serial monitor before upload: {}", e),
        );
    }

    tauri::async_runtime::spawn_blocking(move || {
        if port.trim().is_empty() {
            let msg = "No serial port selected. Select a port before flashing.";
            emit_log(&app, "stderr", msg);
            emit_status(&app, "Error");
            return Err(msg.to_string());
        }

        emit_status(&app, "Compiling");
        let cli_path = match resolve_arduino_cli(&app, custom_cli_path) {
            Ok(p) => p,
            Err(e) => {
                emit_log(&app, "stderr", &e);
                emit_status(&app, "Error");
                return Err(e);
            }
        };

        let (sketch_dir, build_out_dir) = match prepare_sketch_dir(&code) {
            Ok(paths) => paths,
            Err(e) => {
                emit_log(&app, "stderr", &e);
                emit_status(&app, "Error");
                return Err(e);
            }
        };

        let sketch_str = sketch_dir.to_string_lossy().to_string();
        let build_str = build_out_dir.to_string_lossy().to_string();

        emit_log(&app, "system", format!("Step 1/2: Compiling for {}...", fqbn));
        let compile_res = run_streaming_command(
            &app,
            &cli_path,
            &args_as_str_slice(&compile_args(&app, &fqbn, &build_str, &sketch_str)),
        )?;

        if compile_res != Some(0) {
            emit_log(&app, "stderr", "Compilation failed; aborting upload.");
            emit_status(&app, "Error");
            return Ok(CliRunResult {
                success: false,
                exit_code: compile_res,
                build_dir: build_str,
                message: "Compilation failed; upload aborted.".to_string(),
            });
        }

        emit_status(&app, "Uploading");
        emit_log(
            &app,
            "system",
            format!("Step 2/2: Flashing to {} on {}...", fqbn, port),
        );

        let upload_res = run_streaming_command(
            &app,
            &cli_path,
            &[
                "upload",
                "-p",
                &port,
                "--fqbn",
                &fqbn,
                "--input-dir",
                &build_str,
                &sketch_str,
            ],
        )?;

        if upload_res == Some(0) {
            emit_log(&app, "system", format!("Flash complete on {}.", port));
            emit_status(&app, "Success");
            Ok(CliRunResult {
                success: true,
                exit_code: Some(0),
                build_dir: build_str,
                message: format!("Uploaded successfully to {}.", port),
            })
        } else {
            emit_log(
                &app,
                "stderr",
                format!("Upload failed (exit code: {:?}).", upload_res),
            );
            emit_status(&app, "Error");
            Ok(CliRunResult {
                success: false,
                exit_code: upload_res,
                build_dir: build_str,
                message: "Upload failed. Check USB cable, port, and BOOT button.".to_string(),
            })
        }
    })
    .await
    .map_err(|e| format!("Upload task panicked: {}", e))?
}
