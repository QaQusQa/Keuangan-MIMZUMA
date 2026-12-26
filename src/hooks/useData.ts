import { useEffect, useState } from 'react'

function useData<T>(muat: () => Promise<T>, kunci: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [galat, setGalat] = useState('')

  useEffect(() => {
    let batal = false
    muat().then(
      (hasil) => {
        if (batal) return
        setData(hasil)
        setGalat('')
      },
      (e) => !batal && setGalat(String(e))
    )

    return () => {
      batal = true
    }
  }, [kunci])

  return { data, galat }
}
export { useData }
