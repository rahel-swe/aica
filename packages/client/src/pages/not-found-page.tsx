import { m } from '@/paraglide/messages';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 text-center">
      <div className="space-y-4">
        <p className="text-sm font-medium text-primary">404</p>
        <h1 className="text-3xl font-semibold">{m.error_not_found_title()}</h1>
        <p className="text-muted-foreground">{m.error_not_found_message()}</p>
        <Button asChild>
          <Link to="/">{m.error_not_found_cta()}</Link>
        </Button>
      </div>
    </div>
  );
}
