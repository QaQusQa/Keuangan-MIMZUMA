use rusqlite::{Connection, Result, Row, TransactionBehavior, params};
use serde::{Deserialize, Serialize};
use std::path::Path;

pub const PER_HALAMAN: i64 = 50;
pub const NOMINAL_MAKS: i64 = 1000000;

pub type Hasil<T> = Result<T, String>;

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

#[derive(Deserialize)]
pub struct InputSiswa {
    pub id: Option<i64>,
    pub nama: String,
    pub kelas: String,
    pub kontak: String,
}

#[derive(Serialize)]
pub struct Tagihan {
    id: i64,
    siswa_id: i64,
    nama: String,
    kelas: String,
    kontak: String,
    status_aktif: bool,
    keterangan: String,
    nominal_final: i64,
    jatuh_tempo: String,
    sisa: i64,
    status: String,
}

#[derive(Deserialize)]
pub struct InputTagihan {
    id: Option<i64>,
    siswa_id: i64,
    keterangan: String,
    nominal_final: i64,
    jatuh_tempo: String,
}

#[derive(Deserialize)]
pub struct InputTagihanSemua {
    keterangan: String,
    nominal_final: i64,
    jatuh_tempo: String,
}

#[derive(Serialize)]
pub struct DaftarTagihan {
    baris: Vec<Tagihan>,
    jumlah: i64,
    total_tagihan: i64,
    total_dibayar: i64,
    per_halaman: i64,
}

#[derive(Deserialize)]
pub struct FilterTagihan {
    cari: String,
    keterangan: String,
    status: String,
    urut: String,
    menurun: bool,
    halaman: i64,
}

#[derive(Serialize)]
pub struct DetailTagihan {
    tagihan: Tagihan,
    pembayaran: Vec<Pembayaran>,
}

#[derive(Serialize)]
pub struct Pembayaran {
    id: i64,
    tanggal: String,
    nominal: i64,
    catatan: String,
}

#[derive(Deserialize)]
pub struct InputPembayaran {
    id: Option<i64>,
    tagihan_id: i64,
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
    data_lama: Option<String>,
    data_baru: Option<String>,
}

#[derive(Serialize)]
pub struct DaftarLog {
    baris: Vec<Log>,
    jumlah: i64,
    per_halaman: i64,
}

#[derive(Serialize)]
pub struct Acara {
    jenis: String,
    tagihan_id: i64,
    tanggal: String,
    nama: String,
    keterangan: String,
    nominal: i64,
    status: String,
}

// Database

pub fn buka_database(path: &Path) -> Hasil<Connection> {
    siapkan_database(Connection::open(path).map_err(galat)?)
}

