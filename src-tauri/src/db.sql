-- Bikin bikin tabel
CREATE TABLE
    IF NOT EXISTS Siswa (
        id INTEGER PRIMARY KEY,
        nama TEXT NOT NULL CHECK (trim(nama) <> ''),
        kelas TEXT NOT NULL DEFAULT '',
        kontak TEXT NOT NULL DEFAULT '',
        status_aktif INTEGER NOT NULL DEFAULT 1 CHECK (status_aktif IN (0, 1))
    ) STRICT;

CREATE TABLE
    IF NOT EXISTS Tagihan (
        id INTEGER PRIMARY KEY,
        siswa_id INTEGER NOT NULL REFERENCES Siswa (id) ON DELETE RESTRICT,
        keterangan TEXT NOT NULL CHECK (trim(keterangan) <> ''),
        nominal_final INTEGER NOT NULL CHECK (nominal_final BETWEEN 1 AND 1000000),
        jatuh_tempo TEXT NOT NULL CHECK (jatuh_tempo is date (jatuh_tempo))
    ) STRICT;

CREATE TABLE
    IF NOT EXISTS Pembayaran (
        id INTEGER PRIMARY KEY,
        tagihan_id INTEGER NOT NULL REFERENCES Tagihan (id) ON DELETE RESTRICT,
        tanggal TEXT NOT NULL CHECK (tanggal IS date (tanggal)),
        nominal INTEGER NOT NULL CHECK (nominal > 0),
        catatan TEXT NOT NULL DEFAULT ''
    ) STRICT;

CREATE TABLE
    IF NOT EXISTS Audit_Log (
        id INTEGER PRIMARY KEY,
        waktu TEXT NOT NULL DEFAULT (strftime ('%Y-%m-%dT%H:%M:%SZ', 'now')),
        aksi TEXT NOT NULL CHECK (aksi IN ('tambah', 'hapus', 'ubah')),
        tabel TEXT NOT NULL,
        baris_id TEXT NOT NULL,
        data_lama TEXT,
        data_baru TEXT
    ) STRICT;

CREATE VIEW
    ringkasan_tagihan AS
SELECT
    t.*,
    nominal_final - dibayar AS sisa,
    CASE
        WHEN dibayar >= nominal_final THEN 'lunas'
        WHEN jatuh_tempo < date ('now', 'localtime') THEN 'terlambat'
        WHEN dibayar > 0 THEN 'dicicil'
        ELSE 'belum'
    END AS status
FROM
    (
        SELECT
            tg.id,
            tg.siswa_id,
            s.nama,
            s.kelas,
            s.kontak,
            s.status_aktif,
            tg.keterangan,
            tg.nominal_final,
            tg.jatuh_tempo,
            (
                SELECT
                    COALESCE(SUM(p.nominal), 0)
                FROM
                    Pembayaran p
                WHERE
                    p.tagihan_id = tg.id
            ) AS dibayar
        FROM
            Tagihan tg
            JOIN Siswa s ON s.id = tg.siswa_id
    ) t;

-- CRUD buat logging
CREATE TRIGGER tambah_log_siswa AFTER INSERT ON Siswa BEGIN
INSERT INTO
    Audit_Log (aksi, tabel, baris_id, data_baru)
VALUES
    (
        'tambah',
        'Siswa',
        NEW.id,
        json_object (
            'siswa',
            NEW.nama,
            'kelas',
            NEW.kelas,
            'kontak',
            NEW.kontak,
            'status_aktif',
            NEW.status_aktif
        )
    );

END;

CREATE TRIGGER ubah_log_siswa AFTER
UPDATE ON Siswa WHEN (OLD.nama, OLD.kelas, OLD.kontak, OLD.status_aktif) IS NOT (NEW.nama, NEW.kelas, NEW.kontak, NEW.status_aktif) BEGIN
INSERT INTO
    Audit_Log (aksi, tabel, baris_id, data_lama, data_baru)
