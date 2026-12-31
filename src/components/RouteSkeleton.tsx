export type RouteSkeletonVariant = 'catalog' | 'detail' | 'workspace' | 'stand';

const SLOTS = {
  catalog: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
  detail: ['d1', 'd2', 'd3', 'd4'],
  workspace: ['w1', 'w2'],
  stand: ['s1'],
} as const;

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
        {SLOTS[variant].map((slot) => (
          <i key={slot} />
        ))}
      </div>
    </div>
  );
}
