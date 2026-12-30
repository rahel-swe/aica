import SaveCareerButton from '@/components/save-career-button';
import { useSavedIds } from '@/queries/saved-resource-query';
import { Link, useParams, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SpinnerBars from '@/components/shadcn-space/spinner/spinner-06';
import { usePathwayDetailQuery } from '@/queries/pathway-query';
import PathwayDetailPanel from '@/components/recommendations/pathway-detail-panel';
import ErrorState from '@/components/error-state';
import { m } from '@/paraglide/messages';

export default function PathwayDetailPage() {
  const fromMatches = useLocation().state?.fromMatches === true;
  const bookmarks = useSavedIds();
  const { pathwaySlug } = useParams();
  const { data, isPending, refetch } = usePathwayDetailQuery(pathwaySlug ?? '');
  return (
    <div className="appPage max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
          to={fromMatches ? '/pathway-recommendations' : '/app/explore'}
        >
          <ArrowLeft size={18} className="rtl:rotate-180" />
          {fromMatches ? m.nav_recommendations() : m.explore_title()}
        </Link>
        {data?.data && (
          <SaveCareerButton
            id={data.data.id}
            title={data.data.title}
            saved={bookmarks.data?.has(data.data.id)}
          />
        )}
      </div>
      {isPending ? (
        <SpinnerBars />
      ) : data?.data ? (
        <PathwayDetailPanel detail={data.data} />
      ) : (
        <ErrorState onRetry={refetch} />
      )}
    </div>
  );
}
