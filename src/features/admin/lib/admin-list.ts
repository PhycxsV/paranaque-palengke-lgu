/** Default page size for LGU admin directory lists (users, stores, palengkes). */
export const ADMIN_LIST_PAGE_SIZE = 10

export function matchesSearch(
  query: string,
  ...fields: Array<string | null | undefined>
): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return fields.some((field) => (field ?? '').toLowerCase().includes(q))
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number = ADMIN_LIST_PAGE_SIZE,
): {
  page: number
  pageCount: number
  total: number
  from: number
  to: number
  items: T[]
} {
  const total = items.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1)
  const safePage = Math.min(Math.max(1, page), pageCount)
  const start = (safePage - 1) * pageSize
  return {
    page: safePage,
    pageCount,
    total,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, total),
    items: items.slice(start, start + pageSize),
  }
}
