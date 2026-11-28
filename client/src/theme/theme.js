const theme = {
  colors: {
    primary: 'bg-teal-600 hover:bg-teal-700 text-white',
    primaryText: 'text-teal-700',
    secondary: 'bg-stone-100 hover:bg-stone-200 text-slate-800',
    surface: 'bg-white border border-stone-200/80',
    background: 'bg-stone-50',
    text: 'text-slate-800',
    mutedText: 'text-slate-500',
    status: {
      success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      warning: 'bg-amber-50 text-amber-800 border border-amber-200',
      danger: 'bg-rose-50 text-rose-700 border border-rose-200',
      info: 'bg-sky-50 text-sky-700 border border-sky-200',
    },
  },
  components: {
    card: 'bg-white rounded-xl border border-stone-200/80 shadow-sm',
    input:
      'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20',
    buttonPrimary:
      'inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50',
    buttonSecondary:
      'inline-flex items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50',
    buttonDanger:
      'inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50',
    badge: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
  },
};

export default theme;
