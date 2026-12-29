use calamine::{Data, Reader, Xlsx};
use std::io::Cursor;

use crate::db::{Hasil, InputSiswa};

const KOLOM: [&str; 3] = ["nama", "kelas", "kontak"];

fn teks(sel: &Data) -> String {
    sel.to_string().trim().to_string()
}

fn jumlah_kolom(baris: &[Data]) -> usize {
    baris
        .iter()
        .rposition(|sel| !teks(sel).is_empty())
        .map_or(0, |i| 1 + i)
}

fn cek_kontak(sel: &Data) -> Hasil<String> {
    let isi = teks(sel);
    if isi.is_empty() {
        return Err("Kontak wajib diisi".into());
    }

    if !matches!(sel, Data::String(_)) {
        return Err("Format kontak harus teks".into());
    }

    if !isi.chars().all(|c| c.is_ascii_digit()) {
        return Err("Kontak hanya boleh berisi angka".into());
    }

    Ok(isi)
}

pub fn baca_excel(isi: &[u8]) -> Hasil<Vec<InputSiswa>> {
    let mut buku =
        Xlsx::new(Cursor::new(isi)).map_err(|_| "File tidak bisa dibaca, formatnya wajib .xlsx")?;
    let lembar = buku
        .worksheet_range_at(0)
        .ok_or("File tidak punya sheet")?
        .map_err(|e| e.to_string())?;

    let akhir = lembar.end().ok_or("File kosong")?;
    let lembar = lembar.range((0, 0), akhir);
    let mut baris: Vec<&[Data]> = lembar.rows().collect();

    while baris.last().is_some_and(|b| jumlah_kolom(b) == 0) {
        baris.pop();
    }

    let (judul, isi) = baris.split_first().ok_or("File kosong")?;
    let n = jumlah_kolom(*judul);

    if n != KOLOM.len() {
        return Err(format!("Jumlah kolom harus 3, di file ada {n}"));
    }

    if (0..KOLOM.len()).any(|i| teks(&judul[i]).to_lowercase() != KOLOM[i]) {
        return Err("Judul kolom di baris satu harus : nama, kelas, kontak".into());
    }

    if isi.is_empty() {
        return Err("Belum ada siswa di bawah kolom".into());
    }

    let mut siswa = Vec::new();
    let mut salah = Vec::new();

    for (i, b) in isi.iter().enumerate() {
        let no = i + 2;
        match jumlah_kolom(*b) {
            0 => {
                salah.push(format!("Baris {no} kosong"));
                continue;
            }
            n if n > KOLOM.len() => {
                salah.push(format!("Baris {no} ada di luar tiga kolom"));
                continue;
            }
            _ => {}
        }
        let (nama, kelas) = (teks(&b[0]), teks(&b[1]));

        if nama.is_empty() {
            salah.push(format!("Baris {no} wajib diisi nama"));
        }
        if kelas.is_empty() {
            salah.push(format!("Baris {no} wajib diisi kelas"));
        }

        match cek_kontak(&b[2]) {
            Ok(kontak) => siswa.push(InputSiswa {
                id: None,
                nama,
                kelas,
                kontak,
            }),
            Err(pesan) => salah.push(format!("Baris {no} : {pesan}")),
        }
    }

    if salah.is_empty() {
        Ok(siswa)
    } else {
        Err(salah.join("\n"))
    }
}
