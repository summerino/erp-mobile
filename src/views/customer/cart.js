import { reactive, computed, watch } from 'vue'

// Cart lines: { itemId, name, initial, categoryId, uomId, unitId, unitName, unitPrice, taxId, qty, stock }
const KEY = 'laras.customer.cart'
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
}
export const cart = reactive({ lines: load() })
watch(() => cart.lines, () => { try { localStorage.setItem(KEY, JSON.stringify(cart.lines)) } catch {} }, { deep: true })

export const cartCount = computed(() => cart.lines.length)
export const lineOf = (itemId) => cart.lines.find((l) => l.itemId === itemId)

export function addItem(it, qty = 1) {
  const hit = lineOf(it.id)
  if (hit) return (hit.qty += qty)
  cart.lines.push({
    itemId: it.id, name: it.name, initial: it.initial, categoryId: it.categoryId ?? 0,
    uomId: it.uomId, unitId: it.uomSellId, unitName: it.uomSellName, unitPrice: it.sellPrice ?? 0,
    taxId: it.salesTaxId ?? null, stock: it.sellQtyAvailable ?? 0, qty
  })
}
export function setQty(itemId, qty) {
  if (qty <= 0) cart.lines = cart.lines.filter((l) => l.itemId !== itemId)
  else lineOf(itemId).qty = qty
}
export const clearCart = () => { cart.lines = [] }
