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

#[test]
fn cicilan_mengurangi_sisa_sampai_lunas() {
    let db = db();
    let t = tagihan(&db, siswa(&db), 500_000, "2999-01-01").unwrap();
    let baca = || detail_tagihan(&db, t).unwrap().tagihan;
    assert_eq!((baca().sisa, baca().status.as_str()), (500_000, "belum"));
    bayar(&db, None, t, 200_000).unwrap();
    assert_eq!((baca().sisa, baca().status.as_str()), (300_000, "dicicil"));
    let akhir = bayar(&db, None, t, 300_000).unwrap();
    assert_eq!((baca().sisa, baca().status.as_str()), (0, "lunas"));
    hapus_pembayaran(&db, akhir).unwrap();
    assert_eq!((baca().sisa, baca().status.as_str()), (300_000, "dicicil"));
}

#[test]
fn status_terlambat_hanya_setelah_jatuh_tempo() {
    let db = db();
    let s = siswa(&db);
    let hari_ini: String = db
        .query_row("SELECT date('now','localtime')", [], |r| r.get(0))
        .unwrap();
    let lewat = tagihan(&db, s, 1000, "2020-01-01").unwrap();
    let pas = tagihan(&db, s, 1000, &hari_ini).unwrap();
    assert_eq!(
        detail_tagihan(&db, lewat).unwrap().tagihan.status,
        "terlambat"
    );
    assert_eq!(detail_tagihan(&db, pas).unwrap().tagihan.status, "belum");
    bayar(&db, None, lewat, 1000).unwrap();
    assert_eq!(detail_tagihan(&db, lewat).unwrap().tagihan.status, "lunas");
}

#[test]
fn pembayaran_melebihi_sisa_ditolak() {
    let db = db();
    let t = tagihan(&db, siswa(&db), 100_000, "2999-01-01").unwrap();
    let p = bayar(&db, None, t, 60_000).unwrap();
    let sebelum = jumlah_log(&db);
    assert_eq!(
        bayar(&db, None, t, 40_001).unwrap_err(),
        "Pembayaran melebihi sisa tagihan."
    );
    assert_eq!(
        bayar(&db, Some(p), t, 100_001).unwrap_err(),
        "Pembayaran melebihi sisa tagihan."
    );
    assert_eq!(
        jumlah_log(&db),
        sebelum,
        "penolakan tidak boleh meninggalkan log"
    );
    bayar(&db, Some(p), t, 100_000).unwrap();
    assert_eq!(detail_tagihan(&db, t).unwrap().tagihan.sisa, 0);
}

#[test]
fn input_salah_ditolak() {
    let db = db();
    let s = siswa(&db);
    for n in [0, -5, NOMINAL_MAKS + 1] {
        assert!(tagihan(&db, s, n, "2026-01-01").is_err());
    }
    for tgl in ["", "2026-02-30", "1/2/2026", "2026-1-1", "now"] {
        assert!(tagihan(&db, s, 1000, tgl).is_err(), "{tgl}");
    }
    assert!(tagihan(&db, 999, 1000, "2026-01-01").is_err());
    let kosong = InputSiswa {
        id: None,
        nama: "  ".into(),
        kelas: "".into(),
        kontak: "".into(),
    };
    assert_eq!(simpan_siswa(&db, &kosong).unwrap_err(), "Nama wajib diisi.");
    let t = tagihan(&db, s, 1000, "2026-01-01").unwrap();
    let nanti = InputPembayaran {
        id: None,
        tagihan_id: t,
        tanggal: "2999-01-01".into(),
        nominal: 1,
        catatan: "".into(),
    };
    assert_eq!(
        simpan_pembayaran(&db, &nanti).unwrap_err(),
        "Tanggal bayar tidak boleh setelah hari ini."
    );
}

#[test]
fn nominal_final_tidak_di_bawah_yang_dibayar() {
    let db = db();
    let s = siswa(&db);
    let t = tagihan(&db, s, 1000, "2026-01-01").unwrap();
    bayar(&db, None, t, 600).unwrap();
    let ubah = |n| {
        simpan_tagihan(
            &db,
            &InputTagihan {
                id: Some(t),
                siswa_id: s,
                keterangan: "x".into(),
                nominal_final: n,
                jatuh_tempo: "2026-01-01".into(),
            },
        )
    };
    assert!(ubah(599).unwrap_err().contains("lebih kecil"));
    ubah(600).unwrap();
    assert_eq!(detail_tagihan(&db, t).unwrap().tagihan.status, "lunas");
}

#[test]
fn hapus_dibatasi() {
    let db = db();
    let s = siswa(&db);
    let t = tagihan(&db, s, 1000, "2026-01-01").unwrap();
    let p = bayar(&db, None, t, 600).unwrap();
    assert!(
        hapus_tagihan(&db, t)
            .unwrap_err()
            .contains("Hapus pembayarannya dulu")
    );
    assert!(db.execute("DELETE FROM siswa", []).is_err());
    hapus_pembayaran(&db, p).unwrap();
    hapus_tagihan(&db, t).unwrap();
    assert!(hapus_tagihan(&db, t).is_err());
    set_siswa_aktif(&db, s, false).unwrap();
    assert!(
        tagihan(&db, s, 1000, "2026-01-01").is_err(),
        "siswa nonaktif tidak bisa ditagih"
    );
}

