use calamine::{Data, Reader, Xlsx};
use std::io::Cursor;

use crate::db::{self, Hasil, InputSiswa};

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


pub fn baca_excel(isi: &[u8]) -> Hasil<Vec<InputSiswa>> {
    let mut buku = Xlsx::new(Cursor::new(isi)).map_err(|_| "File tidak bisa dibaca, formatnya wajib .xlsx")?;
    
}