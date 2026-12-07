import React, { useState } from 'react';
import { Database, Download, RotateCcw } from 'lucide-react';
import { THEMES } from '../../data/themes';
import { PlannerSettings, PlannerState, ThemeId } from '../../types/planner';

interface SettingsSpreadProps {
  side: 'left' | 'right';
  state: PlannerState;
  onUpdateSettings: (patch: Partial<PlannerSettings>) => void;
  onSaveKv: (key: string, value: string) => void;
  onResetDatabase: () => void;
}

export const SettingsSpread: React.FC<SettingsSpreadProps> = ({
  side,
  state,
  onUpdateSettings,
  onSaveKv,
  onResetDatabase,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (side === 'left') {
    return (
      <div className="page-inner">
        <header className="page-header">
          <div className="running-meta">
            <span>AJANDA TERCİHLERİ & TAKVİM</span>
          </div>
          <h2 className="serif-title">Görünüm & Zaman Ayarları</h2>
        </header>

        <div className="page-scroll">
          <div className="setup-fields">
            <div className="form-row">
              <label className="field-group flex-1">
                <span className="field-label">Gün Başlangıç Saati</span>
                <select
                  className="paper-select"
                  value={state.settings.workStartHour}
                  onChange={(e) => onUpdateSettings({ workStartHour: Number(e.target.value) })}
                >
                  {[6, 7, 8, 9, 10].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-group flex-1">
                <span className="field-label">Gün Bitiş Saati</span>
                <select
                  className="paper-select"
                  value={state.settings.workEndHour}
                  onChange={(e) => onUpdateSettings({ workEndHour: Number(e.target.value) })}
                >
                  {[18, 19, 20, 21, 22, 23].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-row">
              <label className="field-group flex-1">
                <span className="field-label">Odak Sayacı</span>
                <select
                  className="paper-select"
                  value={state.settings.focusMinutes}
                  onChange={(e) => onUpdateSettings({ focusMinutes: Number(e.target.value) })}
                >
                  <option value={25}>25 dk</option>
                  <option value={50}>50 dk</option>
                  <option value={90}>90 dk</option>
                </select>
              </label>

              <label className="field-group flex-1">
                <span className="field-label">Hafta Başlangıcı</span>
                <select
                  className="paper-select"
                  value={state.settings.weekStartsMonday ? 'mon' : 'sun'}
                  onChange={(e) => onUpdateSettings({ weekStartsMonday: e.target.value === 'mon' })}
                >
                  <option value="mon">Pazartesi</option>
                  <option value="sun">Pazar</option>
                </select>
              </label>
            </div>
          </div>

          <div className="section-bar mt-sm">
            <span className="section-heading">ATMOSFER TEMASI</span>
          </div>
          <div className="theme-cards-grid">
            {(Object.keys(THEMES) as ThemeId[]).map((tid) => {
              const t = THEMES[tid];
              const active = state.settings.theme === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  className={`setup-theme-card ${active ? 'is-active' : ''}`}
                  onClick={() => onUpdateSettings({ theme: tid })}
                >
                  <div className="swatch-row">
                    <span className="swatch" style={{ background: t.coverColor }} />
                    <span className="swatch" style={{ background: t.uiPaperBg }} />
                    <span className="swatch" style={{ background: t.uiAccent }} />
                  </div>
                  <strong>{t.name}</strong>
                  <span>{t.subtitle}</span>
                </button>
              );
            })}
          </div>

          <div className="section-bar mt-sm">
            <span className="section-heading">HIZLI KARALAMA (SCRATCHPAD)</span>
          </div>
          <textarea
            className="reflection-box"
            rows={4}
            placeholder="Genel akıl notları, terminal komutları..."
            value={state.kv.scratchpad ?? ''}
            onChange={(e) => onSaveKv('scratchpad', e.target.value)}
          />
        </div>
      </div>
    );
  }

  // RIGHT PAGE: Profile & SQLite DB Management
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atelier-folio-yedek-${state.selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-inner">
      <header className="page-header">
        <div className="running-meta">
          <span>PROFİL & SQLITE VERİTABANI</span>
          <Database size={12} className="accent-icon" />
        </div>
        <h2 className="serif-title">Ajanda Sahibi & Yedekleme</h2>
      </header>

      <div className="page-scroll">
        <div className="setup-fields">
          <label className="field-group">
            <span className="field-label">Ad Soyad / Unvan</span>
            <input
              type="text"
              className="paper-input"
              value={state.settings.name}
              onChange={(e) => onUpdateSettings({ name: e.target.value })}
            />
          </label>
          <label className="field-group">
            <span className="field-label">Alan / Bölüm</span>
            <input
              type="text"
              className="paper-input"
              value={state.settings.title}
              onChange={(e) => onUpdateSettings({ title: e.target.value })}
            />
          </label>
          <label className="field-group">
            <span className="field-label">Şehir</span>
            <input
              type="text"
              className="paper-input"
              value={state.settings.city}
              onChange={(e) => onUpdateSettings({ city: e.target.value })}
            />
          </label>
          <label className="field-group">
            <span className="field-label">Motto / Kapak İçi Not</span>
            <input
              type="text"
              className="paper-input"
              value={state.settings.quote}
              onChange={(e) => onUpdateSettings({ quote: e.target.value })}
            />
          </label>
        </div>

        <div className="section-bar mt-md">
          <span className="section-heading">SQLITE VERİTABANI İŞLEMLERİ</span>
        </div>

        <div className="db-stats-card">
          <div className="db-stat-row">
            <span>Zaman Blokları</span>
            <strong>{Object.values(state.days).reduce((acc, d) => acc + d.schedule.length, 0)}</strong>
          </div>
          <div className="db-stat-row">
            <span>Görevler</span>
            <strong>{state.tasks.length}</strong>
          </div>
          <div className="db-stat-row">
            <span>Makale & CFP</span>
            <strong>{state.papers.length} / {state.deadlines.length}</strong>
          </div>
          <div className="db-stat-row">
            <span>Notlar</span>
            <strong>{state.notes.length}</strong>
          </div>
        </div>

        <div className="profile-actions">
          <a href="/api/export-db" className="mini-pill primary" style={{ textDecoration: 'none' }}>
            <Download size={12} /> SQLite (.db) İndir
          </a>
          <button type="button" className="mini-pill" onClick={handleExportJson}>
            <Download size={12} /> JSON Yedek
          </button>
        </div>

        <div className="reset-zone mt-md">
          {!confirmReset ? (
            <button type="button" className="mini-pill danger" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={12} /> Veritabanını Sıfırla (İlk Kuruluma Dön)
            </button>
          ) : (
            <div className="form-row">
              <span className="field-label">Tüm kayıtlar silinecek, emin misiniz?</span>
              <button
                type="button"
                className="mini-pill danger"
                onClick={() => {
                  setConfirmReset(false);
                  onResetDatabase();
                }}
              >
                Evet, Sıfırla
              </button>
              <button type="button" className="mini-pill" onClick={() => setConfirmReset(false)}>
                Vazgeç
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
