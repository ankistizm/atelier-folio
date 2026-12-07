import React, { useState } from 'react';
import { BookMarked, Code, Eye, FileEdit, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { NoteCategory, NoteItem, PlannerState, ReadingItem } from '../../types/planner';
import { MarkdownView } from '../MarkdownView';

interface NotesSpreadProps {
  side: 'left' | 'right';
  state: PlannerState;
  onSelectNote: (id: string) => void;
  onAddNote: (note: NoteItem) => void;
  onUpdateNote: (id: string, patch: Partial<NoteItem>) => void;
  onDeleteNote: (id: string) => void;
  onAddReading: (r: ReadingItem) => void;
  onCycleReading: (id: string, nextStatus: ReadingItem['status']) => void;
  onDeleteReading: (id: string) => void;
}

const CATEGORIES: NoteCategory[] = ['Mimari', 'Literatür', 'Algoritma', 'Ders', 'Fikir'];

function nowStamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const NotesSpread: React.FC<NotesSpreadProps> = ({
  side,
  state,
  onSelectNote,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddReading,
  onCycleReading,
  onDeleteReading,
}) => {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'Tümü' | NoteCategory>('Tümü');
  const [previewMode, setPreviewMode] = useState(false);

  const [newReadTitle, setNewReadTitle] = useState('');
  const [newReadAuthor, setNewReadAuthor] = useState('');

  if (side === 'left') {
    const q = query.trim().toLowerCase();
    const filtered = state.notes
      .filter((n) => catFilter === 'Tümü' || n.category === catFilter)
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

    const createNote = () => {
      const fresh: NoteItem = {
        id: `n-${Date.now()}`,
        title: 'Yeni Not',
        category: 'Fikir',
        tags: [],
        updatedAt: nowStamp(),
        pinned: false,
        content: '# Başlık\n\n',
      };
      onAddNote(fresh);
      setPreviewMode(false);
    };

    const nextStatus: Record<ReadingItem['status'], ReadingItem['status']> = {
      Sırada: 'Okunuyor',
      Okunuyor: 'Özetlendi',
      Özetlendi: 'Sırada',
    };

    return (
      <div className="page-inner">
        <header className="page-header">
          <div className="running-meta">
            <span>BİLGİ KARTLARI & OKUMA LİSTESİ</span>
            <button type="button" className="text-btn" onClick={createNote}>
              <Plus size={13} /> Yeni Not
            </button>
          </div>
          <h2 className="serif-title">Not Defteri Arşivi</h2>

          <div className="search-box">
            <Search size={13} className="search-icon" />
            <input
              type="text"
              placeholder="Başlık, içerik veya #etiket ara..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="paper-input search-input"
            />
          </div>

          <div className="filter-row">
            {(['Tümü', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`mood-pill ${catFilter === cat ? 'is-active' : ''}`}
                onClick={() => setCatFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </header>

        <div className="page-scroll">
          {filtered.length === 0 ? (
            <div className="empty-paper-note">
              Henüz kayıtlı not yok. Sağ üstteki “+ Yeni Not” ile teknik veya akademik not oluşturun.
            </div>
          ) : (
            <div className="note-index-list">
              {filtered.map((n) => {
                const active = n.id === state.activeNoteId;
                return (
                  <div
                    key={n.id}
                    role="button"
                    tabIndex={0}
                    className={`note-index-card ${active ? 'is-selected' : ''}`}
                    onClick={() => onSelectNote(n.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSelectNote(n.id);
                    }}
                  >
                    <div className="note-card-top">
                      <span className="domain-chip">{n.category}</span>
                      <div className="note-card-actions">
                        <span className="mono-stat">{n.updatedAt}</span>
                        <button
                          type="button"
                          className={`icon-btn ${n.pinned ? 'is-pinned' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateNote(n.id, { pinned: !n.pinned });
                          }}
                        >
                          <Pin size={11} />
                        </button>
                      </div>
                    </div>
                    <div className="note-card-title">{n.title}</div>
                    {n.tags.length > 0 && (
                      <div className="note-card-tags">
                        {n.tags.map((tg) => (
                          <span key={tg} className="hash-chip">
                            #{tg}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="section-bar mt-md">
            <span className="section-heading">
              <BookMarked size={12} /> OKUMA KUYRUĞU
            </span>
          </div>

          <form
            className="form-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newReadTitle.trim()) return;
              onAddReading({
                id: `r-${Date.now()}`,
                title: newReadTitle.trim(),
                authorOrVenue: newReadAuthor.trim() || 'Makale / Kitap',
                status: 'Sırada',
              });
              setNewReadTitle('');
              setNewReadAuthor('');
            }}
          >
            <input
              type="text"
              placeholder="Okunacak makale / kitap..."
              value={newReadTitle}
              onChange={(e) => setNewReadTitle(e.target.value)}
              className="paper-input flex-1"
            />
            <input
              type="text"
              placeholder="Yazar"
              value={newReadAuthor}
              onChange={(e) => setNewReadAuthor(e.target.value)}
              className="paper-input"
              style={{ width: '92px' }}
            />
            <button type="submit" className="mini-pill primary">
              <Plus size={12} />
            </button>
          </form>

          <div className="reading-list">
            {state.readingQueue.map((r) => (
              <div key={r.id} className="reading-row">
                <button
                  type="button"
                  className={`status-pill status-${r.status.toLowerCase()}`}
                  onClick={() => onCycleReading(r.id, nextStatus[r.status])}
                >
                  {r.status}
                </button>
                <div className="reading-body">
                  <div className="reading-title">{r.title}</div>
                  <div className="reading-author">{r.authorOrVenue}</div>
                </div>
                <button type="button" className="row-delete" onClick={() => onDeleteReading(r.id)}>
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // RIGHT PAGE: Markdown & Code Editor
  const activeNote = state.notes.find((n) => n.id === state.activeNoteId) ?? state.notes[0];

  if (!activeNote) {
    return (
      <div className="page-inner">
        <header className="page-header">
          <div className="running-meta">
            <span>MARKDOWN & KOD EDİTÖRÜ</span>
          </div>
          <h2 className="serif-title">Çalışma Sayfası</h2>
        </header>
        <div className="empty-paper-note">
          Düzenlemeye başlamak için sol sayfadan “+ Yeni Not” düğmesine basın.
        </div>
      </div>
    );
  }

  const wordCount = activeNote.content.trim() ? activeNote.content.trim().split(/\s+/).length : 0;

  return (
    <div className="page-inner">
      <header className="page-header">
        <div className="running-meta">
          <span>MARKDOWN & KOD EDİTÖRÜ</span>
          <div className="editor-toolbar">
            <button
              type="button"
              className={`mini-pill ${!previewMode ? 'is-active' : ''}`}
              onClick={() => setPreviewMode(false)}
            >
              <FileEdit size={11} /> Düzenle
            </button>
            <button
              type="button"
              className={`mini-pill ${previewMode ? 'is-active' : ''}`}
              onClick={() => setPreviewMode(true)}
            >
              <Eye size={11} /> Önizle
            </button>
            <button type="button" className="icon-btn" title="Notu Sil" onClick={() => onDeleteNote(activeNote.id)}>
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        <input
          type="text"
          value={activeNote.title}
          onChange={(e) => onUpdateNote(activeNote.id, { title: e.target.value, updatedAt: nowStamp() })}
          className="note-title-input"
          placeholder="Not başlığı..."
        />

        <div className="note-meta-bar">
          <select
            value={activeNote.category}
            onChange={(e) =>
              onUpdateNote(activeNote.id, { category: e.target.value as NoteCategory, updatedAt: nowStamp() })
            }
            className="paper-select"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={activeNote.tags.join(', ')}
            onChange={(e) =>
              onUpdateNote(activeNote.id, {
                tags: e.target.value
                  .split(',')
                  .map((s) => s.trim().replace(/^#/, ''))
                  .filter(Boolean),
                updatedAt: nowStamp(),
              })
            }
            placeholder="etiket1, etiket2"
            className="paper-input flex-1"
          />
          <span className="mono-stat">{wordCount} kelime</span>
        </div>
      </header>

      <div className="page-scroll">
        {previewMode ? (
          <div className="preview-surface" onDoubleClick={() => setPreviewMode(false)}>
            <MarkdownView content={activeNote.content} />
          </div>
        ) : (
          <div className="editor-wrap">
            <div className="snippet-bar">
              <button
                type="button"
                className="mini-pill"
                onClick={() =>
                  onUpdateNote(activeNote.id, {
                    content: activeNote.content + '\n\n```rust\n// kod bloğu\n```\n',
                    updatedAt: nowStamp(),
                  })
                }
              >
                <Code size={11} /> + Kod
              </button>
              <button
                type="button"
                className="mini-pill"
                onClick={() =>
                  onUpdateNote(activeNote.id, {
                    content: activeNote.content + '\n- [ ] Yeni madde',
                    updatedAt: nowStamp(),
                  })
                }
              >
                + Checklist
              </button>
              <button
                type="button"
                className="mini-pill"
                onClick={() =>
                  onUpdateNote(activeNote.id, {
                    content: activeNote.content + '\n> Önemli literatür notu',
                    updatedAt: nowStamp(),
                  })
                }
              >
                + Alıntı
              </button>
            </div>
            <textarea
              className="markdown-textarea"
              value={activeNote.content}
              onChange={(e) => onUpdateNote(activeNote.id, { content: e.target.value, updatedAt: nowStamp() })}
              placeholder="Markdown, kod parçacıkları, ders notları..."
            />
          </div>
        )}
      </div>
    </div>
  );
};
