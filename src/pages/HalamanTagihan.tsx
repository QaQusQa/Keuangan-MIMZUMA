import { useState } from 'react'

import FormTagihan from '../components/Tagihan/FormTagihan'
import PanelTagihan from '../components/Tagihan/PanelTagihan'
import TabelTagihan from '../components/Tagihan/TabelTagihan'

type Props = { versi: number; peubah: () => void }

function HalamanTagihan({ versi, peubah }: Props) {
  const [terpilih, setTerpilih] = useState<number | null>(null)

  return (
    <>
      <div>
        <section>
          <FormTagihan peubah={peubah} />
          <TabelTagihan
            versi={versi}
            terpilih={terpilih}
            setTerpilih={setTerpilih}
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
