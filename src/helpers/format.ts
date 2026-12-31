const angkaLengkap = new Intl.NumberFormat('id-ID')
const tanggalPendek = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
})

const bulanTahun = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric'
})

const waktuLengkap = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const ubahKeRupiah = (n: number) => 'Rp' + angkaLengkap.format(n)

function ubahTanggalLokal(d = new Date()): string {
  const dua = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`
}

function bacaDariRupiah(teks: string): number | null {
  const isi = teks.trim().replace(/^rp\.?\s*/i, '')
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(isi)) return null
  return Number(isi.replace(/\./g, ''))
}

function ketikNominal(teks: string): string {
  const angka = teks.split(',')[0].replace(/\D/g, '').slice(0, 12)
  return angka && angkaLengkap.format(Number(angka))
}

const tanggal = (iso: string) => tanggalPendek.format(new Date(iso + 'T00:00'))
const waktu = (iso: string) => waktuLengkap.format(new Date(iso))

export {
  ubahKeRupiah,
  ubahTanggalLokal,
  bacaDariRupiah,
  ketikNominal,
  bulanTahun,
  tanggal,
  waktu
}
