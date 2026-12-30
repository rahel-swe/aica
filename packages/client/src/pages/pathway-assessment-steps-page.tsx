import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check } from 'lucide-react';
import { pathwayAssessmentFormSchema } from '@contracts/shared/schemas/pathway-assessment-schema';
import { PATHWAY_ASSESSMENT_STEPS } from '@/constants/pathway-assessment-steps-data';
import { usePathwayAssessmentMutationQuery } from '@/queries/pathway-assessment-query';
import { useGenerateRecommendationsMutation } from '@/queries/recommendation-query';
import { dashboardQueryKey } from '@/queries/dashboard-query';
import { LabHeader } from '@/trials/header';
import { trialCopy } from '@/trials/copy';
import { m } from '@/paraglide/messages';

export default function PathwayAssessmentPage() {
  const t = trialCopy();
  const titles = [t.chapter1, t.chapter2, t.chapter3];
  const [chapter, setChapter] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [invalid, setInvalid] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const save = usePathwayAssessmentMutationQuery();
  const match = useGenerateRecommendationsMutation();
  const client = useQueryClient();
  const navigate = useNavigate();
  const busy = save.isPending || match.isPending;
  const questions = PATHWAY_ASSESSMENT_STEPS.slice(
    chapter * 3,
    chapter * 3 + 3
  );
  const final = chapter === titles.length - 1;
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [chapter]);

  async function advance() {
    const result = pathwayAssessmentFormSchema.safeParse(answers);
    if (!result.success) {
      const missing = String(result.error.issues[0].path[0]);
      if (questions.some((q) => q.fieldName === missing)) {
        setInvalid(missing);
        document.getElementById(missing)?.focus();
        return;
      }
    }
    if (!final) {
      setChapter(chapter + 1);
      return;
    }
    if (!result.success) return;
    try {
      if (!save.isSuccess) await save.mutateAsync(result.data);
      await match.mutateAsync();
      await client.invalidateQueries({ queryKey: dashboardQueryKey });
      navigate('/pathway-recommendations', { replace: true });
    } catch {
      // The failing mutation owns the retry message. Keep the answers in place.
    }
  }
  return (
    <div className="lab">
      <div className="labWrap">
        <LabHeader />
        <div className="profileFlow">
          <aside>
            <p>
              {m.pathway_assessment_title()} · {chapter + 1} / 3
            </p>
            <h1 ref={heading} tabIndex={-1}>
              {titles[chapter]}
            </h1>
            <div className="progressTrack">
              {titles.map((title, i) => (
                <span key={title} className={i <= chapter ? 'done' : ''} />
              ))}
            </div>
            <p>{m.pathway_assessment_welcome_helper()}</p>
          </aside>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!busy) void advance();
            }}
          >
            {questions.map(
              ({ fieldName, options, title, type, maxSelect = 1 }) => {
                const multiple = type === 'multi-select';
                const value = answers[fieldName];
                const selected = Array.isArray(value) ? value : [];
                return (
                  <fieldset
                    disabled={busy}
                    key={fieldName}
                    id={fieldName}
                    tabIndex={-1}
                  >
                    <legend>{title}</legend>
                    <small>
                      {t.select} {multiple ? '1–' + maxSelect : '1'}
                    </small>
                    {invalid === fieldName && <p role="alert">{t.required}</p>}
                    <div className="answers">
                      {options.map(
                        ({ icon: Icon, value: choice, label, description }) => {
                          const checked = multiple
                            ? selected.includes(choice)
                            : value === choice;
                          return (
                            <label key={choice} title={description}>
                              <input
                                className="sr-only"
                                type={multiple ? 'checkbox' : 'radio'}
                                name={fieldName}
                                value={choice}
                                checked={checked}
                                disabled={
                                  !checked && selected.length >= maxSelect
                                }
                                onChange={() => {
                                  setInvalid('');
                                  save.reset();
                                  match.reset();
                                  const updated = checked
                                    ? selected.filter((v) => v !== choice)
                                    : [...selected, choice];
                                  setAnswers({
                                    ...answers,
                                    [fieldName]: multiple ? updated : choice,
                                  });
                                }}
                              />
                              {checked ? (
                                <Check size={18} />
                              ) : (
                                <Icon size={18} />
                              )}
                              {label}
                            </label>
                          );
                        }
                      )}
                    </div>
                  </fieldset>
                );
              }
            )}
            {(save.isError || match.isError) && (
              <p role="alert">
                {save.isError ? m.error_page_message() : t.retryGeneration}
              </p>
            )}
            <div className="labActions">
              {chapter > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setInvalid('');
                    setChapter(chapter - 1);
                  }}
                >
                  {m.common_back()}
                </button>
              )}
              <button
                className="pill primaryAction"
                type="submit"
                disabled={busy}
              >
                {busy
                  ? t.generating
                  : final
                    ? m.pathway_assessment_finish_cta()
                    : m.common_next()}{' '}
                <ArrowRight className="rtl:rotate-180" size={18} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
