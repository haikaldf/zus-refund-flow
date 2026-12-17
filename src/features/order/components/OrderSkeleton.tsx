/** Stands in for the order while it loads. */
export function OrderSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading order</span>
      <div aria-hidden className="motion-safe:animate-pulse">
        <div className="h-8 w-56 rounded bg-line" />
        <div className="mt-2 h-5 w-64 rounded bg-line" />
        <div className="mt-6 h-96 rounded-lg border border-line bg-white" />
      </div>
    </div>
  )
}
