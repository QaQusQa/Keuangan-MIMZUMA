import { useState } from 'react'
import './App.css'

import HalamanSiswa from './pages/HalamanSiswa'
import HalamanLog from './pages/HalamanLog'
import HalamanTagihan from './pages/HalamanTagihan'
import HalamanKalender from './pages/HalamanKalender'
import PanelTagihan from './components/Tagihan/PanelTagihan'

const MENU = {
  tagihan: 'Tagihan',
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
          className="flex w-40 flex-none flex-col bg-hijau px-2.5 py-4 text-kertas gap-0.5"
        >
          <strong className="px-2.5 pb-3.5 text-base">Keuangan MIMZUMA</strong>
          {(Object.keys(MENU) as Menu[]).map((m) => (
            <button
              key={m}
              onClick={() => setMenu(m)}
              className="rounded-md px-2.5 py-2 text-left outline-kertas hover:bg-kertas/10 transition-colors"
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
