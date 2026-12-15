// The public résumé is a standalone HTML file. Vite copies it verbatim, so
// adjust local routes and inline stylesheet assets for subdirectory hosting.
export function withResumeBase(html: string, base: string) {
  return base === '/' ? html : html.replace(/(\b(?:href|src)="|url\(["']?)\/(?!\/)/g, (_, before) => before + base);
}
