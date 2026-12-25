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

export const api = {
  daftarSiswa: (cari = '') => invoke<Siswa[]>('daftar_siswa', { cari }),
  simpanSiswa: (data: InputSiswa) => invoke<number>('simpan_siswa', { data }),
  setSiswaAktif: (id: number, status: boolean) =>
    invoke<void>('set_siswa_aktif', { id, status }),
  daftarLog: (tabel: string, aksi: string, halaman: number) =>
    invoke<DaftarLog>('daftar_log', { tabel, aksi, halaman })
}