VALUES
    (
        'ubah',
        'Siswa',
        NEW.id,
        json_object (
            'siswa',
            OLD.nama,
            'kelas',
            OLD.kelas,
            'kontak',
            OLD.kontak,
            'status_aktif',
            OLD.status_aktif
        ),
        json_object (
            'siswa',
            NEW.nama,
            'kelas',
            NEW.kelas,
            'kontak',
            NEW.kontak,
            'status_aktif',
            NEW.status_aktif
        )
    );

END;

CREATE TRIGGER tambah_log_tagihan AFTER INSERT ON Tagihan BEGIN
INSERT INTO
    Audit_Log (aksi, tabel, baris_id, data_baru)
VALUES
    (
        'tambah',
        'Tagihan',
        NEW.id,
        json_object (
            'siswa',
            (
                SELECT
                    nama
                FROM
                    Siswa
                WHERE
                    id = NEW.siswa_id
            ),
            'keterangan',
            NEW.keterangan,
            'nominal_final',
            NEW.nominal_final,
            'jatuh_tempo',
            NEW.jatuh_tempo
        )
    );

END;

CREATE TRIGGER ubah_log_tagihan AFTER
UPDATE ON Tagihan WHEN (
    OLD.siswa_id,
    OLD.keterangan,
    OLD.nominal_final,
    OLD.jatuh_tempo
) IS NOT (
    NEW.siswa_id,
    NEW.keterangan,
    NEW.nominal_final,
    NEW.jatuh_tempo
) BEGIN
INSERT INTO
    Audit_Log (aksi, tabel, baris_id, data_lama, data_baru)
VALUES
    (
        'ubah',
        'Tagihan',
        NEW.id,
        json_object (
            'siswa',
            (
                SELECT
                    nama
                FROM
                    Siswa
                WHERE
                    id = OLD.siswa_id
            ),
            'keterangan',
            OLD.keterangan,
            'nominal_final',
            OLD.nominal_final,
            'jatuh_tempo',
            OLD.jatuh_tempo
        ),
        json_object (
            'siswa',
            (
                SELECT
                    nama
                FROM
                    Siswa
                WHERE
                    id = NEW.siswa_id
            ),
            'keterangan',
            NEW.keterangan,
            'nominal_final',
            NEW.nominal_final,
            'jatuh_tempo',
            NEW.jatuh_tempo
        )
    );

END;

CREATE TRIGGER hapus_log_tagihan AFTER DELETE ON Tagihan BEGIN
INSERT INTO
    Audit_Log (aksi, tabel, baris_id, data_lama)
VALUES
    (
        'hapus',
        'Tagihan',
        OLD.id,
        json_object (
            'siswa',
            (
                SELECT
                    nama
                FROM
                    Siswa
                WHERE
                    id = OLD.siswa_id
            ),
            'keterangan',
            OLD.keterangan,
            'nominal_final',
            OLD.nominal_final,
            'jatuh_tempo',
            OLD.jatuh_tempo
        )
    );

END;

CREATE TRIGGER tambah_log_pembayaran AFTER INSERT ON Pembayaran BEGIN
INSERT INTO
    Audit_Log (aksi, tabel, baris_id, data_baru)
SELECT
    'tambah',
    'Pembayaran',
    NEW.id,
    json_object (
        'siswa',
        nama,
        'keterangan',
        keterangan,
        'tanggal',
        NEW.tanggal,
        'nominal',
        NEW.nominal,
        'catatan',
        NEW.catatan
    )
FROM
    ringkasan_tagihan
WHERE
    id = NEW.tagihan_id;

END;

CREATE TRIGGER ubah_log_pembayaran AFTER
UPDATE ON Pembayaran WHEN (
    OLD.tagihan_id,
    OLD.tanggal,
    OLD.nominal,
    OLD.catatan
) IS NOT (
    NEW.tagihan_id,
    NEW.tanggal,
    NEW.nominal,
    NEW.catatan
) BEGIN
INSERT INTO
    Audit_Log (aksi, tabel, baris_id, data_lama, data_baru)
