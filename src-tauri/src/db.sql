CREATE TABLE IF NOT EXISTS Siswa (
    id INTEGER PRIMARY KEY,
    nama TEXT NOT NULL CHECK (trim(nama) <> ''),
    kelas TEXT NOT NULL DEFAULT '',
    kontak TEXT NOT NULL DEFAULT '',
    status_aktif INTEGER NOT NULL DEFAULT 1 CHECK (status_aktif IN (0, 1))
) STRICT;

CREATE TABLE IF NOT EXISTS Tagihan (
    id INTEGER PRIMARY KEY,
    siswa_id INTEGER NOT NULL REFERENCES Siswa(id) ON DELETE RESTRICT,
    keterangan TEXT NOT NULL CHECK (trim(keterangan) <> ''),
    nominal_final INTEGER NOT NULL CHECK (nominal_final BETWEEN 1 AND 1000000),
    jatuh_tempo TEXT NOT NULL CHECK (jatuh_tempo is date(jatuh_tempo))
) STRICT;

CREATE TABLE IF NOT EXISTS Pembayaran (
    id INTEGER PRIMARY KEY,
    tagihan_id INTEGER NOT NULL REFERENCES Tagihan(id) ON DELETE RESTRICT,
    tanggal TEXT NOT NULL CHECK (tanggal IS date(tanggal)),
    nominal INTEGER NOT NULL CHECK (nominal > 0),
    catatan TEXT NOT NULL DEFAULT ''
) STRICT;

CREATE TABLE IF NOT EXISTS Audit_Log (
    id INTEGER PRIMARY KEY,
    waktu TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    aksi TEXT NOT NULL CHECK (aksi IN ('tambah', 'hapus', 'ubah')),
    tabel TEXT NOT NULL,
    baris_id TEXT NOT NULL,
    data_lama TEXT, 
    data_baru TEXT
) STRICT;