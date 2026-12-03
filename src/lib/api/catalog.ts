import {
  ApiError,
  apiFetchAll,
  apiRequest,
  apiUpload,
  resolveMediaUrl,
  toStoredMediaUrl,
} from './client'
import {
  mapBranch,
  mapCommodity,
  mapPriceHistory,
  mapProduct,
  mapVendor,
  mapVendorUser,
  toStrapiTime,
  type StrapiBranch,
  type StrapiCommodity,
  type StrapiMedia,
  type StrapiPriceHistory,
  type StrapiProduct,
  type StrapiUser,
  type StrapiVendor,
} from './mappers'
import type {
  Branch,
  BranchFormInput,
  Commodity,
  CommodityFormInput,
  PriceHistoryEntry,
  Product,
  ProductFormInput,
  Vendor,
  VendorCreateInput,
  VendorProfileInput,
  VendorUpdateInput,
  VendorUser,
} from '@/types'

export async function fetchBranches(): Promise<Branch[]> {
  const rows = await apiFetchAll<StrapiBranch>('/branches', {
    auth: false,
    query: { 'sort[0]': 'name:asc' },
  })
  return rows.map(mapBranch)
}

export async function createBranch(input: BranchFormInput): Promise<Branch> {
  const payload = await apiRequest<{ data: StrapiBranch }>('/branches', {
    method: 'POST',
    body: {
      data: {
        name: input.name.trim(),
        address: input.address.trim(),
        lat: input.lat,
        lng: input.lng,
        isActive: input.isActive,
      },
    },
  })
  return mapBranch(payload.data)
}

export async function updateBranch(
  branchId: string,
  input: BranchFormInput,
): Promise<Branch> {
  const payload = await apiRequest<{ data: StrapiBranch }>(`/branches/${branchId}`, {
    method: 'PUT',
    body: {
      data: {
        name: input.name.trim(),
        address: input.address.trim(),
        lat: input.lat,
        lng: input.lng,
        isActive: input.isActive,
      },
    },
  })
  return mapBranch(payload.data)
}

export async function deleteBranch(branchId: string): Promise<void> {
  await apiRequest<unknown>(`/branches/${branchId}`, {
    method: 'DELETE',
  })
}

export async function fetchCommodities(): Promise<Commodity[]> {
  const rows = await apiFetchAll<StrapiCommodity>('/commodities', {
    auth: false,
    query: { 'sort[0]': 'name:asc' },
  })
  return rows.map(mapCommodity)
}

export async function fetchPriceHistory(): Promise<PriceHistoryEntry[]> {
  const rows = await apiFetchAll<StrapiPriceHistory>('/price-history-entries', {
    query: {
      'populate[commodity]': 'true',
      'sort[0]': 'changedAt:desc',
    },
  })
  return rows.map(mapPriceHistory)
}

export async function createCommodity(input: CommodityFormInput): Promise<Commodity> {
  const payload = await apiRequest<{ data: StrapiCommodity }>('/commodities', {
    method: 'POST',
    body: {
      data: {
        name: input.name.trim(),
        description: input.description.trim(),
        category: input.category,
        unit: input.unit,
        priceMin: input.priceMin,
        priceMax: input.priceMax,
        imageUrl: toStoredMediaUrl(input.imageUrl),
        effectiveFrom: new Date().toISOString().slice(0, 10),
        isActive: input.isActive,
      },
    },
  })
  return mapCommodity(payload.data)
}

export async function updateCommodityPriceRange(input: {
  commodityId: string
  name?: string
  priceMin: number
  priceMax: number
  effectiveFrom: string
}): Promise<Commodity> {
  const payload = await apiRequest<{ data: StrapiCommodity }>(
    `/commodities/${input.commodityId}`,
    {
      method: 'PUT',
      body: {
        data: {
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          priceMin: input.priceMin,
          priceMax: input.priceMax,
          effectiveFrom: input.effectiveFrom.slice(0, 10),
        },
      },
    },
  )
  return mapCommodity(payload.data)
}

