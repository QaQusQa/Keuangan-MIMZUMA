import { useState } from 'react'
import { api, type Log } from '../helpers/api'
import { useData } from '../hooks/useData'
import { tanggal, ubahKeRupiah, waktu } from '../helpers/format'

import NavigasiHalaman from './NavigasiHalaman'

type Data = Record<string, string | number>

const LABEL: Record<string, string> = {
  siswa: 'Siswa',
  kelas: 'Kelas',
  kontak: 'Kontak',
  keterangan: 'Keterangan',
  nominal_final: 'Nominal final',
  jatuh_tempo: 'Jatuh tempo',
  tanggal: 'Tanggal bayar',
  nominal: 'Nominal bayar',
  catatan: 'Catatan'
}

const WARNA_AKSI: Record<Log['aksi'], string> = {
  tambah: 'text-hijau',
  ubah: 'text-biru',
  hapus: 'text-merah'
}

type Props = { versi: number }

const KOSONG = { tabel: '', aksi: '', halaman: 0 }

function tampil(kunci: string, nilai: string | number) {
  if (kunci.startsWith('nominal')) return ubahKeRupiah(Number(nilai))
  if (kunci === 'tanggal' || kunci === 'jatuh_tempo')
    return tanggal(String(nilai))
  if (kunci === 'aktif') return nilai ? 'ya' : 'tidak'

  return String(nilai) || 'kosong'
}

function Perubahan({ log }: { log: Log }) {
  const lama: Data | null = log.data_lama && JSON.parse(log.data_lama)
  const baru: Data | null = log.data_baru && JSON.parse(log.data_baru)
  const isi = (baru ?? lama)!

  const kolom = Object.keys(isi).filter((f) =>
    lama && baru ? lama[f] !== baru[f] : f !== 'siswa' && isi[f] !== ''
  )

  return (
    <>
      <dl className="flex flex-wrap gap-x-4.5 gap-y-0.5">
        {kolom.map((k) => (
          <div key={k} className="flex gap-1">
            <dt className="text-redup">{LABEL[k] ?? k}</dt>
            <dd>
              {lama && <del className="text-redup">{tampil(k, lama[k])}</del>}
              {lama && baru && ' → '}
              {baru && <ins className="no-underline">{tampil(k, baru[k])}</ins>}
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function HalamanLog({ versi }: Props) {
  const [filter, setFilter] = useState(KOSONG)
  const { data, galat } = useData(
    () => api.daftarLog(filter.tabel, filter.aksi, filter.halaman),
    [filter, versi]
  )
  return (
    <>
      <section className="isi">
        <header className="bar">
          <h1 className="mr-2">Log</h1>
          <select
            aria-label="Data"
            value={filter.tabel}
            onChange={(e) => setFilter({ ...filter, tabel: e.target.value })}
            className="masukan"
          >
            <option value="">Semua Data</option>
            <option value="siswa">Siswa</option>
            <option value="tagihan">Tagihan</option>
            <option value="pembayaran">Pembayaran</option>
          </select>
          <select
            aria-label="Aksi"
            value={filter.aksi}
            onChange={(e) => setFilter({ ...filter, aksi: e.target.value })}
            className="masukan"
          >
            <option value="">Semua Aksi</option>
            <option value="tambah">Tambah</option>
            <option value="hapus">Hapus</option>
            <option value="ubah">Ubah</option>
          </select>
        </header>
        {galat && (
          <p role="alert" className="galat">
            {galat}
          </p>
        )}
        <div className="gulung">
          <table className="tabel">
            <thead>
              <tr>
                <td>Waktu</td>
                <td>Aksi</td>
                <td>Siswa</td>
                <td>Perubahan</td>
              </tr>
            </thead>
            <tbody>
              {data?.baris.map((b) => (
                <tr key={b.id} className="align-top">
                  <td className="whitespace-nowrap">{waktu(b.waktu)}</td>
                  <td className="whitespace-nowrap">
                    <span className={`${WARNA_AKSI[b.aksi]} font-semibold`}>
                      {b.aksi}
                    </span>{' '}
                    {b.tabel === 'Tagihan' ? 'Infaq' : b.tabel}
                  </td>
                  <td className="whitespace-nowrap">
                    {JSON.parse((b.data_baru ?? b.data_lama)!).siswa}
                  </td>
                  <td>
                    <Perubahan log={b} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data?.jumlah === 0 && (
            <p role="alert" className="kosong">
              Belum ada perubahan tercatat
            </p>
          )}
        </div>
        {data && (
          <NavigasiHalaman
            halaman={filter.halaman}
            jumlah={data.jumlah}
            perHalaman={data.per_halaman}
            pindahHalaman={(halaman) => setFilter({ ...filter, halaman })}
          />
        )}
      </section>
    </>
  )
}
export default HalamanLog
