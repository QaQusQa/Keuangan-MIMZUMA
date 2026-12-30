type Props = {
  halaman: number
  pindahHalaman: (halaman: number) => void
}

function NavigasiHalaman({ halaman, pindahHalaman }: Props) {
  return (
    <>
      <nav className="">
        <button onClick={() => pindahHalaman(halaman - 1)}>Sebelumnya</button>
        <span>{halaman + 1} dari </span>
        <button onClick={() => pindahHalaman(halaman + 1)}>Berikutnya</button>
      </nav>
    </>
  )
}
export default NavigasiHalaman
