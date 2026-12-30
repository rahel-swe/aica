import { ArrowRight, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { m } from '@/paraglide/messages';
import { trialCopy } from './copy';
import { roles, type Notebook } from './model';
import TrialArt from './art';
import cases from './cases.json';

export function TrialCards({ notes }: { notes: Notebook }) {
  const t = trialCopy();
  return (
    <div className="trialGrid">
      {roles.map((role) => {
        const reaction = notes[role];
        return (
          <Link className={'trialCard ' + role} key={role} to={'/try/' + role}>
            <div>
              <span className="time">
                <Clock3 size={15} />
                {cases[role].minutes} {t.minute}
              </span>
              <h3>{t[role]}</h3>
              <span>{t[`${role}Task`]}</span>
            </div>
            <TrialArt role={role} />
            <span className="cardFoot">
              {reaction ? t[reaction] : m.start()}
              <ArrowRight aria-hidden />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
