import { useState, type SubmitEvent } from 'react'

import { useData } from '../../hooks/useData'
import { api } from '../../helpers/api'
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

function PanelTagihan({ id, versi, penutup, peubah }: Props) {
  const [galatSimpan, setGalatSimpan] = useState('')
  const [tanggalBayar, setTanggalBayar] = useState(ubahTanggalLokal())
  const [nominal, setNominal] = useState('')
  const [catatan, setCatatan] = useState('')

  const { data, galat } = useData(() => api.detailTagihan(id), [id, versi])

  async function simpan(e: SubmitEvent) {
    e.preventDefault()
    const n = bacaDariRupiah(nominal)
    if (n == null)
      return setGalatSimpan(
        'Nominal tidak boleh kosong dan harus bilangan bulat'
      )
    try {
      await api.simpanPembayaran({
        id: null,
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

  async function hapus(pembayaranId: number) {
    try {
      await api.hapusPembayaran(pembayaranId)
      setGalatSimpan('')
      peubah()
    } catch (e) {
      setGalatSimpan(String(e))
    }
  }

  return (
    <>
      <aside>
        <button onClick={penutup}>Tutup</button>
        {galatSimpan && <p role="alert">{galatSimpan}</p>}
        {data && (
          <>
            <h2>{data.tagihan.nama}</h2>
            <p>
              {data.tagihan.keterangan}, jatuh tempo{' '}
              {tanggal(data.tagihan.jatuh_tempo)}
            </p>
            <p>Sisa</p>

            {data.tagihan.sisa > 0 && (
              <form onSubmit={simpan}>
                <label htmlFor="">
                  Nominal Bayar
                  <input
                    value={nominal}
                    onChange={(e) => setNominal(e.target.value)}
                  />
                  <button onClick={() => setNominal(String(data.tagihan.sisa))}>
                    Sisa
                  </button>
                </label>
                <label htmlFor="">
                  Tanggal Bayar
                  <input
                    type="date"
                    value={tanggalBayar}
                    onChange={(e) => setTanggalBayar(e.target.value)}
                  />
                </label>
                <label htmlFor="">
                  Catatan
                  <input
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                  />
                </label>
                <button>Simpan Pembayaran</button>
              </form>
            )}
            {galat && <p role="alert">{galat}</p>}
            <h3>Riwayat Pembayaran</h3>
            {data.pembayaran.length === 0 && <p>Belum ada pembayaran</p>}
            <ul>
              {data.pembayaran.map((d) => (
                <li key={d.id}>
                  {tanggal(d.tanggal)} {ubahKeRupiah(d.nominal)} {d.catatan}{' '}
                  <button onClick={() => hapus(id)}>Hapus</button>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </>
  )
}

export default PanelTagihan
