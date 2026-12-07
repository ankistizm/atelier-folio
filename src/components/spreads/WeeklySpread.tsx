import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Target, Trash2 } from 'lucide-react';
import { PlannerState, TimeBlock, WeeklyGoal } from '../../types/planner';
import { getIsoWeekNumber, getWeekDays, getWeekStartIso } from '../../utils/dates';
import { playCheckSound } from '../../utils/sound';

interface WeeklySpreadProps {
  side: 'left' | 'right';
  state: PlannerState;
  onShiftWeek: (delta: -1 | 1) => void;
  onOpenDay: (isoDate: string) => void;
  onQuickAddBlock: (block: TimeBlock) => void;
  onAddWeeklyGoal: (goal: WeeklyGoal) => void;
  onToggleWeeklyGoal: (id: string, done: boolean) => void;
  onDeleteWeeklyGoal: (id: string) => void;
  onSaveKv: (key: string, value: string) => void;
}

export const WeeklySpread: React.FC<WeeklySpreadProps> = ({
  side,
  state,
  onShiftWeek,
  onOpenDay,
  onQuickAddBlock,
  onAddWeeklyGoal,
  onToggleWeeklyGoal,
  onDeleteWeeklyGoal,
  onSaveKv,
}) => {
  const weekDays = getWeekDays(state.selectedDate, state.settings.weekStartsMonday);
  const weekKey = getWeekStartIso(state.selectedDate, state.settings.weekStartsMonday);
  const weekNum = getIsoWeekNumber(state.selectedDate);

  const [addingForDay, setAddingForDay] = useState<string | null>(null);
  const [quickTime, setQuickTime] = useState('09:00');
  const [quickTitle, setQuickTitle] = useState('');
  const [newGoal, setNewGoal] = useState('');

  const renderDayCard = (day: (typeof weekDays)[number]) => {
    const blocks = state.days[day.iso]?.schedule ?? [];
    const tasks = state.tasks.filter((t) => t.date === day.iso);
    const deadlines = state.deadlines.filter((d) => d.date === day.iso);
    const isSelected = day.iso === state.selectedDate;

    return (
      <div key={day.iso} className={`printed-week-day ${isSelected ? 'is-selected' : ''}`}>
        <div className="printed-week-head">
          <button type="button" className="printed-day-link" onClick={() => onOpenDay(day.iso)}>
            <span className="week-day-num">{day.dayNum}</span>
            <span className="week-day-long">{day.dayLong}</span>
          </button>
          <div className="printed-day-actions">
            {tasks.length > 0 && <span className="mono-stat">{tasks.filter((t) => !t.completed).length} görev</span>}
            <button
              type="button"
              className="icon-btn"
              title="Bu güne hızlı blok ekle"
              onClick={() => setAddingForDay(addingForDay === day.iso ? null : day.iso)}
            >
              <Plus size={11} />
            </button>
          </div>
        </div>

        {addingForDay === day.iso && (
          <form
            className="form-row mt-xs"
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickTitle.trim()) return;
              onQuickAddBlock({
                id: `tb-${Date.now()}`,
                date: day.iso,
                time: quickTime,
                title: quickTitle.trim(),
                category: 'academic',
                completed: false,
              });
              setQuickTitle('');
              setAddingForDay(null);
            }}
          >
            <input
              type="time"
              className="paper-input time-input"
              value={quickTime}
              onChange={(e) => setQuickTime(e.target.value)}
            />
            <input
              type="text"
              className="paper-input flex-1"
              placeholder="Hızlı program..."
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
            />
            <button type="submit" className="mini-pill primary">
              Ekle
            </button>
          </form>
        )}

        <div className="printed-day-items">
          {deadlines.map((d) => (
            <div key={d.id} className="week-line is-deadline">
              <span className="mono-stat">[{d.kind}]</span>
              <span>{d.title}</span>
            </div>
          ))}
          {blocks.map((b) => (
            <div key={b.id} className={`week-line ${b.completed ? 'is-done' : ''}`}>
              <span className="mono-stat">{b.time}</span>
              <span>{b.title}</span>
            </div>
          ))}
          {blocks.length === 0 && deadlines.length === 0 && (
            <button type="button" className="week-empty-link" onClick={() => onOpenDay(day.iso)}>
              Günlük sayfayı aç →
            </button>
          )}
        </div>
      </div>
    );
  };

  if (side === 'left') {
    return (
      <div className="page-inner">
        <header className="page-header">
          <div className="running-meta">
            <span>HAFTALIK AJANDA · {weekNum}. HAFTA</span>
            <span className="mono-stat">
              {weekDays[0].iso.slice(5)} – {weekDays[6].iso.slice(5)}
            </span>
          </div>
          <div className="date-row">
            <h2 className="serif-title">
              {weekDays[0].dayLong} – {weekDays[3].dayLong}
            </h2>
            <div className="date-nav-pills">
              <button type="button" className="icon-btn" title="Önceki Hafta" onClick={() => onShiftWeek(-1)}>
                <ChevronLeft size={14} />
              </button>
              <button type="button" className="icon-btn" title="Sonraki Hafta" onClick={() => onShiftWeek(1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </header>

        <div className="page-scroll">
          <div className="printed-week-stack">{weekDays.slice(0, 4).map(renderDayCard)}</div>
        </div>
      </div>
    );
  }

  // RIGHT PAGE: Fri-Sun + Week Goals + Weekly Notes
  const goalsForWeek = state.weeklyGoals.filter((g) => g.weekKey === weekKey);
  const weekNote = state.kv[`week_note:${weekKey}`] ?? '';

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoal.trim()) return;
    onAddWeeklyGoal({
      id: `wg-${Date.now()}`,
      weekKey,
      text: newGoal.trim(),
      done: false,
    });
    setNewGoal('');
  };

  return (
    <div className="page-inner">
      <header className="page-header">
        <div className="running-meta">
          <span>HAFTALIK AJANDA · SON BÖLÜM</span>
          <span className="mono-stat">{weekNum}. Hafta</span>
        </div>
        <h2 className="serif-title">
          {weekDays[4].dayLong} – {weekDays[6].dayLong}
        </h2>
      </header>

      <div className="page-scroll">
        <div className="printed-week-stack">{weekDays.slice(4, 7).map(renderDayCard)}</div>

        <div className="section-bar mt-sm">
          <span className="section-heading">
            <Target size={12} /> HAFTANIN HEDEFLERİ
          </span>
        </div>

        <div className="weekly-goals">
          {goalsForWeek.map((g) => (
            <div key={g.id} className={`goal-row ${g.done ? 'is-done' : ''}`}>
              <button
                type="button"
                className={`check-square ${g.done ? 'checked' : ''}`}
                onClick={() => {
                  playCheckSound(state.settings.soundEnabled);
                  onToggleWeeklyGoal(g.id, !g.done);
                }}
              >
                {g.done && <Check size={11} />}
              </button>
              <span className="goal-text">{g.text}</span>
              <button type="button" className="row-delete" onClick={() => onDeleteWeeklyGoal(g.id)}>
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>

        <form className="form-row" onSubmit={handleAddGoal}>
          <input
            type="text"
            className="paper-input flex-1"
            placeholder="Bu hafta için hedef ekle..."
            value={newGoal}
            onChange={(e) => setNewGoal(e.target.value)}
          />
          <button type="submit" className="mini-pill primary">
            <Plus size={12} />
          </button>
        </form>

        <div className="section-bar mt-xs">
          <span className="section-heading">HAFTALIK NOTLAR</span>
        </div>
        <textarea
          className="reflection-box"
          rows={3}
          placeholder="Bu haftaya dair genel notlar ve değerlendirmeler..."
          value={weekNote}
          onChange={(e) => onSaveKv(`week_note:${weekKey}`, e.target.value)}
        />
      </div>
    </div>
  );
};
