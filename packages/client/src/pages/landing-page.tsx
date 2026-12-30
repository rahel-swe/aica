import { ArrowRight, Shuffle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { authClient } from '@/lib/auth-client';
import { trialCopy } from '@/trials/copy';
import { TrialCards } from '@/trials/cards';
import { LabHeader } from '@/trials/header';
import { useNotebook } from '@/trials/notebook';
import { roles } from '@/trials/model';

export default function LandingPage() {
  const t = trialCopy();
  const { notes } = useNotebook();
  const { data } = authClient.useSession();
  const navigate = useNavigate();
  function surprise() {
    const remaining = roles.filter((role) => !notes[role]);
    const choices = remaining.length ? remaining : roles;
    navigate('/try/' + choices[Math.floor(Math.random() * choices.length)]);
  }
  return (
    <div className="lab">
      <div className="labWrap">
        <LabHeader />
        <section className="labHero">
          <div>
            <h1>
              {t.hero}
              <br />
              <em>{t.accent}</em>
            </h1>
            <p>{t.deck}</p>
            <div className="labActions">
              <button className="pill primaryAction" onClick={surprise}>
                <Shuffle size={19} />
                {t.surprise}
              </button>
              <span>{t.free}</span>
            </div>
          </div>
          <img
            src="/scout.svg"
            width="570"
            height="424"
            alt=""
            fetchPriority="high"
          />
        </section>
        <section className="catalog">
          <h2>{Object.keys(notes).length ? t.again : t.choose}</h2>
          <TrialCards notes={notes} />
        </section>
        <section className="labGuide">
          <div>
            <h2>{t.guide}</h2>
            <p>{t.guideText}</p>
          </div>
          <Link
            to={data ? '/pathway-assessment' : '/auth/sign-up'}
            className="pill secondaryAction"
          >
            {t.profile}
            <ArrowRight className="rtl:rotate-180" size={18} />
          </Link>
        </section>
      </div>
    </div>
  );
}
