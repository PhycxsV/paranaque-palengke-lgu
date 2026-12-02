import { useEffect, useMemo, useState } from 'react'
import { MapPin, Plus, Save, Trash2 } from 'lucide-react'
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
import { MapPinPicker } from '@/components/shared/MapPinPicker'
import {
  AdminListPagination,
  AdminListSearch,
} from '@/features/admin/components/AdminListControls'
import { matchesSearch, paginateItems } from '@/features/admin/lib/admin-list'
import { useBranchStore } from '@/stores/branch-store'
import { useVendorStore } from '@/stores/vendor-store'
import type { Branch, BranchFormInput } from '@/types'

const DEFAULT_FORM: BranchFormInput = {
  name: '',
  address: '',
  lat: 14.4793,
  lng: 121.0198,
  isActive: true,
}

function BranchFormFields({
  form,
  setForm,
  idPrefix,
}: {
  form: BranchFormInput
  setForm: (next: BranchFormInput) => void
  idPrefix: string
}) {
  return (
    <div className="space-y-4 py-2">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-name`}>Palengke name</Label>
        <Input
          id={`${idPrefix}-name`}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. Baclaran Public Market"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-address`}>Address</Label>
        <Input
          id={`${idPrefix}-address`}
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          placeholder="Area / city"
        />
      </div>

      <MapPinPicker
        lat={form.lat}
        lng={form.lng}
        onChange={({ lat, lng }) => setForm({ ...form, lat, lng })}
        onPlaceSelected={({ address, lat, lng }) =>
          setForm({
            ...form,
            // Market pin is fixed — Find place just fills address + lat/lng.
            address,
            lat,
            lng,
          })
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-lat`}>Pickup latitude</Label>
          <Input
            id={`${idPrefix}-lat`}
            type="number"
            step="any"
            value={form.lat}
            onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-lng`}>Pickup longitude</Label>
          <Input
            id={`${idPrefix}-lng`}
            type="number"
            step="any"
            value={form.lng}
            onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })}
          />
        </div>
      </div>
      <p className="text-[11px] text-muted">
        Keri uses this palengke’s lat/lng as the pickup pin for every stall under
        it. Prefer the map; numbers stay editable as a fallback.
      </p>
      <div className="flex items-center gap-3">
        <Switch
          id={`${idPrefix}-active`}
          checked={form.isActive}
          onCheckedChange={(checked) => setForm({ ...form, isActive: checked })}
        />
        <Label htmlFor={`${idPrefix}-active`}>Active</Label>
      </div>
    </div>
  )
}

