export type ProductCategory =
  | 'Vegetables'
  | 'Fruits'
  | 'Seafood'
  | 'Meat'
  | 'Poultry'
  | 'Rice and Grains'
  | 'Eggs and Dairy'
  | 'Spices and Condiments'
  | 'Delicacy'

export type ProductUnit = 'kg' | 'piece' | 'bundle' | 'tray' | 'pack'

export type OrderStatus =
  | 'pending_payment'
  | 'awaiting_vendor_confirmation'
  | 'confirmed'
  | 'payment_rejected'
  | 'cancelled'

export type DeliveryStatus =
  | 'packing'
  | 'ready_for_keri'
  | 'out_for_delivery'
  | 'delivered'

export type OfferStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'countered'
  | 'counter_accepted'
  | 'counter_declined'

export type AppRole = 'customer' | 'vendor' | 'admin'

export interface Commodity {
  id: string
  name: string
  description: string
  category: ProductCategory
  /** Suggested default unit — vendors may override with kg or piece. */
  unit: ProductUnit
  /** LGU guidance — lowest allowed vendor-declared price. */
  priceMin: number
  /** LGU guidance — highest allowed vendor-declared price. */
  priceMax: number
  imageUrl: string
  effectiveFrom: string
  isActive: boolean
}

export interface PriceHistoryEntry {
  id: string
  commodityId: string
  previousPriceMin: number
  previousPriceMax: number
  newPriceMin: number
  newPriceMax: number
  effectiveFrom: string
  changedAt: string
  note?: string
}

/** Palengke / market branch — owns Keri pickup coordinates. */
export interface Branch {
  id: string
  name: string
  address: string
  /** Pickup latitude for Keri (per palengke, not per stall). */
  lat: number
  /** Pickup longitude for Keri (per palengke, not per stall). */
  lng: number
  isActive: boolean
}

/**
 * Vendor account (person). Credentials live here — one user can own many stores.
 * Login UI is not wired yet; plaintext local storage only.
 */
export interface VendorUser {
  id: string
  name: string
  email: string
  phone: string
  password: string
  isActive: boolean
}

/** Marketplace stall / store. Owned by a VendorUser via ownerUserId. */
export interface Vendor {
  id: string
  name: string
  description: string
  categories: ProductCategory[]
  /** Stall label / aisle text (not the Keri pickup pin). */
  location: string
  /** Palengke this stall belongs to — pickup lon/lat comes from Branch. */
  branchId: string
  imageUrl: string
  isAvailable: boolean
  /** Daily open time in 24h `HH:mm` (local). */
  opensAt: string
  /** Order cut-off in 24h `HH:mm` (local). Past this, vendor is closed for new orders. */
  cutoffTime: string
  /** Curated store rating (1–5). Used for home “top rated”. */
  rating: number
  qrLabel: string
  /** Absolute URL of the vendor-uploaded payment QR image, when set. */
  paymentQrUrl: string
  /** Vendor user who owns this store (lipatan = change this). */
  ownerUserId: string
}

/** Vendor listing of an LGU commodity. Selling price is vendor-declared within range. */
export interface Product {
  id: string
  vendorId: string
  commodityId: string
  name: string
  description: string
  category: ProductCategory
  unit: ProductUnit
  /** Vendor-declared unit price (must sit inside commodity priceMin–priceMax). */
  vendorPrice: number
  /** Weight per unit in kilograms. Required (> 0) by the backend at checkout. */
  weightKg: number
  stock: number
  /** Units currently locked in unconfirmed customer checkouts. */
  reservedStock?: number
  imageUrl: string
  isAvailable: boolean
  isFeatured?: boolean
  isPopular?: boolean
  isArchived?: boolean
}

export interface CartItem {
  productId: string
  vendorId: string
  quantity: number
  /** When set, checkout uses the negotiated unit price from this accepted offer. */
  acceptedOfferId?: string
}

export interface Offer {
  id: string
  productId: string
  vendorId: string
  commodityId: string
  productName: string
  quantity: number
  unit: ProductUnit
  /** Midpoint / reference LGU range snapshot when the offer was created. */
  standardUnitPriceSnapshot: number
  proposedUnitPrice: number
  counterUnitPrice?: number
  status: OfferStatus
  customerLabel: string
  createdAt: string
  updatedAt: string
  note?: string
}

export interface OrderItemSnapshot {
  productId: string
  commodityId?: string
  name: string
  unit: ProductUnit
  unitPrice: number
  standardUnitPrice: number
  quantity: number
  lineTotal: number
  imageUrl: string
  pricingSource: 'standard' | 'negotiated'
  offerId?: string
}

