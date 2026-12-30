import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, LogOut, ArrowRight } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useTheme } from '@/providers/theme-provider';
import { m } from '@/paraglide/messages';
import { getLocale, isLocale, setLocale } from '@/paraglide/runtime';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import DeleteAccountDialog from '@/components/delete-account-dialog';
import { profileKeys, useProfileStatusQuery } from '@/queries/profile-query';
import { dashboardQueryKey } from '@/queries/dashboard-query';

function ProfileName({ current }: { current: string }) {
  const [name, setName] = useState(current);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async (value: string) => {
      const { error } = await authClient.updateUser({ name: value });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: profileKeys.me() }),
        client.invalidateQueries({ queryKey: dashboardQueryKey }),
      ]);
    },
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim() && name.trim() !== current && !save.isPending)
          save.mutate(name.trim());
      }}
    >
      <label className="mb-2 block text-sm font-medium" htmlFor="profile-name">
        {m.profile_name_label()}
      </label>
      <div className="flex flex-wrap gap-3">
        <Input
          id="profile-name"
          autoComplete="name"
          required
          maxLength={100}
          className="h-11 flex-1 min-w-36"
          value={name}
          onChange={(event) => {
            save.reset();
            setName(event.target.value);
          }}
          disabled={save.isPending}
        />
        <Button
          className="min-h-11"
          disabled={!name.trim() || name.trim() === current || save.isPending}
        >
          {save.isPending ? m.common_loading() : m.settings_profile_save()}
        </Button>
      </div>
      {save.isError && (
        <p className="pt-2 text-destructive" role="alert">
          {m.error_page_message()}
        </p>
      )}
      {save.isSuccess && (
        <p className="pt-2 text-sm" role="status">
          {m.settings_profile_saved_success()}
        </p>
      )}
    </form>
  );
}

export default function SettingsPage() {
  const user = authClient.useSession().data?.user;
  const profile = useProfileStatusQuery().data?.data;
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const signOut = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.signOut({
        fetchOptions: { onSuccess: () => navigate('/', { replace: true }) },
      });
      if (error) throw new Error(error.message);
    },
  });
  if (!user) return null;
  return (
    <div className="appPage max-w-2xl space-y-6">
      <div>
        <h1 className="text-4xl font-semibold">{m.nav_settings()}</h1>
        <p className="mt-2 break-all text-muted-foreground" dir="auto">
          {user.email}
        </p>
      </div>
      <section className="rounded-3xl border bg-card p-5 sm:p-7 space-y-5">
        <h2 className="text-2xl font-semibold">
          {m.settings_section_profile()}
        </h2>
        <ProfileName key={user.id} current={user.name} />
        <Link
          className="flex min-h-11 items-center justify-between gap-3 border-t pt-4 text-primary hover:underline"
          to="/pathway-assessment"
        >
          {m.pathway_assessment_title()}
          <ArrowRight className="rtl:rotate-180" size={19} />
        </Link>
        {profile?.aiEnabled && profile.assessments.roadmapSetupCompleted && (
          <Link
            className="flex min-h-11 items-center justify-between gap-3 text-primary hover:underline"
            to="/roadmap-setup-assessment"
          >
            {m.roadmap_setup_title()}
            <ArrowRight className="rtl:rotate-180" size={19} />
          </Link>
        )}
      </section>
      <section className="rounded-3xl border bg-card p-5 sm:p-7 space-y-5">
        <label className="flex flex-wrap items-center justify-between gap-3">
          {m.app_language()}
          <select
            className="min-h-11 rounded-xl border border-input bg-background px-4"
            value={getLocale()}
            onChange={(e) => {
              if (isLocale(e.target.value)) setLocale(e.target.value);
            }}
          >
            <option value="en">English</option>
            <option value="fa">دری</option>
            <option value="ps">پښتو</option>
          </select>
        </label>
        <fieldset className="border-t pt-3">
          <legend className="pe-3">{m.settings_section_appearance()}</legend>
          <div className="flex flex-wrap gap-2">
            {(['dark', 'light', 'system'] as const).map((value) => (
              <Button
                key={value}
                className="min-h-11 flex-1"
                aria-pressed={theme === value}
                variant={theme === value ? 'default' : 'outline'}
                onClick={() => setTheme(value)}
              >
                {
                  {
                    dark: m.theme_dark(),
                    light: m.theme_light(),
                    system: m.theme_system(),
                  }[value]
                }
              </Button>
            ))}
          </div>
        </fieldset>
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">
          {m.settings_section_account()}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/auth/change-password">
              <KeyRound />
              {m.change_password()}
            </Link>
          </Button>
          <Button
            variant="outline"
            disabled={signOut.isPending}
            className="min-h-11"
            onClick={() => signOut.mutate()}
          >
            <LogOut />
            {m.nav_sign_out()}
          </Button>
          <DeleteAccountDialog className="min-h-11 sm:ms-auto" />
        </div>
        {signOut.isError && <p role="alert">{m.error_page_message()}</p>}
      </section>
      <details className="border-t pt-4 text-sm text-muted-foreground">
        <summary className="cursor-pointer py-2">{m.about_title()}</summary>
        <p className="my-3">{m.about_app_description()}</p>
        <a className="underline me-4" href="https://github.com/rahel-swe/aica">
          {m.source_code()}
        </a>
        <a
          className="underline"
          href="https://github.com/rahel-swe/aica/blob/main/LICENSE"
        >
          {m.license()}
        </a>
      </details>
    </div>
  );
}