function CreateBranchDialog() {
  const addBranch = useBranchStore((s) => s.addBranch)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<BranchFormInput>(DEFAULT_FORM)

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) setForm(DEFAULT_FORM)
    setOpen(isOpen)
  }

  const handleSave = async () => {
    const result = await addBranch(form)
    if (result.ok) {
      toast.success(`Added ${result.branch.name}`)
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
          Add palengke
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add palengke / market</DialogTitle>
          <DialogDescription>
            Register a market branch. Vendors will be assigned here; the map pin
            is the Keri pickup point.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <BranchFormFields form={form} setForm={setForm} idPrefix="create" />
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSave}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function EditBranchDialog({ branch }: { branch: Branch }) {
  const updateBranch = useBranchStore((s) => s.updateBranch)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<BranchFormInput>({
    name: branch.name,
    address: branch.address,
    lat: branch.lat,
    lng: branch.lng,
    isActive: branch.isActive,
  })

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setForm({
        name: branch.name,
        address: branch.address,
        lat: branch.lat,
        lng: branch.lng,
        isActive: branch.isActive,
      })
    }
    setOpen(isOpen)
  }

  const handleSave = async () => {
    const result = await updateBranch(branch.id, form)
    if (result.ok) {
      toast.success('Palengke updated')
      setOpen(false)
    } else {
      toast.error(result.message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Save className="h-3.5 w-3.5" />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit palengke</DialogTitle>
          <DialogDescription>
            Update name, address, or the Keri pickup pin on the map.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <BranchFormFields form={form} setForm={setForm} idPrefix={branch.id} />
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DeleteBranchDialog({
  branch,
  assignedStoreCount,
}: {
  branch: Branch
  assignedStoreCount: number
}) {
  const deleteBranch = useBranchStore((s) => s.deleteBranch)
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    const result = await deleteBranch(branch.id)
    setDeleting(false)
    if (!result.ok) {
      toast.error(result.message)
      return
    }
    setOpen(false)
    toast.success(`Deleted ${branch.name}`)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm" className="gap-1.5">
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete palengke?</DialogTitle>
          <DialogDescription>
            This permanently deletes <strong>{branch.name}</strong>.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          {assignedStoreCount > 0 ? (
            <p className="text-sm text-red-700">
              {assignedStoreCount}{' '}
              {assignedStoreCount === 1 ? 'store is' : 'stores are'} still
              assigned to this palengke. Reassign or delete those stores first.
            </p>
          ) : (
            <p className="text-sm text-muted">
              This action cannot be undone.
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={deleting}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleting || assignedStoreCount > 0}
          >
            {deleting ? 'Deleting…' : 'Delete palengke'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function AdminBranchesPage() {
  const branches = useBranchStore((s) => s.branches)
  const vendors = useVendorStore((s) => s.vendors)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    return branches.filter((branch) => {
      if (status === 'active' && !branch.isActive) return false
      if (status === 'inactive' && branch.isActive) return false
      return matchesSearch(search, branch.name, branch.address)
    })
  }, [branches, search, status])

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
            Palengke Branches
          </h1>
          <p className="mt-1 text-sm text-muted">
            Markets own the Keri pickup pin. Vendors belong to a palengke.
          </p>
        </div>
        <CreateBranchDialog />
      </div>

      {branches.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No palengkes yet"
          description="Add a market branch so vendors can be assigned a pickup location."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <AdminListSearch
              value={search}
              onChange={setSearch}
              placeholder="Search name or address…"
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
              icon={MapPin}
              title="No matching palengkes"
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
                        Palengke
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                        Address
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
                    {paged.items.map((branch) => {
                      const assignedStoreCount = vendors.filter(
                        (v) => v.branchId === branch.id,
                      ).length
                      return (
                        <tr
                          key={branch.id}
                          className="border-b border-border last:border-0 hover:bg-warm-white/50"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                                <MapPin className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-primary-deep">
                                  {branch.name}
                                </p>
                                <p className="font-mono text-xs text-muted">
                                  {branch.lat.toFixed(5)}, {branch.lng.toFixed(5)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="max-w-[18rem] truncate px-4 py-3 text-muted">
                            {branch.address}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge variant="secondary">
                              {assignedStoreCount}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge variant={branch.isActive ? 'success' : 'muted'}>
                              {branch.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <div className="flex justify-end gap-2">
                              <EditBranchDialog branch={branch} />
                              <DeleteBranchDialog
                                branch={branch}
                                assignedStoreCount={assignedStoreCount}
                              />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2 sm:hidden">
                {paged.items.map((branch) => {
                  const assignedStoreCount = vendors.filter(
                    (v) => v.branchId === branch.id,
                  ).length
                  return (
                    <div
                      key={branch.id}
                      className="rounded-xl border border-border bg-surface px-4 py-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-primary-deep">
                            {branch.name}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                            {branch.address}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <Badge
                              variant={branch.isActive ? 'success' : 'muted'}
                            >
                              {branch.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                            <Badge variant="secondary">
                              {assignedStoreCount}{' '}
                              {assignedStoreCount === 1 ? 'store' : 'stores'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <EditBranchDialog branch={branch} />
                        <DeleteBranchDialog
                          branch={branch}
                          assignedStoreCount={assignedStoreCount}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <AdminListPagination
                page={paged.page}
                pageCount={paged.pageCount}
                total={paged.total}
                from={paged.from}
                to={paged.to}
                noun="palengkes"
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      )}
    </div>
  )
}
