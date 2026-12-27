export type RouteSkeletonVariant = 'catalog' | 'detail' | 'workspace' | 'stand';

const COUNTS = { catalog: 6, detail: 4, workspace: 2, stand: 1 } as const;

export function RouteSkeleton({
  variant,
  label,
}: {
  variant: RouteSkeletonVariant;
  label: string;
}) {
  return (
    <div
      role="progressbar"
      aria-busy="true"
      aria-label={label}
      data-slot="route-skeleton"
      data-variant={variant}
      className={`rsk rsk-${variant[0]}`}
    >
      <span className="sr-only">{label}</span>
      <i className="rsk-t" aria-hidden="true" />
      <div className="rsk-g" aria-hidden="true">
        {Array.from({ length: COUNTS[variant] }, (_, i) => <i key={i} />)}
      </div>
    </div>
  );
}
