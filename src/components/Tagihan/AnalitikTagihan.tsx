import { ubahKeRupiah } from '../../helpers/format'
import { api } from '../../helpers/api'
import { useData } from '../../hooks/useData'

type Props = { versi: number }

function AnalitikTagihan({ versi }: Props) {
  const { data, galat } = useData(
    () =>
      api.daftarTagihan({
        cari: '',
        status: '',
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
      <section>
        <svg
          viewBox="0 0 66 66"
          role="img"
          className="size-50 flex-none rotate-90"
        >
          <circle
            cx={33}
            cy={33}
            r={32}
            strokeWidth={1}
            className="fill-hijau-muda"
          />
          <circle
            cx={33}
            cy={33}
            r={16}
            strokeWidth={32}
            pathLength={100}
            strokeDasharray={`${persentase} 100`}
            fill="none"
            className="stroke-hijau transition-[stroke-dasharray]"
          />
        </svg>
        <dl>
          <div>
            <dt></dt>
            <dd></dd>
          </div>
          <div>
            <dt>
              <span>Terbayar {persentase} %</span>
            </dt>
            <dd>{ubahKeRupiah(dibayar)}</dd>
          </div>
          <div>
            <dt>
              <span>Sisa</span>
            </dt>
            <dd>{ubahKeRupiah(sisa)}</dd>
          </div>
        </dl>
      </section>
    </>
  )
}

export default AnalitikTagihan
