import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRightLeft,
  MapPin,
  Package,
  Save,
  Store,
  Trash2,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState } from '@/components/shared/EmptyState'
import { PhotoUploadField } from '@/components/shared/PhotoUploadField'
import { CATEGORIES } from '@/constants'
import { useBranchStore } from '@/stores/branch-store'
import { useCommodityStore } from '@/stores/commodity-store'
import { useOfferStore } from '@/stores/offer-store'
import { useOrderStore } from '@/stores/order-store'
import { useProductStore } from '@/stores/product-store'
import { useVendorStore } from '@/stores/vendor-store'
import { useVendorUserStore } from '@/stores/vendor-user-store'
import { formatPeso } from '@/lib/utils'
import type { ProductCategory } from '@/types'

export default function AdminVendorDetailPage() {
  const navigate = useNavigate()
  const { vendorId } = useParams<{ vendorId: string }>()
  const vendors = useVendorStore((s) => s.vendors)
  const updateVendor = useVendorStore((s) => s.updateVendor)
  const deleteVendor = useVendorStore((s) => s.deleteVendor)
  const uploadCoverImage = useVendorStore((s) => s.uploadCoverImage)
  const users = useVendorUserStore((s) => s.users)
  const branches = useBranchStore((s) => s.branches)
  const products = useProductStore((s) => s.products)
  const commodities = useCommodityStore((s) => s.commodities)
  const offers = useOfferStore((s) => s.offers)
  const orders = useOrderStore((s) => s.orders)

  const vendor = vendors.find((v) => v.id === vendorId)
  const branch = branches.find((b) => b.id === vendor?.branchId)
  const owner = users.find((u) => u.id === vendor?.ownerUserId)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [branchId, setBranchId] = useState('')
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [imageUrl, setImageUrl] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [opensAt, setOpensAt] = useState('05:00')
  const [cutoffTime, setCutoffTime] = useState('17:00')
  const [qrLabel, setQrLabel] = useState('')
  const [rating, setRating] = useState(4.5)
  const [isAvailable, setIsAvailable] = useState(true)
  const [ownerUserId, setOwnerUserId] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!vendor) return
    setName(vendor.name)
    setDescription(vendor.description)
    setLocation(vendor.location)
    setBranchId(vendor.branchId)
    setCategories(vendor.categories)
    setImageUrl(vendor.imageUrl)
    setImageFile(null)
    setOpensAt(vendor.opensAt)
    setCutoffTime(vendor.cutoffTime)
    setQrLabel(vendor.qrLabel)
    setRating(vendor.rating)
    setIsAvailable(vendor.isAvailable)
    setOwnerUserId(vendor.ownerUserId)
  }, [vendor])

  if (!vendor) {
    return (
      <div className="space-y-4">
        <Link to="/admin/vendors">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back to stores
          </Button>
        </Link>
        <EmptyState
          icon={Store}
          title="Store not found"
          description="This store does not exist."
        />
      </div>
    )
  }

  const vendorProducts = products.filter(
    (p) => p.vendorId === vendor.id && !p.isArchived,
  )
  const vendorOfferCount = offers.filter((o) => o.vendorId === vendor.id).length
  const vendorOrderCount = orders.filter((o) => o.vendorId === vendor.id).length

  const getCommodityRange = (commodityId: string) => {
    const commodity = commodities.find((c) => c.id === commodityId)
    if (!commodity) return null
    return { min: commodity.priceMin, max: commodity.priceMax }
  }

  const toggleCategory = (category: ProductCategory) => {
    setCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category],
    )
  }

  const handleSaveStore = async () => {
    if (!name.trim()) {
      toast.error('Store name is required.')
      return
    }
    if (!description.trim()) {
      toast.error('Description is required.')
      return
    }
    if (!location.trim()) {
      toast.error('Stall location is required.')
      return
    }
    if (!branchId) {
      toast.error('Select a palengke / market.')
      return
    }
    if (categories.length === 0) {
      toast.error('Select at least one category.')
      return
    }
    if (!imageFile && !imageUrl.trim()) {
      toast.error('Upload a cover photo or enter an image URL.')
      return
    }
    if (!qrLabel.trim()) {
      toast.error('QR label is required.')
      return
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      toast.error('Rating must be between 1 and 5.')
      return
    }

    setSaving(true)
    let nextImageUrl = imageUrl.trim()
    if (imageFile) {
      const uploaded = await uploadCoverImage(vendor.id, imageFile)
      if (!uploaded.ok) {
        setSaving(false)
        toast.error(uploaded.message)
        return
      }
      nextImageUrl = uploaded.imageUrl
      setImageUrl(uploaded.imageUrl)
      setImageFile(null)
    }

    const result = await updateVendor(vendor.id, {
      name: name.trim(),
      description: description.trim(),
      location: location.trim(),
      branchId,
      categories,
      imageUrl: nextImageUrl,
      opensAt,
      cutoffTime,
      qrLabel: qrLabel.trim(),
      rating,
      isAvailable,
    })
    setSaving(false)
    if (!result.ok) {
      toast.error(result.message)
      return
    }
    toast.success('Store details saved')
  }

  const handleLipatan = async () => {
    if (!ownerUserId) {
      toast.error('Select a vendor user.')
      return
    }
    if (ownerUserId === vendor.ownerUserId) {
      toast.info('This user already owns the store.')
      return
    }
    const result = await updateVendor(vendor.id, {
      name: vendor.name,
      description: vendor.description,
      location: vendor.location,
      isAvailable: vendor.isAvailable,
      opensAt: vendor.opensAt,
      cutoffTime: vendor.cutoffTime,
      ownerUserId,
    })
    if (!result.ok) {
      toast.error(result.message)
      return
    }
    const next = users.find((u) => u.id === ownerUserId)
    toast.success(
      next ? `Store transferred to ${next.name}` : 'Store ownership updated',
    )
  }

  const handleDeleteStore = async () => {
    setDeleting(true)
    const result = await deleteVendor(vendor.id)
    setDeleting(false)
    if (!result.ok) {
      toast.error(result.message)
      return
    }
    setDeleteOpen(false)
    toast.success(`Deleted store ${vendor.name}`)
    navigate('/admin/vendors')
  }

  const selectedBranch = branches.find((b) => b.id === branchId) ?? branch

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/admin/vendors">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back to stores
          </Button>
        </Link>

        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" size="sm" className="gap-1.5">
              <Trash2 className="h-4 w-4" />
              Delete store
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete store?</DialogTitle>
              <DialogDescription>
                This permanently deletes <strong>{vendor.name}</strong> along
                with its products and chat threads.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              {vendorOrderCount > 0 ? (
                <p className="text-sm text-red-700">
                  This store has {vendorOrderCount}{' '}
                  {vendorOrderCount === 1 ? 'order' : 'orders'} on record and
                  cannot be deleted.
                </p>
              ) : (
                <p className="text-sm text-muted">
                  The owner account will remain intact. This action cannot be
                  undone.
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
                onClick={handleDeleteStore}
                disabled={deleting || vendorOrderCount > 0}
              >
                {deleting ? 'Deleting…' : 'Delete store'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary-50 text-primary">
              {vendor.imageUrl ? (
                <img
                  src={vendor.imageUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-7 w-7" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-xl">{vendor.name}</CardTitle>
                <Badge variant={vendor.isAvailable ? 'success' : 'muted'}>
                  {vendor.isAvailable ? 'Available' : 'Unavailable'}
                </Badge>
                <Badge variant="secondary">★ {vendor.rating.toFixed(1)}</Badge>
              </div>
              <CardDescription className="mt-1 flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {branch?.name ?? 'No palengke'} · {vendor.location}
              </CardDescription>
              {owner ? (
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
                  <User className="h-3.5 w-3.5 text-muted" />
                  <span className="text-muted">Owned by</span>
                  <Link
                    to={`/admin/users/${owner.id}`}
                    className="font-semibold text-primary underline"
                  >
                    {owner.name}
                  </Link>
                  <span className="text-muted">· {owner.email}</span>
                </p>
              ) : (
                <p className="mt-2 text-sm text-amber-700">No owner assigned</p>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {vendor.categories.map((cat) => (
              <Badge key={cat} variant="secondary">
                {cat}
              </Badge>
            ))}
          </div>
          <div className="mt-4 flex gap-6 text-sm">
            <div>
              <span className="font-bold text-primary-deep">
                {vendorProducts.length}
              </span>{' '}
              <span className="text-muted">Products</span>
            </div>
            <div>
              <span className="font-bold text-primary-deep">
                {vendorOfferCount}
              </span>{' '}
              <span className="text-muted">Offers</span>
            </div>
            <div>
              <span className="font-bold text-primary-deep">
                {vendorOrderCount}
              </span>{' '}
              <span className="text-muted">Orders</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Edit store</CardTitle>
          <CardDescription>
            Update stall details, cover photo, hours, and palengke assignment.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-vendor-name">Store name</Label>
            <Input
              id="edit-vendor-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-vendor-desc">Description</Label>
            <Textarea
              id="edit-vendor-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-vendor-branch">Palengke / market</Label>
            <select
              id="edit-vendor-branch"
              className="flex h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select palengke…</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {!b.isActive ? ' (inactive)' : ''}
                </option>
              ))}
            </select>
            {selectedBranch ? (
              <p className="text-[11px] text-muted">
                Pickup pin:{' '}
                <span className="font-mono">
                  {selectedBranch.lat.toFixed(5)},{' '}
                  {selectedBranch.lng.toFixed(5)}
                </span>{' '}
                · {selectedBranch.address}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-vendor-location">Stall label</Label>
            <Input
              id="edit-vendor-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Stall A12 / Row B"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Categories</Label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const selected = categories.includes(cat)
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
          </div>
          <div className="space-y-1.5">
            <Label>Cover photo</Label>
            <PhotoUploadField
              subject="store"
              file={imageFile}
              onFileChange={setImageFile}
              imageUrl={imageUrl}
              onImageUrlChange={setImageUrl}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-vendor-opens">Opens at</Label>
              <Input
                id="edit-vendor-opens"
                type="time"
                value={opensAt}
                onChange={(e) => setOpensAt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-vendor-cutoff">Cutoff time</Label>
              <Input
                id="edit-vendor-cutoff"
                type="time"
                value={cutoffTime}
                onChange={(e) => setCutoffTime(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-vendor-rating">Rating (1–5)</Label>
              <Input
                id="edit-vendor-rating"
                type="number"
                min={1}
                max={5}
                step={0.1}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-vendor-qr">QR label</Label>
              <Input
                id="edit-vendor-qr"
                value={qrLabel}
                onChange={(e) => setQrLabel(e.target.value)}
                placeholder="e.g. QRPH · Aling Nena"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="edit-vendor-available"
              checked={isAvailable}
              onCheckedChange={setIsAvailable}
            />
            <Label htmlFor="edit-vendor-available">Available for orders</Label>
          </div>
          <Button
            onClick={handleSaveStore}
            className="gap-1.5"
            disabled={saving}
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : 'Save store details'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Lipatan / transfer ownership
          </CardTitle>
          <CardDescription>
            Give this store to a different vendor user. Credentials stay on the
            user accounts — only the store link changes. One user can own many
            stores.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="lipatan-owner">New owner</Label>
            <select
              id="lipatan-owner"
              className="flex h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
              value={ownerUserId}
              onChange={(e) => setOwnerUserId(e.target.value)}
            >
              <option value="">Select vendor user…</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} · {u.email}
                  {!u.isActive ? ' (inactive)' : ''}
                  {u.id === vendor.ownerUserId ? ' — current' : ''}
                </option>
              ))}
            </select>
          </div>
          <Button onClick={handleLipatan} className="gap-1.5">
            <ArrowRightLeft className="h-4 w-4" />
            Transfer store
          </Button>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-bold text-primary-deep">Products</h2>
        {vendorProducts.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products"
            description="This store has no active products."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-warm-white text-left">
                  <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                    Product
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                    Category
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold text-primary-deep">
                    Vendor Price
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold text-primary-deep">
                    LGU Range
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold text-primary-deep">
                    Stock
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {vendorProducts.map((p) => {
                  const range = getCommodityRange(p.commodityId)
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-border last:border-0 hover:bg-warm-white/50"
                    >
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant="secondary">{p.category}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-primary-deep">
                        {formatPeso(p.vendorPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-muted">
                        {range
                          ? `${formatPeso(range.min)}–${formatPeso(range.max)}`
                          : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {p.stock}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant={p.isAvailable ? 'success' : 'muted'}>
                          {p.isAvailable ? 'Available' : 'Unavailable'}
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
