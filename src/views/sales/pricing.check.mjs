// Self-checks for pricing.js. Run: node src/views/sales/pricing.check.mjs
import assert from 'node:assert/strict'
import { promosFor, priceLine, orderTotals } from './pricing.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`)
const item = { id: 7, categoryId: 3 }
const cust = { code: 'C01', typeId: 2 }
const promo = {
  headers: [
    { code: 'P-ALL', name: 'Semua', applyTo: 1 },
    { code: 'P-CUST', name: 'Toko', applyTo: 2 },
    { code: 'P-TYPE', name: 'Grosir', applyTo: 3 },
    { code: 'P-OTHER', name: 'Lain', applyTo: 2 }
  ],
  subjects: [
    { code: 'P-CUST', custCode: 'C01' },
    { code: 'P-TYPE', custTypeId: 2 },
    { code: 'P-OTHER', custCode: 'C99' }
  ],
  details: [
    { id: 1, code: 'P-ALL', applyTo: 1, itemId: 7, promoType: 1, isPercentage: true, valuePercentage: 10, valueAmount: 0 },
    { id: 2, code: 'P-CUST', applyTo: 3, itemId: 3, promoType: 2 },
    { id: 3, code: 'P-TYPE', applyTo: 1, itemId: 7, promoType: 3 },
    { id: 4, code: 'P-OTHER', applyTo: 1, itemId: 7, promoType: 1, isPercentage: false, valueAmount: 999 }
  ],
  tiers: [
    { promoDetailId: 2, fromQty: 1, toQty: 9, isPercentage: false, value: 500, saleUnit: 11, applyToAllUnit: false },
    { promoDetailId: 2, fromQty: 10, toQty: 99, isPercentage: false, value: 1000, saleUnit: 11, applyToAllUnit: false },
    { promoDetailId: 3, fromQty: 5, toQty: 5, value: 1, isMultiple: true, freeGoodItemId: 8, unitFreeGood: '12', applyToAllUnit: true }
  ]
}
const itemById = (id) => (id === 8 ? { id: 8, name: 'Bonus', uomId: 4, sellPrice: 2500 } : undefined)

// Customer C01 of type 2 gets the all-customer, own-customer and type promos, not P-OTHER.
const p = promosFor({ item, qty: 20, unitId: 11, customer: cust, promo, itemById })
assert.deepEqual(p.discounts.map((d) => [d.promoCode, d.value]), [['P-ALL', 10], ['P-CUST', 1000]])
// Multiple free goods: 1 per 5 bought, qty 20 -> 4 (contract bug 6 fixed).
assert.equal(p.freeGoods.length, 1)
assert.deepEqual({ ...p.freeGoods[0] }, { promoCode: 'P-TYPE', itemId: 8, itemName: 'Bonus', uomId: 4, unitId: 12, qty: 4, unitPrice: 2500 })
// Tier on another unit does not apply; qty 0 gives nothing.
assert.deepEqual(promosFor({ item, qty: 20, unitId: 99, customer: cust, promo, itemById }).discounts.map((d) => d.promoCode), ['P-ALL'])
assert.deepEqual(promosFor({ item, qty: 0, unitId: 11, customer: cust, promo }), { discounts: [], freeGoods: [] })

// Exclude tax: 10% off 10,000 -> 9,000 net, PPN 11% on top.
const tax = { rate: 11, exemptRate: 0 }
const ex = priceLine({ unitPrice: 10000, qty: 3, discounts: [{ isPercentage: true, value: 10 }], tax, includeTax: false })
near(ex.disc, 1000); near(ex.discounts[0].amount, 1000); near(ex.taxAmount, 990); near(ex.nettPrice, 9990); near(ex.dpp, 9000); near(ex.total, 29970)
// Include tax: price already holds tax; dpp = net / 1.11.
const inc = priceLine({ unitPrice: 11100, qty: 2, discounts: [], tax, includeTax: true })
near(inc.nettPrice, 11100); near(inc.dpp, 10000); near(inc.taxAmount, 1100); near(inc.total, 22200)
// No tax row: nett equals net; discounts never push the price below zero.
const free = priceLine({ unitPrice: 500, qty: 1, discounts: [{ isPercentage: false, value: 800 }], tax: undefined, includeTax: false })
near(free.nettPrice, 0); near(free.total, 0)

const t = orderTotals([{ ...ex, qty: 3 }, { ...inc, qty: 2 }])
near(t.subTotal, 52170); near(t.total, 52170); near(t.taxAmount, 3 * 990 + 2 * 1100); near(t.dpp, 27000 + 20000)
console.log('pricing: all checks passed')
