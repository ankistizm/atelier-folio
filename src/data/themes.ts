import { SpreadMeta, ThemeId } from '../types/planner';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDarkPaper: boolean;
  sceneBg: string;
  deskColor: string;
  deskAccent: string;
  coverColor: string;
  coverTrim: string;
  spineColor: string;
  ribbonColor: string;
  paperColor: string;
  paperEdgeColor: string;
  paperLineColor: string;
  paperMarginColor: string;
  lampColor: string;
  lampIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  penBodyColor: string;
  cupColor: string;
  uiPaperBg: string;
  uiPaperSubtle: string;
  uiInkPrimary: string;
  uiInkSecondary: string;
  uiInkMuted: string;
  uiBorder: string;
  uiAccent: string;
  uiAccentSoft: string;
  uiSecondaryAccent: string;
  uiCodeBg: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  espresso: {
    id: 'espresso',
    name: 'Atölye Akşamı',
    subtitle: 'Ceviz masa, konyak deri & fildişi kağıt',
    isDarkPaper: false,
    sceneBg: '#15110e',
    deskColor: '#241a14',
    deskAccent: '#36261d',
    coverColor: '#3d2218',
    coverTrim: '#b8894f',
    spineColor: '#2d1810',
    ribbonColor: '#8f2d2d',
    paperColor: '#f7f2e8',
    paperEdgeColor: '#e4dac8',
    paperLineColor: '#e3d9c6',
    paperMarginColor: '#d9a49c',
    lampColor: '#ffcf96',
    lampIntensity: 2.3,
    ambientColor: '#d9c5b2',
    ambientIntensity: 0.95,
    penBodyColor: '#1f242c',
    cupColor: '#e7dfd3',
    uiPaperBg: '#f7f2e8',
    uiPaperSubtle: '#efe8da',
    uiInkPrimary: '#241c17',
    uiInkSecondary: '#54463b',
    uiInkMuted: '#8a7a6c',
    uiBorder: '#dfd4c1',
    uiAccent: '#9e3f2e',
    uiAccentSoft: 'rgba(158, 63, 46, 0.11)',
    uiSecondaryAccent: '#2e5d4b',
    uiCodeBg: '#ece4d5',
  },
  linen: {
    id: 'linen',
    name: 'Sabah Stüdyosu',
    subtitle: 'Açık meşe, adaçayı keten cilt & arşiv kağıdı',
    isDarkPaper: false,
    sceneBg: '#dad5cc',
    deskColor: '#cfc7ba',
    deskAccent: '#bdb3a4',
    coverColor: '#3d5148',
    coverTrim: '#c4a66a',
    spineColor: '#2e3f38',
    ribbonColor: '#b56345',
    paperColor: '#fcfaf5',
    paperEdgeColor: '#e9e4d8',
    paperLineColor: '#e5e0d5',
    paperMarginColor: '#b9cad6',
    lampColor: '#fff6e8',
    lampIntensity: 1.75,
    ambientColor: '#ffffff',
    ambientIntensity: 1.25,
    penBodyColor: '#2b3a4a',
    cupColor: '#f4f0e8',
    uiPaperBg: '#fcfaf5',
    uiPaperSubtle: '#f3efe6',
    uiInkPrimary: '#1c2329',
    uiInkSecondary: '#475461',
    uiInkMuted: '#7f8c96',
    uiBorder: '#e2dcd0',
    uiAccent: '#2b4c7e',
    uiAccentSoft: 'rgba(43, 76, 126, 0.10)',
    uiSecondaryAccent: '#3d6b58',
    uiCodeBg: '#eef0f3',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Gece Kodu',
    subtitle: 'Obsidyen masa, gece mürekkebi & nane vurgular',
    isDarkPaper: true,
    sceneBg: '#090b10',
    deskColor: '#10141d',
    deskAccent: '#1a2030',
    coverColor: '#1b202e',
    coverTrim: '#7892b5',
    spineColor: '#121622',
    ribbonColor: '#48b89f',
    paperColor: '#161a24',
    paperEdgeColor: '#232938',
    paperLineColor: '#232a3b',
    paperMarginColor: '#394661',
    lampColor: '#c9d9ff',
    lampIntensity: 2.1,
    ambientColor: '#9fb4e0',
    ambientIntensity: 0.9,
    penBodyColor: '#9da9bd',
    cupColor: '#252b3b',
    uiPaperBg: '#161a24',
    uiPaperSubtle: '#1d2230',
    uiInkPrimary: '#e8edf7',
    uiInkSecondary: '#a9b5cc',
    uiInkMuted: '#6f7c96',
    uiBorder: '#283044',
    uiAccent: '#52cfa9',
    uiAccentSoft: 'rgba(82, 207, 169, 0.13)',
    uiSecondaryAccent: '#8ea8ff',
    uiCodeBg: '#0f131c',
  },
};

export const SPREADS: SpreadMeta[] = [
  {
    id: 'monthly',
    index: 0,
    label: 'Aylık Takvim',
    shortLabel: 'AYLIK',
    leftTitle: 'Ayın Özeti & Önemli Tarihler',
    rightTitle: 'Aylık Takvim Izgarası',
    tabColor: '#8d6738',
  },
  {
    id: 'weekly',
    index: 1,
    label: 'Haftalık Ajanda',
    shortLabel: 'HAFTALIK',
    leftTitle: 'Pazartesi – Perşembe',
    rightTitle: 'Cuma – Pazar & Hedefler',
    tabColor: '#5b4b7a',
  },
  {
    id: 'daily',
    index: 2,
    label: 'Günlük Sayfa',
    shortLabel: 'GÜNLÜK',
    leftTitle: 'Saatlik Çizelge & Odak',
    rightTitle: 'Görevler, Ritüel & Günlük Not',
    tabColor: '#9e3f2e',
  },
  {
    id: 'academic',
    index: 3,
    label: 'Akademik & CFP',
    shortLabel: 'AKADEMİK',
    leftTitle: 'Yayın & Araştırma Hattı',
    rightTitle: 'CFP, Hibe & Lab Notları',
    tabColor: '#2e5d4b',
  },
  {
    id: 'notes',
    index: 4,
    label: 'Not Defteri',
    shortLabel: 'NOTLAR',
    leftTitle: 'Dizin & Okuma Kuyruğu',
    rightTitle: 'Markdown & Kod Editörü',
    tabColor: '#365880',
  },
  {
    id: 'settings',
    index: 5,
    label: 'Ayarlar & DB',
    shortLabel: 'AYARLAR',
    leftTitle: 'Ajanda Tercihleri',
    rightTitle: 'SQLite Veritabanı & Profil',
    tabColor: '#5c5550',
  },
];
