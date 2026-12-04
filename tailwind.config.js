const kardlyTheme = require('./src/theme/kardly');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Semantic colors - use these throughout your app
        'main': kardlyTheme.colors.main.light,
        'main-dark': kardlyTheme.colors.main.dark,
        
        'card': kardlyTheme.colors.card.light,
        'card-dark': kardlyTheme.colors.card.dark,
        
        'surface': kardlyTheme.colors.surface.light,
        'surface-dark': kardlyTheme.colors.surface.dark,
        
        'action': kardlyTheme.colors.action.light,
        'action-dark': kardlyTheme.colors.action.dark,
        'action-hover': kardlyTheme.colors.actionHover.light,
        'action-hover-dark': kardlyTheme.colors.actionHover.dark,
        
        'text-primary': kardlyTheme.colors.textPrimary.light,
        'text-primary-dark': kardlyTheme.colors.textPrimary.dark,
        
        'text-secondary': kardlyTheme.colors.textSecondary.light,
        'text-secondary-dark': kardlyTheme.colors.textSecondary.dark,
        
        'text-muted': kardlyTheme.colors.textMuted.light,
        'text-muted-dark': kardlyTheme.colors.textMuted.dark,
        
        'text-muted-subtle': kardlyTheme.colors.textMutedSubtle.light,
        'text-muted-subtle-dark': kardlyTheme.colors.textMutedSubtle.dark,
        
        'border': kardlyTheme.colors.border.light,
        'border-dark': kardlyTheme.colors.border.dark,
        
        'border-subtle': kardlyTheme.colors.borderSubtle.light,
        'border-subtle-dark': kardlyTheme.colors.borderSubtle.dark,
        
        'success': kardlyTheme.colors.success.light,
        'success-dark': kardlyTheme.colors.success.dark,
        'success-hover': kardlyTheme.colors.successHover.light,
        'success-hover-dark': kardlyTheme.colors.successHover.dark,
        'success-bg': kardlyTheme.colors.successBg.light,
        'success-bg-dark': kardlyTheme.colors.successBg.dark,
        'success-text': kardlyTheme.colors.successText.light,
        'success-text-dark': kardlyTheme.colors.successText.dark,
        'success-border': kardlyTheme.colors.successBorder.light,
        'success-border-dark': kardlyTheme.colors.successBorder.dark,
        
        'error': kardlyTheme.colors.error.light,
        'error-dark': kardlyTheme.colors.error.dark,
        'error-hover': kardlyTheme.colors.errorHover.light,
        'error-hover-dark': kardlyTheme.colors.errorHover.dark,
        'error-bg': kardlyTheme.colors.errorBg.light,
        'error-bg-dark': kardlyTheme.colors.errorBg.dark,
        'error-text': kardlyTheme.colors.errorText.light,
        'error-text-dark': kardlyTheme.colors.errorText.dark,
        'error-border': kardlyTheme.colors.errorBorder.light,
        'error-border-dark': kardlyTheme.colors.errorBorder.dark,
        
        'info': kardlyTheme.colors.info.light,
        'info-dark': kardlyTheme.colors.info.dark,
        'info-hover': kardlyTheme.colors.infoHover.light,
        'info-hover-dark': kardlyTheme.colors.infoHover.dark,
        'info-bg': kardlyTheme.colors.infoBg.light,
        'info-bg-dark': kardlyTheme.colors.infoBg.dark,
        'info-text': kardlyTheme.colors.infoText.light,
        'info-text-dark': kardlyTheme.colors.infoText.dark,
        'info-border': kardlyTheme.colors.infoBorder.light,
        'info-border-dark': kardlyTheme.colors.infoBorder.dark,
        
        'link': kardlyTheme.colors.link.light,
        'link-dark': kardlyTheme.colors.link.dark,
        'link-bg': kardlyTheme.colors.linkBg.light,
        'link-bg-dark': kardlyTheme.colors.linkBg.dark,
        'link-border': kardlyTheme.colors.linkBorder.light,
        'link-border-dark': kardlyTheme.colors.linkBorder.dark,
        'link-hover': kardlyTheme.colors.linkHover.light,
        'link-hover-dark': kardlyTheme.colors.linkHover.dark,
        
        'input-bg': kardlyTheme.colors.inputBg.light,
        'input-bg-dark': kardlyTheme.colors.inputBg.dark,
        'input-border': kardlyTheme.colors.inputBorder.light,
        'input-border-dark': kardlyTheme.colors.inputBorder.dark,
        'input-text': kardlyTheme.colors.inputText.light,
        'input-text-dark': kardlyTheme.colors.inputText.dark,
        
        'focus-ring': kardlyTheme.colors.focusRing.light,
        'focus-ring-dark': kardlyTheme.colors.focusRing.dark,
        
        'overlay': kardlyTheme.colors.overlay.light,
        'overlay-dark': kardlyTheme.colors.overlay.dark,
        
        'confirm': kardlyTheme.colors.confirm.light,
        'confirm-dark': kardlyTheme.colors.confirm.dark,
        'confirm-hover': kardlyTheme.colors.confirmHover.light,
        'confirm-hover-dark': kardlyTheme.colors.confirmHover.dark,
        'confirm-text': kardlyTheme.colors.confirmText.light,
        'confirm-text-dark': kardlyTheme.colors.confirmText.dark,
        'confirm-bg': kardlyTheme.colors.confirmBg.light,
        'confirm-bg-dark': kardlyTheme.colors.confirmBg.dark,
        'confirm-border': kardlyTheme.colors.confirmBorder.light,
        'confirm-border-dark': kardlyTheme.colors.confirmBorder.dark,
        
        // Keep existing slate colors for backward compatibility
        slate: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
      },
      borderRadius: kardlyTheme.borderRadius,
      borderWidth: kardlyTheme.borderWidth,
    },
  },
  plugins: [],
};

