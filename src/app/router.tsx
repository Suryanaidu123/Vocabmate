import { Navigate, createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AppShell } from '@/components/layout/app-shell';
import { AuthPage } from '@/features/auth/AuthPage';
import { ColorLabPage } from '@/features/color-lab/ColorLabPage';
import { DailyWordsPage } from '@/features/daily-words/DailyWordsPage';
import { HomePage } from '@/features/home/HomePage';
import { PracticePage } from '@/features/practice/PracticePage';
import { ProgressPage } from '@/features/progress/ProgressPage';
import { ExamPage } from '@/features/roadmap/ExamPage';
import { LessonPage } from '@/features/roadmap/LessonPage';
import { ModalVerbsPage } from '@/features/roadmap/ModalVerbsPage';
import { RoadmapPage } from '@/features/roadmap/RoadmapPage';
import { SentenceBuilderPage } from '@/features/sentences/SentenceBuilderPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { NotFoundPage } from '@/features/shared/NotFoundPage';
import { SpeakPage } from '@/features/speak/SpeakPage';
import { TranslatePage } from '@/features/translate/TranslatePage';
import { VerbFormsPage } from '@/features/verbs/VerbFormsPage';

export const appRoutes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'roadmap', element: <RoadmapPage /> },
      { path: 'roadmap/modals', element: <ModalVerbsPage /> },
      { path: 'roadmap/lesson/:lessonId', element: <LessonPage /> },
      { path: 'roadmap/exam/:levelCode', element: <ExamPage /> },
      { path: 'speak', element: <SpeakPage /> },
      { path: 'sentences', element: <SentenceBuilderPage /> },
      { path: 'verbs', element: <VerbFormsPage /> },
      { path: 'translate', element: <TranslatePage /> },
      { path: 'daily-words', element: <DailyWordsPage /> },
      { path: 'practice', element: <PracticePage /> },
      { path: 'progress', element: <ProgressPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'auth', element: <AuthPage /> },
      { path: 'login', element: <Navigate to="/auth" replace /> },
      { path: 'register', element: <Navigate to="/auth" replace /> },
      { path: 'color-lab', element: <ColorLabPage /> },

      // Legacy redirects
      { path: 'learn', element: <Navigate to="/roadmap" replace /> },
      { path: 'grammar', element: <Navigate to="/roadmap" replace /> },
      { path: 'vocabulary', element: <Navigate to="/daily-words" replace /> },
      { path: 'dictionary', element: <Navigate to="/daily-words" replace /> },
      { path: 'speaking', element: <Navigate to="/speak" replace /> },
      { path: 'listening', element: <Navigate to="/practice" replace /> },
      { path: 'reading', element: <Navigate to="/practice" replace /> },
      { path: 'writing', element: <Navigate to="/practice" replace /> },
      { path: 'saved', element: <Navigate to="/daily-words" replace /> },
      { path: 'history', element: <Navigate to="/progress" replace /> },
      { path: 'downloads', element: <Navigate to="/settings" replace /> },
      { path: 'profile', element: <Navigate to="/settings" replace /> },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
