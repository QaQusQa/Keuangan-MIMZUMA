const angkaLengkap = new Intl.NumberFormat('id-ID')
const tanggalPendek = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
})
const waktuLengkap = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const ubahKeRupiah = (n: number) => 'Rp' + angkaLengkap.format(n)

function ubahTanggalLokal(d = new Date()): string {
  const dua = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dua(d.getMonth())}-${dua(d.getDate())}`
}

const tanggal = (iso: string) => tanggalPendek.format(new Date(iso + 'T00:00'))
const waktu = (iso: string) => waktuLengkap.format(new Date(iso))

export { ubahKeRupiah, ubahTanggalLokal, tanggal, waktu }
