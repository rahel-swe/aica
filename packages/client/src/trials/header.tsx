import { Globe, NotebookPen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { authClient } from '@/lib/auth-client';
import { m } from '@/paraglide/messages';
import { getLocale, setLocale, isLocale } from '@/paraglide/runtime';
import { trialCopy } from './copy';
import './lab.css';

export function LabHeader() {
  const t = trialCopy();
  const { data } = authClient.useSession();
  return (
    <header className="labNav">
      <Link className="labLogo" to="/">
        <img src="/spark.svg" alt="" width="40" height="40" />
        Aica
      </Link>
      <Link className="notelink" to="/notebook">
        <NotebookPen size={18} />
        {t.book}
      </Link>
      <label className="lang">
        <Globe size={18} />
        <span aria-hidden>{getLocale().toUpperCase()}</span>
        <select
          aria-label={t.language}
          value={getLocale()}
          onChange={(e) => {
            const value = e.target.value;
            if (isLocale(value)) setLocale(value);
          }}
        >
          <option value="en">English</option>
          <option value="fa">دری</option>
          <option value="ps">پښتو</option>
        </select>
      </label>
      <Link
        className="pill secondaryAction"
        to={data ? '/app/dashboard' : '/auth/sign-in'}
      >
        {data ? t.home : m.auth_sign_in_title()}
      </Link>
    </header>
  );
}
