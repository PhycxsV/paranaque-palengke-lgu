import { useState } from 'react'
import { toast } from 'sonner'
import { Edit, Plus, Trash2, Wheat } from 'lucide-react'
import { CATEGORIES, PRICE_DISCLAIMER, UNITS } from '@/constants'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PhotoUploadField } from '@/components/shared/PhotoUploadField'
import { useCommodityStore } from '@/stores/commodity-store'
import { useProductStore } from '@/stores/product-store'
import { formatPeso, formatDateTime } from '@/lib/utils'
import type { Commodity, CommodityFormInput, ProductCategory, ProductUnit } from '@/types'

const DEFAULT_FORM: CommodityFormInput = {
  name: '',
  description: '',
  category: 'Vegetables',
  unit: 'kg',
  priceMin: 0,
  priceMax: 0,
  imageUrl: '',
  isActive: true,
}

function formatRange(min: number, max: number): string {
  return `${formatPeso(min)}–${formatPeso(max)}`
}

function AddCommodityDialog() {
  const addCommodity = useCommodityStore((s) => s.addCommodity)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<CommodityFormInput>(DEFAULT_FORM)
  const [imageFile, setImageFile] = useState<File | null>(null)

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setForm(DEFAULT_FORM)
      setImageFile(null)
    }
    setOpen(isOpen)
  }

  const handleSave = async () => {
    const result = await addCommodity({
      ...form,
      priceMin: Number(form.priceMin),
      priceMax: Number(form.priceMax),
    }, imageFile)
    if (result.ok) {
      toast.success(`Added commodity ${result.commodity.name}`)
      if (result.photoError) {
        toast.warning(`Commodity saved, but the photo was not uploaded: ${result.photoError}`)
      }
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
          Add commodity
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add commodity</DialogTitle>
          <DialogDescription>
            Create an LGU-controlled commodity with a price range. Vendors set
            their own price within that range.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="add-name">Name</Label>
            <Input
              id="add-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Kangkong"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="add-desc">Description</Label>
            <Textarea
              id="add-desc"
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              rows={3}
              placeholder="Short description for vendors and shoppers"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, category: v as ProductCategory }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Unit</Label>
              <Select
                value={form.unit}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, unit: v as ProductUnit }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((unit) => (
                    <SelectItem key={unit} value={unit}>
                      {unit}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="add-price-min">Price min (₱)</Label>
              <Input
                id="add-price-min"
                type="number"
                step="0.01"
                min="0.01"
                value={form.priceMin || ''}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    priceMin: parseFloat(e.target.value) || 0,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-price-max">Price max (₱)</Label>
              <Input
                id="add-price-max"
                type="number"
                step="0.01"
                min="0.01"
                value={form.priceMax || ''}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    priceMax: parseFloat(e.target.value) || 0,
                  }))
                }
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Commodity photo</Label>
            <PhotoUploadField
              subject="commodity"
              file={imageFile}
              onFileChange={setImageFile}
              imageUrl={form.imageUrl}
              onImageUrlChange={(value) =>
                setForm((f) => ({ ...f, imageUrl: value }))
              }
            />
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="add-active"
              checked={form.isActive}
              onCheckedChange={(checked) =>
                setForm((f) => ({ ...f, isActive: checked }))
              }
            />
            <Label htmlFor="add-active">Active (vendors can list this)</Label>
          </div>
        </div>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSave}>Add commodity</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function EditPriceDialog({ commodity }: { commodity: Commodity }) {
  const updatePriceRange = useCommodityStore((s) => s.updatePriceRange)
  const deleteCommodity = useCommodityStore((s) => s.deleteCommodity)
  const uploadPhoto = useCommodityStore((s) => s.uploadPhoto)
  const linkedProductCount = useProductStore(
    (s) => s.products.filter((p) => p.commodityId === commodity.id).length,
  )
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [open, setOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [name, setName] = useState('')
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [note, setNote] = useState('')

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setName(commodity.name)
      setPriceMin(String(commodity.priceMin))
      setPriceMax(String(commodity.priceMax))
      setEffectiveFrom(new Date().toISOString().slice(0, 10))
      setNote('')
      setPhotoFile(null)
      setConfirmOpen(false)
    }
    setOpen(isOpen)
  }

  const handleSave = async () => {
    const nextName = name.trim()
    if (!nextName) {
      toast.error('Commodity name is required.')
      return
    }
    const parsedMin = parseFloat(priceMin)
    const parsedMax = parseFloat(priceMax)
    const priceUnchanged =
      parsedMin === commodity.priceMin && parsedMax === commodity.priceMax
    const nameUnchanged = nextName === commodity.name

    // Photo-only change: don't create a price history entry.
    if (photoFile && priceUnchanged && nameUnchanged) {
      const photoResult = await uploadPhoto(commodity.id, photoFile)
      if (photoResult.ok) {
        toast.success(`Updated photo for ${commodity.name}`)
        setOpen(false)
      } else {
        toast.error(photoResult.message)
      }
      return
    }

    const result = await updatePriceRange({
      commodityId: commodity.id,
      name: nextName,
      priceMin: parsedMin,
      priceMax: parsedMax,
      effectiveFrom: new Date(effectiveFrom).toISOString(),
      note: note.trim() || undefined,
    })
    if (result.ok) {
      toast.success(
        priceUnchanged
          ? `Updated ${nextName}`
          : `Updated ${nextName} to ${formatRange(parsedMin, parsedMax)}`,
      )
      if (photoFile) {
        const photoResult = await uploadPhoto(commodity.id, photoFile)
        if (!photoResult.ok) {
          toast.warning(
            `Saved, but the photo was not uploaded: ${photoResult.message}`,
          )
        }
      }
      setOpen(false)
    } else {
      toast.error(result.message)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    const result = await deleteCommodity(commodity.id)
    setDeleting(false)
    if (!result.ok) {
      toast.error(result.message)
      return
    }
    setConfirmOpen(false)
    setOpen(false)
    toast.success(`Deleted ${commodity.name}`)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1.5">
            <Edit className="h-3.5 w-3.5" />
            Edit
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit commodity</DialogTitle>
            <DialogDescription>
              Update the name, LGU price range, or photo for this commodity (
              {commodity.category} · /{commodity.unit}).
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ampalaya"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="price-min">Price min (₱)</Label>
                <Input
                  id="price-min"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price-max">Price max (₱)</Label>
                <Input
                  id="price-max"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="effective">Effective Date</Label>
              <Input
                id="effective"
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note">Note (optional)</Label>
              <Input
                id="note"
                placeholder="Reason for price change…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Photo</Label>
              <PhotoUploadField
                subject="commodity"
                file={photoFile}
                onFileChange={setPhotoFile}
                imageUrl={commodity.imageUrl}
                onImageUrlChange={() => {}}
                allowLink={false}
              />
            </div>
          </div>
          </DialogBody>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="destructive"
              className="gap-1.5"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button onClick={handleSave}>Save changes</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes <strong>{commodity.name}</strong>.
              {linkedProductCount > 0
                ? ` ${linkedProductCount} ${linkedProductCount === 1 ? 'product is' : 'products are'} still linked to it. Archive or reassign those products first.`
                : ' This action cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              disabled={deleting || linkedProductCount > 0}
              onClick={(event) => {
                event.preventDefault()
                void handleDelete()
              }}
            >
              {deleting ? 'Deleting…' : 'Delete commodity'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default function AdminCommoditiesPage() {
  const commodities = useCommodityStore((s) => s.commodities)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-primary-deep">
            Commodities
          </h1>
          <p className="mt-1 text-sm text-muted">{PRICE_DISCLAIMER}</p>
        </div>
        <AddCommodityDialog />
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-warm-white text-left">
              <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                Commodity
              </th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                Category
              </th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                Unit
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-right font-semibold text-primary-deep">
                LGU Range
              </th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                Effective From
              </th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold text-primary-deep">
                Status
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {commodities.map((c) => (
              <tr
                key={c.id}
                className="border-b border-border last:border-0 hover:bg-warm-white/50"
              >
                <td className="flex items-center gap-3 px-4 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50">
                    <Wheat className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{c.name}</p>
                    <p className="line-clamp-1 text-xs text-muted">
                      {c.description}
                    </p>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Badge variant="secondary">{c.category}</Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted">
                  per {c.unit}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-primary-deep">
                  {formatRange(c.priceMin, c.priceMax)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                  {formatDateTime(c.effectiveFrom)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Badge variant={c.isActive ? 'success' : 'muted'}>
                    {c.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <EditPriceDialog commodity={c} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 sm:hidden">
        {commodities.map((c) => (
          <Card key={c.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{c.name}</CardTitle>
                  <CardDescription>{c.category}</CardDescription>
                </div>
                <Badge variant={c.isActive ? 'success' : 'muted'}>
                  {c.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold text-primary-deep">
                  {formatRange(c.priceMin, c.priceMax)}
                </p>
                <p className="text-xs text-muted">per {c.unit}</p>
              </div>
              <EditPriceDialog commodity={c} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
