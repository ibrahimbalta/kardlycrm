// Kardly.site Signature Theme — Rose Pink, Midnight Navy & Soft Blush-Lavender
const tailwindColors = require('tailwindcss/colors');

module.exports = {
  colors: {
    main: {
      light: '#FDFBFF',
      dark: '#0B0E22',
    },
    card: {
      light: '#FFFFFF',
      dark: '#141936',
    },
    surface: {
      light: '#F6F1FA',
      dark: '#1E254B',
    },
    action: {
      light: '#F43F7A',
      dark: '#F43F7A',
    },
    actionHover: {
      light: '#E11D62',
      dark: '#FB7185',
    },
    textPrimary: {
      light: '#111633',
      dark: '#F8FAFC',
    },
    textSecondary: {
      light: '#3B4263',
      dark: '#CBD5E1',
    },
    textMuted: {
      light: '#64708C',
      dark: '#94A3B8',
    },
    textMutedSubtle: {
      light: '#94A3B8',
      dark: '#64748B',
    },
    border: {
      light: '#EDE5F5',
      dark: '#252D58',
    },
    borderSubtle: {
      light: '#F5EFFA',
      dark: '#1C2245',
    },
    success: {
      light: tailwindColors.emerald[600],
      dark: tailwindColors.emerald[500],
    },
    successHover: {
      light: tailwindColors.emerald[700],
      dark: tailwindColors.emerald[600],
    },
    successBg: {
      light: tailwindColors.emerald[50],
      dark: 'rgba(6, 78, 59, 0.35)',
    },
    successText: {
      light: tailwindColors.emerald[600],
      dark: tailwindColors.emerald[400],
    },
    successBorder: {
      light: tailwindColors.emerald[200],
      dark: tailwindColors.emerald[800],
    },
    error: {
      light: tailwindColors.rose[600],
      dark: tailwindColors.rose[500],
    },
    errorHover: {
      light: tailwindColors.rose[700],
      dark: tailwindColors.rose[600],
    },
    errorBg: {
      light: tailwindColors.rose[50],
      dark: 'rgba(136, 19, 55, 0.35)',
    },
    errorText: {
      light: tailwindColors.rose[600],
      dark: tailwindColors.rose[400],
    },
    errorBorder: {
      light: tailwindColors.rose[200],
      dark: tailwindColors.rose[800],
    },
    info: {
      light: '#6C5CE7',
      dark: '#8B5CF6',
    },
    infoHover: {
      light: '#5B4BD6',
      dark: '#A78BFA',
    },
    infoBg: {
      light: '#F5F3FF',
      dark: 'rgba(108, 92, 231, 0.22)',
    },
    infoText: {
      light: '#6C5CE7',
      dark: '#A78BFA',
    },
    infoBorder: {
      light: '#DDD6FE',
      dark: 'rgba(139, 92, 246, 0.4)',
    },
    link: {
      light: '#F43F7A',
      dark: '#FB7185',
    },
    linkBg: {
      light: '#FFF1F6',
      dark: 'rgba(244, 63, 122, 0.16)',
    },
    linkBorder: {
      light: '#FECDD3',
      dark: 'rgba(244, 63, 122, 0.35)',
    },
    linkHover: {
      light: '#FFE4EE',
      dark: 'rgba(244, 63, 122, 0.28)',
    },
    inputBg: {
      light: '#FFFFFF',
      dark: '#0F132B',
    },
    inputBorder: {
      light: '#E2D8EE',
      dark: '#2D3668',
    },
    inputText: {
      light: '#111633',
      dark: '#F8FAFC',
    },
    focusRing: {
      light: 'rgba(244, 63, 122, 0.35)',
      dark: 'rgba(251, 113, 133, 0.45)',
    },
    overlay: {
      light: 'rgba(17, 22, 51, 0.55)',
      dark: 'rgba(6, 8, 20, 0.80)',
    },
    confirm: {
      light: '#161B3D',
      dark: '#7C3AED',
    },
    confirmHover: {
      light: '#242B5E',
      dark: '#6D28D9',
    },
    confirmText: {
      light: '#FFFFFF',
      dark: '#FFFFFF',
    },
    confirmBg: {
      light: '#F6F1FA',
      dark: '#1E254B',
    },
    confirmBorder: {
      light: '#E9DDF5',
      dark: '#2D3668',
    },
  },
  borderRadius: {
    'card': '28px',
    'container': '18px',
    'page': '1.5rem',
    'button': '9999px',
    'input': '0.75rem',
    'badge': '10px',
    'full': '9999px',
  },
  borderWidth: {
    'default': '1px',
    'thick': '2px',
    'avatar': '5px',
    'device': '8px',
  },
  textures: {
    main: { light: '', dark: '', size: '0', blendLight: 'normal', blendDark: 'normal', opacityLight: 0, opacityDark: 0 },
    surface: { light: '', dark: '' },
    card: { light: '', dark: '' },
  },
};
