import type {
  QuickPreset,
  RingtoneId,
  VoiceScenarioId,
} from '../types/call';

/**
 * Category illustration accents aligned with Raycast's semantic illustration palette
 * (used strictly inside avatar/app-icon tiles, never on chrome buttons or text).
 */
export const AVATAR_COLORS = [
  { id: 'red', hex: '#ff6161', label: 'Kırmızı' },
  { id: 'yellow', hex: '#ffc533', label: 'Sarı' },
  { id: 'green', hex: '#59d499', label: 'Yeşil' },
  { id: 'blue', hex: '#57c1ff', label: 'Mavi' },
  { id: 'zinc', hex: '#9c9c9d', label: 'Kül' },
] as const;

export const CALLER_LABELS = ['Mobil', 'Cep', 'İş', 'Ev', 'Bilinmeyen'] as const;

export const DELAY_PRESETS = [
  { seconds: 0, label: 'Hemen (0sn)' },
  { seconds: 5, label: '5sn' },
  { seconds: 15, label: '15sn' },
  { seconds: 30, label: '30sn' },
  { seconds: 60, label: '1dk' },
  { seconds: 300, label: '5dk' },
] as const;

export const RINGTONE_OPTIONS: Array<{
  id: RingtoneId;
  name: string;
  detail: string;
}> = [
  { id: 'classic', name: 'Klasik Çift Ton', detail: 'Geleneksel telefon zili' },
  { id: 'digital', name: 'Dijital Nabız', detail: 'Modern Android melodisi' },
  { id: 'marimba', name: 'Marimba Akor', detail: 'Yumuşak iOS stili ritim' },
  { id: 'silent', name: 'Sessiz', detail: 'Yalnızca ekran ve titreşim' },
];

export const VOICE_SCENARIOS: Array<{
  id: VoiceScenarioId;
  name: string;
  description: string;
  transcript: string[];
}> = [
  {
    id: 'none',
    name: 'Ses Yok (Sessiz Hat)',
    description: 'Cevaplandığında yalnızca çağrı sayacı ilerler',
    transcript: [],
  },
  {
    id: 'urgent_meeting',
    name: 'Acil Toplantı Çağrısı',
    description: 'Müdürünüz sizi hemen toplantı odasına çağırıyor',
    transcript: [
      'Alo, müsaitsen acil toplantı odasına geçebilir misin?',
      'Müşteri bağlantısı birazdan başlıyor, sunum dosyasını bekliyoruz.',
      'Tamam, seni iki dakika içinde bekliyorum.',
    ],
  },
  {
    id: 'delivery',
    name: 'Kurye Kapıda',
    description: 'Sipariş teslimatı için apartman girişinde onay istiyor',
    transcript: [
      'Merhaba, kargonuzla apartman girişindeyim.',
      'Zile bastım ama kapıyı açan olmadı, aşağı inebilir misiniz?',
      'Tamam girişte bekliyorum, teşekkürler.',
    ],
  },
  {
    id: 'family_emergency',
    name: 'Evden Acil Durum',
    description: 'Aileden biri hemen eve gelmenizi istiyor',
    transcript: [
      'Alo neredesin? Anahtarı içeride unutmuşum kapıda kaldım.',
      'Çok bekleyemiyorum, işin bittiyse hemen dönebilir misin?',
      'Tamam ben köşede bekliyorum, haber ver.',
    ],
  },
];

export const QUICK_PRESETS: QuickPreset[] = [
  {
    id: 'preset-patron',
    title: 'Patron',
    subtitle: 'Acil Toplantı · İş',
    caller: {
      id: 'caller-patron',
      name: 'Murat Bey (Patron)',
      number: '+90 532 418 90 12',
      label: 'İş',
      avatarColor: '#57c1ff',
      theme: 'ios',
    },
    ringtoneId: 'marimba',
    voiceScenarioId: 'urgent_meeting',
    vibrate: true,
    defaultDelaySeconds: 15,
  },
  {
    id: 'preset-annem',
    title: 'Annem',
    subtitle: 'Evden Çağırıyor · Cep',
    caller: {
      id: 'caller-annem',
      name: 'Annem',
      number: '+90 533 642 18 05',
      label: 'Cep',
      avatarColor: '#ff6161',
      theme: 'android',
    },
    ringtoneId: 'classic',
    voiceScenarioId: 'family_emergency',
    vibrate: true,
    defaultDelaySeconds: 5,
  },
  {
    id: 'preset-kurye',
    title: 'Kurye',
    subtitle: 'Kapıdayım · Mobil',
    caller: {
      id: 'caller-kurye',
      name: 'Hızlı Kurye',
      number: '+90 555 810 44 20',
      label: 'Mobil',
      avatarColor: '#ffc533',
      theme: 'android',
    },
    ringtoneId: 'digital',
    voiceScenarioId: 'delivery',
    vibrate: true,
    defaultDelaySeconds: 0,
  },
  {
    id: 'preset-bilinmeyen',
    title: 'Bilinmeyen Numara',
    subtitle: 'Özel Hat · Bilinmeyen',
    caller: {
      id: 'caller-unknown',
      name: 'Bilinmeyen Numara',
      number: '+90 850 220 00 49',
      label: 'Bilinmeyen',
      avatarColor: '#59d499',
      theme: 'ios',
    },
    ringtoneId: 'marimba',
    voiceScenarioId: 'none',
    vibrate: true,
    defaultDelaySeconds: 15,
  },
];
