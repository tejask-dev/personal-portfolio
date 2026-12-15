import { SITE_URL, DEFAULT_DESCRIPTION } from "./siteMetadata.ts";

/** One source for HTML, client navigation and the generated social artwork. */
export const socialCards = {
  home: { title: "Tejass Kaushik.", label: "Ontario, Canada", description: DEFAULT_DESCRIPTION, note: "COO at Anticipation Labs", proof: ["Building Elda", "Former CTO at Stellar Learning"] },
  life: { title: "Off the clock.", label: "Tejass Kaushik", description: "Get to know Tejass beyond the projects. Spin the globe, try a set in the gym and flip a record over for karaoke.", note: "A little about me, after hours", proof: ["My travel log", "The gym", "Karaoke"] },
  elda: { title: "Elda.", label: "Anticipation Labs", description: "At Anticipation Labs I write software for Elda, a screenless bracelet in development for older adults. I also lead customer discovery and test the product.", note: "A screenless bracelet for older adults", proof: ["Hardware–software integration", "In development"] },
  anticipy: { title: "Anticipy.", label: "Anticipation Labs · Earlier product", description: "Earlier work at Anticipation Labs on Anticipy: connected-app repairs, private AI workflows, browser privacy and prototype device testing.", note: "Connected apps and private AI workflows", proof: ["Prototype testing", "Paused project"] },
  "stellar-learning": { title: "Stellar Learning.", label: "Education · Former CTO", description: "As CTO of Stellar Learning, I adapted question generation and practice for the IB Diploma and improved AP lessons on a platform with 40,000+ learners.", note: "IB question generation and AP lessons", proof: ["August 2025 to July 2026"] },
  "global-health-research": { title: "Global health\nresearch.", label: "Youreka Canada · Co-author", description: "Writing, data analysis and R graphs for a 34-country pediatric HIV treatment study. Published as the 2025 Youreka Canada Journal's national first-place team study.", note: "Access to pediatric HIV treatment", proof: ["34 countries", "Published in 2025"] },
  docubridge: { title: "DocuBridge.", label: "Software engineering internship", description: "A Python, Flask and React internship prototype for Excel and CSV analysis, with worksheet selection, charts, summaries and natural-language questions.", note: "A prototype for exploring spreadsheet data", proof: ["Python", "Flask", "React"] },
  "soma-ai": { title: "Soma AI.", label: "Teen health education", description: "Backend and model integration for a conversational teen-health education app built with a team. Soma AI closed in 2026.", note: "Backend and model integration", proof: ["Flask and React", "Closed in 2026"] },
} as const;
export function socialMetadata(route: string) {
  const project = route.startsWith("/case-studies/") ? route.split("/")[2] : undefined;
  const slug = route === "/life" ? "life" : project && project !== "life" ? project : "home";
  const key = Object.hasOwn(socialCards, slug) ? slug as keyof typeof socialCards : "home";
  const card = socialCards[key];
  return { ...card, image: `${SITE_URL}/social/${key}.png`, type: key === "home" || key === "life" ? "website" : "article", alt: `${card.label}. ${card.title.replace(/\n/g, " ")} ${card.note}. ${card.proof.join(". ")}.` };
}
