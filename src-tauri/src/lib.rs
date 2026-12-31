// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
mod db;
mod from_excel;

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

#[tauri::command(async)]
fn daftar_siswa(db: State<Db>, cari: String) -> Hasil<Vec<Siswa>> {
    db::daftar_siswa(&db.ambil(), &cari)
}

#[tauri::command(async)]
fn simpan_siswa(db: State<Db>, data: InputSiswa) -> Hasil<i64> {
    db::simpan_siswa(&db.ambil(), &data)
}

#[tauri::command(async)]
fn set_siswa_aktif(db: State<Db>, id: i64, status: bool) -> Hasil<()> {
    db::set_siswa_aktif(&db.ambil(), id, status)
}

#[tauri::command(async)]
fn daftar_log(db: State<Db>, tabel: String, aksi: String, halaman: i64) -> Hasil<DaftarLog> {
    db::daftar_log(&db.ambil(), &tabel, &aksi, halaman)
}

#[tauri::command(async)]
fn daftar_tagihan(db: State<Db>, filter: FilterTagihan) -> Hasil<DaftarTagihan> {
    db::daftar_tagihan(&db.ambil(), &filter)
}

#[tauri::command(async)]
fn simpan_tagihan(db: State<Db>, input: InputTagihan) -> Hasil<i64> {
    db::simpan_tagihan(&db.ambil(), &input)
}

#[tauri::command(async)]
fn simpan_tagihan_semua_siswa(db: State<Db>, input: InputTagihanSemua) -> Hasil<usize> {
    db::simpan_tagihan_semua_siswa(&db.ambil(), &input)
}

#[tauri::command(async)]
fn hapus_tagihan(db: State<Db>, id: i64) -> Hasil<()> {
    db::hapus_tagihan(&db.ambil(), id)
}

#[tauri::command(async)]
fn detail_tagihan(db: State<Db>, id: i64) -> Hasil<DetailTagihan> {
    db::detail_tagihan(&db.ambil(), id)
}

#[tauri::command(async)]
fn simpan_pembayaran(db: State<Db>, input: InputPembayaran) -> Hasil<i64> {
    db::simpan_pembayaran(&db.ambil(), &input)
}

#[tauri::command(async)]
fn hapus_pembayaran(db: State<Db>, id: i64) -> Hasil<()> {
    db::hapus_pembayaran(&db.ambil(), id)
}

#[tauri::command(async)]
fn kalender(db: State<Db>, bulan: String) -> Hasil<Vec<Acara>> {
    db::kalender(&db.ambil(), &bulan)
}

#[tauri::command(async)]
fn impor_dari_excel(db: State<Db>, isi: Vec<u8>) -> Hasil<usize> {
    db::impor_dari_excel(&mut db.0.lock().unwrap(), &isi)
}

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
            app.manage(Db(Mutex::new(db::buka_database(
                &folder.join("keuangan.db"),
            )?)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            daftar_siswa,
            simpan_siswa,
            set_siswa_aktif,
            daftar_log,
            daftar_tagihan,
            simpan_tagihan,
            simpan_tagihan_semua_siswa,
            hapus_tagihan,
            detail_tagihan,
            simpan_pembayaran,
            hapus_pembayaran,
            kalender,
            impor_dari_excel
        ])
        .run(tauri::generate_context!())
        .expect("Aplikasi gagal dijalankan");
}
