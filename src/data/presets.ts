export const CALLER_LABELS = ['Mobil', 'Cep', 'İş', 'Ev', 'Bilinmeyen'] as const;

export const DELAY_PRESETS = [
  { seconds: 0, label: 'Hemen (0sn)' },
  { seconds: 5, label: '5sn' },
  { seconds: 15, label: '15sn' },
  { seconds: 30, label: '30sn' },
  { seconds: 60, label: '1dk' },
  { seconds: 300, label: '5dk' },
] as const;
