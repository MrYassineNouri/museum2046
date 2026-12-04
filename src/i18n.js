import { useStore } from './store';
import { fr } from './data/fr';

const S = {
  // general
  brandSub: { fr: 'L’ARCHIVE DE L’HUMANITÉ', en: 'THE ARCHIVE OF HUMANITY' },
  archiveOpen: { fr: 'ARCHIVE OUVERTE', en: 'ARCHIVE OPEN' },
  interactive: { fr: 'UNE ARCHIVE INTERACTIVE', en: 'AN INTERACTIVE ARCHIVE' },
  credits: { fr: 'JETONS', en: 'CHIPS' },
  noRealMoney: { fr: 'Jetons fictifs · aucun argent réel', en: 'Play chips · no real money' },
  mute: { fr: 'Couper le son', en: 'Mute sound' },
  unmute: { fr: 'Activer le son', en: 'Turn sound on' },
  fullscreen: { fr: 'Plein écran', en: 'Toggle fullscreen' },
  themeDark: { fr: 'Mode nuit', en: 'Night mode' },
  themeLight: { fr: 'Mode jour', en: 'Day mode' },
  voiceOn: { fr: 'Voix de Nova activée', en: 'Nova voice on' },
  voiceOff: { fr: 'Voix de Nova coupée', en: 'Nova voice off' },
  // welcome
  welcomeKicker: { fr: 'LA NUIT DE L’INFO · 20E ÉDITION · TRANSMISSION DEPUIS', en: 'LA NUIT DE L’INFO · 20TH EDITION · TRANSMISSION FROM' },
  welcomeSub: { fr: 'L’archive des réussites de l’humanité,', en: 'The archive of humanity’s achievements,' },
  welcomeStory: {
    fr: 'Vous avez tapé un prompt dans une obscure IA et vous vous êtes réveillé vingt ans plus tard. Vous en êtes revenu avec des souvenirs de ce que l’humanité a construit — mais ils s’effacent déjà. Avant qu’ils ne disparaissent, parcourez le musée que vous avez vu là-bas : quatre portails, quatre mondes, du premier smartphone aux futurs que nous pouvons encore choisir.',
    en: 'You typed a prompt into an obscure AI and woke up twenty years in the future. You came back with memories of what humanity built — but they are already fading. Before they disappear, walk through the museum you saw there: four portals, four worlds, from the first smartphone to the futures we might still choose.',
  },
  statPortals: { fr: 'PORTAILS', en: 'DECADE PORTALS' },
  statWorlds: { fr: 'MONDES IMMERSIFS', en: 'IMMERSIVE WORLDS' },
  statChapters: { fr: 'CHAPITRES', en: 'CHAPTERS' },
  statChips: { fr: 'JETONS DE DÉPART', en: 'STARTING CHIPS' },
  enter: { fr: 'ENTRER DANS LE MUSÉE', en: 'ENTER THE MUSEUM' },
  bestWithSound: { fr: 'MEILLEUR AVEC LE SON · ENTRÉE', en: 'BEST WITH SOUND · PRESS ENTER' },
  ready: { fr: 'ARCHIVE PRÊTE', en: 'ARCHIVE READY' },
  preparing: { fr: 'PRÉPARATION…', en: 'PREPARING…' },
  // hall
  hallEyebrow: { fr: 'LE MUSÉE DES RÉUSSITES HUMAINES', en: 'THE MUSEUM OF HUMAN ACHIEVEMENT' },
  hallTitleA: { fr: 'Découvrez ce que', en: 'Discover what' },
  hallTitleB: { fr: 'nous rendons possible.', en: 'we make possible.' },
  hallSub: { fr: 'Quatre décennies · quatre mondes. Entrez dans un portail, ou cliquez dessus.', en: 'Four decades · four worlds. Walk into a gateway, or click it.' },
  humanStory: { fr: 'L’HISTOIRE HUMAINE', en: 'THE HUMAN STORY' },
  fourWorlds: { fr: 'QUATRE DÉCENNIES · QUATRE MONDES', en: 'FOUR DECADES · FOUR WORLDS' },
  status: { fr: 'ÉTAT DE L’ARCHIVE', en: 'ARCHIVE STATUS' },
  gallery: { fr: 'LA GRANDE GALERIE', en: 'THE GREAT GALLERY' },
  legendHistory: { fr: 'HISTOIRE DOCUMENTÉE · 2006–2025', en: 'DOCUMENTED HISTORY · 2006–2025' },
  legendFuture: { fr: 'FUTURS SPÉCULATIFS · 2026–2046', en: 'SPECULATIVE FUTURES · 2026–2046' },
  lockMouse: { fr: 'VERROUILLER LA SOURIS', en: 'LOCK MOUSE TO LOOK' },
  hallHelp: { fr: 'Z Q S D / FLÈCHES POUR MARCHER · MAJ POUR COURIR\nGLISSER POUR REGARDER · 1–4 POUR SAUTER', en: 'W A S D / ARROWS TO WALK · SHIFT TO RUN\nDRAG TO LOOK · PRESS 1–4 TO JUMP' },
  footerPortals: { fr: 'QUATRE PORTAILS', en: 'FOUR DECADE PORTALS' },
  footerLook: { fr: 'REGARDEZ À LA SOURIS · MARCHEZ AVEC Z Q S D', en: 'LOOK WITH YOUR MOUSE · WALK WITH W A S D' },
  footerWalk: { fr: 'ENTREZ DANS UN PORTAIL POUR VOYAGER', en: 'WALK INTO A PORTAL TO TRAVEL' },
  stepInto: { fr: 'ENTRER DANS', en: 'STEP INTO' },
  playCasino: { fr: 'JOUER AU CASINO DU TEMPS', en: 'PLAY AT THE CASINO OF TIME' },
  randomRoom: { fr: 'SALLE AU HASARD', en: 'RANDOM ROOM' },
  crossingBtn: { fr: 'TRAVERSÉE SOUS LA MANCHE', en: 'CHANNEL CROSSING' },
  room: { fr: 'SALLE', en: 'ROOM' },
  // room
  backHall: { fr: 'RETOUR AU HALL DES PORTAILS', en: 'BACK TO THE PORTAL HALL' },
  specFuture: { fr: 'FUTUR SPÉCULATIF', en: 'SPECULATIVE FUTURE' },
  documented: { fr: 'JALONS HISTORIQUES DOCUMENTÉS', en: 'DOCUMENTED HISTORICAL MILESTONES' },
  experience: { fr: 'EXPÉRIENCE', en: 'EXPERIENCE' },
  eventMap: { fr: 'CARTE', en: 'EVENT MAP' },
  imaginedRe: { fr: 'RECONSTITUTION IMAGINÉE', en: 'IMAGINED RE-CREATION' },
  curatedRe: { fr: 'RECONSTITUTION', en: 'CURATED RE-CREATION' },
  dragLook: { fr: 'GLISSER POUR REGARDER', en: 'DRAG TO LOOK' },
  toWalk: { fr: 'POUR MARCHER', en: 'TO WALK' },
  source: { fr: 'SOURCE', en: 'SOURCE RECORD' },
  sourceOffline: { fr: 'SOURCE DISPONIBLE AU RETOUR DU RÉSEAU', en: 'SOURCE AVAILABLE WHEN BACK ONLINE' },
  fieldGuide: { fr: 'NOVA · GUIDE', en: 'NOVA · FIELD GUIDE' },
  startTour: { fr: 'LANCER LA VISITE GUIDÉE', en: 'START GUIDED TOUR' },
  pauseTour: { fr: 'PAUSE VISITE GUIDÉE', en: 'PAUSE GUIDED TOUR' },
  chapters: { fr: 'CHAPITRES DE CETTE SALLE', en: 'CHAPTERS IN THIS ROOM' },
  imaginedNote: { fr: 'POSSIBILITÉ IMAGINÉE · PAS UN FAIT VÉRIFIÉ', en: 'IMAGINED POSSIBILITY · NOT A VERIFIED EVENT' },
  documentedNote: { fr: 'RÉUSSITE DOCUMENTÉE · CONSULTEZ LA SOURCE', en: 'DOCUMENTED ACHIEVEMENT · EXPLORE THE SOURCE RECORD' },
  previous: { fr: 'PRÉCÉDENT', en: 'PREVIOUS' },
  next: { fr: 'SUIVANT', en: 'NEXT' },
  returnHall: { fr: 'RETOUR AU HALL', en: 'RETURN TO PORTAL HALL' },
  roomKeys: { fr: '[ ] CHAPITRES · T VISITE · M CARTE · ÉCHAP HALL', en: '[ ] CHAPTERS · T TOUR · M MAP · ESC HALL' },
  materialising: { fr: 'MATÉRIALISATION', en: 'MATERIALISING' },
  // rewards
  rewardRoom: { fr: 'Nouvelle salle explorée', en: 'New room explored' },
  rewardChapter: { fr: 'Nouveau chapitre découvert', en: 'New chapter discovered' },
  rewardTour: { fr: 'Visite guidée terminée', en: 'Guided tour completed' },
};

export function tr(key, lang) {
  const e = S[key];
  if (!e) return key;
  return e[lang] ?? e.en;
}

export function useLang() {
  return useStore(s => s.lang);
}

/** Returns t(key) bound to the current language. */
export function useT() {
  const lang = useLang();
  return (key, fallbackEn, fallbackFr) => (S[key] ? tr(key, lang) : lang === 'fr' ? fallbackFr ?? fallbackEn ?? key : fallbackEn ?? key);
}

/** Localised field of a decade. */
export function dl(decade, field, lang) {
  if (lang === 'fr' && fr[decade.id]?.[field]) return fr[decade.id][field];
  return decade[field];
}
/** Localised field of an event. */
export function el(decade, index, field, lang) {
  const f = fr[decade.id]?.events?.[index]?.[field];
  if (lang === 'fr' && f) return f;
  return decade.events[index][field];
}

/** Bilingual helper for inline strings: L('Bonjour', 'Hello'). */
export function useL() {
  const lang = useLang();
  return (frText, enText) => (lang === 'fr' ? frText : enText);
}
