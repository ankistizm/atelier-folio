import React, { useState } from 'react';
import { Check, Database, Plus, Sparkles, Trash2 } from 'lucide-react';
import { THEMES } from '../../data/themes';
import { PlannerSettings, ThemeId } from '../../types/planner';

interface SetupSpreadProps {
  side: 'left' | 'right';
  draft: PlannerSettings & { initialHabits: string[] };
  onChangeDraft: (updater: (prev: PlannerSettings & { initialHabits: string[] }) => PlannerSettings & { initialHabits: string[] }) => void;
  onCompleteSetup: () => void;
  saving: boolean;
}

export const SetupSpread: React.FC<SetupSpreadProps> = ({
  side,
  draft,
  onChangeDraft,
  onCompleteSetup,
  saving,
}) => {
  const [habitInput, setHabitInput] = useState('');

  if (side === 'left') {
    return (
      <div className="page-inner">
        <header className="page-header">
          <div className="running-meta">
            <span>İLK KURULUM · KİŞİSEL KİMLİK</span>
            <span className="city-chip">
              <Database size={11} /> SQLite Yerel Veritabanı
            </span>
          </div>
          <h2 className="serif-title">Atelier Folio’ya Hoş Geldiniz</h2>
        </header>

        <div className="page-scroll">
          <p className="setup-intro">
            Bu basılı dijital ajanda tamamen temiz bir <strong>SQLite</strong> veritabanı ile başlar.
            Örnek veya test verisi içermez; yalnızca kendi takviminiz, akademik işleriniz ve notlarınız yer alır.
          </p>

          <div className="setup-fields">
            <label className="field-group">
              <span className="field-label">Adınız & Unvanınız</span>
              <input
                type="text"
                className="paper-input"
                placeholder="Örn: Dr. Selin Demir"
                value={draft.name}
                onChange={(e) => onChangeDraft((p) => ({ ...p, name: e.target.value }))}
              />
            </label>

            <label className="field-group">
              <span className="field-label">Akademik / Yazılım Alanınız</span>
              <input
                type="text"
                className="paper-input"
                placeholder="Örn: Dağıtık Sistemler · Yazılım Mühendisliği"
                value={draft.title}
                onChange={(e) => onChangeDraft((p) => ({ ...p, title: e.target.value }))}
              />
            </label>

            <label className="field-group">
              <span className="field-label">Şehir / Çalışma Ortamınız</span>
              <input
                type="text"
                className="paper-input"
                placeholder="Örn: İstanbul"
                value={draft.city}
                onChange={(e) => onChangeDraft((p) => ({ ...p, city: e.target.value }))}
              />
            </label>

            <label className="field-group">
              <span className="field-label">Kapak İçi Not / Motto (İsteğe bağlı)</span>
              <input
                type="text"
                className="paper-input"
                placeholder="Örn: Sade kod, derin araştırma ve düzenli bir takvim."
                value={draft.quote}
                onChange={(e) => onChangeDraft((p) => ({ ...p, quote: e.target.value }))}
              />
            </label>
          </div>

          <div className="section-bar mt-xs">
            <span className="section-heading">ATÖLYE ATMOSFERİ (CANLI ÖNİZLEME)</span>
          </div>
          <div className="theme-cards-grid">
            {(Object.keys(THEMES) as ThemeId[]).map((tid) => {
              const t = THEMES[tid];
              const active = draft.theme === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  className={`setup-theme-card ${active ? 'is-active' : ''}`}
                  onClick={() => onChangeDraft((p) => ({ ...p, theme: tid }))}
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
        </div>
      </div>
    );
  }

  // RIGHT PAGE: Calendar & Planner Configuration
  const addHabit = () => {
    const val = habitInput.trim();
    if (!val) return;
    onChangeDraft((p) => ({ ...p, initialHabits: [...p.initialHabits, val] }));
    setHabitInput('');
  };

  return (
    <div className="page-inner">
      <header className="page-header">
        <div className="running-meta">
          <span>İLK KURULUM · TAKVİM & AJANDA DÜZENİ</span>
          <Sparkles size={12} className="accent-icon" />
        </div>
        <h2 className="serif-title">Basılı Ajanda Ayarları</h2>
      </header>

      <div className="page-scroll">
        <div className="setup-fields">
          <div className="form-row">
            <label className="field-group flex-1">
              <span className="field-label">Gün Başlangıç Saati</span>
              <select
                className="paper-select"
                value={draft.workStartHour}
                onChange={(e) => onChangeDraft((p) => ({ ...p, workStartHour: Number(e.target.value) }))}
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
                value={draft.workEndHour}
                onChange={(e) => onChangeDraft((p) => ({ ...p, workEndHour: Number(e.target.value) }))}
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
              <span className="field-label">Derin Çalışma Sayacı</span>
              <select
                className="paper-select"
                value={draft.focusMinutes}
                onChange={(e) => onChangeDraft((p) => ({ ...p, focusMinutes: Number(e.target.value) }))}
              >
                <option value={25}>25 dk (Pomodoro)</option>
                <option value={50}>50 dk (Akademik Blok)</option>
                <option value={90}>90 dk (Derin Kodlama)</option>
              </select>
            </label>

            <label className="field-group flex-1">
              <span className="field-label">Hafta Başlangıcı</span>
              <select
                className="paper-select"
                value={draft.weekStartsMonday ? 'mon' : 'sun'}
                onChange={(e) =>
                  onChangeDraft((p) => ({ ...p, weekStartsMonday: e.target.value === 'mon' }))
                }
              >
                <option value="mon">Pazartesi</option>
                <option value="sun">Pazar</option>
              </select>
            </label>
          </div>

          <div className="form-row">
            <label className="field-group flex-1">
              <span className="field-label">Açılış Sayfası</span>
              <select
                className="paper-select"
                value={draft.defaultSpread}
                onChange={(e) =>
                  onChangeDraft((p) => ({
                    ...p,
                    defaultSpread: e.target.value as PlannerSettings['defaultSpread'],
                  }))
                }
              >
                <option value="daily">Günlük Sayfa (Saatlik Akış)</option>
                <option value="monthly">Aylık Takvim Izgarası</option>
                <option value="weekly">Haftalık Çift Sayfa</option>
              </select>
            </label>

            <label className="field-group flex-1">
              <span className="field-label">Sayfa Çevirme Sesi</span>
              <select
                className="paper-select"
                value={draft.soundEnabled ? 'on' : 'off'}
                onChange={(e) =>
                  onChangeDraft((p) => ({ ...p, soundEnabled: e.target.value === 'on' }))
                }
              >
                <option value="on">Açık (Kâğıt Dokusu)</option>
                <option value="off">Sessiz</option>
              </select>
            </label>
          </div>
        </div>

        <div className="section-bar mt-sm">
          <span className="section-heading">GÜNLÜK RİTÜELLER (İSTEĞE BAĞLI)</span>
        </div>
        <div className="form-row">
          <input
            type="text"
            className="paper-input flex-1"
            placeholder="Örn: Makale okuma, kodlama bloğu, yürüyüş..."
            value={habitInput}
            onChange={(e) => setHabitInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addHabit();
              }
            }}
          />
          <button type="button" className="mini-pill primary" onClick={addHabit}>
            <Plus size={12} /> Ekle
          </button>
        </div>

        {draft.initialHabits.length > 0 && (
          <div className="setup-habit-list">
            {draft.initialHabits.map((h, idx) => (
              <div key={`${h}-${idx}`} className="setup-habit-pill">
                <span>{h}</span>
                <button
                  type="button"
                  className="row-delete"
                  onClick={() =>
                    onChangeDraft((p) => ({
                      ...p,
                      initialHabits: p.initialHabits.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="setup-cta-wrap">
          <button
            type="button"
            className="setup-start-btn"
            disabled={saving}
            onClick={onCompleteSetup}
          >
            <Check size={15} />
            <span>{saving ? 'SQLite Veritabanı Hazırlanıyor...' : 'Ajandayı Başlat ve SQLite’a Kaydet'}</span>
          </button>
          <span className="setup-subhint">
            Tüm ayarları daha sonra “Ayarlar & DB” sekmesinden değiştirebilirsiniz.
          </span>
        </div>
      </div>
    </div>
  );
};
