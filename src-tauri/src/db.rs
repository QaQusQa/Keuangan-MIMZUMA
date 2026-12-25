use rusqlite::{Connection, TransactionBehavior};
use serde::{Deserialize, Serialize};
use serde_json::to_string;
use std::path::Path;

use crate::db;

type Hasil<T> = Result<T, String>;

fn galat(e: rusqlite::Error) -> String {
    match e {
        rusqlite::Error::SqliteFailure(_, Some(pesan)) => pesan,
        rusqlite::Error::QueryReturnedNoRows => "Data tidak ditemukan".into(),
        lain => lain.to_string(),
    }
}

#[derive(Serialize)]
pub struct Siswa {
    id: i64,
    nama: String,
    kelas: String,
    kontak: String,
    status_aktif: bool,
}

#[derive(Serialize)]
pub struct Tagihan {
    id: i64,
    siswa_id: i64,
    nominal: i64,
    sisa: i64,
    status: String,
}

#[derive(Serialize)]
pub struct Pembayaran {
    id: i64,
    tanggal: String,
    nominal: i64,
    catatan: String,
}

#[derive(Serialize)]
pub struct Log {
    id: i64,
    waktu: String,
    aksi: String,
    tabel: String,
    data_lama: String,
    data_baru: String,
}

pub fn bukaDatabase(path: &Path) -> Hasil<Connection> {
    siapkanDatabase(Connection::open(path).map_err(galat)?)
}

pub fn siapkanDatabase(mut db: Connection) -> Hasil<Connection> {
    db.execute_batch(
        "
        PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = FULL;
    ",
    )
    .map_err(galat)?;
    let txx = db
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(galat)?;
    let versi: i64 = txx
        .query_row("PRAGMA user_version", [], |r| r.get(0))
        .map_err(galat)?;
    match versi {
        1 => {}
        0 => {
            txx.execute_batch(include_str!("./db.sql")).map_err(galat)?;
            txx.execute_batch("PRAGMA user_version = 1")
                .map_err(galat)?;
        }
        _ => return Err("Database dibuat aplikasi lain".into()),
    }

    txx.commit().map_err(galat)?;
    // pretty_sqlite::print_table(&db, "Siswa").map_err(|e| e.to_string())?;
    Ok(db)
}

#[cfg(test)]
#[path = "db_test.rs"]
mod test;
