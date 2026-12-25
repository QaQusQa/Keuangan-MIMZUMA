import { useState, type Input } from 'react'
import { invoke } from '@tauri-apps/api/core'
import './App.css'

import HalamanSiswa from './pages/HalamanSiswa'

const MENU = {
  keuangan: 'Keuangan',
  kalender: 'Kalender',
  siswa: 'Siswa',
  log: 'Log'
}

type Menu = keyof typeof MENU

function App() {
  const [menu, setMenu] = useState<Menu>('keuangan')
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
          <HalamanSiswa
          // versi={versi}
          // halBerubah={() => setVersi((v) => v + 1)}
          />
        )}
      </div>
    </>
  )
}

export default App
