import { useState } from 'react'

import { api, Tagihan } from '../../helpers/api'
import { useData } from '../../hooks/useData'
import { bacaDariRupiah, ubahKeRupiah } from '../../helpers/format'
import EditSel from '../Sel/EditSel'

type Props = {
  versi: number
  terpilih: number | null
  setTerpilih: (id: number) => void
  peubah: () => void
}

const LABEL_STATUS = {
  belum: 'Belum bayar',
  dicicil: 'Dicicil',
  lunas: 'Lunas',
  terlambat: 'Terlambat',
  keringanan: 'Keringanan'
}

function TabelTagihan({ versi, terpilih, setTerpilih, peubah }: Props) {
  const [cari, setCari] = useState('')
  const [status, setStatus] = useState('')
  const [halaman, setHalaman] = useState(0)

  const { data, galat } = useData(
    () =>
      api.daftarTagihan({
        cari,
        status,
        urut: 'jatuh_tempo',
        menurun: true,
        halaman
      }),
    [cari, status, halaman, versi]
  )

  async function ubah(t: Tagihan, perubahan: Partial<Tagihan>) {
    const { id, siswa_id, keterangan, nominal_final, jatuh_tempo } = {
      ...t,
      ...perubahan
    }

    await api.simpanTagihan({
      id,
      siswa_id,
      keterangan,
      nominal_final,
      jatuh_tempo
    })
    peubah()
  }

  return (
    <>
      <div className="bar">
        <input
          type="search"
          value={cari}
          onChange={(e) => {
            setCari(e.target.value)
            setHalaman(0)
          }}
          placeholder="Cari nama, kelas, atau keterangan"
          className="masukan basis-75"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setHalaman(0)
          }}
          className="masukan"
        >
          <option value="">Semua Status</option>
          {Object.entries(LABEL_STATUS).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {galat && (
        <p role="alert" className="galat">
          {galat}
        </p>
      )}

      <div className="gulung">
        {!data && !galat && <p>Memuat</p>}

        {data && data.jumlah > 0 && (
          <table className="tabel">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Keterangan</th>
                <th>Jatuh Tempo</th>
                <th className="angka">Nominal</th>
                <th className="angka">Dibayar</th>
                <th className="angka">Sisa</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.baris.map((b) => (
                <tr
                  key={b.id}
                  className={b.id === terpilih ? 'terpilih' : ''}
                  onClick={() => setTerpilih(b.id)}
                >
                  <td>
                    <button className="block text-left font-semibold">
                      {b.nama}
                    </button>
                    <small className="text-xs text-redup">
                      {[b.kelas, !b.status_aktif && 'nonaktif']
                        .filter(Boolean)
                        .join(',')}
                    </small>
                  </td>
                  <EditSel
                    label="Keterangan"
                    awal={b.keterangan}
                    tampil={b.keterangan}
                    penyimpan={(keterangan) => ubah(b, { keterangan })}
                  />
                  <EditSel
                    label="Jatuh Tempo"
                    awal={b.jatuh_tempo}
                    tampil={b.jatuh_tempo}
                    tipe="date"
                    penyimpan={(jatuh_tempo) => ubah(b, { jatuh_tempo })}
                  />
                  <EditSel
                    label="Nominal Final"
                    awal={ubahKeRupiah(b.nominal_final)}
                    tampil={String(b.nominal_final)}
                    angka
                    penyimpan={async (teks) => {
                      const nominal_final = bacaDariRupiah(teks)
                      if (nominal_final === null)
                        throw 'Isi nominal wajib angka bulat'
                      await ubah(b, { nominal_final })
                    }}
                  />
                  <td className="angka">
                    {ubahKeRupiah(b.nominal_final - b.sisa)}
                  </td>
                  <td className="angka font-semibold">
                    {ubahKeRupiah(b.sisa)}
                  </td>
                  <td
                    className={`status-${b.status} px-2 py-px text-xm font-semibold whitespace-nowrap text-kertas`}
                  >
                    {LABEL_STATUS[b.status]}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3}>Total {data?.jumlah}</td>
                <td className="angka">{ubahKeRupiah(data?.total_tagihan)}</td>
                <td className="angka">{ubahKeRupiah(data?.total_dibayar)}</td>
                <td className="angka">
                  {ubahKeRupiah(data?.total_tagihan - data?.total_dibayar)}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </>
  )
}

export default TabelTagihan
