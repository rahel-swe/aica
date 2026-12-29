import { createBrowserRouter, Navigate } from 'react-router-dom';
import SignInPage from '@/pages/auth/sign-in-page';
import SignUpPage from '@/pages/auth/sign-up-page';
import DashboardPage from '@/pages/dashboard-page';
import ExplorePage from '@/pages/explore-page';
import PathwayDetailPage from '@/pages/pathway-detail-page';
import { lazy, Suspense } from 'react';
import RoadmapPage from '@/pages/roadmap-page';
import SettingsPage from '@/pages/settings-page';
import ErrorPage from '@/pages/error-page';
import NotFoundPage from '@/pages/not-found-page';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import RootLayout from '@/layouts/root-layout';
import PathwayAssessmentLayout from './layouts/pathway-assessment-layout';
import PathwayAssessmentStepsPage from './pages/pathway-assessment-steps-page';
import PathwayRecommendedPathwaysLayout from './layouts/pathway-recommendations-layout.tsx';
import SpinnerBars from '@/components/shadcn-space/spinner/spinner-06';
import RoadmapSetupLayout from './layouts/roadmap-setup-assessment-layout';
import RoadmapSetupAssesmentStepsPage from './pages/roadmap-setup-assessment-steps-page.tsx';
import RouterProtector from './router-protector.tsx';
import ChangePasswordPage from './pages/auth/change-password-page.tsx';
import ChangePasswordSuccessPage from './pages/auth/change-password-success-page.tsx';
import TrialPage from './trials/trial-page';
import NotebookPage from './trials/notebook-page';
import LandingPage from './pages/landing-page.tsx';
import SavedPathwaysPage from './pages/saved-pathways-page.tsx';
import DeleteAccountPage from './pages/auth/delete-account-page.tsx';
import DeleteAccountSuccessPage from './pages/auth/delete-account-success-page.tsx';

const AdvisorPage = lazy(() => import('@/pages/advisor-page'));
const PathwayCongratulations = lazy(
  () => import('./layouts/pathway-congratulations')
);

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: '/',
        index: true,
        element: <LandingPage />,
      },
      { path: 'try/:id', element: <TrialPage /> },
      { path: 'notebook', element: <NotebookPage /> },
      {
        element: <AuthLayout />,
        path: 'auth',
        children: [
          { path: 'sign-in', index: true, element: <SignInPage /> },
          { path: 'sign-up', element: <SignUpPage /> },
          {
            path: 'change-password',
            element: (
              <RouterProtector>
                <ChangePasswordPage />
              </RouterProtector>
            ),
          },
          {
            path: 'change-password-success',
            element: <ChangePasswordSuccessPage />,
          },
          {
            path: 'delete-account',
            element: (
              <RouterProtector>
                <DeleteAccountPage />
              </RouterProtector>
            ),
          },
          {
            path: 'delete-account-success',
            element: <DeleteAccountSuccessPage />,
          },
        ],
      },
      {
        path: 'pathway-assessment',
        element: (
          <RouterProtector>
            <PathwayAssessmentLayout />
          </RouterProtector>
        ),
        children: [
          {
            index: true,
            element: <Navigate to="welcome" replace />,
          },
          {
            path: ':stepId',
            element: (
              <RouterProtector>
                <PathwayAssessmentStepsPage />
              </RouterProtector>
            ),
          },
        ],
      },
      {
        path: 'pathway-recommendations',
        element: (
          <RouterProtector>
            <PathwayRecommendedPathwaysLayout />
          </RouterProtector>
        ),
      },
      {
        path: 'pathway-congratulations',
        element: (
          <RouterProtector>
            <Suspense fallback={<SpinnerBars />}>
              <PathwayCongratulations />
            </Suspense>
          </RouterProtector>
        ),
      },
      {
        path: 'roadmap-setup-assessment',
        element: (
          <RouterProtector>
            <RoadmapSetupLayout />
          </RouterProtector>
        ),
        children: [
          {
            index: true,
            element: <Navigate to="current-stage" replace />,
          },
          {
            path: ':stepId',
            element: (
              <RouterProtector>
                <RoadmapSetupAssesmentStepsPage />
              </RouterProtector>
            ),
          },
        ],
      },
      {
        path: 'app',
        element: (
          <RouterProtector>
            <AppLayout />
          </RouterProtector>
        ),
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          {
            path: 'dashboard',
            element: (
              <RouterProtector>
                <DashboardPage />
              </RouterProtector>
            ),
          },
          {
            path: 'explore',
            element: (
              <RouterProtector>
                <ExplorePage />
              </RouterProtector>
            ),
          },
          {
            path: 'pathways/:pathwaySlug',
            element: (
              <RouterProtector>
                <PathwayDetailPage />
              </RouterProtector>
            ),
          },
          {
            path: 'advisor',
            element: (
              <RouterProtector>
                <Suspense fallback={<SpinnerBars />}>
                  <AdvisorPage />
                </Suspense>
              </RouterProtector>
            ),
          },
          {
            path: 'roadmap',
            element: (
              <RouterProtector>
                <RoadmapPage />
              </RouterProtector>
            ),
          },
          {
            path: 'settings',
            element: (
              <RouterProtector>
                <SettingsPage />
              </RouterProtector>
            ),
          },
          {
            path: '/app/saved-pathways',
            element: (
              <RouterProtector>
                <SavedPathwaysPage />
              </RouterProtector>
            ),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default router;
