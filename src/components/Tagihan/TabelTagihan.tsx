import { useState } from 'react'
import { api } from '../../helpers/api'
import { useData } from '../../hooks/useData'
import { tanggal, ubahKeRupiah } from '../../helpers/format'

type Props = {
  versi: number
  terpilih: number | null
  setTerpilih: (id: number) => void
}

const LABEL_STATUS = {
  belum: 'Belum bayar',
  dicicil: 'Dicicil',
  lunas: 'Lunas',
  terlambat: 'Terlambat',
  keringanan: 'Keringanan'
}

function TabelTagihan({ versi, terpilih, setTerpilih }: Props) {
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

  return (
    <>
      <div>
        <input
          type="search"
          value={cari}
          onChange={(e) => {
            setCari(e.target.value)
            setHalaman(0)
          }}
          placeholder="Cari nama, kelas, atau keterangan"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setHalaman(0)
          }}
        >
          <option value="">Semua Status</option>
          {Object.entries(LABEL_STATUS).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {galat && <p role="alert">{galat}</p>}
      {!data && !galat && <p>Memuat</p>}

      {data && data.jumlah > 0 && (
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Keterangan</th>
              <th>Jatuh Tempo</th>
              <th>Nominal</th>
              <th>Dibayar</th>
              <th>Sisa</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data?.baris.map((b) => (
              <tr
                key={b.id}
                className={b.id === terpilih ? 'bg-green-400' : ''}
              >
                <td>
                  <button onClick={() => setTerpilih(b.id)}>{b.nama}</button>
                </td>
                <td>{b.keterangan}</td>
                <td>{tanggal(b.jatuh_tempo)}</td>
                <td>{ubahKeRupiah(b.nominal_final)}</td>
                <td>{ubahKeRupiah(b.nominal_final - b.sisa)}</td>
                <td>{ubahKeRupiah(b.sisa)}</td>
                <td>{LABEL_STATUS[b.status]}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>Total {data?.jumlah}</td>
              <td>{ubahKeRupiah(data?.total_tagihan)}</td>
              <td>{ubahKeRupiah(data?.total_dibayar)}</td>
              <td>{ubahKeRupiah(data?.total_tagihan - data?.total_dibayar)}</td>
            </tr>
          </tfoot>
        </table>
      )}
    </>
  )
}

export default TabelTagihan
