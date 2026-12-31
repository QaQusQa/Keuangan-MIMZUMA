import { ChangeEvent, useRef, useState, type SubmitEvent } from 'react'
import { api, Siswa } from '../helpers/api'
import { useData } from '../hooks/useData'

import EditSel from '../components/Sel/EditSel'

type Props = { versi: number; peubah: () => void }
const KOSONG = { nama: '', kelas: '', kontak: '' }

function HalamanSiswa({ versi, peubah }: Props) {
  const [cari, setCari] = useState('')
  const [baru, setBaru] = useState(KOSONG)
  const [galatSimpan, setGalatSimpan] = useState('')
  const inputElement = useRef<HTMLInputElement>(null)
  const { data, galat } = useData(() => api.daftarSiswa(cari), [cari, versi])

  async function tambah(e: SubmitEvent) {
    e.preventDefault()
    try {
      await api.simpanSiswa({ id: null, ...baru })
      setBaru({ ...KOSONG, kelas: baru.kelas })
      setGalatSimpan('')
      inputElement.current?.focus()
      peubah()
    } catch (e) {
      setGalatSimpan(String(e))
    }
  }

  async function ubah(s: Siswa, perubahan: Partial<Siswa>) {
    const { id, nama, kelas, kontak } = { ...s, ...perubahan }
    try {
      await api.simpanSiswa({ id, nama, kelas, kontak })
      peubah()
    } catch (e) {
      setGalatSimpan(String(e))
    }
  }

  async function setStatus(s: Siswa) {
    try {
      await api.setSiswaAktif(s.id, !s.status_aktif)
      peubah()
    } catch (e) {
      setGalatSimpan(String(e))
    }
  }

  async function importDariExcel(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const file = input.files?.[0]

    if (!file) return
    try {
      await api.imporDariExcel(file)
      setGalatSimpan('')
      peubah()
    } catch (e) {
      setGalatSimpan(String(e))
    } finally {
      input.value = ''
    }
  }

  return (
    <>
      <section className="isi">
        <header className="bar">
          <h1 className="mr-2">Siswa</h1>
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari siswa"
            className="masukan basis-75"
          />
          <label className="ml-auto flex items-center gap-2 text-sm text-redup">
            Import dari excel .xlsx
            <input
              type="file"
              accept=".xlsx"
              onChange={importDariExcel}
              className="masukan"
            />
          </label>
        </header>
        <form onSubmit={tambah} className="form-baris">
          <label>
            Nama
            <input
              className="masukan"
              ref={inputElement}
              value={baru.nama}
              onChange={(e) => setBaru({ ...baru, nama: e.target.value })}
            />
          </label>
          <label>
            Kelas
            <input
              className="masukan"
              value={baru.kelas}
              onChange={(e) => setBaru({ ...baru, kelas: e.target.value })}
            />
          </label>
          <label>
            Kontak
            <input
              className="masukan"
              value={baru.kontak}
              onChange={(e) => setBaru({ ...baru, kontak: e.target.value })}
            />
          </label>
          <button className="tombol-utama">Tambah Siswa</button>
          {galat || (galatSimpan && <p role="alert">{galat}</p>)}
        </form>
        <div className="gulung">
          <table className="tabel">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Kelas</th>
                <th>Kontak</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((s) => (
                <tr key={s.id} className={s.status_aktif ? '' : 'text-redup'}>
                  <EditSel
                    label="Nama"
                    tampil={s.nama}
                    awal={s.nama}
                    penyimpan={(nama) => ubah(s, { nama })}
                  />
                  <EditSel
                    label="Kelas"
                    tampil={s.kelas}
                    awal={s.kelas}
                    penyimpan={(kelas) => ubah(s, { kelas })}
                  />
                  <EditSel
                    label="Kontak"
                    tampil={s.kontak}
                    awal={s.kontak}
                    penyimpan={(kontak) => ubah(s, { kontak })}
                  />
                  <td>
                    {s.status_aktif ? 'Aktif' : 'Nonaktif'}{' '}
                    <button
                      onClick={() => setStatus(s)}
                      className="tombol-polos"
                    >
                      {s.status_aktif ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data?.length === 0 && (
            <p>
              {cari
                ? 'Tidak ada siswa yang cocok'
                : 'Belum ada siswa yang ditambahkan'}
            </p>
          )}
        </div>
        {/* ADD navigasi_halaman mirip di halamanLog */}
      </section>
    </>
  )
}

export default HalamanSiswa
