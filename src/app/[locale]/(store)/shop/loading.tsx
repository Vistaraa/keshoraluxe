import { ProductGridSkeleton } from "@/components/store/ProductGridSkeleton";

export default function ShopLoading() {
  return (
    <>
      <div className="border-b border-gold/30 bg-maroon py-16 sm:py-24">
        <div className="container-royal space-y-4 pt-12">
          <div className="h-3 w-36 animate-pulse bg-gold/30" />
          <div className="h-12 w-72 animate-pulse bg-gold/40" />
          <div className="h-4 w-96 max-w-full animate-pulse bg-ivory/20" />
        </div>
      </div>
      <ProductGridSkeleton />
    </>
  );
}
