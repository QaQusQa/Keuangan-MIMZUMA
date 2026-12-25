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

export const api = {
  daftarSiswa: (cari = '') => invoke<Siswa[]>('daftar_siswa', { cari }),
  simpanSiswa: (data: InputSiswa) => invoke<number>('simpan_siswa', { data }),
  setSiswaAktif: (id: number, status: boolean) =>
    invoke<void>('set_siswa_aktif', { id, status })
}
