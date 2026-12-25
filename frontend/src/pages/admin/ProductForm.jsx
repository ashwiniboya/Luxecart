import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useFieldArray, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Trash2, Upload } from "lucide-react"
import {
  createProduct,
  getAdminCategories,
  getAdminProduct,
  updateProduct,
  uploadProductImage,
} from "@/services/admin"
import { Field, ghostBtn, inputClass, linkBtn, PageHeader, primaryBtn } from "@/components/admin/ui"

const variantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(1, "Enter a SKU").max(50, "Too long"),
  size: z.string().trim().max(30, "Too long").optional(),
  color: z.string().trim().max(30, "Too long").optional(),
  price_override: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || Number(v) > 0, "Enter a valid price"),
  stock_quantity: z.coerce.number().int("Whole numbers only").min(0, "Cannot be negative"),
  is_active: z.boolean(),
})

const schema = z.object({
  name: z.string().trim().min(2, "Enter a product name").max(150, "Too long"),
  slug: z.string().trim().max(150, "Too long").optional(),
  brand: z.string().trim().max(100, "Too long").optional(),
  description: z.string().trim().max(5000, "Too long").optional(),
  category_id: z.string().min(1, "Choose a category"),
  base_price: z.coerce.number().gt(0, "Enter a price above 0"),
  discount_percent: z.coerce.number().min(0, "0 or more").max(90, "At most 90"),
  is_featured: z.boolean(),
  is_trending: z.boolean(),
  is_active: z.boolean(),
  variants: z.array(variantSchema).min(1, "Add at least one variant"),
})

const EMPTY_VARIANT = { id: "", sku: "", size: "", color: "", price_override: "", stock_quantity: 0, is_active: true }

const EMPTY = {
  name: "",
  slug: "",
  brand: "",
  description: "",
  category_id: "",
  base_price: "",
  discount_percent: 0,
  is_featured: false,
  is_trending: false,
  is_active: true,
  variants: [EMPTY_VARIANT],
}

const fromProduct = (p) => ({
  name: p.name,
  slug: p.slug,
  brand: p.brand ?? "",
  description: p.description ?? "",
  category_id: p.category_id ?? "",
  base_price: p.base_price,
  discount_percent: p.discount_percent,
  is_featured: p.is_featured,
  is_trending: p.is_trending,
  is_active: p.is_active,
  variants: p.variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    size: v.size ?? "",
    color: v.color ?? "",
    price_override: v.price_override ?? "",
    stock_quantity: v.stock_quantity,
    is_active: v.is_active,
  })),
})

