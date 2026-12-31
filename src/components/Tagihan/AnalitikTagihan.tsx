import { ubahKeRupiah } from '../../helpers/format'
import { api } from '../../helpers/api'
import { useData } from '../../hooks/useData'

type Props = { versi: number; keterangan: string }

function AnalitikTagihan({ versi, keterangan }: Props) {
  const { data, galat } = useData(
    () =>
      api.daftarTagihan({
        cari: '',
        status: '',
        keterangan,
        urut: 'jatuh_tempo',
        menurun: true,
        halaman: 0
      }),
    [versi]
  )

  const total = data?.total_tagihan ?? 0
  const dibayar = data?.total_dibayar ?? 0
  const sisa = total - dibayar

  const persentase = total > 0 ? (dibayar / total) * 100 : 0

  if (galat)
    return (
      <p role="alert" className="galat">
        {galat}
      </p>
    )

  return (
    <>
      <section className="flex items-center border border-garis bg-kertas px-4 py-3 gap-x-10 gap-y-3 rounded-lg">
        <svg
          viewBox="0 0 66 66"
          role="img"
          className="size-30 flex-none rotate-90"
        >
          <circle
            cx={33}
            cy={33}
            r={32}
            strokeWidth={1}
            className="fill-merah"
          />
          <circle
            cx={33}
            cy={33}
            r={16}
            strokeWidth={32}
            pathLength={100}
            strokeDasharray={`${persentase} 100`}
            fill="none"
            className="stroke-biru transition-[stroke-dasharray]"
          />
        </svg>
        <dl className="flex flex-wrap gap-y-3 gap-x-10">
          <div>
            <dt className="text-tinta font-bold">
              Total Infaq {keterangan || 'Keseluruhan'}
            </dt>
            <dd className="text-xl font-semibold">{ubahKeRupiah(total)}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-2">
            <dt className="flex items-center text-redup gap-1.5">
              <span className="size-3 rounded-sm bg-biru" />
              Terbayar {Math.floor(persentase)} %
            </dt>
            <dd className="text-xl font-semibold">{ubahKeRupiah(dibayar)}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-2">
            <dt className="flex items-center text-redup gap-1.5">
              <span className="size-3 rounded-sm bg-biru-muda" />
              Sisa
            </dt>
            <dd className="font-semibold">{ubahKeRupiah(sisa)}</dd>
          </div>
        </dl>
      </section>
      {/* ADD pdf output layak print laporan */}
    </>
  )
}

export default AnalitikTagihan
