import { useState } from 'react';
import { Bus, Ticket, Percent, ChartColumn } from 'lucide-react';
import { trialCopy } from './copy';
import { coverage, rate, served, toggleStop } from './model';
import cases from './cases.json';

type Props = { onCheck: (correct: boolean) => void; onEdit: () => void };

export function Design({ onCheck, onEdit }: Props) {
  const t = trialCopy();
  const [ticket, setTicket] = useState<boolean>();
  const [clear, setClear] = useState<boolean>();
  return (
    <>
      <div className="phone">
        <span>{t.preview}</span>
        <Ticket size={48} />
        <strong>
          {ticket === undefined ? '…' : ticket ? t.ticket : t.offers}
        </strong>
        <div>{clear === undefined ? '…' : clear ? t.open : t.continue}</div>
      </div>
      <fieldset>
        <legend>{t.priority}</legend>
        {[t.offers, t.ticket].map((label, i) => (
          <button
            key={label}
            aria-pressed={ticket === (i === 1)}
            onClick={() => {
              setTicket(i === 1);
              onEdit();
            }}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <fieldset>
        <legend>{t.button}</legend>
        {[t.open, t.continue].map((label, i) => (
          <button
            key={label}
            aria-pressed={clear === (i === 0)}
            onClick={() => {
              setClear(i === 0);
              onEdit();
            }}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <button
        className="pill primaryAction"
        disabled={ticket === undefined || clear === undefined}
        onClick={() => onCheck(Boolean(ticket && clear))}
      >
        {t.check}
      </button>
    </>
  );
}

export function Analysis({ onCheck, onEdit }: Props) {
  const t = trialCopy();
  const [percentage, setPercentage] = useState(false);
  const [pick, setPick] = useState('');
  const { courses } = cases.analysis;
  const best = Math.max(...courses.map(rate));
  return (
    <>
      <div className="labActions">
        <button aria-pressed={!percentage} onClick={() => setPercentage(false)}>
          <ChartColumn size={18} />
          {t.finished}
        </button>
        <button aria-pressed={percentage} onClick={() => setPercentage(true)}>
          <Percent size={17} />
          {t.rate}
        </button>
      </div>
      <div className="plot">
        <div className="barHead">
          <span>
            {t.finished} / {t.started}
          </span>
          <span>{percentage ? t.rate : t.finished}</span>
        </div>
        {courses.map((course) => {
          const value = percentage ? 100 * rate(course) : course.finished;
          const width = percentage
            ? value
            : (100 * value) / Math.max(...courses.map((c) => c.finished));
          return (
            <button
              className="course"
              key={course.id}
              aria-pressed={pick === course.id}
              onClick={() => {
                setPick(course.id);
                onEdit();
              }}
            >
              <strong>{course.id}</strong>
              <bdi>
                {course.finished} / {course.started}
              </bdi>
              <span>
                <i style={{ width: width + '%' }} />
              </span>
              <bdi>
                {value}
                {percentage ? '%' : ''}
              </bdi>
            </button>
          );
        })}
      </div>
      <button
        className="pill primaryAction"
        disabled={!pick}
        onClick={() =>
          onCheck(courses.some((c) => c.id === pick && rate(c) === best))
        }
      >
        {t.check}
      </button>
    </>
  );
}

export function Planning({ onCheck, onEdit }: Props) {
  const t = trialCopy();
  const [stops, setStops] = useState<number[]>([]);
  const { households, target } = cases.planning;
  const total = coverage(stops);
  return (
    <>
      <strong>
        {t.goal} · {target} {t.homes}
      </strong>
      <div className="street">
        {households.map((homes, i) => (
          <button
            key={i}
            className={served(i, stops) ? 'served' : ''}
            aria-pressed={stops.includes(i)}
            disabled={stops.length === 2 && !stops.includes(i)}
            aria-label={t.block + ' ' + (i + 1) + ' · ' + homes}
            onClick={() => {
              setStops(toggleStop(stops, i));
              onEdit();
            }}
          >
            {stops.includes(i) ? <Bus size={18} /> : <span aria-hidden />}
            {homes}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        <strong>{total}</strong> {t.homes} · {stops.length} / 2{' '}
        <Bus size={18} className="inline" />
      </p>
      <button
        className="pill primaryAction"
        disabled={stops.length !== 2}
        onClick={() => onCheck(total >= target)}
      >
        {t.check}
      </button>
    </>
  );
}
