import { Input } from "@/components/ui/input"

export default function TextField({ label, error, id, ...props }) {
  const fieldId = id || props.name
  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="text-xs uppercase tracking-[0.2em] text-stone">
        {label}
      </label>
      <Input id={fieldId} aria-invalid={!!error} className="h-12 bg-white" {...props} />
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  )
}