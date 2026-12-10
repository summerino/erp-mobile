// Order pricing for the visit flow. Pure: no Vue, no fetch, so `node pricing.check.mjs` can run it.
// Promo rules mirror the server's CustomerOrderService::GetPromotionDiscount/GetPromotionFreeGood:
//   header.applyTo 1 = every customer, 2 = customers in promoSubject.custCode, 3 = customer types in promoSubject.custTypeId
//   detail.applyTo 1 = detail.itemId is the item, 3 = detail.itemId is the item category
//   detail.promoType 1 = flat discount, 2 = discount by qty tier, 3 = free goods by qty tier
// Tax math mirrors the web MobileOrder.vue::calcItemTax: every per-unit figure, then total = qty * nettPrice.
// shortcut: promo budgets (isPromoWithBudget) and invoice-level promos (promoType 5, finalDisc) are not applied; the office sees full lines on approval.

const subjectMatches = (h, subjects, cust) =>
  h.applyTo === 1 ||
  (h.applyTo === 2 && subjects.some((s) => s.code === h.code && s.custCode === cust.code)) ||
  (h.applyTo === 3 && subjects.some((s) => s.code === h.code && s.custTypeId != null && s.custTypeId === cust.typeId))

const unitMatches = (t, unitId) => t.applyToAllUnit || Number(t.saleUnit) === Number(unitId)

// promo: { headers, details, tiers, subjects } as synced from /mobile/visitorder/promo*. itemById(id) -> item row or undefined.
export function promosFor({ item, qty, unitId, customer, promo, itemById = () => undefined }) {
  const discounts = []
  const freeGoods = []
  if (!(qty > 0)) return { discounts, freeGoods }
  for (const h of promo.headers) {
    if (!subjectMatches(h, promo.subjects, customer)) continue
    for (const d of promo.details) {
      if (d.code !== h.code) continue
      const hit = (d.applyTo === 1 && d.itemId === item.id) || (d.applyTo === 3 && d.itemId === item.categoryId)
      if (!hit) continue
      const tiers = promo.tiers.filter((t) => t.promoDetailId === d.id && unitMatches(t, unitId))
      const base = { promoCode: h.code, promoDetailId: d.id, name: h.name }
      if (d.promoType === 1) {
        discounts.push({ ...base, isPercentage: d.isPercentage, value: Number(d.isPercentage ? d.valuePercentage : d.valueAmount) || 0 })
      } else if (d.promoType === 2) {
        const t = tiers.find((t) => t.fromQty <= qty && qty <= t.toQty)
        if (t) discounts.push({ ...base, isPercentage: t.isPercentage, value: Number(t.value) || 0 })
      } else if (d.promoType === 3) {
        for (const t of tiers) {
          if (!(t.fromQty <= qty && (t.isMultiple || qty <= t.toQty))) continue
          const free = itemById(t.freeGoodItemId)
          freeGoods.push({
            promoCode: h.code,
            itemId: t.freeGoodItemId,
            itemName: free?.name ?? '',
            uomId: free?.uomId ?? 0,
            unitId: Number(t.unitFreeGood) || 0,
            qty: t.isMultiple ? t.value * Math.floor(qty / t.fromQty) : t.value,
            unitPrice: free?.sellPrice ?? 0
          })
        }
      }
    }
  }
  return { discounts, freeGoods }
}

// One order line. discounts get their per-unit `amount`; the server recomputes percentage amounts the same way.
export function priceLine({ unitPrice, qty, discounts = [], tax, includeTax }) {
  const priced = discounts.map((x) => ({ ...x, amount: x.isPercentage ? (x.value / 100) * unitPrice : x.value }))
  const disc = Math.min(unitPrice, priced.reduce((s, x) => s + x.amount, 0))
  const net = unitPrice - disc
  const rate = (tax?.rate ?? 0) / 100
  const exempt = (tax?.exemptRate ?? 0) / 100
  let taxAmount, exemptTaxAmount, nettPrice, dpp
  if (includeTax) {
    taxAmount = net - net / (1 + rate)
    exemptTaxAmount = net - net / (1 + exempt)
    nettPrice = net
    dpp = net - taxAmount + exemptTaxAmount
  } else {
    taxAmount = net * rate
    exemptTaxAmount = net * exempt
    nettPrice = net + taxAmount - exemptTaxAmount
    dpp = net
  }
  return { discounts: priced, disc, taxAmount, exemptTaxAmount, nettPrice, dpp, total: qty * nettPrice }
}

// Header sums, as the web calcPrice: total = subTotal (tax already sits inside nettPrice).
export function orderTotals(lines) {
  const sum = (f) => lines.reduce((s, l) => s + f(l), 0)
  const subTotal = sum((l) => l.total)
  return {
    subTotal,
    taxAmount: sum((l) => l.qty * l.taxAmount),
    exemptTaxAmount: sum((l) => l.qty * l.exemptTaxAmount),
    dpp: sum((l) => l.qty * l.dpp),
    total: subTotal
  }
}
