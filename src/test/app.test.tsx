import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useRoutes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppProviders } from '@/app/providers';
import { appRoutes } from '@/app/router';
import { UI_LANGUAGE_STORAGE_KEY, changeUiLanguage } from '@/lib/i18n';
import { useAppStore } from '@/stores/useAppStore';

const TELUGU_SCRIPT = /[\u0C00-\u0C7F]/;
const DEVANAGARI_SCRIPT = /[\u0900-\u097F]/;

function TestRoutes() {
  return useRoutes(appRoutes);
}

function renderApp(initialEntries: string[] = ['/']) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={initialEntries}>
        <TestRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe('VocabMate Editorial Studio (Roadmap, Speak, Sentence Builder, Verb Forms)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    changeUiLanguage('en');
    useAppStore.setState({
      theme: 'system',
      uiLanguage: 'en',
      learningLanguage: 'en',
      sidebarCollapsed: false,
      dailyGoalMinutes: 15,
    });
  });

  it('shows strictly the 7 clean primary navigation items', () => {
    renderApp(['/']);
    const desktopNav = screen.getByRole('navigation', { name: 'Primary' });
    const links = within(desktopNav).getAllByRole('link');
    expect(links.map((l) => l.textContent?.trim())).toEqual([
      'Dashboard',
      'Learning Roadmap',
      'Speak with AI',
      'Translation',
      'Practice',
      'My Progress',
      'Settings',
    ]);
  });

  it('keeps main content clean of Telugu/Hindi when interface & explanation languages are English', () => {
    const routes = [
      '/',
      '/roadmap',
      '/roadmap/modals',
      '/roadmap/lesson/a1-l1',
      '/speak',
      '/sentences',
      '/verbs',
      '/daily-words',
      '/translate',
      '/practice',
      '/progress',
    ];
    for (const route of routes) {
      const { unmount } = renderApp([route]);
      const main = screen.getByRole('main');
      expect(main.textContent ?? '').not.toMatch(TELUGU_SCRIPT);
      expect(main.textContent ?? '').not.toMatch(DEVANAGARI_SCRIPT);
      unmount();
    }
  });

  it('blocks direct URL access to locked lessons and locked final exams', () => {
    const { unmount } = renderApp(['/roadmap/lesson/a1-l2']);
    expect(screen.getByText('This lesson is locked')).toBeInTheDocument();
    unmount();

    renderApp(['/roadmap/exam/A1']);
    expect(screen.getByText('Final exam is locked')).toBeInTheDocument();
  });

  it('renders winding S-curve SVG roadmap with all 6 CEFR pins', () => {
    renderApp(['/roadmap']);
    expect(screen.getByRole('img', { name: /CEFR A1 to C2 Learning Roadmap/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /A1 Beginner/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /C2 Proficiency/i })).toBeInTheDocument();
  });

  it('runs the full Speak with AI linear flow from setup to live correction to report', async () => {
    const user = userEvent.setup();
    renderApp(['/speak']);
    expect(screen.getByRole('heading', { name: 'Speak with AI' })).toBeInTheDocument();
    expect(screen.getByText(/Offline coach mode/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Start Conversation/i }));
    const input = await screen.findByPlaceholderText(/Speak or type your reply/i);
    await user.type(input, 'Yesterday I go to college.');
    await user.click(screen.getByRole('button', { name: /^Send$/i }));

    expect(await screen.findByText(/Yesterday I went to college\./i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /End Conversation/i }));
    expect(await screen.findByText(/Conversation Performance Report/i)).toBeInTheDocument();
  });

  it('shows unified nested sections inside Learning Roadmap including Modal Verbs', () => {
    const { unmount } = renderApp(['/roadmap']);
    expect(screen.getByText('Verb Forms (V1–V5)')).toBeInTheDocument();
    expect(screen.getByText('Modal Verbs (Can–Ought to)')).toBeInTheDocument();
    unmount();

    renderApp(['/roadmap/modals']);
    expect(screen.getByRole('heading', { name: 'Modal Verbs' })).toBeInTheDocument();
    expect(screen.getByText('Can vs Could')).toBeInTheDocument();
    expect(screen.getByText('Should vs Must')).toBeInTheDocument();
  });

  it('renders Sentence Builder tabs and Verb Forms V1–V5 ledger', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp(['/sentences']);
    expect(screen.getByRole('heading', { name: 'Sentence Builder' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '12 Structures' }));
    expect(await screen.findByText('Active & Passive Voice')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Word Order Lab' }));
    expect(await screen.findByText(/Tap word tiles below/i)).toBeInTheDocument();
    unmount();

    renderApp(['/verbs']);
    expect(screen.getByRole('heading', { name: 'Verb Forms' })).toBeInTheDocument();
    expect(screen.getAllByText('went').length).toBeGreaterThan(0);
    expect(screen.getAllByText('gone').length).toBeGreaterThan(0);
  });

  it('renders Email & Password Sign in / Sign up page at /auth and keeps Settings clean', () => {
    const { unmount } = renderApp(['/auth']);
    expect(screen.getByRole('heading', { name: /Sign in to VocabMate/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('you@gmail.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Sign up$/i })).toBeInTheDocument();
    unmount();

    renderApp(['/settings']);
    expect(screen.getByText(/AI Keys \(\.env Setup\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/Cloud Account & Progression Sync/i)).not.toBeInTheDocument();
  });

  it('switches interface language to Telugu and Hindi instantly and persists it', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    const desktopNav = screen.getByRole('navigation', { name: 'Primary' });
    const langSelect = screen.getByRole('combobox', { name: 'Interface language' });
    await user.selectOptions(langSelect, 'te');
    expect(window.localStorage.getItem(UI_LANGUAGE_STORAGE_KEY)).toBe('te');
    expect(within(desktopNav).getByRole('link', { name: 'అనువాదం' })).toBeInTheDocument();

    await user.selectOptions(langSelect, 'hi');
    expect(window.localStorage.getItem(UI_LANGUAGE_STORAGE_KEY)).toBe('hi');
    expect(within(desktopNav).getByRole('link', { name: 'अनुवाद' })).toBeInTheDocument();
  });
});
