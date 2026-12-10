// Pure order pricing. No Vue, no API. Self-checks: `node pricing.test.js`.
// Discount amounts are per unit (the server stores percentage discounts as value/100*unitPrice).
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100

// discounts: [{ isPercentage, value }]; rate: tax percent (0 = no tax); includeTax: unitPrice already carries tax.
export function priceLine({ qty, unitPrice, rate = 0, includeTax = false, discounts = [] }) {
  const priced = discounts.map((d) => ({ ...d, amount: r2(d.isPercentage ? (d.value / 100) * unitPrice : d.value) }))
  const perUnit = priced.reduce((s, d) => s + d.amount, 0)
  const nettPrice = r2(Math.max(0, unitPrice - perUnit))
  const net = r2(nettPrice * qty)
  const dpp = includeTax ? r2(net / (1 + rate / 100)) : net
  const taxAmount = includeTax ? r2(net - dpp) : r2((dpp * rate) / 100)
  return { discounts: priced, disc: r2(perUnit * qty), nettPrice, dpp, taxAmount, total: r2(dpp + taxAmount) }
}

// Header: subTotal is before tax when tax is added on top, and the tax-inclusive sum when tax is included.
export function priceOrder(lines, includeTax) {
  const out = lines.map((l) => ({ ...l, ...priceLine({ ...l, includeTax }) }))
  const sum = (k) => r2(out.reduce((s, l) => s + l[k], 0))
  const dpp = sum('dpp')
  const taxAmount = sum('taxAmount')
  return { lines: out, dpp, taxAmount, subTotal: includeTax ? r2(dpp + taxAmount) : dpp, total: r2(dpp + taxAmount), disc: sum('disc') }
}
