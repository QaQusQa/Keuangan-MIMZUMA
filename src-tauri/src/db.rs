use rusqlite::Connection;
use serde::{Deserialize, Serialize};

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

#[cfg(test)]
#[path = "db_test.rs"]
mod test;