#[test]
fn setiap_perubahan_tercatat_di_log() {
    let db = db();
    let s = siswa(&db);
    let t = tagihan(&db, s, 1000, "2026-01-01").unwrap();
    let p = bayar(&db, None, t, 600).unwrap();
    bayar(&db, Some(p), t, 700).unwrap();
    bayar(&db, Some(p), t, 700).unwrap(); // tidak ada yang berubah, tidak dicatat
    db.execute("UPDATE pembayaran SET nominal = 800", [])
        .unwrap(); // SQL langsung tetap dicatat
    hapus_pembayaran(&db, p).unwrap();
    hapus_tagihan(&db, t).unwrap();
    set_siswa_aktif(&db, s, false).unwrap();

    let log = daftar_log(&db, "", "", 0).unwrap();
    let urutan: Vec<_> = log
        .baris
        .iter()
        .rev()
        .map(|l| format!("{} {}", l.aksi, l.tabel))
        .collect();
    assert_eq!(
        urutan,
        [
            "tambah siswa",
            "tambah tagihan",
            "tambah pembayaran",
            "ubah pembayaran",
            "ubah pembayaran",
            "hapus pembayaran",
            "hapus tagihan",
            "ubah siswa"
        ]
    );
    let ubah = &log.baris[4];
    assert!(ubah.data_lama.as_ref().unwrap().contains("\"nominal\":600"));
    assert!(ubah.data_baru.as_ref().unwrap().contains("\"nominal\":700"));
    assert!(
        ubah.data_baru
            .as_ref()
            .unwrap()
            .contains("\"siswa\":\"Budi\"")
    );
    assert_eq!(daftar_log(&db, "pembayaran", "ubah", 0).unwrap().jumlah, 2);
    assert!(db.execute("DELETE FROM audit_log", []).is_err());
    assert!(
        db.execute("UPDATE audit_log SET aksi = 'ubah'", [])
            .is_err()
    );
}

#[test]
fn filter_pencarian_dan_total() {
    let db = db();
    let s = siswa(&db);
    let a = tagihan(&db, s, 1000, "2020-01-01").unwrap();
    tagihan(&db, s, 5000, "2999-01-01").unwrap();
    bayar(&db, None, a, 400).unwrap();
    let d = daftar_tagihan(&db, &cari("", "bud")).unwrap();
    assert_eq!((d.jumlah, d.total_tagihan, d.total_dibayar), (2, 6000, 400));
    assert_eq!(d.baris[0].sisa, 5000);
    assert_eq!(
        daftar_tagihan(&db, &cari("terlambat", "")).unwrap().jumlah,
        1
    );
    assert_eq!(
        daftar_tagihan(&db, &cari("", "%")).unwrap().jumlah,
        0,
        "% dicari apa adanya"
    );
    assert_eq!(
        daftar_tagihan(&db, &cari("", "' OR 1=1 --"))
            .unwrap()
            .jumlah,
        0
    );
}

#[test]
fn kalender_memuat_satu_bulan() {
    let db = db();
    let s = siswa(&db);
    let t = tagihan(&db, s, 1000, "2025-01-31").unwrap();
    tagihan(&db, s, 1000, "2025-02-01").unwrap();
    bayar(&db, None, t, 400).unwrap();
    let acara = kalender(&db, "2025-01").unwrap();
    let isi: Vec<_> = acara
        .iter()
        .map(|a| (a.jenis.as_str(), a.tanggal.as_str()))
        .collect();
    assert_eq!(isi, [("bayar", "2025-01-05"), ("tempo", "2025-01-31")]);
    assert!(kalender(&db, "2025-13").is_err());
}

#[test]
fn data_tetap_ada_setelah_dibuka_ulang() {
    let path = std::env::temp_dir().join(format!("iuran-uji-{}.db", std::process::id()));
    siswa(&buka_database(&path).unwrap());
    let db = buka_database(&path).unwrap();
    assert_eq!(daftar_siswa(&db, "").unwrap().len(), 1);
    drop(db);
    std::fs::remove_file(path).unwrap();
}

// Ukur kecepatan: cargo test --release ukur -- --ignored --nocapture
#[test]
#[ignore]
fn ukur_kecepatan_20_ribu_tagihan() {
    let db = db();
    db.execute_batch(
        "BEGIN;
         WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i < 1000)
           INSERT INTO siswa(nama, kelas) SELECT 'Siswa ' || i, '7A' FROM n;
         WITH RECURSIVE n(i) AS (SELECT 0 UNION ALL SELECT i+1 FROM n WHERE i < 19999)
           INSERT INTO tagihan(siswa_id, keterangan, nominal_final, jatuh_tempo)
           SELECT i % 1000 + 1, 'Iuran ' || i, 500000, date('2024-01-01', (i % 900) || ' days') FROM n;
         INSERT INTO pembayaran(tagihan_id, tanggal, nominal) SELECT id, '2024-01-01', 100000 FROM tagihan;
         INSERT INTO pembayaran(tagihan_id, tanggal, nominal) SELECT id, '2024-02-01', 100000 FROM tagihan;
         COMMIT;",
    )
    .unwrap();
    let ukur = |nama: &str, f: &dyn Fn()| {
        f();
        let mulai = std::time::Instant::now();
        (0..10).for_each(|_| f());
        println!("{nama}: {:.1} ms", mulai.elapsed().as_secs_f64() * 100.0);
    };
    ukur("daftar tagihan", &|| {
        drop(daftar_tagihan(&db, &cari("", "")).unwrap())
    });
    ukur("cari + status", &|| {
        drop(daftar_tagihan(&db, &cari("terlambat", "siswa 9")).unwrap())
    });
    ukur("kalender", &|| drop(kalender(&db, "2024-02").unwrap()));
    ukur("log", &|| drop(daftar_log(&db, "", "", 0).unwrap()));
    ukur("detail", &|| drop(detail_tagihan(&db, 500).unwrap()));
}
