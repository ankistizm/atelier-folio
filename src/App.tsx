import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Database, Palette, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { createEmptyPlannerState } from './data/emptyState';
import { SPREADS, THEMES } from './data/themes';
import { BookPageBounds, BookScene, FlipRequest } from './three/BookScene';
import {
  DayEntry,
  DeadlineItem,
  LabNote,
  NoteItem,
  PaperItem,
  PlannerSettings,
  PlannerState,
  ReadingItem,
  SpreadId,
  TaskItem,
  ThemeId,
  TimeBlock,
  WeeklyGoal,
} from './types/planner';
import { api } from './utils/api';
import { getTodayIso, shiftIsoDate, shiftIsoMonth } from './utils/dates';
import { playPageTurnSound } from './utils/sound';
import { SetupSpread } from './components/spreads/SetupSpread';
import { MonthlySpread } from './components/spreads/MonthlySpread';
import { WeeklySpread } from './components/spreads/WeeklySpread';
import { DailySpread } from './components/spreads/DailySpread';
import { AcademicSpread } from './components/spreads/AcademicSpread';
import { NotesSpread } from './components/spreads/NotesSpread';
import { SettingsSpread } from './components/spreads/SettingsSpread';

export const App: React.FC = () => {
  const [state, setState] = useState<PlannerState>(createEmptyPlannerState);
  const [loadingDb, setLoadingDb] = useState(true);
  const [savingSetup, setSavingSetup] = useState(false);

  const [setupDraft, setSetupDraft] = useState<PlannerSettings & { initialHabits: string[] }>({
    ...createEmptyPlannerState().settings,
    initialHabits: [],
  });

  const [bounds, setBounds] = useState<BookPageBounds | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipRequest, setFlipRequest] = useState<FlipRequest | null>(null);
  const flipIdRef = useRef(1);
  const debounceTimersRef = useRef<Record<string, number>>({});

  const debounceSync = useCallback((key: string, fn: () => void, delay = 280) => {
    if (debounceTimersRef.current[key]) {
      window.clearTimeout(debounceTimersRef.current[key]);
    }
    debounceTimersRef.current[key] = window.setTimeout(() => {
      delete debounceTimersRef.current[key];
      fn();
    }, delay);
  }, []);

  // Load initial state from SQLite
  useEffect(() => {
    let active = true;
    api
      .fetchState()
      .then((res) => {
        if (!active) return;
        const today = getTodayIso();
        const defaultSpread: SpreadId = res.setupCompleted ? res.settings.defaultSpread || 'daily' : 'daily';
        setState({
          setupCompleted: res.setupCompleted,
          settings: res.settings,
          activeSpread: defaultSpread,
          selectedDate: today,
          days: res.days,
          tasks: res.tasks,
          habits: res.habits,
          papers: res.papers,
          deadlines: res.deadlines,
          labNotes: res.labNotes,
          notes: res.notes,
          activeNoteId: res.notes[0]?.id ?? '',
          readingQueue: res.readingQueue,
          weeklyGoals: res.weeklyGoals,
          kv: res.kv,
        });
        setSetupDraft({ ...res.settings, initialHabits: [] });
        setLoadingDb(false);
      })
      .catch(() => {
        setLoadingDb(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeThemeId = state.setupCompleted ? state.settings.theme : setupDraft.theme;
  const palette = THEMES[activeThemeId] ?? THEMES.espresso;
  const currentIdx = SPREADS.findIndex((s) => s.id === state.activeSpread);

  // Trigger a 3D page flip to a specific spread & date
  const triggerFlip = useCallback(
    (toSpread: SpreadId, toDate: string, explicitDir?: 1 | -1, riffle = false) => {
      if (isFlipping) return;
      if (toSpread === state.activeSpread && toDate === state.selectedDate) return;

      let direction: 1 | -1 = explicitDir ?? 1;
      if (!explicitDir) {
        if (toSpread !== state.activeSpread) {
          const fromIdx = SPREADS.findIndex((s) => s.id === state.activeSpread);
          const toIdx = SPREADS.findIndex((s) => s.id === toSpread);
          direction = toIdx >= fromIdx ? 1 : -1;
        } else {
          direction = toDate >= state.selectedDate ? 1 : -1;
        }
      }

      const soundOn = state.setupCompleted ? state.settings.soundEnabled : setupDraft.soundEnabled;
      playPageTurnSound(soundOn);
      setIsFlipping(true);
      setFlipRequest({
        fromSpread: state.activeSpread,
        toSpread,
        fromDate: state.selectedDate,
        toDate,
        direction,
        riffle,
        id: flipIdRef.current++,
      });
    },
    [isFlipping, state.activeSpread, state.selectedDate, state.setupCompleted, state.settings.soundEnabled, setupDraft.soundEnabled]
  );

  // Page turns represent changing days/weeks/months in calendar spreads!
  const handleRequestFlip = useCallback(
    (direction: 1 | -1) => {
      if (!state.setupCompleted || isFlipping) return;

      if (state.activeSpread === 'daily') {
        const nextDate = shiftIsoDate(state.selectedDate, direction);
        triggerFlip('daily', nextDate, direction, false);
        return;
      }
      if (state.activeSpread === 'weekly') {
        const nextWeekDate = shiftIsoDate(state.selectedDate, direction * 7);
        triggerFlip('weekly', nextWeekDate, direction, false);
        return;
      }
      if (state.activeSpread === 'monthly') {
        const nextMonthDate = shiftIsoMonth(state.selectedDate, direction);
        triggerFlip('monthly', nextMonthDate, direction, false);
        return;
      }

      const nextIdx = currentIdx + direction;
      if (nextIdx >= 0 && nextIdx < SPREADS.length) {
        triggerFlip(SPREADS[nextIdx].id, state.selectedDate, direction, false);
      }
    },
    [state.setupCompleted, state.activeSpread, state.selectedDate, isFlipping, currentIdx, triggerFlip]
  );

  const handleSelectSpread = useCallback(
    (targetSpread: SpreadId) => {
      if (!state.setupCompleted || targetSpread === state.activeSpread) return;
      const fromIdx = SPREADS.findIndex((s) => s.id === state.activeSpread);
      const toIdx = SPREADS.findIndex((s) => s.id === targetSpread);
      triggerFlip(targetSpread, state.selectedDate, toIdx > fromIdx ? 1 : -1, Math.abs(toIdx - fromIdx) > 1);
    },
    [state.setupCompleted, state.activeSpread, state.selectedDate, triggerFlip]
  );

  const handleFlipComplete = useCallback((targetSpread: SpreadId, targetDate: string) => {
    setState((prev) => ({
      ...prev,
      activeSpread: targetSpread,
      selectedDate: targetDate,
    }));
    setIsFlipping(false);
  }, []);

  // Keyboard navigation (← / → turns pages/days)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'ArrowRight') handleRequestFlip(1);
      else if (e.key === 'ArrowLeft') handleRequestFlip(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRequestFlip]);

  // Complete Initial Setup
  const handleCompleteSetup = async () => {
    setSavingSetup(true);
    try {
      const res = await api.completeSetup(setupDraft);
      const targetSpread: SpreadId = res.settings.defaultSpread || 'daily';
      const today = getTodayIso();
      setState({
        setupCompleted: true,
        settings: res.settings,
        activeSpread: 'daily',
        selectedDate: today,
        days: res.days,
        tasks: res.tasks,
        habits: res.habits,
        papers: res.papers,
        deadlines: res.deadlines,
        labNotes: res.labNotes,
        notes: res.notes,
        activeNoteId: '',
        readingQueue: res.readingQueue,
        weeklyGoals: res.weeklyGoals,
        kv: res.kv,
      });
      if (targetSpread !== 'daily') {
        triggerFlip(targetSpread, today, 1, false);
      } else {
        playPageTurnSound(res.settings.soundEnabled);
      }
    } finally {
      setSavingSetup(false);
    }
  };

  // Settings & DB Actions
  const handleUpdateSettings = (patch: Partial<PlannerSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    api.updateSettings(patch).catch(console.error);
  };

  const handleResetDatabase = async () => {
    const res = await api.resetDatabase();
    setSetupDraft({ ...res.settings, initialHabits: [] });
    setState({
      ...createEmptyPlannerState(),
      setupCompleted: false,
      settings: res.settings,
    });
  };

  // Day & Block Mutations
  const handleSaveDayMeta = (date: string, patch: Partial<Pick<DayEntry, 'reflection' | 'energyMood' | 'weather'>>) => {
    setState((prev) => {
      const cur = prev.days[date] ?? { date, schedule: [], reflection: '', energyMood: 'Derin Odak', weather: '' };
      return {
        ...prev,
        days: { ...prev.days, [date]: { ...cur, ...patch } },
      };
    });
    debounceSync(`day:${date}`, () => api.saveDayMeta(date, patch).catch(console.error));
  };

  const handleAddBlock = (block: TimeBlock) => {
    setState((prev) => {
      const cur = prev.days[block.date] ?? {
        date: block.date,
        schedule: [],
        reflection: '',
        energyMood: 'Derin Odak',
      };
      return {
        ...prev,
        days: {
          ...prev.days,
          [block.date]: {
            ...cur,
            schedule: [...cur.schedule, block].sort((a, b) => a.time.localeCompare(b.time)),
          },
        },
      };
    });
    api.addBlock(block as unknown as Record<string, unknown>).catch(console.error);
  };

  const handleToggleBlock = (id: string, completed: boolean) => {
    setState((prev) => {
      const nextDays = { ...prev.days };
      for (const date of Object.keys(nextDays)) {
        nextDays[date] = {
          ...nextDays[date],
          schedule: nextDays[date].schedule.map((b) => (b.id === id ? { ...b, completed } : b)),
        };
      }
      return { ...prev, days: nextDays };
    });
    api.updateBlock(id, { completed }).catch(console.error);
  };

  const handleDeleteBlock = (id: string) => {
    setState((prev) => {
      const nextDays = { ...prev.days };
      for (const date of Object.keys(nextDays)) {
        nextDays[date] = {
          ...nextDays[date],
          schedule: nextDays[date].schedule.filter((b) => b.id !== id),
        };
      }
      return { ...prev, days: nextDays };
    });
    api.deleteBlock(id).catch(console.error);
  };

  // Task Mutations
  const handleAddTask = (task: TaskItem) => {
    setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
    api.addTask(task as unknown as Record<string, unknown>).catch(console.error);
  };

  const handleToggleTask = (id: string, completed: boolean) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed } : t)),
    }));
    api.updateTask(id, { completed }).catch(console.error);
  };

  const handleDeleteTask = (id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    api.deleteTask(id).catch(console.error);
  };

  // Habit Mutations
  const handleAddHabit = (label: string) => {
    const id = `h-${Date.now()}`;
    setState((prev) => ({ ...prev, habits: [...prev.habits, { id, label, doneDates: [] }] }));
    api.addHabit({ id, label }).catch(console.error);
  };

  const handleToggleHabit = (id: string, date: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== id) return h;
        const exists = h.doneDates.includes(date);
        return { ...h, doneDates: exists ? h.doneDates.filter((d) => d !== date) : [...h.doneDates, date] };
      }),
    }));
    api.toggleHabit(id, date).catch(console.error);
  };

  const handleDeleteHabit = (id: string) => {
    setState((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
    api.deleteHabit(id).catch(console.error);
  };

  // Academic / Papers / Deadlines / Lab Notes
  const handleAddPaper = (p: PaperItem) => {
    setState((prev) => ({ ...prev, papers: [p, ...prev.papers] }));
    api.addPaper(p as unknown as Record<string, unknown>).catch(console.error);
  };
  const handleUpdatePaper = (id: string, patch: Partial<PaperItem>) => {
    setState((prev) => ({
      ...prev,
      papers: prev.papers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    debounceSync(`paper:${id}`, () => api.updatePaper(id, patch as Record<string, unknown>).catch(console.error), 180);
  };
  const handleDeletePaper = (id: string) => {
    setState((prev) => ({ ...prev, papers: prev.papers.filter((p) => p.id !== id) }));
    api.deletePaper(id).catch(console.error);
  };

  const handleAddDeadline = (d: DeadlineItem) => {
    setState((prev) => ({ ...prev, deadlines: [...prev.deadlines, d] }));
    api.addDeadline(d as unknown as Record<string, unknown>).catch(console.error);
  };
  const handleDeleteDeadline = (id: string) => {
    setState((prev) => ({ ...prev, deadlines: prev.deadlines.filter((d) => d.id !== id) }));
    api.deleteDeadline(id).catch(console.error);
  };

  const handleAddLabNote = (l: LabNote) => {
    setState((prev) => ({ ...prev, labNotes: [l, ...prev.labNotes] }));
    api.addLabNote(l as unknown as Record<string, unknown>).catch(console.error);
  };
  const handleDeleteLabNote = (id: string) => {
    setState((prev) => ({ ...prev, labNotes: prev.labNotes.filter((l) => l.id !== id) }));
    api.deleteLabNote(id).catch(console.error);
  };

  // Notes & Reading
  const handleAddNote = (n: NoteItem) => {
    setState((prev) => ({ ...prev, notes: [n, ...prev.notes], activeNoteId: n.id }));
    api.addNote(n as unknown as Record<string, unknown>).catch(console.error);
  };
  const handleUpdateNote = (id: string, patch: Partial<NoteItem>) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
    debounceSync(`note:${id}`, () => api.updateNote(id, patch as Record<string, unknown>).catch(console.error), 250);
  };
  const handleDeleteNote = (id: string) => {
    setState((prev) => {
      const remaining = prev.notes.filter((n) => n.id !== id);
      return { ...prev, notes: remaining, activeNoteId: remaining[0]?.id ?? '' };
    });
    api.deleteNote(id).catch(console.error);
  };

  const handleAddReading = (r: ReadingItem) => {
    setState((prev) => ({ ...prev, readingQueue: [r, ...prev.readingQueue] }));
    api.addReading(r as unknown as Record<string, unknown>).catch(console.error);
  };
  const handleCycleReading = (id: string, nextStatus: ReadingItem['status']) => {
    setState((prev) => ({
      ...prev,
      readingQueue: prev.readingQueue.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)),
    }));
    api.updateReading(id, { status: nextStatus }).catch(console.error);
  };
  const handleDeleteReading = (id: string) => {
    setState((prev) => ({ ...prev, readingQueue: prev.readingQueue.filter((r) => r.id !== id) }));
    api.deleteReading(id).catch(console.error);
  };

  // Weekly Goals & KV
  const handleAddWeeklyGoal = (g: WeeklyGoal) => {
    setState((prev) => ({ ...prev, weeklyGoals: [...prev.weeklyGoals, g] }));
    api.addWeeklyGoal(g as unknown as Record<string, unknown>).catch(console.error);
  };
  const handleToggleWeeklyGoal = (id: string, done: boolean) => {
    setState((prev) => ({
      ...prev,
      weeklyGoals: prev.weeklyGoals.map((g) => (g.id === id ? { ...g, done } : g)),
    }));
    api.updateWeeklyGoal(id, { done }).catch(console.error);
  };
  const handleDeleteWeeklyGoal = (id: string) => {
    setState((prev) => ({ ...prev, weeklyGoals: prev.weeklyGoals.filter((g) => g.id !== id) }));
    api.deleteWeeklyGoal(id).catch(console.error);
  };

  const handleSaveKv = (key: string, value: string) => {
    setState((prev) => ({ ...prev, kv: { ...prev.kv, [key]: value } }));
    debounceSync(`kv:${key}`, () => api.setKv(key, value).catch(console.error));
  };

  const cssVars = {
    '--paper-bg': palette.uiPaperBg,
    '--paper-subtle': palette.uiPaperSubtle,
    '--ink-primary': palette.uiInkPrimary,
    '--ink-secondary': palette.uiInkSecondary,
    '--ink-muted': palette.uiInkMuted,
    '--paper-border': palette.uiBorder,
    '--paper-line': palette.paperLineColor,
    '--accent': palette.uiAccent,
    '--accent-soft': palette.uiAccentSoft,
    '--accent-2': palette.uiSecondaryAccent,
    '--code-bg': palette.uiCodeBg,
  } as React.CSSProperties;

  const jumpToDay = (isoDate: string) => {
    const dir: 1 | -1 = isoDate >= state.selectedDate ? 1 : -1;
    triggerFlip('daily', isoDate, dir, state.activeSpread !== 'daily' || Math.abs(Date.parse(isoDate) - Date.parse(state.selectedDate)) > 86400000);
  };

  const renderSpreadSide = (side: 'left' | 'right') => {
    if (loadingDb) {
      return (
        <div className="page-inner">
          <div className="empty-paper-note">SQLite ajanda veritabanı yükleniyor...</div>
        </div>
      );
    }

    if (!state.setupCompleted) {
      return (
        <SetupSpread
          side={side}
          draft={setupDraft}
          onChangeDraft={setSetupDraft}
          onCompleteSetup={handleCompleteSetup}
          saving={savingSetup}
        />
      );
    }

    switch (state.activeSpread) {
      case 'monthly':
        return (
          <MonthlySpread
            side={side}
            state={state}
            onShiftMonth={(delta) => handleRequestFlip(delta)}
            onSelectDay={jumpToDay}
            onSaveKv={handleSaveKv}
            onAddDeadline={handleAddDeadline}
            onDeleteDeadline={handleDeleteDeadline}
          />
        );
      case 'weekly':
        return (
          <WeeklySpread
            side={side}
            state={state}
            onShiftWeek={(delta) => handleRequestFlip(delta)}
            onOpenDay={jumpToDay}
            onQuickAddBlock={handleAddBlock}
            onAddWeeklyGoal={handleAddWeeklyGoal}
            onToggleWeeklyGoal={handleToggleWeeklyGoal}
            onDeleteWeeklyGoal={handleDeleteWeeklyGoal}
            onSaveKv={handleSaveKv}
          />
        );
      case 'daily':
        return (
          <DailySpread
            side={side}
            state={state}
            onShiftDay={(delta) => handleRequestFlip(delta)}
            onSelectDate={jumpToDay}
            onOpenCalendar={() => handleSelectSpread('monthly')}
            onSaveDayMeta={handleSaveDayMeta}
            onAddBlock={handleAddBlock}
            onToggleBlock={handleToggleBlock}
            onDeleteBlock={handleDeleteBlock}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onAddHabit={handleAddHabit}
            onToggleHabit={handleToggleHabit}
            onDeleteHabit={handleDeleteHabit}
          />
        );
      case 'academic':
        return (
          <AcademicSpread
            side={side}
            state={state}
            onAddPaper={handleAddPaper}
            onUpdatePaper={handleUpdatePaper}
            onDeletePaper={handleDeletePaper}
            onAddDeadline={handleAddDeadline}
            onDeleteDeadline={handleDeleteDeadline}
            onAddLabNote={handleAddLabNote}
            onDeleteLabNote={handleDeleteLabNote}
            onOpenDate={jumpToDay}
          />
        );
      case 'notes':
        return (
          <NotesSpread
            side={side}
            state={state}
            onSelectNote={(id) => setState((p) => ({ ...p, activeNoteId: id }))}
            onAddNote={handleAddNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
            onAddReading={handleAddReading}
            onCycleReading={handleCycleReading}
            onDeleteReading={handleDeleteReading}
          />
        );
      case 'settings':
        return (
          <SettingsSpread
            side={side}
            state={state}
            onUpdateSettings={handleUpdateSettings}
            onSaveKv={handleSaveKv}
            onResetDatabase={handleResetDatabase}
          />
        );
    }
  };

  const prevLabel =
    state.activeSpread === 'daily'
      ? 'Dün'
      : state.activeSpread === 'weekly'
        ? 'Önceki Hafta'
        : state.activeSpread === 'monthly'
          ? 'Önceki Ay'
          : 'Önceki';

  const nextLabel =
    state.activeSpread === 'daily'
      ? 'Yarın'
      : state.activeSpread === 'weekly'
        ? 'Sonraki Hafta'
        : state.activeSpread === 'monthly'
          ? 'Sonraki Ay'
          : 'Çevir';

  const canFlipPrev =
    state.setupCompleted &&
    (state.activeSpread === 'daily' || state.activeSpread === 'weekly' || state.activeSpread === 'monthly' || currentIdx > 0);
  const canFlipNext =
    state.setupCompleted &&
    (state.activeSpread === 'daily' ||
      state.activeSpread === 'weekly' ||
      state.activeSpread === 'monthly' ||
      currentIdx < SPREADS.length - 1);

  return (
    <div className={`atelier-shell ${palette.isDarkPaper ? 'theme-dark-paper' : ''}`} style={cssVars}>
      <BookScene
        state={state}
        palette={palette}
        flipRequest={flipRequest}
        onFlipStart={() => setIsFlipping(true)}
        onFlipComplete={handleFlipComplete}
        onRequestFlip={handleRequestFlip}
        onSelectSpread={handleSelectSpread}
        onPageBoundsChange={setBounds}
      />

      {/* Top Studio Bar */}
      <header className="studio-topbar">
        <div className="brand-cluster">
          <div className="brand-mark">
            <Sparkles size={13} />
            <span>ATELIER FOLIO</span>
          </div>
          {state.setupCompleted && state.settings.name && (
            <span className="brand-persona">{state.settings.name}</span>
          )}
          <span className="db-badge" title="SQLite Veritabanı Bağlı">
            <Database size={11} /> SQLite
          </span>
        </div>

        {state.setupCompleted && (
          <nav className="spread-nav" aria-label="Ajanda Bölümleri">
            <button
              type="button"
              className="nav-arrow"
              disabled={!canFlipPrev || isFlipping}
              onClick={() => handleRequestFlip(-1)}
              title={`${prevLabel} (←)`}
            >
              <ChevronLeft size={15} />
            </button>

            {SPREADS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                disabled={isFlipping}
                className={`spread-pill ${state.activeSpread === sp.id ? 'is-active' : ''}`}
                onClick={() => handleSelectSpread(sp.id)}
              >
                <span className="spread-dot" style={{ backgroundColor: sp.tabColor }} />
                {sp.label}
              </button>
            ))}

            <button
              type="button"
              className="nav-arrow"
              disabled={!canFlipNext || isFlipping}
              onClick={() => handleRequestFlip(1)}
              title={`${nextLabel} (→)`}
            >
              <ChevronRight size={15} />
            </button>
          </nav>
        )}

        <div className="studio-controls">
          <div className="theme-switcher" title="Vibecoding Atmosferi Seç">
            <Palette size={13} />
            {(Object.keys(THEMES) as ThemeId[]).map((tid) => (
              <button
                key={tid}
                type="button"
                className={`theme-chip ${activeThemeId === tid ? 'is-active' : ''}`}
                onClick={() => {
                  if (state.setupCompleted) {
                    handleUpdateSettings({ theme: tid });
                  } else {
                    setSetupDraft((p) => ({ ...p, theme: tid }));
                  }
                }}
              >
                {THEMES[tid].name}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="sound-toggle"
            title={(state.setupCompleted ? state.settings.soundEnabled : setupDraft.soundEnabled) ? 'Sesi Kapat' : 'Sesi Aç'}
            onClick={() => {
              if (state.setupCompleted) {
                handleUpdateSettings({ soundEnabled: !state.settings.soundEnabled });
              } else {
                setSetupDraft((p) => ({ ...p, soundEnabled: !p.soundEnabled }));
              }
            }}
          >
            {(state.setupCompleted ? state.settings.soundEnabled : setupDraft.soundEnabled) ? (
              <Volume2 size={14} />
            ) : (
              <VolumeX size={14} />
            )}
          </button>
        </div>
      </header>

      {/* Registered Paper Overlays */}
      {bounds && (
        <>
          <section
            className={`paper-overlay paper-left ${isFlipping ? 'is-flipping' : ''}`}
            style={{
              left: `${bounds.leftPage.left}px`,
              top: `${bounds.leftPage.top}px`,
              width: `${bounds.leftPage.width}px`,
              height: `${bounds.leftPage.height}px`,
            }}
          >
            {renderSpreadSide('left')}
            {canFlipPrev && (
              <button
                type="button"
                className="corner-turn corner-turn-left"
                onClick={() => handleRequestFlip(-1)}
                title={`${prevLabel} sayfasına çevir`}
              >
                <ChevronLeft size={13} />
                <span>{prevLabel}</span>
              </button>
            )}
          </section>

          <section
            className={`paper-overlay paper-right ${isFlipping ? 'is-flipping' : ''}`}
            style={{
              left: `${bounds.rightPage.left}px`,
              top: `${bounds.rightPage.top}px`,
              width: `${bounds.rightPage.width}px`,
              height: `${bounds.rightPage.height}px`,
            }}
          >
            {renderSpreadSide('right')}
            {canFlipNext && (
              <button
                type="button"
                className="corner-turn corner-turn-right"
                onClick={() => handleRequestFlip(1)}
                title={`${nextLabel} sayfasına çevir`}
              >
                <span>{nextLabel}</span>
                <ChevronRight size={13} />
              </button>
            )}
          </section>
        </>
      )}

      <footer className="studio-footer">
        <span>
          {state.setupCompleted
            ? state.settings.quote || 'Atelier Folio · Yerel SQLite Ajanda'
            : 'İlk Kurulum · Kişisel ayarlarınızı kaydedip ajandanızı başlatın'}
        </span>
        <span className="footer-sep">·</span>
        <span>Günlük / Haftalık / Aylık görünümlerde sayfa çevirmek doğrudan gün/hafta/ay değiştirir</span>
      </footer>
    </div>
  );
};

export default App;
