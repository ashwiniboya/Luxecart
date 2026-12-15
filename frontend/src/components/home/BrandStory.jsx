export default function BrandStory() {
  return (
    <section className="bg-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2">
        <div className="aspect-[4/3] overflow-hidden bg-beige">
          <img
            src="https://picsum.photos/seed/luxecart-story/1200/900"
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Our story</p>
          <h2 className="mt-3 font-display text-4xl text-charcoal md:text-5xl">
            Fewer things, chosen better.
          </h2>
          <p className="mt-6 text-stone">
            LuxeCart brings together pieces we believe in: quiet in design, careful in craft, and
            made to last beyond a season. Every product is chosen for how it looks, and for how
            long you will keep it.
          </p>
        </div>
      </div>
    </section>
  )
}