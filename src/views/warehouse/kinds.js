import { api, rows } from '../../api.js'
import { isoDate, date as fmt } from '../../format.js'

// One table drives the three warehouse flows (list, history, process form). Field names follow the API contract.
// open(q): pending documents. log(q): history. lines(ref): lines to fill. logLines(row): lines of a past document. save(...): POST body.
// A document's `ref` = { code, query } and is carried in the route so the form survives a reload.
const date = (d) => (d ? isoDate(d) : undefined)
const day = (d) => (d ? fmt(d) : '')

export const kinds = {
  terima: {
    title: 'Terima Barang', verb: 'Terima', qtyLabel: 'Diterima', orderedLabel: 'Pesanan',
    open: async (q) => rows(await api.get('/mobile/purchaseordermobile', { search: q.search })).map((r) => ({
      ref: { code: r.code, query: { src: r.srcTrans, sup: r.supCode, t: r.supName } },
      code: r.code, title: r.supName, meta: day(r.date), pill: r.srcTrans === 2 ? 'Retur' : 'PO', pillClass: r.srcTrans === 2 ? 'pill--wait' : ''
    })),
    log: async (q) => rows(await api.get('/mobile/purchaseordermobile/log', { search: q.search, date: date(q.date), take: 50 })).map((r) => ({
      code: r.rcvCode || r.code, title: r.supName, meta: [r.poNumber, day(r.date)].filter(Boolean).join(' · '), row: r
    })),
    lines: async ({ code, query }) => rows(await api.get('/mobile/purchaseordermobile/item', { code, srcTrans: query.src })).map((r) => ({
      key: r.transDetailId ?? r.lineNo, name: r.itemName, sku: r.itemInitial, unit: r.unitName, ordered: r.orderQty, raw: r
    })),
    logLines: async (row) => rows(await api.get('/mobile/purchaseordermobile/logItem', { code: row.code, srcTrans: row.srcTrans })).map((r) => ({
      name: r.itemName, unit: '', a: r.qtyOrder, b: r.qty, aLabel: 'Pesanan', bLabel: 'Diterima'
    })),
    save: ({ code, query }, lines, signatureImage) => ({
      url: '/mobile/purchaseordermobile',
      body: {
        transCode: code, srcTrans: Number(query.src), supCode: query.sup, signatureImage, date: isoDate(),
        poDetails: lines.filter((l) => l.qty > 0).map((l) => ({
          itemId: l.raw.itemId, qty: l.qty, uomId: l.raw.uomId, unitId: l.raw.unitId, warehouseCode: l.raw.warehouseCode, type: l.raw.type, transDetailId: l.raw.transDetailId
        }))
      }
    })
  },

  kirim: {
    title: 'Kirim Barang', verb: 'Muat', qtyLabel: 'Dimuat', orderedLabel: 'Rencana',
    open: async (q) => rows(await api.get('/mobile/deliveryplanmobile', { search: q.search })).map((r) => ({
      ref: { code: r.code, query: { t: r.driverName || r.vehicle } },
      code: r.code, title: [r.driverName, r.vehicle].filter(Boolean).join(' · ') || r.warehouseName, meta: day(r.date), pill: 'Muat', pillClass: ''
    })),
    log: async (q) => rows(await api.get('/mobile/deliveryplanmobile/log', { search: q.search, date: date(q.date), take: 50 })).map((r) => ({
      code: r.code, title: [r.driverName, r.vehicleNo].filter(Boolean).join(' · '), meta: [r.dlvPlanCode, day(r.date)].filter(Boolean).join(' · '), row: r
    })),
    lines: async ({ code }) => rows(await api.get('/mobile/deliveryplanmobile/item', { code })).map((r, i) => ({
      key: r.itemId + ':' + i, name: r.itemName, sku: r.itemInitial, unit: r.unitEquivalent, ordered: (r.orderQty || 0) + (r.loadQty || 0), raw: r
    })),
    logLines: async (row) => rows(await api.get('/mobile/deliveryplanmobile/logItem', { code: row.code })).map((r) => ({
      name: r.itemName, unit: r.unitName, a: r.originalQty, b: r.realizeQty, aLabel: 'Rencana', bLabel: 'Dimuat'
    })),
    save: ({ code }, lines, signatureImage) => ({
      url: '/mobile/deliveryplanmobile',
      body: {
        dlvPlanCode: code, signatureImage,
        dpDetails: lines.map((l) => ({ itemId: l.raw.itemId, originalQty: l.ordered, realizeQty: l.qty, uomId: l.raw.uomId, unitId: l.raw.unitId }))
      }
    })
  },

  transfer: {
    title: 'Transfer Stok', verb: 'Proses', qtyLabel: 'Realisasi', orderedLabel: 'Rencana',
    open: async (q) => rows(await api.get('/mobile/mobiletransferstock/header', { search: q.search })).map((r) => ({
      ref: { code: r.code, query: { tc: r.transferCode || r.code, t: r.type === 'IN' ? r.warehouseNameFrom : r.warehouseNameTo } },
      code: r.transferCode || r.code, title: `${r.warehouseInitialFrom || ''} → ${r.warehouseInitialTo || ''}`, meta: r.date,
      pill: r.type === 'IN' ? 'Masuk' : r.type === 'OUT' ? 'Keluar' : r.type, pillClass: r.type === 'OUT' ? 'pill--wait' : ''
    })),
    log: async (q) => rows(await api.get('/mobile/mobiletransferstock/log-header', { search: q.search, date: date(q.date) })).map((r) => ({
      code: r.transferCode || r.code, title: `${r.warehouseInitialFrom || ''} → ${r.warehouseInitialTo || ''}`, meta: day(r.date), row: r
    })),
    lines: async ({ code }) => rows(await api.get('/mobile/mobiletransferstock/detail', { code })).map((r, i) => ({
      key: r.itemId + ':' + i, name: r.itemName, unit: r.unitName, ordered: r.originalQty, raw: r
    })),
    logLines: async (row) => rows(await api.get('/mobile/mobiletransferstock/log-detail', { code: row.code })).map((r) => ({
      name: r.itemName, unit: r.unitName, a: r.originalQty, b: r.realizeQty, aLabel: 'Rencana', bLabel: 'Realisasi'
    })),
    save: ({ code, query }, lines, signatureImage) => ({
      url: '/mobile/mobiletransferstock',
      body: {
        code: query.tc || code, signatureImage,
        details: lines.map((l) => ({ itemId: l.raw.itemId, uomId: l.raw.uomId, unitId: l.raw.unitId, originalQty: l.ordered, realizeQty: l.qty }))
      }
    })
  }
}
