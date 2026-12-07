import React, { useState } from 'react';
import { BookOpen, CalendarClock, Copy, Plus, Sparkles, Trash2 } from 'lucide-react';
import { DeadlineItem, LabNote, PaperItem, PaperStage, PlannerState } from '../../types/planner';
import { getTodayIso } from '../../utils/dates';

interface AcademicSpreadProps {
  side: 'left' | 'right';
  state: PlannerState;
  onAddPaper: (p: PaperItem) => void;
  onUpdatePaper: (id: string, patch: Partial<PaperItem>) => void;
  onDeletePaper: (id: string) => void;
  onAddDeadline: (d: DeadlineItem) => void;
  onDeleteDeadline: (id: string) => void;
  onAddLabNote: (l: LabNote) => void;
  onDeleteLabNote: (id: string) => void;
  onOpenDate: (iso: string) => void;
}

const STAGES: PaperStage[] = ['Taslak', 'Deney / Kod', 'Hakemde', 'Revizyon', 'Kabul'];

function daysUntil(targetIso: string): { label: string; urgent: boolean } {
  const todayIso = getTodayIso();
  const [ty, tm, td] = targetIso.split('-').map(Number);
  const [cy, cm, cd] = todayIso.split('-').map(Number);
  const diff = Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(cy, cm - 1, cd)) / 86400000);
  if (diff < 0) return { label: `${Math.abs(diff)}g geçti`, urgent: false };
  if (diff === 0) return { label: 'Bugün!', urgent: true };
  return { label: `${diff} gün`, urgent: diff <= 14 };
}

