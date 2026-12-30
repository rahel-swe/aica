import { Link } from 'react-router-dom';
import { ArrowRight, NotebookPen } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { m } from '@/paraglide/messages';
import { LabHeader } from './header';
import { trialCopy } from './copy';
import { roles, type Role } from './model';
import { useNotebook } from './notebook';
import cases from './cases.json';

export function PathLink({ role }: { role: Role }) {
  const { data } = authClient.useSession();
  return (
    <Link
      className="pill primaryAction"
      to={
        data
          ? '/app/pathways/' + cases[role].slug
          : '/auth/sign-in?trial=' + role
      }
    >
      {data
        ? trialCopy().path
        : m.auth_sign_in_title() + ' · ' + trialCopy().path}{' '}
      <ArrowRight size={18} className="rtl:rotate-180" />
    </Link>
  );
}

export default function NotebookPage() {
  const { notes, write, error } = useNotebook();
  const t = trialCopy();
  const saved = roles.filter((role) => notes[role]);
  return (
    <div className="lab">
      <div className="labWrap">
        <LabHeader />
        <div className="labSheet">
          <NotebookPen size={40} />
          <h1>{t.book}</h1>
          <p>{saved.length ? t.local : t.empty}</p>
          {error && <p role="alert">{t.unsaved}</p>}
          {saved.map((role) => {
            const reaction = notes[role];
            if (!reaction) return null;
            return (
              <article className={'entry ' + role} key={role}>
                <h2>{t[role]}</h2>
                <strong>{t[reaction]}</strong>
                {reaction !== 'pass' && <p>{t[`${role}Next`]}</p>}
                <div className="labActions">
                  {reaction !== 'pass' && <PathLink role={role} />}
                  <Link to={'/try/' + role}>{t.retry}</Link>
                  <button
                    aria-label={t.remove + ' · ' + t[role]}
                    onClick={() => write(role)}
                  >
                    {t.remove}
                  </button>
                </div>
              </article>
            );
          })}
          <Link className="pill secondaryAction" to="/">
            {saved.length ? t.again : t.trials}{' '}
            <ArrowRight size={18} className="rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </div>
  );
}
