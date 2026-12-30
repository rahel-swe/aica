import { useTrialReturn } from '@/trials/use-trial-return';
import PasswordInput from '@/components/form/password-input';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/auth-client';
import { zodResolver } from '@hookform/resolvers/zod';
import { m } from '../../paraglide/messages';
import { ArrowUpRight, Loader } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

type SignInForm = z.infer<typeof signInSchema>;

export default function SignInPage() {
  const navigate = useNavigate();
  const trial = useTrialReturn();
  const { refetch } = authClient.useSession();

  const {
    handleSubmit,
    formState: { isSubmitting, errors },
    setError,
    register,
    control,
    clearErrors,
  } = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: SignInForm) => {
    await authClient.signIn.email(
      {
        email: data.email,
        password: data.password,
      },
      {
        onSuccess: async () => {
          // Protected routes need the new session before the redirect.
          await refetch();
          navigate(trial.path ?? '/app/dashboard', { replace: true });
        },
        onError: ({ error }) => setError('root', { message: error.message }),
      }
    );
  };

  return (
    <div className="space-y-6 w-full">
      <div className="space-y-3">
        <h1 className="text-4xl"> {m.auth_sign_in_welcome_back()}</h1>
        <p className="text-md">{m.auth_sign_in_description()}</p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => {
          if (errors.root) clearErrors('root');
        }}
        className="space-y-4 w-full"
      >
        <FieldGroup>
          {/* Email */}
          <Field>
            <Label htmlFor="email">{m.auth_email_label()}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              disabled={isSubmitting}
              placeholder={m.auth_email_placeholder()}
              className="bg-background py-7 rounded-full"
            />
            {errors.email && (
              <p role="alert" className="text-sm text-destructive">
                {errors.email.message}
              </p>
            )}
          </Field>

          {/* Password (Reusable Component) */}
          <Field>
            <Label htmlFor="password"> {m.auth_password_label()}</Label>
            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <PasswordInput
                  autoComplete="current-password"
                  {...field}
                  placeholder={m.auth_password_placeholder()}
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.password && (
              <p role="alert" className="text-sm text-destructive">
                {errors.password.message}
              </p>
            )}
          </Field>

          {/* Root Error */}
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="pill primaryAction w-full"
          >
            {m.auth_sign_in_title()}
            {isSubmitting ? (
              <Loader className="animate-spin" />
            ) : (
              <ArrowUpRight className="rtl:rotate-270" />
            )}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-4 text-sm text-muted-foreground">
        {m.auth_sign_in_no_account()}{' '}
        <Link
          className="font-medium text-primary"
          to={'/auth/sign-up' + trial.search}
        >
          {m.auth_sign_up_title()}
        </Link>
      </p>
    </div>
  );
}
