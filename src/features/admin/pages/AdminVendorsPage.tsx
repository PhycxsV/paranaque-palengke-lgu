import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, MapPin, Plus, Store, User, X } from 'lucide-react'
import { toast } from 'sonner'
import { CATEGORIES } from '@/constants'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { EmptyState } from '@/components/shared/EmptyState'
import {
  AdminListPagination,
  AdminListSearch,
} from '@/features/admin/components/AdminListControls'
import { matchesSearch, paginateItems } from '@/features/admin/lib/admin-list'
import { useBranchStore } from '@/stores/branch-store'
import { useVendorStore } from '@/stores/vendor-store'
import { useVendorUserStore } from '@/stores/vendor-user-store'
import type { ProductCategory, VendorCreateInput } from '@/types'

const DEFAULT_STORE_FORM: VendorCreateInput = {
  name: '',
  description: '',
  location: '',
  branchId: '',
  categories: [],
  imageUrl: '',
  opensAt: '05:00',
  cutoffTime: '17:00',
  qrLabel: '',
  isAvailable: true,
  rating: 4.5,
  ownerUserId: '',
}

function CreateStoreDialog() {
  const addVendor = useVendorStore((s) => s.addVendor)
  const allBranches = useBranchStore((s) => s.branches)
  const users = useVendorUserStore((s) => s.users)
  const activeUsers = useMemo(
    () => users.filter((u) => u.isActive),
    [users],
  )
  const branches = useMemo(
    () => allBranches.filter((b) => b.isActive),
    [allBranches],
  )
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<VendorCreateInput>(DEFAULT_STORE_FORM)

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setForm({
        ...DEFAULT_STORE_FORM,
        branchId: branches[0]?.id ?? '',
        ownerUserId: activeUsers[0]?.id ?? '',
      })
    }
    setOpen(isOpen)
  }

  const toggleCategory = (category: ProductCategory) => {
    setForm((f) => {
      const has = f.categories.includes(category)
      return {
        ...f,
        categories: has
          ? f.categories.filter((c) => c !== category)
          : [...f.categories, category],
      }
    })
  }

  const handleSave = async () => {
    const result = await addVendor(form)
    if (result.ok) {
      toast.success(`Added store ${result.vendor.name}`)
      setOpen(false)
    } else {
      toast.error(result.message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button className="gap-1.5">
          <Plus className="h-4 w-4" />
          Create store
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create store</DialogTitle>
          <DialogDescription>
            Register a marketplace stall. Owner can be assigned now or later when
            creating a vendor login account.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="store-owner">Owner (vendor user)</Label>
              <select
                id="store-owner"
                className="flex h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
                value={form.ownerUserId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, ownerUserId: e.target.value }))
                }
              >
                <option value="">Select vendor user…</option>
                {activeUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} · {user.email}
                  </option>
                ))}
              </select>
              {activeUsers.length === 0 ? (
                <p className="text-[11px] text-amber-700">
                  No vendor users yet.{' '}
                  <Link to="/admin/users" className="underline">
                    Create a user
                  </Link>{' '}
                  first.
                </p>
              ) : (
                <p className="text-[11px] text-muted">
                  One user can own multiple stores. Credentials stay on the
                  user.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vendor-name">Store name</Label>
              <Input
                id="vendor-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Aling Nena's Stall"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vendor-desc">Description</Label>
              <Textarea
                id="vendor-desc"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                rows={3}
                placeholder="What this stall is known for"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vendor-branch">Palengke / market</Label>
              <select
                id="vendor-branch"
                className="flex h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
                value={form.branchId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, branchId: e.target.value }))
                }
              >
                <option value="">Select palengke…</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted">
                Keri pickup uses this palengke’s lon/lat — not the stall.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vendor-location">Stall label</Label>
              <Input
                id="vendor-location"
                value={form.location}
                onChange={(e) =>
                  setForm((f) => ({ ...f, location: e.target.value }))
                }
                placeholder="e.g. Stall A12 / Row B"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vendor-rating">Rating (1–5)</Label>
              <Input
                id="vendor-rating"
                type="number"
                min={1}
                max={5}
                step={0.1}
                value={form.rating}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    rating: Number(e.target.value),
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Categories</Label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const selected = form.categories.includes(cat)
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                        selected
                          ? 'border-primary bg-primary-50 text-primary-deep'
                          : 'border-border bg-surface text-muted hover:border-primary/40'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                })}
              </div>
              <p className="text-[11px] text-muted">Select at least one category.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vendor-image">Image URL</Label>
              <Input
                id="vendor-image"
                value={form.imageUrl}
                onChange={(e) =>
                  setForm((f) => ({ ...f, imageUrl: e.target.value }))
                }
                placeholder="https://..."
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="vendor-opens">Opens at</Label>
                <Input
                  id="vendor-opens"
                  type="time"
                  value={form.opensAt}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, opensAt: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vendor-cutoff">Cutoff time</Label>
                <Input
                  id="vendor-cutoff"
                  type="time"
                  value={form.cutoffTime}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cutoffTime: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vendor-qr">QR label</Label>
              <Input
                id="vendor-qr"
                value={form.qrLabel}
                onChange={(e) =>
                  setForm((f) => ({ ...f, qrLabel: e.target.value }))
                }
                placeholder="e.g. QRPH · Aling Nena"
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="vendor-available"
                checked={form.isAvailable}
                onCheckedChange={(checked) =>
                  setForm((f) => ({ ...f, isAvailable: checked }))
                }
              />
              <Label htmlFor="vendor-available">Available for orders</Label>
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSave}>Create store</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function AdminVendorsPage() {
  const vendors = useVendorStore((s) => s.vendors)
  const branches = useBranchStore((s) => s.branches)
  const users = useVendorUserStore((s) => s.users)
  const [search, setSearch] = useState('')
  const [branchId, setBranchId] = useState('all')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    return vendors.filter((vendor) => {
      if (branchId !== 'all' && vendor.branchId !== branchId) return false
      const branchName =
        branches.find((b) => b.id === vendor.branchId)?.name ?? ''
      const owner = users.find((u) => u.id === vendor.ownerUserId)
      return matchesSearch(
        search,
        vendor.name,
        vendor.location,
        branchName,
        owner?.name,
        owner?.email,
      )
    })
  }, [vendors, branches, users, search, branchId])

  const paged = useMemo(() => paginateItems(filtered, page), [filtered, page])

  useEffect(() => {
    setPage(1)
  }, [search, branchId])

  useEffect(() => {
    if (page !== paged.page) setPage(paged.page)
  }, [page, paged.page])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-primary-deep">Stores</h1>
          <p className="mt-1 text-sm text-muted">
            Marketplace stalls. Ownership (credentials) lives on{' '}
            <Link to="/admin/users" className="font-medium text-primary underline">
              vendor users
            </Link>
            . Manage markets under{' '}
            <Link
              to="/admin/branches"
              className="font-medium text-primary underline"
            >
              Palengkes
            </Link>
            .
          </p>
        </div>
        <CreateStoreDialog />
      </div>

      {vendors.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No stores"
          description="No stores are registered yet."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <AdminListSearch
              value={search}
              onChange={setSearch}
              placeholder="Search store, owner, or stall…"
            />
            <Select value={branchId} onValueChange={setBranchId}>
              <SelectTrigger className="w-full sm:w-64" aria-label="Filter by palengke">
                <SelectValue placeholder="All palengkes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All palengkes</SelectItem>
                {branches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                    {!b.isActive ? ' (inactive)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {branchId !== 'all' || search ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setBranchId('all')
                  setSearch('')
                }}
                className="gap-1.5"
              >
                <X className="h-4 w-4" />
                Clear
              </Button>
            ) : null}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No matching stores"
              description="Try another search or palengke filter."
              actionLabel="Clear filters"
              onAction={() => {
                setBranchId('all')
                setSearch('')
              }}
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface sm:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-warm-white text-left">
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Store
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Palengke
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Owner
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Status
                      </th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {paged.items.map((vendor) => {
                      const owner = users.find((u) => u.id === vendor.ownerUserId)
                      const branchName =
                        branches.find((b) => b.id === vendor.branchId)?.name ??
                        'Unassigned'
                      return (
                        <tr
                          key={vendor.id}
                          className="border-b border-border last:border-0 hover:bg-warm-white/50"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                                <Store className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-primary-deep">
                                  {vendor.name}
                                </p>
                                <p className="truncate text-xs text-muted">
                                  {vendor.location}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="max-w-[14rem] truncate px-4 py-3 text-muted">
                            {branchName}
                          </td>
                          <td className="max-w-[14rem] px-4 py-3">
                            <div className="flex items-center gap-1.5 truncate text-muted">
                              <User className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">
                                {owner ? owner.name : 'No owner'}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge
                              variant={vendor.isAvailable ? 'success' : 'muted'}
                            >
                              {vendor.isAvailable ? 'Available' : 'Unavailable'}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <Button asChild variant="ghost" size="sm" className="gap-1">
                              <Link to={`/admin/vendors/${vendor.id}`}>
                                Open
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2 sm:hidden">
                {paged.items.map((vendor) => {
                  const owner = users.find((u) => u.id === vendor.ownerUserId)
                  const branchName =
                    branches.find((b) => b.id === vendor.branchId)?.name ??
                    'Unassigned'
                  return (
                    <Link
                      key={vendor.id}
                      to={`/admin/vendors/${vendor.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-primary-deep">
                          {vendor.name}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {branchName} · {vendor.location}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <Badge
                            variant={vendor.isAvailable ? 'success' : 'muted'}
                          >
                            {vendor.isAvailable ? 'Available' : 'Unavailable'}
                          </Badge>
                          <Badge variant="secondary">
                            {owner ? owner.name : 'No owner'}
                          </Badge>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                    </Link>
                  )
                })}
              </div>

              <AdminListPagination
                page={paged.page}
                pageCount={paged.pageCount}
                total={paged.total}
                from={paged.from}
                to={paged.to}
                noun="stores"
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      )}
    </div>
  )
}