export const AcademicSpread: React.FC<AcademicSpreadProps> = ({
  side,
  state,
  onAddPaper,
  onUpdatePaper,
  onDeletePaper,
  onAddDeadline,
  onDeleteDeadline,
  onAddLabNote,
  onDeleteLabNote,
  onOpenDate,
}) => {
  const [stageFilter, setStageFilter] = useState<'Tümü' | PaperStage>('Tümü');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showAddPaper, setShowAddPaper] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pVenue, setPVenue] = useState('');
  const [pAuthors, setPAuthors] = useState('');
  const [pStage, setPStage] = useState<PaperStage>('Taslak');

  const [showAddDeadline, setShowAddDeadline] = useState(false);
  const [dTitle, setDTitle] = useState('');
  const [dDate, setDDate] = useState(state.selectedDate);
  const [dKind, setDKind] = useState<DeadlineItem['kind']>('CFP');

  const [showAddLab, setShowAddLab] = useState(false);
  const [lTopic, setLTopic] = useState('');
  const [lSummary, setLSummary] = useState('');
  const [lAction, setLAction] = useState('');

  if (side === 'left') {
    const papers = state.papers.filter((p) => stageFilter === 'Tümü' || p.stage === stageFilter);

    const handleAddPaper = (e: React.FormEvent) => {
      e.preventDefault();
      if (!pTitle.trim()) return;
      const slug = pTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')
        .slice(0, 10);
      onAddPaper({
        id: `p-${Date.now()}`,
        title: pTitle.trim(),
        venue: pVenue.trim() || 'Hedef Dergi / Konferans',
        stage: pStage,
        progress: pStage === 'Kabul' ? 100 : 15,
        coAuthors: pAuthors.trim() || state.settings.name || 'Yazar',
        citationKey: `ref${new Date().getFullYear()}${slug || 'paper'}`,
        notes: '',
      });
      setPTitle('');
      setPVenue('');
      setPAuthors('');
      setShowAddPaper(false);
    };

    return (
      <div className="page-inner">
        <header className="page-header">
          <div className="running-meta">
            <span>AKADEMİK YAYIN HATTI</span>
            <button type="button" className="text-btn" onClick={() => setShowAddPaper((v) => !v)}>
              <Plus size={13} /> Yeni Makale
            </button>
          </div>
          <h2 className="serif-title">Araştırma & Makale Pipeline</h2>
          <div className="filter-row">
            {(['Tümü', ...STAGES] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`mood-pill ${stageFilter === st ? 'is-active' : ''}`}
                onClick={() => setStageFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </header>

        {showAddPaper && (
          <form className="inline-card-form" onSubmit={handleAddPaper}>
            <input
              type="text"
              placeholder="Makale başlığı..."
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              className="paper-input"
            />
            <div className="form-row">
              <input
                type="text"
                placeholder="Dergi / Konferans"
                value={pVenue}
                onChange={(e) => setPVenue(e.target.value)}
                className="paper-input flex-1"
              />
              <input
                type="text"
                placeholder="Yazarlar"
                value={pAuthors}
                onChange={(e) => setPAuthors(e.target.value)}
                className="paper-input flex-1"
              />
              <select
                value={pStage}
                onChange={(e) => setPStage(e.target.value as PaperStage)}
                className="paper-select"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button type="submit" className="mini-pill primary">
                Ekle
              </button>
            </div>
          </form>
        )}

        <div className="page-scroll">
          {papers.length === 0 ? (
            <div className="empty-paper-note">
              Henüz eklenmiş bir makale veya araştırma çalışması yok. Yukarıdan ilk çalışmanızı ekleyebilirsiniz.
            </div>
          ) : (
            <div className="paper-cards">
              {papers.map((paper) => (
                <article key={paper.id} className="academic-card">
                  <div className="card-top-row">
                    <span className="venue-label">
                      <BookOpen size={12} /> {paper.venue}
                    </span>
                    <div className="card-controls">
                      <select
                        value={paper.stage}
                        onChange={(e) => {
                          const stage = e.target.value as PaperStage;
                          onUpdatePaper(paper.id, {
                            stage,
                            progress: stage === 'Kabul' ? 100 : paper.progress,
                          });
                        }}
                        className="stage-select"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      {paper.citationKey && (
                        <button
                          type="button"
                          className="mini-pill"
                          title="LaTeX atıf anahtarını kopyala"
                          onClick={() => {
                            navigator.clipboard?.writeText(`\\cite{${paper.citationKey}}`).catch(() => {});
                            setCopiedId(paper.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                        >
                          <Copy size={11} />
                          {copiedId === paper.id ? 'Kopyalandı' : paper.citationKey}
                        </button>
                      )}
                      <button type="button" className="row-delete" onClick={() => onDeletePaper(paper.id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <h3 className="paper-card-title">{paper.title}</h3>
                  <div className="paper-authors">{paper.coAuthors}</div>

                  <div className="slider-row">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={paper.progress}
                      onChange={(e) => onUpdatePaper(paper.id, { progress: Number(e.target.value) })}
                      className="paper-range"
                    />
                    <span className="mono-stat">%{paper.progress}</span>
                  </div>

                  <input
                    type="text"
                    className="paper-note-inline"
                    placeholder="Durum / hakem notu ekle..."
                    value={paper.notes}
                    onChange={(e) => onUpdatePaper(paper.id, { notes: e.target.value })}
                  />
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // RIGHT PAGE: CFP Deadlines & Lab Notes
  const sortedDeadlines = [...state.deadlines].sort((a, b) => a.date.localeCompare(b.date));

  const handleAddDeadline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dTitle.trim()) return;
    onAddDeadline({
      id: `d-${Date.now()}`,
      title: dTitle.trim(),
      kind: dKind,
      date: dDate,
    });
    setDTitle('');
    setShowAddDeadline(false);
  };

  const handleAddLab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lTopic.trim()) return;
    onAddLabNote({
      id: `ln-${Date.now()}`,
      topic: lTopic.trim(),
      date: getTodayIso(),
      summary: lSummary.trim(),
      actionItem: lAction.trim(),
    });
    setLTopic('');
    setLSummary('');
    setLAction('');
    setShowAddLab(false);
  };

  return (
    <div className="page-inner">
      <header className="page-header">
        <div className="running-meta">
          <span>CFP, HİBE & LAB TAKİBİ</span>
          <button type="button" className="text-btn" onClick={() => setShowAddDeadline((v) => !v)}>
            <Plus size={13} /> Tarih Ekle
          </button>
        </div>
        <h2 className="serif-title">Kritik Teslimler & Seminer</h2>
      </header>

      {showAddDeadline && (
        <form className="inline-card-form" onSubmit={handleAddDeadline}>
          <input
            type="text"
            placeholder="Konferans / Proje / Ders teslimi..."
            value={dTitle}
            onChange={(e) => setDTitle(e.target.value)}
            className="paper-input"
          />
          <div className="form-row">
            <input type="date" value={dDate} onChange={(e) => setDDate(e.target.value)} className="paper-input" />
            <select
              value={dKind}
              onChange={(e) => setDKind(e.target.value as DeadlineItem['kind'])}
              className="paper-select"
            >
              <option value="CFP">CFP</option>
              <option value="Hibe / Proje">Hibe / Proje</option>
              <option value="Ders / Seminer">Ders / Seminer</option>
              <option value="Jüri">Jüri</option>
              <option value="Özel">Özel</option>
            </select>
            <button type="submit" className="mini-pill primary">
              Kaydet
            </button>
          </div>
        </form>
      )}

      <div className="page-scroll">
        {sortedDeadlines.length === 0 ? (
          <div className="empty-paper-note">Henüz eklenmiş konferans CFP veya teslim tarihi yok.</div>
        ) : (
          <div className="deadline-list">
            {sortedDeadlines.map((d) => {
              const countdown = daysUntil(d.date);
              return (
                <div key={d.id} className="deadline-row">
                  <button
                    type="button"
                    className={`countdown-badge ${countdown.urgent ? 'is-urgent' : ''}`}
                    title="Takvimde bu güne git"
                    onClick={() => onOpenDate(d.date)}
                  >
                    <CalendarClock size={12} />
                    <span>{countdown.label}</span>
                  </button>
                  <div className="deadline-body">
                    <div className="deadline-top">
                      <span className="deadline-title">{d.title}</span>
                      <span className="domain-chip">{d.kind}</span>
                    </div>
                    <div className="deadline-meta">
                      <span>{d.date}</span>
                      {d.location && <span>· {d.location}</span>}
                    </div>
                  </div>
                  <button type="button" className="row-delete" onClick={() => onDeleteDeadline(d.id)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="section-bar mt-md">
          <span className="section-heading">LAB & DANIŞMANLIK NOTLARI</span>
          <button type="button" className="text-btn" onClick={() => setShowAddLab((v) => !v)}>
            <Plus size={13} /> Toplantı Ekle
          </button>
        </div>

        {showAddLab && (
          <form className="inline-card-form" onSubmit={handleAddLab}>
            <input
              type="text"
              placeholder="Konu / Öğrenci adı..."
              value={lTopic}
              onChange={(e) => setLTopic(e.target.value)}
              className="paper-input"
            />
            <input
              type="text"
              placeholder="Özet bulgu..."
              value={lSummary}
              onChange={(e) => setLSummary(e.target.value)}
              className="paper-input"
            />
            <div className="form-row">
              <input
                type="text"
                placeholder="Sonraki aksiyon..."
                value={lAction}
                onChange={(e) => setLAction(e.target.value)}
                className="paper-input flex-1"
              />
              <button type="submit" className="mini-pill primary">
                Ekle
              </button>
            </div>
          </form>
        )}

        {state.labNotes.length === 0 ? (
          <div className="empty-paper-note">Henüz lab veya tez toplantı notu bulunmuyor.</div>
        ) : (
          <div className="lab-list">
            {state.labNotes.map((ln) => (
              <div key={ln.id} className="lab-card">
                <div className="lab-top">
                  <strong>{ln.topic}</strong>
                  <div className="form-row">
                    <span className="mono-stat">{ln.date}</span>
                    <button type="button" className="row-delete" onClick={() => onDeleteLabNote(ln.id)}>
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
                {ln.summary && <p className="lab-summary">{ln.summary}</p>}
                {ln.actionItem && (
                  <div className="lab-action">
                    <Sparkles size={11} /> <span>{ln.actionItem}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
