import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { trialCopy } from './copy';
import { LabHeader } from './header';
import { type Role, roles, reactions } from './model';
import { useNotebook } from './notebook';
import { PathLink } from './notebook-page';
import TrialArt from './art';
import cases from './cases.json';
import { Analysis, Design, Planning } from './workbenches';

export default function TrialPage() {
  const { id } = useParams();
  const role = roles.find((value) => value === id);
  return role ? <Trial key={role} role={role} /> : <Navigate to="/" replace />;
}

function Trial({ role }: { role: Role }) {
  const t = trialCopy();
  const { notes, write, error } = useNotebook();
  const [result, setResult] = useState<boolean>();
  const heading = useRef<HTMLHeadingElement>(null);
  const Workbench = { design: Design, analysis: Analysis, planning: Planning }[
    role
  ];
  const completed = result === true;
  useEffect(() => {
    heading.current?.focus();
  }, [completed, role]);
  const next = roles.find((other) => other !== role && !notes[other]);
  return (
    <div className="lab">
      <div className="labWrap">
        <LabHeader />
        <Link className="returnLink" to="/">
          <ArrowLeft className="rtl:rotate-180" size={18} />
          {t.trials}
        </Link>
        <div className="work">
          <section className={'brief ' + role}>
            <TrialArt role={role} />
            <strong>
              {t[role]} · {cases[role].minutes} {t.minute}
            </strong>
            <h1 ref={!result ? heading : null} tabIndex={-1}>
              {t[`${role}Task`]}
            </h1>
            <p>{t[`${role}Brief`]}</p>
          </section>
          {result ? (
            <section className="bench">
              <CheckCircle2 size={36} />
              <p>{t[`${role}Win`]}</p>
              <h2 tabIndex={-1} ref={heading}>
                {t.reflect}
              </h2>
              <div className="labActions">
                {reactions.map((r) => (
                  <button
                    key={r}
                    aria-pressed={notes[role] === r}
                    onClick={() => write(role, r)}
                  >
                    {t[r]}
                  </button>
                ))}
              </div>
              <small>{error ? t.unsaved : t.local}</small>
              {notes[role] && (
                <Link className="underline" to="/notebook">
                  {t.book}
                </Link>
              )}
              {notes[role] !== 'pass' && (
                <>
                  <strong>{t.offline}</strong>
                  <p>{t[`${role}Next`]}</p>
                  <PathLink role={role} />
                </>
              )}
              <div className="labActions">
                <Link to={next ? '/try/' + next : '/'}>{t.again}</Link>
                <button onClick={() => setResult(undefined)}>{t.retry}</button>
              </div>
            </section>
          ) : (
            <section className="bench">
              <Workbench
                onEdit={() => setResult(undefined)}
                onCheck={setResult}
              />
              {result === false && (
                <p role="alert" className="hint">
                  {t[`${role}Tip`]}
                </p>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
