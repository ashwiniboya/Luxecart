import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  updateCategory,
} from "@/services/admin"
import { Empty, Field, ghostBtn, inputClass, linkBtn, PageHeader, primaryBtn, QueryState } from "@/components/admin/ui"

const EMPTY = { name: "", slug: "", description: "", image_url: "", parent_id: "", sort_order: 0, is_active: true }

function CategoryForm({ initial, parents, saving, error, onSubmit, onCancel }) {
  const [f, setF] = useState(initial)
  const set = (key) => (e) =>
    setF({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value })

  const submit = (e) => {
    e.preventDefault()
    onSubmit({
      name: f.name.trim(),
      slug: f.slug.trim() || null,
      description: f.description.trim() || null,
      image_url: f.image_url.trim() || null,
      parent_id: f.parent_id || null,
      sort_order: Number(f.sort_order) || 0,
      is_active: f.is_active,
    })
  }

  return (
    <form onSubmit={submit} className="mb-8 space-y-6 border border-border bg-cream p-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Name">
          <input required minLength={2} maxLength={100} className={inputClass} value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Slug (optional)">
          <input maxLength={120} className={inputClass} value={f.slug} onChange={set("slug")} />
        </Field>
        <Field label="Parent category">
          <select className={inputClass} value={f.parent_id} onChange={set("parent_id")}>
            <option value="">None (top level)</option>
            {parents.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Sort order">
          <input type="number" min="0" className={inputClass} value={f.sort_order} onChange={set("sort_order")} />
        </Field>
        <Field label="Image address (optional)" className="sm:col-span-2">
          <input type="url" placeholder="https://..." className={inputClass} value={f.image_url} onChange={set("image_url")} />
        </Field>
        <Field label="Description (optional)" className="sm:col-span-2">
          <textarea rows={3} maxLength={1000} className={inputClass} value={f.description} onChange={set("description")} />
        </Field>
      </div>
      <label className="flex items-center gap-3 text-sm text-charcoal">
        <input type="checkbox" className="h-4 w-4 accent-[#b08d57]" checked={f.is_active} onChange={set("is_active")} />
        Active (visible in the shop)
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-4">
        <button type="submit" disabled={saving} className={primaryBtn}>{saving ? "Saving..." : "Save category"}</button>
        <button type="button" onClick={onCancel} className={ghostBtn}>Cancel</button>
      </div>
    </form>
  )
}

export default function Categories() {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ["admin-categories"], queryFn: getAdminCategories })
  const [editing, setEditing] = useState(null) // null, "new" or a category
  const [confirmId, setConfirmId] = useState(null)

  const onSuccess = (list) => {
    queryClient.setQueryData(["admin-categories"], list)
    queryClient.invalidateQueries({ queryKey: ["categories"] })
    queryClient.invalidateQueries({ queryKey: ["products"] })
    setEditing(null)
    setConfirmId(null)
  }
  const create = useMutation({ mutationFn: createCategory, onSuccess })
  const update = useMutation({ mutationFn: ({ id, body }) => updateCategory(id, body), onSuccess })
  const remove = useMutation({ mutationFn: deleteCategory, onSuccess })

  const submit = (body) => {
    if (editing === "new") create.mutate(body)
    else update.mutate({ id: editing.id, body })
  }
  const close = () => {
    setEditing(null)
    create.reset()
    update.reset()
  }

  return (
    <>
      <PageHeader
        title="Categories"
        action={!editing && <button onClick={() => setEditing("new")} className={primaryBtn}>Add category</button>}
      />

      <QueryState query={query}>
        {(list) => (
          <>
            {editing && (
              <CategoryForm
                key={editing === "new" ? "new" : editing.id}
                initial={
                  editing === "new"
                    ? EMPTY
                    : {
                        name: editing.name,
                        slug: editing.slug,
                        description: editing.description ?? "",
                        image_url: editing.image_url ?? "",
                        parent_id: editing.parent_id ?? "",
                        sort_order: editing.sort_order,
                        is_active: editing.is_active,
                      }
                }
                parents={list.filter((c) => !c.parent_id && c.id !== editing?.id)}
                saving={create.isPending || update.isPending}
                error={create.error?.message || update.error?.message}
                onSubmit={submit}
                onCancel={close}
              />
            )}

            {remove.isError && <p className="mb-4 text-sm text-red-700">{remove.error.message}</p>}

            {list.length === 0 ? (
              <Empty text="No categories yet." />
            ) : (
              <div className="overflow-x-auto border border-border">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-cream text-xs uppercase tracking-[0.2em] text-stone">
                    <tr>
                      <th className="p-3">Name</th>
                      <th className="p-3">Slug</th>
                      <th className="p-3">Products</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {list.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 text-charcoal">
                          {c.parent_id && <span className="mr-1 text-stone">-</span>}
                          {c.name}
                        </td>
                        <td className="p-3 text-stone">{c.slug}</td>
                        <td className="p-3 text-charcoal">{c.product_count}</td>
                        <td className="p-3 text-xs uppercase tracking-[0.2em] text-stone">{c.is_active ? "Active" : "Hidden"}</td>
                        <td className="p-3">
                          <div className="flex items-center justify-end gap-4">
                            <button onClick={() => setEditing(c)} className={linkBtn}>Edit</button>
                            {confirmId === c.id ? (
                              <span className="flex items-center gap-2 text-xs">
                                Delete?
                                <button onClick={() => remove.mutate(c.id)} disabled={remove.isPending} className="underline hover:text-gold">Yes</button>
                                <button onClick={() => setConfirmId(null)} className="underline hover:text-gold">No</button>
                              </span>
                            ) : (
                              <button onClick={() => setConfirmId(c.id)} className={linkBtn}>Delete</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </QueryState>
    </>
  )
}