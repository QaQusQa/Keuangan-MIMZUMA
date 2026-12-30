type Props = {
  halaman: number
  jumlah: number
  perHalaman: number
  pindahHalaman: (halaman: number) => void
}

function NavigasiHalaman({
  halaman,
  jumlah,
  perHalaman,
  pindahHalaman
}: Props) {
  const akhir = Math.max(0, Math.ceil(jumlah / perHalaman) - 1)
  if (akhir === 0) return null
  return (
    <>
      <nav className="halaman">
        <button
          onClick={() => pindahHalaman(halaman - 1)}
          className="tombol"
          disabled={halaman === 0}
        >
          Sebelumnya
        </button>
        <span>
          {halaman + 1} dari {akhir + 1}
        </span>
        <button
          onClick={() => pindahHalaman(halaman + 1)}
          className="tombol"
          disabled={halaman >= akhir}
        >
          Berikutnya
        </button>
      </nav>
    </>
  )
}
export default NavigasiHalaman
