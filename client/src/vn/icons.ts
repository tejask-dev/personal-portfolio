// Lucide 2f44fd7 and installed 0.453.0 brand icons; ISC/Feather MIT: /licenses/lucide.txt.
const paths = {
  'clock': '<circle cx="12" cy="12" r="9"/><path class="clock-hour" d="M12 12V8"/><path class="clock-minute" d="M12 12V5.7"/>',
  'sunrise': '<path d="M2 17h20M5 21h14m-13-4a6 6 0 0 1 12 0M12 8V2M9 5l3-3 3 3M3 8l2 2m16-2-2 2"/>',
  'sunset': '<path d="M2 16h20M6 20h12M5 16a7 7 0 0 1 14 0M12 5V3m-8 4 2 2m14-2-2 2"/>',
  'moon': '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/><path d="M18 2v6m-3-3h6"/>',
  'copy': '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/>',
  'check': '<path d="m5 12 4 4L19 6"/>',
  'sound': '<path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4"/>',
  'arrow-up-right': '<path d="M7 7h10v10" /><path d="M7 17 17 7" />',
  'arrow-down': '<path d="M12 5v14" /><path d="m19 12-7 7-7-7" />',
  'mail': '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" />',
  'arrow-up': '<path d="m5 12 7-7 7 7" /><path d="M12 19V5" />',
  'instagram': '<rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />',
  'linkedin': '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" />',
  'github': '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" />',
};

export function icon(name: keyof typeof paths, className = 'vn-icon') {
  const classes = className.replace(/[&"<]/g, char => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;' }[char]!));
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${classes}" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
