/** Stock at or below this many units (and above zero) is flagged as "Low stock". */
export const LOW_STOCK_THRESHOLD = 10

export type StockStatus = 'out' | 'low' | 'in'

export function getStockStatus(stock: number): StockStatus {
  if (stock <= 0) return 'out'
  if (stock <= LOW_STOCK_THRESHOLD) return 'low'
  return 'in'
}

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  out: 'Out of stock',
  low: 'Low stock',
  in: 'In stock',
}
