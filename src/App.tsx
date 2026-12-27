import { useState } from 'react'
import './App.css'

import HalamanSiswa from './pages/HalamanSiswa'
import HalamanLog from './pages/HalamanLog'
import HalamanTagihan from './pages/HalamanTagihan'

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
  return (
    <>
      <div className="">
        <nav title="Menu Utama">
          <strong>Keuangan MIMZUMA</strong>
          {(Object.keys(MENU) as Menu[]).map((m) => (
            <button key={m} onClick={() => setMenu(m)}>
              {MENU[m]}
            </button>
          ))}
        </nav>
        {menu === 'siswa' && (
          <HalamanSiswa versi={versi} peubah={() => setVersi((v) => v + 1)} />
        )}
        {menu === 'log' && <HalamanLog />}
        {menu === 'tagihan' && (
          <HalamanTagihan versi={versi} peubah={() => setVersi((v) => v + 1)} />
        )}
      </div>
    </>
  )
}

export default App