export interface Order {
  id: string
  /**
   * Booking group forwarded to Keri.
   * One per checkout — covers a single-vendor order or all sibling multi-vendor orders.
   */
  bookingGroupId: string
  vendorId: string
  vendorName: string
  customerName: string
  contactNumber: string
  /** Where Keri should drop off the order. */
  deliveryAddress: string
  notes?: string
  items: OrderItemSnapshot[]
  subtotal: number
  /** Share of the (placeholder) Keri delivery fee for this vendor order. */
  deliveryFee: number
  /** Straight-line km from drop-off pin to the vendor branch (from checkout). */
  distanceKm?: number
  total: number
  status: OrderStatus
  /** Set when payment is confirmed — tracks Keri delivery progress. */
  deliveryStatus?: DeliveryStatus
  /**
   * Shared Keri tracking id for the whole booking group once dispatched
   * (first sibling moves to out_for_delivery).
   */
  keriTrackingId?: string
  /** Keri proof-of-delivery image URL from the status webhook. */
  podUrl?: string
  /**
   * 5-digit pickup PIN — generated when order becomes Ready for Keri.
   * Shown to the vendor; copied into Keri rider remarks for handoff verification.
   */
  pickupCode?: string
  /** Palengke / branch used for Keri pickup (from vendor.branchId at checkout). */
  branchId: string
  branchName: string
  /** Snapshot of palengke pickup coords for Keri at checkout time. */
  pickupLat: number
  pickupLng: number
  createdAt: string
  updatedAt: string
  transactionReference?: string
  paymentSubmittedAt?: string
  /** ISO timestamp when an unpaid order's 10-minute stock lock expires. */
  reservationExpiresAt?: string
  cancelledBy?: 'customer' | 'vendor' | 'system'
  cancelledAt?: string
  cancelReason?: string
}

export interface CommodityFormInput {
  name: string
  description: string
  category: ProductCategory
  unit: ProductUnit
  priceMin: number
  priceMax: number
  imageUrl: string
  isActive: boolean
}

export interface ProductFormInput {
  commodityId: string
  name: string
  description: string
  category: ProductCategory
  unit: ProductUnit
  vendorPrice: number
  /** Weight per unit in kilograms (must be positive). */
  weightKg: number
  stock: number
  imageUrl: string
  isAvailable: boolean
}

export interface VendorProfileInput {
  name: string
  description: string
  location: string
  isAvailable: boolean
  opensAt: string
  cutoffTime: string
}

export interface VendorUserCreateInput {
  name: string
  email: string
  phone: string
  password: string
  isActive?: boolean
  /** Required when creating through the LGU vendor-account endpoint. */
  vendorIds?: string[]
}

export type VendorUserUpdateInput = {
  name?: string
  email?: string
  phone?: string
  password?: string
  isActive?: boolean
}

export interface VendorCreateInput {
  name: string
  description: string
  location: string
  branchId: string
  categories: ProductCategory[]
  imageUrl: string
  isAvailable: boolean
  opensAt: string
  cutoffTime: string
  qrLabel: string
  rating: number
  /** Optional on create when using API — assign later via LGU vendor-accounts. */
  ownerUserId?: string
}

/** Admin may also update rating, palengke, owner (lipatan), cover, and categories. */
export type VendorUpdateInput = VendorProfileInput & {
  rating?: number
  branchId?: string
  ownerUserId?: string
  categories?: ProductCategory[]
  imageUrl?: string
  qrLabel?: string
}

export interface BranchFormInput {
  name: string
  address: string
  lat: number
  lng: number
  isActive: boolean
}

export interface CheckoutFormInput {
  customerName: string
  contactNumber: string
  /** Customer drop-off / delivery address for Keri. */
  deliveryAddress: string
  /** Drop-off pin latitude (WGS84). `null` until the customer provides one. */
  dropoffLat: number | null
  /** Drop-off pin longitude (WGS84). `null` until the customer provides one. */
  dropoffLng: number | null
  /** Landmark / handoff hint for the rider. */
  dropoffLandmark: string
  notes?: string
}

export interface OfferFormInput {
  productId: string
  quantity: number
  proposedUnitPrice: number
  customerLabel?: string
  note?: string
}

export type ChatSender = 'customer' | 'vendor'

export interface ChatThread {
  id: string
  vendorId: string
  customerLabel: string
  createdAt: string
  updatedAt: string
  lastMessagePreview: string
  /** ISO timestamp — customer has read messages up to this time. */
  customerLastReadAt: string
  /** ISO timestamp — vendor has read messages up to this time. */
  vendorLastReadAt: string
}

export interface ChatMessage {
  id: string
  threadId: string
  sender: ChatSender
  body: string
  /** Optional photo attached to the message. */
  imageUrl?: string
  createdAt: string
}

/** Customer feedback left for a vendor, usually tied to a delivered order. */
export interface VendorFeedback {
  id: string
  vendorId: string
  /** Order the feedback is about - one feedback per order. */
  orderId?: string
  customerName: string
  /** 1-5 stars. */
  rating: number
  comment: string
  createdAt: string
}

export type TextSize = 'small' | 'default' | 'large' | 'xlarge'
