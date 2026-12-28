import { useState, type SubmitEvent } from 'react'

import { useData } from '../../hooks/useData'
import { api, Pembayaran } from '../../helpers/api'
import {
  ubahTanggalLokal,
  tanggal,
  ubahKeRupiah,
  bacaDariRupiah
} from '../../helpers/format'

type Props = {
  id: number
  versi: number
  penutup: () => void
  peubah: () => void
}

const LABEL_STATUS = {
  belum: 'Belum bayar',
  dicicil: 'Dicicil',
  lunas: 'Lunas',
  terlambat: 'Terlambat',
  keringanan: 'Keringanan'
}

const PANEL =
  'flex w-76 flex-none flex-col gap-3.5 overflow-y-auto p-4 border border-garis border-l'

function PanelTagihan({ id, versi, penutup, peubah }: Props) {
  const [galatSimpan, setGalatSimpan] = useState('')
  const [tanggalBayar, setTanggalBayar] = useState(ubahTanggalLokal())
  const [nominal, setNominal] = useState('')
  const [catatan, setCatatan] = useState('')
  const [diedit, setDiedit] = useState<number | null>(null)
  const [konfirmasi, setKonfirmasi] = useState<number | null>(null)

  const { data, galat } = useData(() => api.detailTagihan(id), [id, versi])

  //   const dibayar = data?.tagihan.nominal_final - data?.tagihan.sisa
  //   const persentase =
  //     data?.tagihan.nominal_final > 0
  //       ? Math.floor((dibayar / data?.tagihan.nominal_final) * 100)
  //       : 100

  function edit(p: Pembayaran) {
    setDiedit(p.id)
    setTanggalBayar(p.tanggal)
    setNominal(String(p.nominal))
    setCatatan(p.catatan)
    setGalatSimpan('')
  }

  async function simpan(e: SubmitEvent) {
    e.preventDefault()
    const n = bacaDariRupiah(nominal)
    if (n == null)
      return setGalatSimpan(
        'Nominal tidak boleh kosong dan harus bilangan bulat'
      )
    try {
      await api.simpanPembayaran({
        id: diedit,
        tagihan_id: id,
        tanggal: tanggalBayar,
        nominal: n,
        catatan: catatan
      })
      setTanggalBayar('')
      setNominal('')
      setCatatan('')
      peubah()
    } catch (e) {
      setGalatSimpan(String(e))
    }
  }

  async function hapus(p: Pembayaran) {
    try {
      await api.hapusPembayaran(p.id)
      setGalatSimpan('')
      peubah()
    } catch (e) {
      setGalatSimpan(String(e))
    }
  }

  if (!data) {
    return (
      <>
        <aside className={PANEL}>
          {galat && (
            <p role="alert" className="galat">
              {galat}
            </p>
          )}
        </aside>
      </>
    )
  }

  return (
    <>
      <aside className={PANEL}>
        <header>
          <div>
            <h2>{data.tagihan.nama}</h2>
            <p>
              {data.tagihan.keterangan}, jatuh tempo{' '}
              {tanggal(data.tagihan.jatuh_tempo)}
            </p>
          </div>
          <button onClick={penutup} className="tombol-polos">
            Tutup
          </button>
        </header>
        <div className="grid grid-cols-[1fr_auto] items-center gap-1">
          <span className="col-span-2 text-redup">Sisa</span>
          <strong className="text-2xl tabular-nums">
            {ubahKeRupiah(data.tagihan.sisa)}
          </strong>
          <span
            className={`status-${data.tagihan.status} inline-block text-xs font-semibold whitespace-nowrap px-2 rounded-full`}
          >
            {LABEL_STATUS[data.tagihan.status]}
          </span>
          <progress
            className="kemajuan col-span-2"
            max={data.tagihan.nominal_final}
            value={nominal}
          />
          <small className="col-span-2">
            Terbayar{' '}
            {ubahKeRupiah(data.tagihan.nominal_final - data.tagihan.sisa)} dari{' '}
            {ubahKeRupiah(data.tagihan.nominal_final)}
          </small>
        </div>

        {(data.tagihan.sisa > 0 || diedit !== null) && (
          <form
            onSubmit={simpan}
            className="flex flex-col gap-2 rounded-lg bg-latar p-3"
          >
            <label className="label">
              Nominal Bayar
              <input
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                className="masukan angka flex-1"
              />
              {diedit === null && (
                <button
                  onClick={() => setNominal(String(data.tagihan.sisa))}
                  className="tombol"
                >
                  Sisa
                </button>
              )}
            </label>
            <label className="label">
              Tanggal Bayar
              <input
                type="date"
                value={tanggalBayar}
                onChange={(e) => setTanggalBayar(e.target.value)}
                className="masukan"
              />
            </label>
            <label className="label">
              Catatan (boleh kosong)
              <input
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className="masukan"
              />
            </label>
            <button className="tombol-utama">Simpan Pembayaran</button>
            <button className="tombol">Batal</button>
          </form>
        )}
        {galat && (
          <p role="alert" className="galat">
            {galat}
          </p>
        )}
        {galatSimpan && (
          <p role="alert" className="galat">
            {galatSimpan}
          </p>
        )}
        <h3>Riwayat Pembayaran</h3>
        {data.pembayaran.length === 0 && (
          <p className="text-redup">Belum ada pembayaran</p>
        )}
        <ul>
          {data.pembayaran.map((d) => (
            <li
              key={d.id}
              className={`grid grid-cols-[1fr_auto] gap-x-2 border-b border-garis px-1 py-2 ${d.id === diedit ? 'terpilih' : ''}`}
            >
              <span>{tanggal(d.tanggal)}</span>
              <strong className="tabular-nums">
                {ubahKeRupiah(d.nominal)}
              </strong>
              {d.catatan && <small>{d.catatan}</small>}
              <span>
                <button onClick={() => edit(d)} className="tombol-polos">
                  Ubah
                </button>
                <button
                  className="tombol-polos tombol-bahaya"
                  onBlur={() => setKonfirmasi(null)}
                  onClick={() => hapus(d)}
                >
                  {konfirmasi === d.id ? 'Yakin hapus?' : 'Hapus'}
                </button>
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </>
  )
}

export default PanelTagihan
