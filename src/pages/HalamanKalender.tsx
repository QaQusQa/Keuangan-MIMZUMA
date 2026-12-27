import { useState } from 'react'

import { Acara, api } from '../helpers/api'
import { ubahKeRupiah, ubahTanggalLokal } from '../helpers/format'
import { useData } from '../hooks/useData'

type Props = {
  versi: number
  terpilih: number | null
  setTerpilih: (id: number) => void
}

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
const MAKS_ACARA = 3
const namaBulan = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric'
})

const FOKUS =
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-800'
const ACARA = `flex flex-wrap justify-between gap-x-1.5 rounded border px-1.5 py-0.5 text-left text-xs hover:border-current hover:bg-white hover:text-slate-900 ${FOKUS}`

function HalamanKalender({ versi, terpilih, setTerpilih }: Props) {
  const [awal, setAwal] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  )
  const bulan = ubahTanggalLokal(awal).slice(0, 7)
  const { data, galat } = useData(() => api.kalender(bulan), [bulan, versi])

  const [hari, setHari] = useState('')
  const perhari = new Map<string, Acara[]>()
  for (const a of data ?? [])
    perhari.set(a.tanggal, [...(perhari.get(a.tanggal) ?? []), a])

  const mulaiSenin = (awal.getDay() + 6) % 7
  const jumlahHari = new Date(
    awal.getFullYear(),
    awal.getMonth() + 1,
    0
  ).getDate()

  const geser = (n: number) =>
    setAwal(new Date(awal.getFullYear(), awal.getMonth() + n, 1))

  return (
    <>
      <section>
        <header>
          <h1>{namaBulan.format(awal)}</h1>
          <button onClick={() => geser(-1)}>Sebelumnya</button>
          <button
            onClick={() =>
              setAwal(
                new Date(new Date().getFullYear(), new Date().getMonth(), 1)
              )
            }
          >
            Hari ini
          </button>
          <button onClick={() => geser(1)}>Berikutnya</button>
          <p>
            <span>Jatuh tempo (sisa)</span>
            <span>Pembayaran masuk</span>
          </p>
        </header>
        {galat && <p role="alert">{galat}</p>}
        <div className="border border-slate-200 flex-1 rounded-lg min-h-0">
          <div className="grid min-h-full auto-rows-[minmax(92px, auto)] grid-cols-7 grid-rows-[max-content]">
            {HARI.map((h) => (
              <div key={h}>{h}</div>
            ))}
            {Array.from({ length: mulaiSenin }, (_, i) => (
              <div
                key={`k${i}`}
                className="border-r border-b border-slate-200 bg-slate-200"
              />
            ))}
            {Array.from({ length: jumlahHari }, (_, i) => {
              const iso = `${bulan}-${String(i + 1).padStart(2, '0')}`
              const acara = perhari.get(iso) ?? []
              const tampil = hari === iso ? acara : acara.slice(0, MAKS_ACARA)
              return (
                <div
                  key={iso}
                  className="flex flex-col gap-1 border-r border-b border-slate-200 p-1.5"
                >
                  <time dateTime={iso}>{i + 1}</time>
                  {tampil.map((t, m) => (
                    <button
                      key={m}
                      className="bg-red-500"
                      onClick={() => setTerpilih(t.tagihan_id)}
                    >
                      <span className="font-semibold">{t.nama}</span>
                      <span className="tabular-nums">
                        {t.jenis === 'tempo' && t.status === 'lunas'
                          ? 'lunas'
                          : ubahKeRupiah(t.nominal)}
                      </span>
                    </button>
                  ))}
                  {acara.length > MAKS_ACARA && (
                    <button onClick={() => setHari(hari === iso ? '' : iso)}>
                      {hari === iso
                        ? 'Ringkas'
                        : `${acara.length - MAKS_ACARA} hari lagi`}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}

export default HalamanKalender
