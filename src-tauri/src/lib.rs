// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
mod db;

use db::*;
use rusqlite::Connection;
use std::{
    env,
    sync::{Mutex, MutexGuard},
};
use tauri::{Manager, State};

struct Db(Mutex<Connection>);

impl Db {
    fn ambil(&self) -> MutexGuard<'_, Connection> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }
}

// #[tauri::command]
// fn greet(name: &str) -> String {
//     format!("Hello, {}! You've been greeted from Rust!", name)
// }

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let folder = if cfg!(debug_assertions) {
                std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("data")
            } else {
                app.path().app_data_dir()?
            };
            std::fs::create_dir_all(&folder)?;
            println!("Database di : {}", folder.join("keuangan.db").display());
            app.manage(Db(Mutex::new(db::bukaDatabase(
                &folder.join("keuangan.db"),
            )?)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![])
        .run(tauri::generate_context!())
        .expect("Aplikasi gagal dijalankan");
}