export async function deleteCommodity(commodityId: string): Promise<void> {
  await apiRequest<unknown>(`/commodities/${commodityId}`, {
    method: 'DELETE',
  })
}

export async function fetchVendors(): Promise<{
  vendors: Vendor[]
  owners: VendorUser[]
}> {
  // Authenticated so LGU admin can receive owner assignments (public populate strips them).
  const rows = await apiFetchAll<StrapiVendor>('/vendors', {
    query: {
      'populate[branch]': 'true',
      'populate[owner]': 'true',
      'populate[paymentQr]': 'true',
      'sort[0]': 'name:asc',
    },
  })
  const vendors = rows.map(mapVendor)
  const ownersById = new Map<string, VendorUser>()
  for (const row of rows) {
    const owner = row.owner
    if (owner && typeof owner === 'object' && 'documentId' in owner && owner.documentId) {
      ownersById.set(owner.documentId, mapVendorUser(owner as StrapiUser))
    }
  }
  return { vendors, owners: [...ownersById.values()] }
}

export async function createVendor(input: VendorCreateInput): Promise<Vendor> {
  const payload = await apiRequest<{ data: StrapiVendor }>('/vendors', {
    method: 'POST',
    body: {
      data: {
        name: input.name.trim(),
        description: input.description.trim(),
        location: input.location.trim(),
        branch: input.branchId,
        categories: input.categories,
        imageUrl: input.imageUrl.trim(),
        isAvailable: input.isAvailable,
        opensAt: toStrapiTime(input.opensAt),
        cutoffTime: toStrapiTime(input.cutoffTime),
        demoQrLabel: input.qrLabel.trim(),
        rating: input.rating,
        ...(input.ownerUserId ? { owner: input.ownerUserId } : {}),
      },
    },
    query: {
      'populate[branch]': 'true',
      'populate[owner]': 'true',
      'populate[paymentQr]': 'true',
    },
  })
  return mapVendor(payload.data)
}

export async function updateVendor(
  vendorId: string,
  input: VendorUpdateInput | VendorProfileInput,
): Promise<Vendor> {
  const data: Record<string, unknown> = {}
  if ('name' in input && input.name !== undefined) data.name = input.name.trim()
  if ('description' in input && input.description !== undefined) {
    data.description = input.description.trim()
  }
  if ('location' in input && input.location !== undefined) {
    data.location = input.location.trim()
  }
  if ('isAvailable' in input && input.isAvailable !== undefined) {
    data.isAvailable = input.isAvailable
  }
  if ('opensAt' in input && input.opensAt !== undefined) {
    data.opensAt = toStrapiTime(input.opensAt)
  }
  if ('cutoffTime' in input && input.cutoffTime !== undefined) {
    data.cutoffTime = toStrapiTime(input.cutoffTime)
  }
  if ('rating' in input && input.rating !== undefined) data.rating = input.rating
  if ('branchId' in input && input.branchId !== undefined) data.branch = input.branchId
  if ('ownerUserId' in input && input.ownerUserId !== undefined) {
    data.owner = input.ownerUserId
  }
  if ('categories' in input && input.categories !== undefined) {
    data.categories = input.categories
  }
  if ('imageUrl' in input && input.imageUrl !== undefined) {
    data.imageUrl = toStoredMediaUrl(input.imageUrl)
  }
  if ('qrLabel' in input && input.qrLabel !== undefined) {
    data.demoQrLabel = input.qrLabel.trim()
  }

  const payload = await apiRequest<{ data: StrapiVendor }>(`/vendors/${vendorId}`, {
    method: 'PUT',
    body: { data },
    query: {
      'populate[branch]': 'true',
      'populate[owner]': 'true',
      'populate[paymentQr]': 'true',
    },
  })
  return mapVendor(payload.data)
}

export async function deleteVendor(vendorId: string): Promise<void> {
  await apiRequest<unknown>(`/vendors/${vendorId}`, {
    method: 'DELETE',
  })
}

