import Hero from "@/components/home/Hero"
import CategoryGrid from "@/components/home/CategoryGrid"
import ProductRail from "@/components/home/ProductRail"
import PromoBanners from "@/components/home/PromoBanners"
import BrandStory from "@/components/home/BrandStory"
import Newsletter from "@/components/home/Newsletter"

export default function Home() {
  return (
    <>
      <Hero />
      <CategoryGrid />
      <ProductRail
        eyebrow="Curated"
        title="Featured products"
        filters={{ collection: "featured" }}
        viewAllTo="/shop?collection=featured"
      />
      <PromoBanners />
      <ProductRail
        eyebrow="Now"
        title="Trending collections"
        filters={{ collection: "trending" }}
        viewAllTo="/shop?collection=trending"
      />
      <ProductRail
        eyebrow="Just in"
        title="New arrivals"
        filters={{ sort: "newest" }}
        viewAllTo="/shop?sort=newest"
      />
      <ProductRail
        eyebrow="Loved by many"
        title="Best sellers"
        filters={{ sort: "popular" }}
        viewAllTo="/shop?sort=popular"
      />
      <BrandStory />
      <Newsletter />
    </>
  )
}