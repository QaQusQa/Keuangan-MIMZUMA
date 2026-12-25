import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, type Siswa } from '../helpers/api'

type Props = { versi: number; halBerubah: (versi: number) => void }
const KOSONG = { nama: '', kelas: '', kontak: '' }

function HalamanSiswa() {
  const [versi, setVersi] = useState(0)
  const [siswa, setSiswa] = useState<Siswa[] | null>(null)
  const [galatMuat, setGalatMuat] = useState('')

  const [nama, setNama] = useState('')
  const [kelas, setKelas] = useState('')
  const [kontak, setKontak] = useState('')

  const [galatSimpan, setGalatSimpan] = useState('')

  useEffect(() => {
    let batal = false
    async function muat() {
      try {
        const hasil = await api.daftarSiswa('')
        if (batal) return
        setSiswa(hasil)
        setGalatMuat('')
      } catch (e) {
        setGalatMuat(String(e))
        console.log(e)
      }
    }
    muat()

    return () => {
      batal = true
    }
  }, [versi])

  async function simpan(e: FormEvent) {
    e.preventDefault()
    try {
      await api.simpanSiswa({ id: null, nama, kelas, kontak })
      setNama('')
      setKelas('')
      setKontak('')
      setVersi((v) => v + 1)
    } catch (e) {
      setGalatSimpan(String(e))
    }
  }

  return (
    <>
      <section>
        <header>
          <h1>Siswa</h1>
          <input type="search" />
        </header>
        <form onSubmit={simpan}>
          <label>
            Nama
            <input
              className="bg-amber-600"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          </label>
          <label>
            Kelas
            <input
              className="bg-blue-800"
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
            />
          </label>
          <label>
            Kontak
            <input
              className="bg-red-500"
              value={kontak}
              onChange={(e) => setKontak(e.target.value)}
            />
          </label>
          <button>Tambah Siswa</button>
        </form>
        {galatMuat && <p role="alert">{galatMuat}</p>}
        {!siswa && !galatMuat && <p>Memuat ....</p>}
        {siswa?.length === 0 && <p>Belum ada siswa</p>}
        {siswa && siswa.length > 0 && (
          <div className="flex-1">
            <table className="w-full border-separate">
              <thead className="bg-green-500">
                <tr>
                  <th>Nama</th>
                  <th>Kelas</th>
                  <th>Kontak</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {siswa?.map((s) => (
                  <tr key={s.id} className="bg-yellow-300 text-black">
                    <td>{s.nama}</td>
                    <td>{s.kelas}</td>
                    <td>{s.kontak}</td>
                    <td>{s.status_aktif}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

export default HalamanSiswa
