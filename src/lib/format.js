export const YARD_TO_METER = 0.9144

export function formatRupiah(value) {
  const num = Number(value) || 0
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatMeter(value) {
  const num = Number(value) || 0
  return `${num.toLocaleString('id-ID', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 1,
    maximumFractionDigits: 2,
  })} m`
}

export function getStokStatus(sisaMeter, minimumMeter) {
  const sisa = Number(sisaMeter) || 0
  const min = Number(minimumMeter) || 0

  if (sisa <= 0) {
    return {
      key: 'habis',
      label: 'Habis',
      bg: 'bg-[#FDE4E1]',
      text: 'text-[#B3261E]',
    }
  }

  if (sisa <= min) {
    return {
      key: 'menipis',
      label: 'Menipis',
      bg: 'bg-[#FFEFD0]',
      text: 'text-[#7A4300]',
    }
  }

  return {
    key: 'aman',
    label: 'Aman',
    bg: 'bg-[#DCF5E5]',
    text: 'text-[#0B6B35]',
  }
}

export function hitungHargaItem({
  kain,
  jumlahMeter,
  jumlahRoll,
  modeBeli,
}) {
  if (modeBeli === 'roll') {
    const roll = Number(jumlahRoll) || 0
    const meter = roll * Number(kain.isi_roll_meter || 0)
    return {
      jenisSatuan: 'roll',
      jumlahMeter: meter,
      jumlahRoll: roll,
      hargaSatuan: Number(kain.harga_roll),
      subtotal: Math.round(roll * Number(kain.harga_roll)),
      isGrosir: true,
    }
  }

  const meter = Number(jumlahMeter) || 0
  const batasGrosir = Number(kain.grosir_min_meter || 20)
  const isGrosir = meter >= batasGrosir
  const hargaSatuan = isGrosir
    ? Number(kain.harga_grosir)
    : Number(kain.harga_eceran)

  return {
    jenisSatuan: modeBeli === 'yard' ? 'yard' : isGrosir ? 'grosir' : 'eceran',
    jumlahMeter: meter,
    jumlahRoll: 0,
    hargaSatuan,
    subtotal: Math.round(meter * hargaSatuan),
    isGrosir,
  }
}
