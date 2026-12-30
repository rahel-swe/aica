import { Button } from '@/components/ui/button';
import { m } from '@/paraglide/messages';
import { ArrowUpRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';

const DeleteAccountSuccessPage = () => {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="flex flex-col w-full max-w-md gap-8">
        {/* Header */}
        <section className="space-y-5 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full border bg-primary/10">
            <Check className="size-8 text-primary" />
          </div>

          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight">
              {m.auth_delete_account_success_title()}
            </h1>

            <p className="mx-auto max-w-sm text-sm leading-6 text-muted-foreground">
              {m.auth_delete_account_success_description()}
            </p>
          </div>
        </section>

        <Button asChild className="min-h-11 mx-auto">
          <Link to="/">
            {m.nav_home()}
            <ArrowUpRight />
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default DeleteAccountSuccessPage;
