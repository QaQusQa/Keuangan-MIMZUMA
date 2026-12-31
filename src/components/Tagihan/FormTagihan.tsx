import { useState, type SubmitEvent } from 'react'

import { api } from '../../helpers/api'
import {
  bacaDariRupiah,
  ubahTanggalLokal,
  ketikNominal,
  tanggal,
  bulanTahun
} from '../../helpers/format'
import { useData } from '../../hooks/useData'
// const IURAN_PEMBANGUNAN = {nama : "iuran_pembangunan", nominal_final: 500000, jatuh_tempo : 31/12/2027}
// const IURAN_BUlANAN = {nama : "iuran_bulanan", nominal_final: 100000, jatuh_tempo: 1/{bulan_selanjutnya}/2027}
type Props = { peubah: () => void }

// const IURAN_PEMBANGUNAN = {nama : "iuran_pembangunan", nominal_final: 500000, jatuh_tempo : 31/12/2027}
// const IURAN_BUlANAN = {nama : "iuran_bulanan", nominal_final: 100000, jatuh_tempo: 1/{bulan_selanjutnya}/2027}

const IURAN_TETAP = {
  bulanan: {
    nominal: '50000',
    label: 'Iuran bulanan',
    keterangan: (d: Date) => `Iuran bulanan ${bulanTahun.format(d)}`,
    batas: (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0)
  },
  pembangunan: {
    nominal: '500000',
    label: 'Iuran pembangunan',
    keterangan: (d: Date) => `Iuran pembangunan ${d.getFullYear()}`,
    batas: (d: Date) => new Date(d.getFullYear(), 11, 31)
  }
}

type Jenis = keyof typeof IURAN_TETAP | ''

function FormTagihan({ peubah }: Props) {
  const [galat, setGalat] = useState('')
  const { data: siswa, galat: galatMuat } = useData(() => api.daftarSiswa(), [])
  const siswaAktif = siswa?.filter((s) => s.status_aktif) ?? []

  const [siswaID, setSiswaID] = useState('')
  const [nominal, setNominal] = useState('')
  const [tempo, setTempo] = useState(ubahTanggalLokal())
  const [keterangan, setKeterangan] = useState('')

  const [jenis, setJenis] = useState<Jenis>('')

  async function simpan(e: SubmitEvent) {
    e.preventDefault()
    const nominal_final = bacaDariRupiah(nominal)
    if (siswaID === '') return setGalat('Pilih siswa dulu')
    if (nominal_final === null) return setGalat('Nominal harus angka bulat')

    try {
      await api.simpanTagihan({
        id: null,
        siswa_id: Number(siswaID),
        keterangan,
        nominal_final,
        jatuh_tempo: tempo
      })
      setSiswaID('')
      setKeterangan('')
      setNominal('')
      setTempo('')
      peubah()
    } catch (e) {
      console.log(setGalat(String(e)))
    }
  }

  function gantiTempo(iso: string) {
    setTempo(iso)
    if (jenis !== '' && iso !== '')
      setKeterangan(IURAN_TETAP[jenis].keterangan(new Date(iso + 'T00:00')))
  }

  function pilih(j: Jenis) {
    setJenis(j)
    if (j === '') {
      setKeterangan('')
      setNominal('')
      setTempo('')
      return
    }

    const iuran = IURAN_TETAP[j]
    const batas = iuran.batas(new Date())

    setKeterangan(iuran.keterangan(batas))
    setNominal(iuran.nominal)
    setTempo(ubahTanggalLokal(batas))
  }

  if (siswaAktif.length === 0) {
    return (
      <div className="form-baris">
        <p className="self-center">
          Belum ada siswa aktif. Tambahkan siswa sebelum membuat tagihan
        </p>
        <button className="tombol-utama">Tambah Siswa</button>
      </div>
    )
  }

  return (
    <>
      <form onSubmit={simpan} className="form-baris">
        <label className="label basis-38">
          Siswa
          <select
            value={siswaID}
            onChange={(e) => setSiswaID(e.target.value)}
            className="masukan "
          >
            <option value="">Pilih Siswa</option>
            {siswaAktif?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama} - {s.kelas}
              </option>
            ))}
          </select>
        </label>
        <div className="label basis-45 flex-1">
          <label htmlFor="keterangan">Keterangan</label>
          <div className="flex gap-1.5">
            <select
              onChange={(e) => pilih(e.target.value as Jenis)}
              value={jenis}
              className="masukan flex-none"
            >
              <option value="">Ketik sendiri</option>
              {Object.entries(IURAN_TETAP).map(([k, v]) => (
                <option value={k} key={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <input
              id="keterangan"
              value={keterangan}
              onChange={(e) => {
                setKeterangan(e.target.value)
                setJenis('')
              }}
              className="masukan flex-1"
            />
          </div>
        </div>
        <label className="label basis-38">
          Nominal
          <input
            value={nominal}
            onChange={(e) => setNominal(ketikNominal(e.target.value))}
            className="masukan angka"
            placeholder="200.0000"
          />
        </label>
        <label className="label basis-38">
          Jatuh Tempo
          <span className="relative">
            <input
              type="date"
              value={tempo}
              onChange={(e) => gantiTempo(e.target.value)}
              className="peer masukan w-full focus:text-tinta text-transparent"
            />
            <span className="pointer-events-none left-2 absolute inset-y-0 flex items-center peer-focus:hidden text-tintas">
              {tempo && tanggal(tempo)}
            </span>
          </span>
        </label>
        <button className="tombol-utama">Simpan Iuran</button>
        {(galat || galatMuat) && (
          <p role="alert" className="galat basis-full">
            {galat || galatMuat}
          </p>
        )}
      </form>
    </>
  )
}

export default FormTagihan
