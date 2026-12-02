import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Plus, Store, UserRound } from 'lucide-react'
import { toast } from 'sonner'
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
import { Switch } from '@/components/ui/switch'
import { EmptyState } from '@/components/shared/EmptyState'
import {
  AdminListPagination,
  AdminListSearch,
} from '@/features/admin/components/AdminListControls'
import { matchesSearch, paginateItems } from '@/features/admin/lib/admin-list'
import { useVendorStore } from '@/stores/vendor-store'
import { useVendorUserStore } from '@/stores/vendor-user-store'
import type { VendorUserCreateInput } from '@/types'

const DEFAULT_USER_FORM: VendorUserCreateInput = {
  name: '',
  email: '',
  phone: '',
  password: '',
  isActive: true,
}

function CreateUserDialog() {
  const addUser = useVendorUserStore((s) => s.addUser)
  const vendors = useVendorStore((s) => s.vendors)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<VendorUserCreateInput>(DEFAULT_USER_FORM)

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) setForm({ ...DEFAULT_USER_FORM, vendorIds: [] })
    setOpen(isOpen)
  }

  const toggleVendor = (vendorId: string) => {
    setForm((f) => {
      const current = f.vendorIds ?? []
      return {
        ...f,
        vendorIds: current.includes(vendorId)
          ? current.filter((id) => id !== vendorId)
          : [...current, vendorId],
      }
    })
  }

  const handleSave = async () => {
    const result = await addUser(form)
    if (result.ok) {
      toast.success(`Created user ${result.user.name}`)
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
          Create user
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create vendor user</DialogTitle>
          <DialogDescription>
            Creates a vendor login. You can assign stores now or later.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="user-name">Full name</Label>
              <Input
                id="user-name"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="e.g. Aling Nena"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                autoComplete="off"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
                placeholder="vendor@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-phone">Phone</Label>
              <Input
                id="user-phone"
                type="tel"
                autoComplete="off"
                value={form.phone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phone: e.target.value }))
                }
                placeholder="09XXXXXXXXX"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-password">Password</Label>
              <Input
                id="user-password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                placeholder="At least 8 characters"
              />
            </div>
            <div className="space-y-2">
              <Label>Assign stores (optional)</Label>
              <div className="max-h-40 space-y-2 overflow-y-auto rounded-lg border border-border p-3">
                {vendors.length === 0 ? (
                  <p className="text-xs text-muted">
                    No stores yet. You can still create this user and assign stores later.
                  </p>
                ) : (
                  vendors.map((vendor) => {
                    const checked = (form.vendorIds ?? []).includes(vendor.id)
                    return (
                      <label
                        key={vendor.id}
                        className="flex cursor-pointer items-center gap-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleVendor(vendor.id)}
                        />
                        <span>{vendor.name}</span>
                      </label>
                    )
                  })
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="user-active"
                checked={form.isActive ?? true}
                onCheckedChange={(checked) =>
                  setForm((f) => ({ ...f, isActive: checked }))
                }
              />
              <Label htmlFor="user-active">Active account</Label>
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSave}>Create user</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function AdminUsersPage() {
  const users = useVendorUserStore((s) => s.users)
  const vendors = useVendorStore((s) => s.vendors)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    return users.filter((user) => {
      if (status === 'active' && !user.isActive) return false
      if (status === 'inactive' && user.isActive) return false
      return matchesSearch(search, user.name, user.email, user.phone)
    })
  }, [users, search, status])

  const paged = useMemo(() => paginateItems(filtered, page), [filtered, page])

  useEffect(() => {
    setPage(1)
  }, [search, status])

  useEffect(() => {
    if (page !== paged.page) setPage(paged.page)
  }, [page, paged.page])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-primary-deep">
            Vendor users
          </h1>
          <p className="mt-1 text-sm text-muted">
            Accounts and credentials. Create users here, then assign{' '}
            <Link
              to="/admin/vendors"
              className="font-medium text-primary underline"
            >
              stores
            </Link>
            .
          </p>
        </div>
        <CreateUserDialog />
      </div>

      {users.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="No vendor users"
          description="Create a user, then create or transfer stores to them."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <AdminListSearch
              value={search}
              onChange={setSearch}
              placeholder="Search name, email, or phone…"
            />
            <Select
              value={status}
              onValueChange={(value) =>
                setStatus(value as 'all' | 'active' | 'inactive')
              }
            >
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={UserRound}
              title="No matching users"
              description="Try a different search or status filter."
              actionLabel="Clear filters"
              onAction={() => {
                setSearch('')
                setStatus('all')
              }}
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface sm:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-warm-white text-left">
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Name
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Email
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Stores
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Status
                      </th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {paged.items.map((user) => {
                      const storeCount = vendors.filter(
                        (v) => v.ownerUserId === user.id,
                      ).length
                      return (
                        <tr
                          key={user.id}
                          className="border-b border-border last:border-0 hover:bg-warm-white/50"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                                <UserRound className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-primary-deep">
                                  {user.name}
                                </p>
                                <p className="text-xs text-muted">{user.phone}</p>
                              </div>
                            </div>
                          </td>
                          <td className="max-w-[16rem] truncate px-4 py-3 text-muted">
                            {user.email}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge variant="secondary" className="gap-1">
                              <Store className="h-3 w-3" />
                              {storeCount}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge variant={user.isActive ? 'success' : 'muted'}>
                              {user.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <Button asChild variant="ghost" size="sm" className="gap-1">
                              <Link to={`/admin/users/${user.id}`}>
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
                {paged.items.map((user) => {
                  const storeCount = vendors.filter(
                    (v) => v.ownerUserId === user.id,
                  ).length
                  return (
                    <Link
                      key={user.id}
                      to={`/admin/users/${user.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-primary-deep">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <Badge variant={user.isActive ? 'success' : 'muted'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          <Badge variant="secondary" className="gap-1">
                            <Store className="h-3 w-3" />
                            {storeCount}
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
                noun="users"
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      )}
    </div>
  )
}
