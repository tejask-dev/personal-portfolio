// Lucide 2f44fd7; ISC and Feather MIT notices: /licenses/lucide.txt.
const paths = {
  'arrow-up-right': '<path d="M7 7h10v10" /><path d="M7 17 17 7" />',
  'arrow-down': '<path d="M12 5v14" /><path d="m19 12-7 7-7-7" />',
  'mail': '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" />',
  'arrow-up': '<path d="m5 12 7-7 7 7" /><path d="M12 19V5" />',
};

export function icon(name: keyof typeof paths, className = 'vn-icon') {
  const classes = className.replace(/[&"<]/g, char => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;' }[char]!));
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${classes}" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
