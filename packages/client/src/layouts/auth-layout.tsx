import Students from '@/components/students';
import { Outlet, useLocation, Link } from 'react-router-dom';
import AppLogo from '@/components/app-logo';
import { trialCopy } from '@/trials/copy';
import { ArrowLeft } from 'lucide-react';
import { useTrialReturn } from '@/trials/use-trial-return';

export default function AuthLayout() {
  const { pathname } = useLocation();
  const trial = useTrialReturn();
  const t = trialCopy();
  if (pathname !== '/auth/sign-in' && pathname !== '/auth/sign-up')
    return <Outlet />;
  return (
    <div className="lab">
      <div className="labWrap">
        <header className="labNav">
          <Link to="/" className="me-auto">
            <AppLogo />
          </Link>
          <Link
            className="notelink"
            to={trial.role ? '/try/' + trial.role : '/'}
          >
            <ArrowLeft size={18} className="rtl:rotate-180" />
            {trial.role ? t[trial.role] : t.trials}
          </Link>
        </header>
        <div className="labAuth">
          <Students className="students" />
          <Outlet />
        </div>
      </div>
    </div>
  );
}