function ProductEditor({ product, categories }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isNew = !product

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: product ? fromProduct(product) : EMPTY,
  })
  const { fields, append, remove } = useFieldArray({ control, name: "variants" })

  const [images, setImages] = useState(
    product ? product.images.map((i) => ({ url: i.url, alt_text: i.alt_text ?? "" })) : []
  )
  const [primary, setPrimary] = useState(
    product ? Math.max(0, product.images.findIndex((i) => i.is_primary)) : 0
  )
  const [urlInput, setUrlInput] = useState("")
  const [uploading, setUploading] = useState(false)
  const [imageError, setImageError] = useState("")
  const [formError, setFormError] = useState("")
  const [saved, setSaved] = useState(false)

  const save = useMutation({
    mutationFn: (body) => (isNew ? createProduct(body) : updateProduct(product.id, body)),
    onSuccess: (result) => {
      ;["admin-products", "admin-inventory", "admin-stats", "products", "product"].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
      queryClient.setQueryData(["admin-product", result.id], result)
      if (isNew) navigate(`/admin/products/${result.id}`, { replace: true })
      else setSaved(true)
    },
    onError: (err) => setFormError(err.message),
  })

  const onUpload = async (e) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ""
    if (!files.length) return
    setImageError("")
    setUploading(true)
    try {
      for (const file of files) {
        const { url } = await uploadProductImage(file)
        setImages((list) => (list.length >= 10 ? list : [...list, { url, alt_text: "" }]))
      }
    } catch (err) {
      setImageError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const addUrl = () => {
    const url = urlInput.trim()
    if (!/^https?:\/\//.test(url)) {
      setImageError("Enter a full image address starting with https://")
      return
    }
    if (images.length >= 10) {
      setImageError("You can add up to 10 images")
      return
    }
    setImageError("")
    setImages([...images, { url, alt_text: "" }])
    setUrlInput("")
  }

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index))
    setPrimary((p) => (index === p ? 0 : index < p ? p - 1 : p))
  }

  const onSubmit = handleSubmit((values) => {
    setFormError("")
    setSaved(false)

    const skus = values.variants.map((v) => v.sku.toUpperCase())
    if (new Set(skus).size !== skus.length) {
      setFormError("Each variant needs a different SKU.")
      return
    }

    save.mutate({
      name: values.name,
      slug: values.slug || null,
      brand: values.brand || null,
      description: values.description || null,
      category_id: values.category_id ,
      base_price: values.base_price,
      discount_percent: values.discount_percent,
      is_featured: values.is_featured,
      is_trending: values.is_trending,
      is_active: values.is_active,
      variants: values.variants.map((v) => ({
        id: v.id || null,
        sku: v.sku,
        size: v.size || null,
        color: v.color || null,
        price_override: v.price_override ? Number(v.price_override) : null,
        stock_quantity: v.stock_quantity,
        is_active: v.is_active,
      })),
      images: images.map((img, i) => ({ url: img.url, alt_text: img.alt_text || null, is_primary: i === primary })),
    })
  })

  const check = "h-4 w-4 accent-[#b08d57]"

  return (
    <>
      <PageHeader
        title={isNew ? "Add product" : "Edit product"}
        subtitle={isNew ? "Fill in the details and save." : product.name}
        action={<Link to="/admin/products" className={linkBtn}>Back to products</Link>}
      />

      <form onSubmit={onSubmit} noValidate className="max-w-4xl space-y-12">
        {/* Basics */}
        <section className="space-y-6">
          <h2 className="font-display text-2xl text-charcoal">Details</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Name" error={errors.name?.message}>
              <input className={inputClass} {...register("name")} />
            </Field>
            <Field label="Brand (optional)" error={errors.brand?.message}>
              <input className={inputClass} {...register("brand")} />
            </Field>
            <Field label="Category" error={errors.category_id?.message}>
              <select className={inputClass} {...register("category_id")}>
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.parent_id ? "- " : ""}{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Slug (optional, made from the name)" error={errors.slug?.message}>
              <input className={inputClass} {...register("slug")} />
            </Field>
            <Field label="Price (Rs.)" error={errors.base_price?.message}>
              <input type="number" step="0.01" min="0" className={inputClass} {...register("base_price")} />
            </Field>
            <Field label="Discount (%)" error={errors.discount_percent?.message}>
              <input type="number" step="1" min="0" max="90" className={inputClass} {...register("discount_percent")} />
            </Field>
            <Field label="Description" error={errors.description?.message} className="sm:col-span-2">
              <textarea rows={5} className={inputClass} {...register("description")} />
            </Field>
          </div>

          <div className="flex flex-wrap gap-8 text-sm text-charcoal">
            <label className="flex items-center gap-3"><input type="checkbox" className={check} {...register("is_active")} /> Active (visible in the shop)</label>
            <label className="flex items-center gap-3"><input type="checkbox" className={check} {...register("is_featured")} /> Featured</label>
            <label className="flex items-center gap-3"><input type="checkbox" className={check} {...register("is_trending")} /> Trending</label>
          </div>
        </section>

        {/* Variants */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-charcoal">Variants and stock</h2>
            <button type="button" onClick={() => append(EMPTY_VARIANT)} className={`${ghostBtn} flex items-center gap-2`}>
              <Plus size={14} /> Add variant
            </button>
          </div>
          {errors.variants?.message && <p className="text-sm text-red-700">{errors.variants.message}</p>}
          {!isNew && (
            <p className="text-xs text-stone">
              Removing an existing variant hides it from the shop. It is kept so past orders stay correct.
            </p>
          )}

          <div className="space-y-4">
            {fields.map((field, i) => {
              const e = errors.variants?.[i]
              return (
                <div key={field.id} className="border border-border bg-cream p-4">
                  <input type="hidden" {...register(`variants.${i}.id`)} />
                  <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
                    <Field label="SKU" error={e?.sku?.message}>
                      <input className={inputClass} {...register(`variants.${i}.sku`)} />
                    </Field>
                    <Field label="Size" error={e?.size?.message}>
                      <input className={inputClass} {...register(`variants.${i}.size`)} />
                    </Field>
                    <Field label="Color" error={e?.color?.message}>
                      <input className={inputClass} {...register(`variants.${i}.color`)} />
                    </Field>
                    <Field label="Own price (opt.)" error={e?.price_override?.message}>
                      <input type="number" step="0.01" min="0" className={inputClass} {...register(`variants.${i}.price_override`)} />
                    </Field>
                    <Field label="Stock" error={e?.stock_quantity?.message}>
                      <input type="number" step="1" min="0" className={inputClass} {...register(`variants.${i}.stock_quantity`)} />
                    </Field>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <label className="flex items-center gap-3 text-sm text-charcoal">
                      <input type="checkbox" className={check} {...register(`variants.${i}.is_active`)} /> Active
                    </label>
                    {fields.length > 1 && (
                      <button type="button" onClick={() => remove(i)} className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-stone hover:text-charcoal">
                        <Trash2 size={14} /> Remove
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Images */}
        <section className="space-y-6">
          <h2 className="font-display text-2xl text-charcoal">Images</h2>

          {images.length === 0 ? (
            <p className="text-sm text-stone">No images yet. Upload files or paste an image address.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {images.map((img, i) => (
                <li key={`${img.url}-${i}`} className="space-y-2">
                  <div className={`aspect-[3/4] overflow-hidden bg-cream ${i === primary ? "ring-2 ring-gold" : ""}`}>
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </div>
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em]">
                    {i === primary ? (
                      <span className="text-gold">Main</span>
                    ) : (
                      <button type="button" onClick={() => setPrimary(i)} className="underline hover:text-gold">Make main</button>
                    )}
                    <button type="button" onClick={() => removeImage(i)} className="underline hover:text-gold">Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <label className={`${ghostBtn} flex cursor-pointer items-center gap-2`}>
              <Upload size={14} /> {uploading ? "Uploading..." : "Upload images"}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading} onChange={onUpload} className="sr-only" />
            </label>
            <div className="flex min-w-0 flex-1 gap-2">
              <input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Or paste an image address (https://...)"
                aria-label="Image address"
                className={inputClass}
              />
              <button type="button" onClick={addUrl} className={ghostBtn}>Add</button>
            </div>
          </div>
          {imageError && <p className="text-sm text-red-700">{imageError}</p>}
        </section>

        {formError && <p className="text-sm text-red-700">{formError}</p>}
        {saved && <p className="text-sm text-gold">Saved.</p>}

        <div className="flex gap-4">
          <button type="submit" disabled={save.isPending || uploading} className={primaryBtn}>
            {save.isPending ? "Saving..." : isNew ? "Create product" : "Save changes"}
          </button>
          <Link to="/admin/products" className={ghostBtn}>Cancel</Link>
        </div>
      </form>
    </>
  )
}

export default function ProductForm() {
  const { id } = useParams()
  const isNew = !id

  const productQuery = useQuery({
    queryKey: ["admin-product", id],
    queryFn: () => getAdminProduct(id),
    enabled: !isNew,
  })
  const categoriesQuery = useQuery({ queryKey: ["admin-categories"], queryFn: getAdminCategories })

  if (!isNew && productQuery.isPending) return <p className="py-16 text-center text-stone">Loading...</p>
  if (!isNew && productQuery.isError) {
    return (
      <div className="py-16 text-center">
        <p className="text-charcoal">{productQuery.error.message}</p>
        <Link to="/admin/products" className={`${ghostBtn} mt-6 inline-block`}>Back to products</Link>
      </div>
    )
  }

  return (
    <ProductEditor
      key={id ?? "new"}
      product={isNew ? undefined : productQuery.data}
      categories={categoriesQuery.data ?? []}
    />
  )
}