/** Uploads one PNG/JPEG/WebP (≤ 5 MB) as the store cover photo. LGU admin only. */
export async function uploadVendorImage(
  vendorId: string,
  file: File,
): Promise<string> {
  const formData = new FormData()
  formData.append('files', file)
  const payload = await apiUpload<{ data: { imageUrl?: string } }>(
    `/vendors/${vendorId}/image`,
    formData,
  )
  const url = resolveMediaUrl(payload.data?.imageUrl)
  if (!url) throw new ApiError('Upload succeeded but no image URL was returned.', 502)
  return url
}

/** Uploads one PNG/JPEG/WebP (≤ 5 MB) as the store's payment QR. Vendor JWT must own the store. */
export async function uploadVendorPaymentQr(
  vendorId: string,
  file: File,
): Promise<{ vendorId: string; paymentQrUrl: string }> {
  const formData = new FormData()
  formData.append('files', file)
  const payload = await apiUpload<{
    data: {
      vendorDocumentId?: string
      paymentQr?: StrapiMedia | null
    }
  }>(`/vendors/${vendorId}/payment-qr`, formData)
  const url = resolveMediaUrl(payload.data?.paymentQr?.url)
  if (!url) {
    throw new ApiError('Upload succeeded but no QR image URL was returned.', 502)
  }
  return {
    vendorId: payload.data.vendorDocumentId ?? vendorId,
    paymentQrUrl: url,
  }
}


export async function fetchProducts(): Promise<Product[]> {
  const rows = await apiFetchAll<StrapiProduct>('/products', {
    auth: false,
    query: {
      'populate[vendor]': 'true',
      'populate[commodity]': 'true',
      'sort[0]': 'name:asc',
    },
  })
  return rows.map(mapProduct)
}

export async function createProduct(
  vendorId: string,
  input: ProductFormInput,
): Promise<Product> {
  const payload = await apiRequest<{ data: StrapiProduct }>('/products', {
    method: 'POST',
    body: {
      data: {
        vendor: vendorId,
        commodity: input.commodityId,
        name: input.name.trim(),
        description: input.description.trim(),
        category: input.category,
        unit: input.unit,
        vendorPrice: input.vendorPrice,
        weightKg: input.weightKg,
        stock: input.stock,
        imageUrl: toStoredMediaUrl(input.imageUrl),
        isAvailable: input.isAvailable,
        isArchived: false,
      },
    },
    query: {
      'populate[vendor]': 'true',
      'populate[commodity]': 'true',
    },
  })
  return mapProduct(payload.data)
}

export async function updateProduct(
  productId: string,
  input: Partial<Omit<ProductFormInput, 'commodityId'>> & {
    commodityId?: string
    isArchived?: boolean
    isAvailable?: boolean
  },
): Promise<Product> {
  const data: Record<string, unknown> = {}
  if (input.commodityId !== undefined) data.commodity = input.commodityId
  if (input.name !== undefined) data.name = input.name.trim()
  if (input.description !== undefined) data.description = input.description.trim()
  if (input.category !== undefined) data.category = input.category
  if (input.unit !== undefined) data.unit = input.unit
  if (input.vendorPrice !== undefined) data.vendorPrice = input.vendorPrice
  if (input.weightKg !== undefined) data.weightKg = input.weightKg
  if (input.stock !== undefined) data.stock = input.stock
  if (input.imageUrl !== undefined) data.imageUrl = toStoredMediaUrl(input.imageUrl)
  if (input.isAvailable !== undefined) data.isAvailable = input.isAvailable
  if (input.isArchived !== undefined) data.isArchived = input.isArchived

  const payload = await apiRequest<{ data: StrapiProduct }>(`/products/${productId}`, {
    method: 'PUT',
    body: { data },
    query: {
      'populate[vendor]': 'true',
      'populate[commodity]': 'true',
    },
  })
  return mapProduct(payload.data)
}

