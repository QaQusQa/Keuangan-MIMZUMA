use super::*;

fn db() -> Connection {
    siapkan_database(Connection::open_in_memory().unwrap()).unwrap()
}

fn siswa(db: &Connection) -> i64 {
    simpan_siswa(
        db,
        &InputSiswa {
            id: None,
            nama: "Qaqa".into(),
            kelas: "Kuliah".into(),
            kontak: "".into(),
        },
    )
    .unwrap()
}

fn tagihan(db: &Connection, id: i64, nominal: i64, tempo: &str) -> Hasil<i64> {
    simpan_tagihan(
        db,
        &InputTagihan {
            id: None,
            siswa_id: id,
            keterangan: "Iuran akhir tahun".into(),
            nominal_final: nominal,
            jatuh_tempo: tempo.into(),
        },
    )
}

fn bayar(db: &Connection, id: Option<i64>, tagihan_id: i64, nominal: i64) -> Hasil<i64> {
    simpan_pembayaran(
        db,
        &InputPembayaran {
            id,
            tagihan_id,
            tanggal: "2026-12-12".into(),
            nominal,
            catatan: "".into(),
        },
    )
}

fn cari(status: &str, teks: &str) -> FilterTagihan {
    FilterTagihan {
        cari: teks.into(),
        status: status.into(),
        urut: "sisa".into(),
        menurun: true,
        halaman: 0,
    }
}

fn jumlah_log(db: &Connection) -> i64 {
    daftar_log(db, "", "", 0).unwrap().jumlah
}