SELECT
    'ubah',
    'Pembayaran',
    NEW.id,
    json_object (
        'siswa',
        l.nama,
        'keterangan',
        l.keterangan,
        'tanggal',
        OLD.tanggal,
        'nominal',
        OLD.nominal,
        'catatan',
        OLD.catatan
    ),
    json_object (
        'siswa',
        b.nama,
        'keterangan',
        b.keterangan,
        'tanggal',
        NEW.tanggal,
        'nominal',
        NEW.nominal,
        'catatan',
        NEW.catatan
    )
FROM
    ringkasan_tagihan l,
    ringkasan_tagihan b
WHERE
    l.id = OLD.tagihan_id
    AND b.id = NEW.tagihan_id;

END;

CREATE TRIGGER hapus_log_pembayaran AFTER DELETE ON Pembayaran BEGIN
INSERT INTO
    Audit_Log (aksi, tabel, baris_id, data_lama)
SELECT
    'hapus',
    'Pembayaran',
    OLD.id,
    json_object (
        'siswa',
        nama,
        'keterangan',
        keterangan,
        'tanggal',
        OLD.tanggal,
        'nominal',
        OLD.nominal,
        'catatan',
        OLD.catatan
    )
FROM
    ringkasan_tagihan
WHERE
    id = OLD.tagihan_id;

END;

-- Indexing 
CREATE INDEX idx_nama_siswa ON Siswa (nama COLLATE NOCASE);

CREATE INDEX idx_tagihan_siswa ON Tagihan (siswa_id);

CREATE INDEX idx_bayar_tagihan ON Pembayaran (tagihan_id, nominal);

CREATE INDEX idx_tanggal_bayar ON Pembayaran (tanggal);

CREATE INDEX idx_tempo_tagihan ON Tagihan (jatuh_tempo);

-- Guard CHECK
CREATE TRIGGER tolak_hapus_siswa BEFORE DELETE ON Siswa BEGIN
SELECT
    RAISE (
        ABORT,
        'Siswa tidak boleh dihapus, hanya dinonaktifkan'
    );

END;

CREATE TRIGGER tolak_ubah_log BEFORE
UPDATE ON Audit_Log BEGIN
SELECT
    RAISE (ABORT, 'Log tidak boleh diubah');

END;

CREATE TRIGGER tolak_hapus_log BEFORE DELETE ON Audit_Log BEGIN
SELECT
    RAISE (ABORT, 'Log tidak boleh dihapus');

END;

CREATE TRIGGER bayar_melebihi_sisa BEFORE INSERT ON Pembayaran WHEN NEW.nominal > (
    SELECT
        sisa
    FROM
        ringkasan_tagihan
    WHERE
        id = NEW.tagihan_id
) BEGIN
SELECT
    RAISE (ABORT, 'Pembayaran melebihi sisa tagihan');

END;

CREATE TRIGGER bayar_melebihi_sisa_saat_diubah BEFORE
UPDATE ON Pembayaran WHEN NEW.nominal > (
    SELECT
        nominal_final
    FROM
        Tagihan
    WHERE
        id = NEW.tagihan_id
) - (
    SELECT
        COALESCE(SUM(nominal), 0)
    FROM
        Pembayaran
    WHERE
        tagihan_id = NEW.tagihan_id
        AND id <> OLD.id
) BEGIN
SELECT
    RAISE (ABORT, 'Pembayaran melebihi sisa tagihan');

END;

CREATE TRIGGER ubah_tagihan_lebih_kecil BEFORE
UPDATE ON Tagihan WHEN NEW.nominal_final < (
    SELECT
        COALESCE(SUM(nominal), 0)
    FROM
        Pembayaran
    WHERE
        tagihan_id = OLD.id
) BEGIN
SELECT
    RAISE (
        ABORT,
        'Nominal final tidak boleh lebih kecil daripada nominal terbayar'
    );

END;