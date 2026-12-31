import { invoke } from '@tauri-apps/api/core'

export type Siswa = {
  id: number
  nama: string
  kelas: string
  kontak: string
  status_aktif: boolean
}
export type InputSiswa = {
  id: number | null
  nama: string
  kelas: string
  kontak: string
}

export type Log = {
  id: number
  waktu: string
  tabel: string
  aksi: 'tambah' | 'ubah' | 'hapus'
  data_lama: string | null
  data_baru: string | null
}

export type DaftarLog = {
  baris: Log[]
  jumlah: number
  per_halaman: number
}

export type statusTagihan =
  | 'belum'
  | 'dicicil'
  | 'lunas'
  | 'keringanan'
  | 'terlambat'

export type Tagihan = {
  id: number
  siswa_id: number
  nama: string
  kelas: string
  kontak: string
  status_aktif: boolean
  keterangan: string
  nominal_final: number
  jatuh_tempo: string
  sisa: number
  status: statusTagihan
}

export type InputTagihan = {
  id: number | null
  siswa_id: number
  keterangan: string
  nominal_final: number
  jatuh_tempo: string
}

export type KolomUrut =
  | 'kelas'
  | 'nama'
  | 'jatuh_tempo'
  | 'nominal_final'
  | 'dibayar'
  | 'sisa'

export type FilterTagihan = {
  cari: string
  keterangan : string
  status: string
  urut: KolomUrut
  menurun: boolean
  halaman: number
}

export type DaftarTagihan = {
  baris: Tagihan[]
  jumlah: number
  total_tagihan: number
  total_dibayar: number
  per_halaman: number
}

export type DetailTagihan = {
  tagihan: Tagihan
  pembayaran: Pembayaran[]
}

export type InputSemuaSiswa = Omit<InputTagihan, 'id' | 'siswa_id'>

export type Pembayaran = {
  id: number
  tanggal: string
  nominal: number
  catatan: string
}

export type InputPembayaran = {
  id: number | null
  tagihan_id: number
  tanggal: string
  nominal: number
  catatan: string
}

export type Acara = {
  jenis: 'tempo' | 'bayar'
  tagihan_id: number
  tanggal: string
  nama: string
  keterangan: string
  nominal: number
  status: statusTagihan
}

export const api = {
  daftarSiswa: (cari = '') => invoke<Siswa[]>('daftar_siswa', { cari }),
  simpanSiswa: (data: InputSiswa) => invoke<number>('simpan_siswa', { data }),
  setSiswaAktif: (id: number, status: boolean) =>
    invoke<void>('set_siswa_aktif', { id, status }),
  daftarLog: (tabel: string, aksi: string, halaman: number) =>
    invoke<DaftarLog>('daftar_log', { tabel, aksi, halaman }),
  daftarTagihan: (filter: FilterTagihan) =>
    invoke<DaftarTagihan>('daftar_tagihan', { filter }),
  simpanTagihan: (input: InputTagihan) =>
    invoke<number>('simpan_tagihan', { input }),
  hapusTagihan: (id: number) => invoke<void>('hapus_tagihan', { id }),
  detailTagihan: (id: number) =>
    invoke<DetailTagihan>('detail_tagihan', { id }),
  simpanPembayaran: (input: InputPembayaran) =>
    invoke<number>('simpan_pembayaran', { input }),
  simpanKeSemuaSiswa: (input: InputSemuaSiswa) =>
    invoke<number>('simpan_tagihan_semua_siswa', { input }),
  hapusPembayaran: (id: number) => invoke<void>('hapus_pembayaran', { id }),
  kalender: (bulan: String) => invoke<Acara[]>('kalender', { bulan }),
  imporDariExcel: async (file: File) =>
    invoke<number>('impor_dari_excel', {
      isi: Array.from(new Uint8Array(await file.arrayBuffer()))
    })
}
