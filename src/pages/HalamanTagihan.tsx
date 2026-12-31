import { useState } from 'react'

import FormTagihan from '../components/Tagihan/FormTagihan'
import PanelTagihan from '../components/Tagihan/PanelTagihan'
import TabelTagihan from '../components/Tagihan/TabelTagihan'
import AnalitikTagihan from '../components/Tagihan/AnalitikTagihan'

type Props = { versi: number; peubah: () => void }

const LABEL_KETERANGAN = {
  bulanan: 'Infaq bulanan',
  pembangunan: 'Infaq pembangunan'
}

function HalamanTagihan({ versi, peubah }: Props) {
  const [terpilih, setTerpilih] = useState<number | null>(null)

  return (
    <>
      <div className="flex h-full min-w-0 flex-1">
        <section className="isi">
          <FormTagihan peubah={peubah} />
          <div className="grid grid-cols-3 gap-3">
            <AnalitikTagihan versi={versi} keterangan="" />
            <AnalitikTagihan versi={versi} keterangan="bulanan" />
            <AnalitikTagihan versi={versi} keterangan="pembangunan" />
          </div>
          <TabelTagihan
            versi={versi}
            terpilih={terpilih}
            setTerpilih={setTerpilih}
            peubah={peubah}
          />
        </section>
        {terpilih !== null && (
          <PanelTagihan
            versi={versi}
            key={terpilih}
            id={terpilih}
            peubah={peubah}
            penutup={() => setTerpilih(null)}
          />
        )}
      </div>
    </>
  )
}
export default HalamanTagihan
