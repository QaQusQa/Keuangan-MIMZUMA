import { useState, useRef } from 'react'

type Props = {
  label: string
  tampil: string
  awal: string
  tipe?: 'text' | 'date'
  angka?: boolean
  penyimpan: (nilai: string) => Promise<void>
}

function EditSel({
  label,
  tampil,
  awal,
  tipe = 'text',
  angka,
  penyimpan
}: Props) {
  const [nilai, setNilai] = useState<string | null>(null)
  const [galat, setGalat] = useState('')

  const lagiDipake = useRef(false)
  const sel = useRef<HTMLTableCellElement>(null)

  function tutup() {
    setNilai(null)
    setGalat('')
  }

  async function simpan(fokus: boolean) {
    if (nilai === null || lagiDipake.current) return
    if (nilai === awal) return tutup()
    lagiDipake.current = true

    try {
      await penyimpan(nilai)
      tutup()
      if (fokus) sel.current?.focus()
    } catch (e) {
      setGalat(String(e))
    } finally {
      lagiDipake.current = false
    }
  }

  return (
    <>
      <td
        ref={sel}
        className={`relative cursor-cell ${angka ? 'angka' : ''}`}
        title={tampil === null ? 'Klik dua kali untuk mengubah' : undefined}
        onDoubleClick={() => nilai === null && setNilai(awal)}
        onKeyDown={(e) => {
          if (nilai === null && e.key === 'Enter') {
            e.preventDefault()
            setNilai(awal)
          }
        }}
        tabIndex={nilai === null ? 0 : -1}
      >
        {nilai === null ? (
          tampil
        ) : (
          <>
            <input
              type={tipe}
              onChange={(e) => setNilai(e.target.value)}
              value={nilai}
              onBlur={() => simpan(false)}
              className={`masukan -my-1.5 w-full px-1.5 py-1 aria-[invalid]:border-merah aria-[invalid]:outline-merah ${angka ? 'angka' : ''}`}
              autoFocus
              onFocus={(e) => tipe === 'text' && e.target.select()}
              onKeyDown={(e) => {
                e.stopPropagation()
                if (e.key === 'Enter') simpan(true)
                if (e.key === 'Escape') {
                  tutup()
                  sel.current?.focus()
                }
              }}
              aria-label={label}
            />
            {galat && (
              <span
                role="alert"
                className="text-kertas bg-merah absolute top-full left-2 z-2 w-max max-w-65 px-2 py-1 rounded-md text-left whitespace-normal"
              >
                {galat}
              </span>
            )}
          </>
        )}
      </td>
    </>
  )
}
export default EditSel
