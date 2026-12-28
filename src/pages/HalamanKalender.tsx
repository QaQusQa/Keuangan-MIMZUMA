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

function warnaAcara(a: Acara, dipilih: boolean) {
  if (dipilih) return 'border-current text-tinta bg-kertas'
  if (a.jenis === 'bayar') return 'border-transparent text-hijau bg-kertas'
  return `border-transparent bg-kertas status-${a.status === 'dicicil' ? 'belum' : a.status}`
}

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

  const hariIni = ubahTanggalLokal()

  return (
    <>
      <section className="isi">
        <header className="bar">
          <h1 className="min-w-42 mr-2">{namaBulan.format(awal)}</h1>
          <button onClick={() => geser(-1)} className="tombol">
            Sebelumnya
          </button>
          <button
            onClick={() =>
              setAwal(
                new Date(new Date().getFullYear(), new Date().getMonth(), 1)
              )
            }
            className="tombol"
          >
            Hari ini
          </button>
          <button onClick={() => geser(1)} className="tombol">
            Berikutnya
          </button>
          <p className="ml-auto flex gap-3.5 text-xs text-redup">
            <span className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-xs border border-kuning bg-kuning-muda" />
              Jatuh tempo (sisa)
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-xs bg-biru" />
              Pembayaran masuk
            </span>
          </p>
        </header>
        {galat && (
          <p role="alert" className="galat">
            {galat}
          </p>
        )}
        <div className="gulung">
          <div className="grid min-h-full auto-rows-[minmax(92px, auto)] grid-cols-7 grid-rows-[max-content]">
            {HARI.map((h) => (
              <div
                key={h}
                className="sticky top-0 border-b border-garis bg-latar font-semibold px-2 py-1.5"
              >
                {h}
              </div>
            ))}
            {Array.from({ length: mulaiSenin }, (_, i) => (
              <div
                key={`k${i}`}
                className="border-r border-b border-garis bg-latar"
              />
            ))}
            {Array.from({ length: jumlahHari }, (_, i) => {
              const iso = `${bulan}-${String(i + 1).padStart(2, '0')}`
              const acara = perhari.get(iso) ?? []
              const tampil = hari === iso ? acara : acara.slice(0, MAKS_ACARA)
              return (
                <div
                  key={iso}
                  className="flex flex-col gap-1 border-r border-b border-garis p-1.5"
                >
                  <time
                    dateTime={iso}
                    className={`self-start text-xs tabular-nums ${iso === hariIni ? 'rounded-full px-1.5 bg-biru font-semibold text-kertas' : ''}`}
                  >
                    {i + 1}
                  </time>
                  {tampil.map((t, m) => (
                    <button
                      key={m}
                      className={`flex flex-wrap justify-between gap-x-1.5 rounded border text-left text-xs px-1.5 py-0.5 ${warnaAcara(t, t.tagihan_id === terpilih)}`}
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
                    <button
                      onClick={() => setHari(hari === iso ? '' : iso)}
                      className="tombol-polos self-start text-xs"
                    >
                      {hari === iso
                        ? 'Ringkas'
                        : `${acara.length - MAKS_ACARA} lagi`}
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
