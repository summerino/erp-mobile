import assert from 'node:assert/strict'
import { priceLine, priceOrder } from './pricing.js'

// Exclude tax: 10 x 1000, 10% off per unit, PPN 11% on top.
let l = priceLine({ qty: 10, unitPrice: 1000, rate: 11, discounts: [{ isPercentage: true, value: 10 }] })
assert.deepEqual([l.nettPrice, l.disc, l.dpp, l.taxAmount, l.total], [900, 1000, 9000, 990, 9990])
// Include tax: price carries tax, dpp is backed out.
l = priceLine({ qty: 2, unitPrice: 1110, rate: 11, includeTax: true })
assert.deepEqual([l.dpp, l.taxAmount, l.total], [2000, 220, 2220])
// Amount discount per unit, plus a second discount, never below zero.
l = priceLine({ qty: 3, unitPrice: 100, discounts: [{ isPercentage: false, value: 30 }, { isPercentage: true, value: 80 }] })
assert.deepEqual([l.nettPrice, l.total], [0, 0])
// No tax rate, no discounts.
assert.equal(priceLine({ qty: 5, unitPrice: 200 }).total, 1000)
// Order: header sums, subTotal differs by tax mode.
const lines = [{ qty: 1, unitPrice: 1000, rate: 10 }, { qty: 2, unitPrice: 500, rate: 0 }]
let o = priceOrder(lines, false)
assert.deepEqual([o.subTotal, o.taxAmount, o.dpp, o.total], [2000, 100, 2000, 2100])
o = priceOrder(lines, true)
assert.equal(o.total, 2000)
assert.ok(Math.abs(o.dpp + o.taxAmount - 2000) < 0.01)
console.log('pricing ok')