pub fn siapkan_database(mut db: Connection) -> Hasil<Connection> {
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
// Fungsi umum
fn data_wajib(isi: &str, nama: &str) -> Hasil<String> {
    match isi.trim() {
        "" => Err(format!("{nama} wajib ada!!")),
        teks => Ok(teks.to_string()),
    }
}

fn cek_baris_db(jumlah_baris: usize) -> Hasil<()> {
    if jumlah_baris == 0 {
        return Err("Data tidak ditemukan".into());
    }
    Ok(())
}

fn cek_full_tabel<T>(
    db: &Connection,
    sql: &str,
    p: impl rusqlite::Params,
    data: fn(&Row) -> rusqlite::Result<T>,
) -> Hasil<Vec<T>> {
    let mut st = db.prepare_cached(sql).map_err(galat)?;
    let baris = st.query_map(p, data).map_err(galat)?;
    baris.collect::<rusqlite::Result<_>>().map_err(galat)
}

fn cek_pola(cari: &str) -> String {
    let aman = cari
        .replace("\\", r"\\")
        .replace("%", r"\%")
        .replace("_", r"\_");
    format!("%{aman}%")
}

fn cek_nominal(i: i64) -> Hasil<()> {
    match i {
        ..=0 => Err("Nominal harus lebih besar dari 0".into()),
        1..=NOMINAL_MAKS => Ok(()),
        _ => Err("Nominal maksimal 1.000.000, 00".into()),
    }
}

fn cek_tanggal(db: &Connection, tanggal: &str, nanti_boleh: bool) -> Hasil<()> {
    let (sah, nanti): (bool, bool) = db
        .query_row(
            "SELECT ?1 IS date(?1), ?1 > date('now', 'localtime')",
            [tanggal],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .map_err(galat)?;
    if !sah {
        return Err("Tanggal tidak valid".into());
    }
    if nanti && !nanti_boleh {
        return Err("Tanggal bayar tidak boleh setelah hari ini".into());
    }

    Ok(())
}

// Punya Siswa

pub fn simpan_siswa(db: &Connection, s: &InputSiswa) -> Hasil<i64> {
    let nama = data_wajib(&s.nama, "Nama")?;
    let (kontak, kelas) = (s.kontak.trim(), s.kelas.trim());
    match s.id {
        Some(id) => {
            let n = db
                .execute(
                    "UPDATE Siswa SET nama = ?2, kelas = ?3, kontak = ?4 WHERE id = ?1",
                    params![id, nama, kelas, kontak],
                )
                .map_err(galat)?;
            cek_baris_db(n)?;
            Ok(id)
        }
        None => {
            db.execute(
                "
            INSERT INTO Siswa(nama, kelas, kontak) VALUES(?1, ?2, ?3)
            ",
                params![nama, kelas, kontak],
            )
            .map_err(galat)?;
            Ok(db.last_insert_rowid())
        }
    }
}

pub fn daftar_siswa(db: &Connection, cari: &str) -> Hasil<Vec<Siswa>> {
    cek_full_tabel(
        db,
        "
        SELECT id, nama, kelas, kontak, status_aktif FROM Siswa WHERE nama LIKE ?1 OR kelas LIKE ?1 ORDER BY kelas COLLATE NOCASE, nama COLLATE NOCASE;
    ",
        [cek_pola(cari)],
        |r| {
            Ok(Siswa {
                id: (r.get(0))?,
                nama: (r.get(1))?,
                kelas: (r.get(2))?,
                kontak: (r.get(3))?,
                status_aktif: (r.get(4))?,
            })
        },
    )
}

pub fn set_siswa_aktif(db: &Connection, id: i64, status: bool) -> Hasil<()> {
    let n = db
        .execute(
            "UPDATE Siswa SET status_aktif = ?2 WHERE id = ?1",
            params![id, status],
        )
        .map_err(galat)?;
    cek_baris_db(n)
}

// Punya Log

pub fn daftar_log(db: &Connection, tabel: &str, aksi: &str, halaman: i64) -> Hasil<DaftarLog> {
    const SARING: &str = "FROM Audit_Log WHERE (?1 = '' OR tabel = ?1) AND (?2 = '' OR aksi = ?2)";
    let baris = cek_full_tabel(
        db,
        &format!(
            "SELECT id, waktu, aksi, tabel, data_lama, data_baru {SARING} ORDER BY id DESC LIMIT ?3 OFFSET ?4"
        ),
        params![
            tabel,
            aksi,
            PER_HALAMAN,
            halaman.max(0).saturating_mul(PER_HALAMAN)
        ],
        |r| {
            Ok(Log {
                id: r.get(0)?,
                waktu: r.get(1)?,
                aksi: r.get(2)?,
                tabel: r.get(3)?,
                data_lama: r.get(4)?,
                data_baru: r.get(5)?,
            })
        },
    )?;
    let jumlah = db
        .query_row(&format!("SELECT COUNT(*) {SARING}"), [tabel, aksi], |r| {
            r.get(0)
        })
        .map_err(galat)?;
    Ok(DaftarLog {
        baris,
        jumlah,
        per_halaman: PER_HALAMAN,
    })
}

// Punya Tagihan
const TAGIHAN: &str = "id, siswa_id, nama, kelas,kontak, status_aktif, keterangan, nominal_final, jatuh_tempo, sisa, status";

fn baca_tagihan(r: &Row) -> rusqlite::Result<Tagihan> {
    Ok(Tagihan {
        id: (r.get(0))?,
        siswa_id: (r.get(1))?,
        nama: (r.get(2))?,
        kelas: (r.get(3))?,
        kontak: (r.get(4))?,
        status_aktif: (r.get(5))?,
        keterangan: (r.get(6))?,
        nominal_final: (r.get(7))?,
        jatuh_tempo: (r.get(8))?,
        sisa: (r.get(9))?,
        status: (r.get(10))?,
    })
}

pub fn daftar_tagihan(db: &Connection, f: &FilterTagihan) -> Hasil<DaftarTagihan> {
    const SARING: &str = "FROM ringkasan_tagihan WHERE (nama LIKE ?1 OR kelas LIKE ?1 OR keterangan LIKE ?1) AND (?2 = '' OR status = ?2) AND keterangan LIKE ?3";
    let urut = match f.urut.as_str() {
        "kelas" => "kelas COLLATE NOCASE, nama COLLATE NOCASE, jatuh_tempo",
        "nama" => "nama COLLATE NOCASE",
        "nominal_final" => "nominal_final",
        "dibayar" => "dibayar",
        "sisa" => "sisa",
        _ => "jatuh_tempo",
    };
    let arah = if f.menurun { "DESC" } else { "ASC" };
    let cari = cek_pola(&f.cari);
    let keterangan = cek_pola(&f.keterangan);

    let baris = cek_full_tabel(
        db,
        &format!("SELECT {TAGIHAN} {SARING} ORDER BY {urut} {arah}, id {arah} LIMIT ?4 OFFSET ?5"),
        params![
            cari,
            f.status,
            keterangan,
            PER_HALAMAN,
            f.halaman.max(0).saturating_mul(PER_HALAMAN)
        ],
        baca_tagihan,
    )?;
    let (jumlah, total_tagihan, total_dibayar) = db
        .prepare_cached(&format!(
            "SELECT COUNT(*), COALESCE(SUM(nominal_final), 0), COALESCE(SUM(dibayar), 0) {SARING}"
        ))
        .and_then(|mut s| {
            s.query_row(params![cari, f.status, keterangan], |r| {
                Ok((r.get(0)?, r.get(1)?, r.get(2)?))
            })
        })
        .map_err(galat)?;
    Ok(DaftarTagihan {
        baris,
        jumlah,
        total_tagihan,
        total_dibayar,
        per_halaman: PER_HALAMAN,
    })
}

pub fn simpan_tagihan(db: &Connection, t: &InputTagihan) -> Hasil<i64> {
    let keterangan = data_wajib(&t.keterangan, "Keterangan")?;
    cek_nominal(t.nominal_final)?;
    cek_tanggal(db, &t.jatuh_tempo, true)?;
    match t.id {
        Some(id) => {
            let n = db.execute("UPDATE Tagihan SET keterangan = ?2, nominal_final = ?3, jatuh_tempo = ?4 WHERE id = ?1", params![id, keterangan, t.nominal_final, t.jatuh_tempo],).map_err(galat)?;
            cek_baris_db(n)?;
            Ok(id)
        }
        None => {
            let n = db.execute("INSERT INTO Tagihan(siswa_id, keterangan, nominal_final, jatuh_tempo) SELECT id, ?2, ?3, ?4 FROM Siswa WHERE id = ?1 AND status_aktif = 1", params![t.siswa_id, keterangan, t.nominal_final, t.jatuh_tempo]).map_err(galat)?;
            if n == 0 {
                return Err("Pilih siswa yang aktif".into());
            }
            Ok(db.last_insert_rowid())
        }
    }
}

pub fn detail_tagihan(db: &Connection, id: i64) -> Hasil<DetailTagihan> {
    let tagihan = db
        .query_row(
            &format!("SELECT {TAGIHAN} FROM ringkasan_tagihan WHERE id = ?1"),
            [id],
            baca_tagihan,
        )
        .map_err(galat)?;
    let pembayaran = cek_full_tabel(
        db,
        "SELECT id, tanggal, nominal, catatan FROM Pembayaran WHERE tagihan_id = ?1",
        [id],
        |r| {
            Ok(Pembayaran {
                id: r.get(0)?,
                tanggal: r.get(1)?,
                nominal: r.get(2)?,
                catatan: r.get(3)?,
            })
        },
    )?;
    Ok(DetailTagihan {
        tagihan,
        pembayaran,
    })
}

pub fn hapus_tagihan(db: &Connection, id: i64) -> Hasil<()> {
    match db.execute("DELETE FROM Tagihan WHERE id = ?1", [id]) {
        Ok(n) => cek_baris_db(n),
        Err(e) if e.sqlite_error_code() == Some(rusqlite::ErrorCode::ConstraintViolation) => {
            Err("Infaq sudah punya pembayaran, hapus pembayarannya dulu".into())
        }
        Err(e) => Err(galat(e)),
    }
}

pub fn simpan_tagihan_semua_siswa(db: &Connection, t: &InputTagihanSemua) -> Hasil<usize> {
    let keterangan = data_wajib(&t.keterangan, "Keterangan")?;
    cek_nominal(t.nominal_final)?;
    cek_tanggal(db, &t.jatuh_tempo, true)?;

    let n = db.execute("INSERT INTO Tagihan(siswa_id, keterangan, nominal_final, jatuh_tempo) SELECT s.id, ?1, ?2, ?3 FROM Siswa s WHERE s.status_aktif = 1 AND NOT EXISTS (
    SELECT 1 FROM Tagihan t WHERE t.siswa_id = s.id AND KETERANGAN = ?1 COLLATE NOCASE AND substr(t.jatuh_tempo, 1, 7) = substr(?3, 1, 7)
    )", params![keterangan, t.nominal_final, t.jatuh_tempo]).map_err(galat)?;

    if n == 0 {
        return Err("Semua siswa aktif sudah punya infaq ini".into());
    }
    Ok(n)
}

// Punya pembayaran
pub fn simpan_pembayaran(db: &Connection, p: &InputPembayaran) -> Hasil<i64> {
    cek_nominal(p.nominal)?;
    cek_tanggal(&db, &p.tanggal, false)?;
    let catatan = &p.catatan.trim();

    match p.id {
        Some(id) => {
            let n = db.execute("UPDATE Pembayaran SET tanggal = ?3, nominal = ?4, catatan = ?5 WHERE id = ?1 AND tagihan_id = ?2", params![p.id, p.tagihan_id, p.tanggal, p.nominal, catatan]).map_err(galat)?;
            cek_baris_db(n)?;
            Ok(id)
        }
        None => {
            db.execute(
                "INSERT INTO Pembayaran(tagihan_id, tanggal, nominal, catatan) VALUES(?1, ?2, ?3, ?4)",
                params![p.tagihan_id, p.tanggal, p.nominal, catatan],
            )
            .map_err(galat)?;
            Ok(db.last_insert_rowid())
        }
    }
}

pub fn hapus_pembayaran(db: &Connection, id: i64) -> Hasil<()> {
    cek_baris_db(
        db.execute("DELETE FROM Pembayaran WHERE id = ?1", [id])
            .map_err(galat)?,
    )
}

// Punya Kalender
pub fn kalender(db: &Connection, bulan: &str) -> Hasil<Vec<Acara>> {
    let awal = format!("{bulan}-01");
    cek_tanggal(db, &awal, true)?;
    cek_full_tabel(db, "
    SELECT 'tempo', id, jatuh_tempo, nama, keterangan, sisa, status FROM ringkasan_tagihan WHERE jatuh_tempo >= ?1 AND jatuh_tempo < date(?1, '+1 month') UNION ALL SELECT 'bayar', rt.id, p.tanggal, rt.nama, rt.keterangan, p.nominal, rt.status FROM Pembayaran p JOIN ringkasan_tagihan rt ON rt.id = p.tagihan_id WHERE p.tanggal >= ?1 AND p.tanggal < date(?1, '+1 month') ORDER BY 3, 1 DESC, 4", [awal], |r| {
        Ok(Acara {
            jenis: (r.get(0)?),
            tagihan_id: (r.get(1)?),
            tanggal: (r.get(2)?),
            nama: (r.get(3)?),
            keterangan: (r.get(4)?),
            nominal: (r.get(5)?),
            status: (r.get(6)?),
        })
    })
}

// Baca file excel
pub fn impor_dari_excel(db: &mut Connection, isi: &[u8]) -> Hasil<usize> {
    let siswa = crate::from_excel::baca_excel(isi)?;

    let txx = db.transaction().map_err(galat)?;

    for s in &siswa {
        simpan_siswa(&txx, s)?;
    }
    txx.commit().map_err(galat)?;
    Ok(siswa.len())
}

#[cfg(test)]
#[path = "db_test.rs"]
mod test;
