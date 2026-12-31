import { useState } from 'react'
import './App.css'

import HalamanSiswa from './pages/HalamanSiswa'
import HalamanLog from './pages/HalamanLog'
import HalamanTagihan from './pages/HalamanTagihan'
import HalamanKalender from './pages/HalamanKalender'
import PanelTagihan from './components/Tagihan/PanelTagihan'

const MENU = {
  tagihan: 'Rekap Iuran',
  kalender: 'Kalender',
  siswa: 'Siswa',
  log: 'Log'
}

type Menu = keyof typeof MENU

function App() {
  const [menu, setMenu] = useState<Menu>('tagihan')
  const [versi, setVersi] = useState(0)
  const [terpilih, setTerpilih] = useState<number | null>(null)
  return (
    <>
      <div className="flex h-screen">
        <nav
          title="Menu Utama"
          className="flex w-100 flex-none flex-col bg-biru px-2.5 py-4 text-kertas gap-0.5"
        >
          <img
            src="/logo-mimzuma.svg"
            alt="Logo Mimzuma"
            className=" mx-auto mb-2 size-30 object-contain"
          />
          <strong className="px-4 pb-3.5 text-xl">
            Keuangan MI Muhammadiyah Sumampir
          </strong>
          {(Object.keys(MENU) as Menu[]).map((m) => (
            <button
              key={m}
              onClick={() => setMenu(m)}
              aria-current={m === menu ? 'page' : undefined}
              className="rounded-md px-2.5 py-2 text-left outline-kertas hover:bg-kertas/10 transition-colors 
              aria-[current]:bg-kertas aria-[current]:font-semibold aria-[current]:text-biru text-xl
              "
            >
              {MENU[m]}
            </button>
          ))}
        </nav>
        {menu === 'siswa' && (
          <HalamanSiswa versi={versi} peubah={() => setVersi((v) => v + 1)} />
        )}
        {menu === 'log' && <HalamanLog versi={versi} />}
        {menu === 'kalender' && (
          <HalamanKalender
            versi={versi}
            terpilih={terpilih}
            setTerpilih={setTerpilih}
          />
        )}
        {menu === 'tagihan' && (
          <HalamanTagihan versi={versi} peubah={() => setVersi((v) => v + 1)} />
        )}
        {(menu === 'tagihan' || menu === 'kalender') && terpilih !== null && (
          <PanelTagihan
            versi={versi}
            key={terpilih}
            id={terpilih}
            penutup={() => setTerpilih(null)}
            peubah={() => setVersi((v) => v + 1)}
          />
        )}
      </div>
    </>
  )
}

export default App
