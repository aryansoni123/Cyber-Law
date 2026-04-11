interface SkeletonProps {
  className?: string
  lines?:     number
  height?:    string
}

export function Skeleton({ className = '', height = '1rem' }: SkeletonProps) {
  return (
    <div
      className={`skeleton rounded ${className}`}
      style={{ height }}
      role="status"
      aria-label="Loading..."
    />
  )
}

export function SkeletonMessage() {
  return (
    <div className="flex flex-col gap-3 p-4 skeuo-surface rounded-skeuo animate-pulse" role="status" aria-label="Loading message">
      <div className="flex gap-2 items-center">
        <Skeleton className="w-7 h-7 rounded-full" height="28px" />
        <Skeleton className="w-24" height="12px" />
      </div>
      <Skeleton height="14px" className="w-full" />
      <Skeleton height="14px" className="w-5/6" />
      <Skeleton height="14px" className="w-4/6" />
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="skeuo-surface rounded-skeuo p-4 flex flex-col gap-3" role="status">
      <div className="flex justify-between">
        <Skeleton className="w-16" height="20px" />
        <Skeleton className="w-12" height="20px" />
      </div>
      <Skeleton height="16px" className="w-3/4" />
      <Skeleton height="12px" className="w-full" />
      <Skeleton height="12px" className="w-5/6" />
    </div>
  )
}
