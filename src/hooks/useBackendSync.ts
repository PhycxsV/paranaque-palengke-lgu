import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  fetchBranches,
  fetchChatMessages,
  fetchChatThreads,
  fetchCommodities,
  fetchOrders,
  fetchPriceHistory,
  fetchProducts,
  fetchVendorAccounts,
  fetchVendors,
  isApiConfigured,
} from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { useBranchStore } from '@/stores/branch-store'
import { useChatStore } from '@/stores/chat-store'
import { useCommodityStore } from '@/stores/commodity-store'
import { hydrateCustomerProfile } from '@/stores/customer-profile-store'
import { useSessionStore } from '@/stores/session-reset-store'
import { useOrderStore } from '@/stores/order-store'
import { useProductStore } from '@/stores/product-store'
import { useVendorStore } from '@/stores/vendor-store'
import { useVendorUserStore } from '@/stores/vendor-user-store'

export function useBackendSync() {
  const restoreSession = useAuthStore((s) => s.restoreSession)
  const user = useAuthStore((s) => s.user)
  const jwt = useAuthStore((s) => s.jwt)
  const [catalogReady, setCatalogReady] = useState(!isApiConfigured())
  const [catalogError, setCatalogError] = useState<string | null>(null)

  useEffect(() => {
    void restoreSession()
  }, [restoreSession])

  useEffect(() => {
    if (!isApiConfigured()) {
      setCatalogReady(true)
      return
    }

    let cancelled = false
    const maxAttempts = 3

    async function loadCatalog() {
      setCatalogReady(false)
      setCatalogError(null)

      let lastMessage = 'Unable to load catalog from the API.'
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        if (cancelled) return
        try {
          const [branches, commodities, vendorBundle, products] =
            await Promise.all([
              fetchBranches(),
              fetchCommodities(),
              fetchVendors(),
              fetchProducts(),
            ])

          // Always hydrate global stores. StrictMode remounts cancel the first
          // effect; discarding a successful fetch left every data page empty
          // until a full browser refresh.
          useBranchStore.setState({ branches })
          useCommodityStore.setState({ commodities })
          useVendorStore.setState({ vendors: vendorBundle.vendors })
          useVendorUserStore.setState((state) => {
            const byId = new Map(state.users.map((u) => [u.id, u]))
            for (const owner of vendorBundle.owners) {
              byId.set(owner.id, {
                ...byId.get(owner.id),
                ...owner,
                password: '',
              })
            }
            return { users: [...byId.values()] }
          })
          useProductStore.setState({ products })

          const session = useSessionStore.getState()
          if (
            !vendorBundle.vendors.some((v) => v.id === session.activeVendorId) &&
            vendorBundle.vendors[0]
          ) {
            useSessionStore.setState({
              activeVendorId: vendorBundle.vendors[0].id,
            })
          }

          if (!cancelled) {
            setCatalogError(null)
            setCatalogReady(true)
          }
          return
        } catch (error) {
          lastMessage =
            error instanceof Error
              ? error.message
              : 'Unable to load catalog from the API.'
          if (cancelled) return
          if (attempt < maxAttempts) {
            await new Promise((resolve) =>
              window.setTimeout(resolve, 400 * attempt),
            )
          }
        }
      }

      if (cancelled) return
      setCatalogError(lastMessage)
      setCatalogReady(true)
      toast.error(`Backend: ${lastMessage}`)
    }

    void loadCatalog()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!isApiConfigured() || !jwt || !user) {
      if (isApiConfigured() && !jwt) {
        useOrderStore.setState({ orders: [] })
        useChatStore.setState({ threads: [], messages: [] })
      }
      return
    }

    let cancelled = false

    async function loadPrivate() {
      try {
        const orders = await fetchOrders()
        useOrderStore.setState({ orders })
      } catch {
        // Orders endpoint may be restricted for this role.
      }

      try {
        if (user!.role === 'lgu-admin') {
          const [history, vendorBundle] = await Promise.all([
            fetchPriceHistory(),
            fetchVendors(),
          ])
          useCommodityStore.setState({ priceHistory: history })
          useVendorStore.setState({ vendors: vendorBundle.vendors })

          try {
            const accounts = await fetchVendorAccounts()
            useVendorUserStore.setState({ users: accounts })
          } catch {
            // Fallback for older backends without GET /lgu/vendor-accounts.
            if (vendorBundle.owners.length > 0) {
              useVendorUserStore.setState((state) => {
                const byId = new Map(state.users.map((u) => [u.id, u]))
                for (const owner of vendorBundle.owners) {
                  byId.set(owner.id, {
                    ...byId.get(owner.id),
                    ...owner,
                    password: '',
                  })
                }
                return { users: [...byId.values()] }
              })
            }
          }
        }
      } catch {
        // Price history / LGU vendor lists are LGU-only.
      }

      if (user!.role === 'customer') {
        // Restores saved drop-off details after a session restore or sign-in.
        await hydrateCustomerProfile()
      }

      try {
        if (user!.role === 'customer' || user!.role === 'vendor') {
          const [threads, messages] = await Promise.all([
            fetchChatThreads(),
            fetchChatMessages(),
          ])
          useChatStore.setState({ threads, messages })
        }
      } catch {
        // Chat may be unavailable for this session.
      }

      if (cancelled) return

      if (user!.role === 'vendor') {
        const owned = useVendorStore
          .getState()
          .vendors.filter((v) => v.ownerUserId === user!.id)
        if (owned[0]) {
          const current = useSessionStore.getState().activeVendorId
          if (!owned.some((v) => v.id === current)) {
            useSessionStore.setState({ activeVendorId: owned[0].id })
          }
        }
      }
    }

    void loadPrivate()
    return () => {
      cancelled = true
    }
  }, [jwt, user])

  return { catalogReady, catalogError, apiConfigured: isApiConfigured() }
}
