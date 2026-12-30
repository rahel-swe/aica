import { LoaderCircle } from 'lucide-react';
import { m } from '@/paraglide/messages';

export default function Loading() {
  return (
    <span
      role="status"
      className="flex items-center justify-center gap-2 py-3 text-sm text-muted-foreground"
    >
      <LoaderCircle
        aria-hidden
        size={18}
        className="motion-safe:animate-spin"
      />
      {m.common_loading()}
    </span>
  );
}
