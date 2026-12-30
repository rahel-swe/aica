import { m } from '@/paraglide/messages';

export default function ErrorPage() {
  return (
    <main className="flex min-h-screen flex-col gap-6 items-center justify-center bg-background text-foreground px-5 text-center">
      <h1 className="text-3xl font-semibold">{m.error_page_title()}</h1>
      <button
        className="rounded-full bg-primary text-primary-foreground px-5 py-3"
        onClick={() => window.location.reload()}
      >
        {m.error_page_retry()}
      </button>
      <a href="/" className="underline">
        {m.error_page_go_home()}
      </a>
    </main>
  );
}
