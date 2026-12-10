// Rupiah: "Rp" plus a comma-grouped integer, no decimals (DESIGN.md, the Tabular Rule).
const int = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const qty = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' })

export const rp = (n) => 'Rp ' + int.format(Math.round(Number(n) || 0))
export const num = (n) => qty.format(Number(n) || 0)
export const date = (d) => (d ? dateFmt.format(new Date(d)) : '–')
export const time = (d) => (d ? timeFmt.format(new Date(d)) : '–')
// Local calendar date as yyyy-MM-dd; toISOString would shift to UTC and give yesterday before 07:00 WIB.
export const isoDate = (d = new Date()) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
export const daysSince = (d) => Math.floor((Date.now() - new Date(d).getTime()) / 86400000)