export async function fetchVendorAccounts(): Promise<VendorUser[]> {
  const payload = await apiRequest<{
    data: Array<{
      documentId: string
      username?: string
      name?: string
      email?: string
      phone?: string
      blocked?: boolean
      isActive?: boolean
    }>
  }>('/lgu/vendor-accounts')
  const rows = Array.isArray(payload.data) ? payload.data : []
  return rows.map((row) => ({
    id: row.documentId,
    name: row.name?.trim() || row.username?.trim() || row.email || 'Vendor user',
    email: (row.email ?? '').trim().toLowerCase(),
    phone: row.phone ?? '',
    password: '',
    isActive: row.isActive ?? !row.blocked,
  }))
}

export async function createVendorAccount(input: {
  name: string
  email: string
  phone: string
  password: string
  vendorIds?: string[]
}): Promise<VendorUser & { vendorIds: string[] }> {
  const vendorIds = input.vendorIds?.filter(Boolean) ?? []
  const payload = await apiRequest<{
    data: {
      documentId: string
      username?: string
      name?: string
      email?: string
      phone?: string
      vendorIds?: string[]
    }
  }>('/lgu/vendor-accounts', {
    method: 'POST',
    body: {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      password: input.password,
      vendorIds,
    },
  })
  return {
    id: payload.data.documentId,
    name: payload.data.name ?? input.name,
    email: payload.data.email ?? input.email,
    phone: payload.data.phone ?? input.phone,
    password: '',
    isActive: true,
    vendorIds: payload.data.vendorIds ?? vendorIds,
  }
}

export async function deleteVendorAccount(
  userId: string,
): Promise<{ unassignedVendorIds: string[] }> {
  const payload = await apiRequest<{
    data?: { unassignedVendorIds?: string[] }
  }>(`/lgu/vendor-accounts/${userId}`, {
    method: 'DELETE',
  })
  return {
    unassignedVendorIds: payload?.data?.unassignedVendorIds ?? [],
  }
}

export async function updateVendorAccount(
  userId: string,
  input: {
    name?: string
    email?: string
    phone?: string
    password?: string
    isActive?: boolean
  },
): Promise<VendorUser & { vendorIds: string[] }> {
  const body: Record<string, unknown> = {}
  if (input.name !== undefined) body.name = input.name.trim()
  if (input.email !== undefined) body.email = input.email.trim().toLowerCase()
  if (input.phone !== undefined) body.phone = input.phone.trim()
  if (input.password !== undefined) body.password = input.password
  if (input.isActive !== undefined) body.isActive = input.isActive

  const payload = await apiRequest<{
    data: {
      documentId: string
      name?: string
      email?: string
      phone?: string
      isActive?: boolean
      vendorIds?: string[]
    }
  }>(`/lgu/vendor-accounts/${userId}`, {
    method: 'PUT',
    body,
  })
  return {
    id: payload.data.documentId,
    name: payload.data.name ?? input.name ?? '',
    email: payload.data.email ?? input.email ?? '',
    phone: payload.data.phone ?? input.phone ?? '',
    password: '',
    isActive: payload.data.isActive ?? input.isActive ?? true,
    vendorIds: payload.data.vendorIds ?? [],
  }
}

/** Uploads one PNG/JPEG/WebP (≤ 5 MB) as a product photo. Vendor JWT must own the store. */
export async function uploadProductImage(productId: string, file: File): Promise<string> {
  const formData = new FormData()
  formData.append('files', file)
  const payload = await apiUpload<{ data: { imageUrl?: string } }>(
    `/products/${productId}/image`,
    formData,
  )
  const url = resolveMediaUrl(payload.data?.imageUrl)
  if (!url) throw new ApiError('Upload succeeded but no image URL was returned.', 502)
  return url
}

/** Uploads one PNG/JPEG/WebP (≤ 5 MB) as a commodity photo. LGU admin only. */
export async function uploadCommodityImage(commodityId: string, file: File): Promise<string> {
  const formData = new FormData()
  formData.append('files', file)
  const payload = await apiUpload<{ data: { imageUrl?: string } }>(
    `/commodities/${commodityId}/image`,
    formData,
  )
  const url = resolveMediaUrl(payload.data?.imageUrl)
  if (!url) throw new ApiError('Upload succeeded but no image URL was returned.', 502)
  return url
}
