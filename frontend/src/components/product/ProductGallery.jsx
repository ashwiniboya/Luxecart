import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"

export default function ProductGallery({ images, name }) {
  const [active, setActive] = useState(0)

  if (!images.length) {
    return <div className="aspect-[3/4] bg-cream" />
  }

  const current = images[active] ?? images[0]

  return (
    <div className="space-y-4">
      <div className="relative aspect-[3/4] overflow-hidden bg-cream">
        <AnimatePresence mode="wait">
          <motion.img
            key={current.url}
            src={current.url}
            alt={current.alt_text || name}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </AnimatePresence>
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-3">
          {images.map((img, i) => (
            <button
              key={img.url}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              className={`aspect-square overflow-hidden border bg-cream transition-colors ${
                i === active ? "border-charcoal" : "border-transparent hover:border-sand"
              }`}
            >
              <img src={img.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}