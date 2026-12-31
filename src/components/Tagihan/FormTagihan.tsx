import { useState, type SubmitEvent, type KeyboardEvent } from 'react'

import { api } from '../../helpers/api'
import {
  bacaDariRupiah,
  ubahTanggalLokal,
  ketikNominal,
  tanggal,
  bulanTahun
} from '../../helpers/format'
import { useData } from '../../hooks/useData'

type Props = { peubah: () => void }

const SEMUA = 'semua'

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
  const [bukaDaftar, setBukaDaftar] = useState(false)
  const [cari, setCari] = useState('')
  const [sorot, setSorot] = useState(0)
  const [pesan, setPesan] = useState('')

  const kata = siswaID === '' ? cari.trim().toLowerCase() : ''
  const pilihan = [
    { id: SEMUA, teks: `Semua siswa aktif (${siswaAktif.length})` },
    ...siswaAktif.map((m) => ({
      id: String(m.id),
      teks: `${m.nama} - ${m.kelas}`
    }))
  ].filter((p) => p.teks.toLowerCase().includes(kata))

  async function simpan(e: SubmitEvent) {
    e.preventDefault()
    const nominal_final = bacaDariRupiah(nominal)
    if (siswaID === '') return setGalat('Pilih siswa dulu')
    if (nominal_final === null) return setGalat('Nominal harus angka bulat')

    try {
      const isi = { keterangan, nominal_final, jatuh_tempo: tempo }
      if (siswaID === SEMUA) {
        const proses = await api.simpanKeSemuaSiswa(isi)
        const dilewati = siswaAktif.length - proses
        setPesan(
          `Iuran dibuat untuk ${proses} siswa siswi` +
            (dilewati > 0 ? `, ${dilewati} dilewati karena sudah punya` : '')
        )
      } else {
        await api.simpanTagihan({
          id: null,
          siswa_id: Number(siswaID),
          keterangan,
          nominal_final,
          jatuh_tempo: tempo
        })
      }
      setSiswaID('')
      setKeterangan('')
      setNominal('')
      setTempo('')
      setJenis('')
      setCari('')
      setGalat('')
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

  function pilihJenis(j: Jenis) {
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

  function pilihSiswa(p: { id: string; teks: string }) {
    setSiswaID(p.id)
    setCari(p.teks)
    setBukaDaftar(false)
  }

  function tombolSiswa(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!bukaDaftar) return setBukaDaftar(true)
      const arah = e.key === 'ArrowDown' ? 1 : -1
      setSorot(Math.max(0, Math.min(pilihan.length - 1, sorot + arah)))
    }
    if (e.key === 'Enter' && bukaDaftar) {
      e.preventDefault()
      if (pilihan[sorot]) pilihSiswa(pilihan[sorot])
    }
    if (e.key === 'Escape') setBukaDaftar(false)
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
        <div className="label basis-38 relative">
          <label htmlFor="siswa">Siswa</label>
          <input
            id="siswa"
            role="combobox"
            aria-expanded={bukaDaftar}
            aria-controls="daftar-siswa"
            autoComplete="off"
            value={cari}
            placeholder="Ketik nama atau pilih semua"
            onChange={(e) => {
              setCari(e.target.value)
              setSiswaID('')
              setSorot(0)
              setBukaDaftar(true)
            }}
            onFocus={(e) => e.target.select()}
            onClick={() => {
              setSorot(0)
              setBukaDaftar(true)
            }}
            onBlur={() => setBukaDaftar(false)}
            onKeyDown={tombolSiswa}
            className="masukan"
          />
          {bukaDaftar && (
            <ul
              id="daftar-siswa"
              role="listbox"
              onMouseDown={(e) => e.preventDefault()}
              className="absolute inset-x-0 top-full z-10 mt-1 max-h-60 overflow-auto rounded-md border border-garis bg-kertas py-1 text-sm text-tinta shadow-lg"
            >
              {pilihan.map((p, i) => (
                <li
                  key={p.id}
                  role="option"
                  aria-selected={p.id === siswaID}
                  ref={(el) => {
                    if (i === sorot) el?.scrollIntoView({ block: 'nearest' })
                  }}
                  onMouseMove={() => setSorot(i)}
                  onClick={() => pilihSiswa(p)}
                  className={`px-2 py-1.5 ${i === sorot ? 'bg-latar' : ''} ${p.id === SEMUA ? 'font-semibold' : ''}`}
                >
                  {p.teks}
                </li>
              ))}
              {pilihan.length === 0 && (
                <li className="px-2 py-1.5 text-redup">
                  Siswa tidak ditemukan
                </li>
              )}
            </ul>
          )}
        </div>
        <div className="label basis-45 flex-1">
          <label htmlFor="keterangan">Keterangan</label>
          <div className="flex gap-1.5">
            <select
              onChange={(e) => pilihJenis(e.target.value as Jenis)}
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
              className="peer masukan w-full focus:text-tinta text-transparent border-tinta"
            />
            <span className="pointer-events-none left-2 absolute inset-y-0 flex items-center peer-focus:hidden text-tintas">
              {tempo && tanggal(tempo)}
            </span>
          </span>
        </label>
        <button className="tombol-utama">
          {siswaID === SEMUA
            ? `Simpan untuk ${siswaAktif.length}`
            : `Simpan Iuran`}
        </button>
        {pesan && (
          <p role="status" className="basis-full text-hijau">
            {pesan}
          </p>
        )}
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
