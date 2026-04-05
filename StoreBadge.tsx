import { Store } from '@/lib/types';
import { getStoreColor, getStoreInitials, getStoreColorClasses } from '@/lib/utils/storeColors';

interface StoreBadgeProps {
  store: Store | { slug: string; name: string };
  size?: 'sm' | 'md';
}

export default function StoreBadge({ store, size = 'sm' }: StoreBadgeProps) {
  const color = getStoreColor(store);
  const initials = getStoreInitials(store.name);
  const colorClasses = getStoreColorClasses(color);

  const sizeClasses = size === 'sm'
    ? 'px-2 py-0.5 text-xs'
    : 'px-3 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center rounded font-medium ${colorClasses.bg} ${colorClasses.text} ${sizeClasses}`}
    >
      {initials}
    </span>
  );
}
