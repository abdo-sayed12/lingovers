const ALL_COVERS = [
  '/covers/bakery-morning.webp',
  '/covers/doctor-clinic.webp',
  '/covers/library-books.webp',
  '/covers/coffee-cafe.webp',
  '/covers/rainy-umbrella.webp',
  '/covers/bicycle-street.webp',
  '/covers/pharmacy-counter.webp',
  '/covers/bus-stop-evening.webp',
  '/covers/pedestrian-bridge.webp',
  '/covers/empty-office.webp',
  '/covers/garden-key.webp',
  '/covers/fable-crow-pitcher.webp',
  '/covers/the-red-balloon.webp',
  '/covers/a-morning-at-the-market.webp',
  '/covers/the-missing-cat.webp',
  '/covers/the-lighthouse-secret.webp',
  '/covers/the-last-train-home.webp',
  '/covers/the-cartographer-of-quiet-cities.webp',
] as const;

const SLUG_COVERS: Record<string, string> = {
  'the-red-balloon': '/covers/the-red-balloon.webp',
  'a-morning-at-the-market': '/covers/a-morning-at-the-market.webp',
  'the-missing-cat': '/covers/the-missing-cat.webp',
  'the-lighthouse-secret': '/covers/the-lighthouse-secret.webp',
  'the-last-train-home': '/covers/the-last-train-home.webp',
  'the-cartographer-of-quiet-cities': '/covers/the-cartographer-of-quiet-cities.webp',
  'le-chat-de-madame-petit': '/covers/the-missing-cat.webp',
  'eki-no-neko': '/covers/the-missing-cat.webp',
  'kot-i-okno': '/covers/the-missing-cat.webp',
  'un-gatto-sul-balcone': '/covers/the-missing-cat.webp',
  'op-ja-soseki-wagahai': '/covers/the-missing-cat.webp',
  'der-schluessel-im-garten': '/covers/garden-key.webp',
  'der-schlussel-im-garten': '/covers/garden-key.webp',
  'al-mifta7-al-saghir': '/covers/garden-key.webp',
  'al-kitab-al-saghir': '/covers/library-books.webp',
  'hong-yu-san': '/covers/rainy-umbrella.webp',
  'xiao-hong-de-yu-san': '/covers/rainy-umbrella.webp',
  'uyeongkkori': '/covers/rainy-umbrella.webp',
  'o-guarda-chuva-verde': '/covers/rainy-umbrella.webp',
  'il-caffe-di-marco': '/covers/coffee-cafe.webp',
  'mavi-bisiklet': '/covers/bicycle-street.webp',
  'la-mochila-azul': '/covers/bus-stop-evening.webp',
};

const TOPIC_RULES: { pattern: RegExp; cover: string }[] = [
  // Bakery & bread
  { pattern: /boulanger|baecker|baker|panader|padaria|makhlab|مخبز|el-pan|pan-ya|パン屋|simit/i, cover: '/covers/bakery-morning.webp' },
  // Doctor & clinic
  { pattern: /doctor|medico|vrach|doktor|طبيب|maw3id|byouin|病院/i, cover: '/covers/doctor-clinic.webp' },
  // Pharmacy
  { pattern: /farmacia|apteke|eczane|pharmac/i, cover: '/covers/pharmacy-counter.webp' },
  // Library, books & archives
  { pattern: /librar|biblioth|buecher|livres|livros|books|kitab|مكتبة|الكتاب|tosho|図書|hon|本|kutuphane|arsiv/i, cover: '/covers/library-books.webp' },
  // Café, coffee, bar, restaurant
  { pattern: /cafe|caff|kafe|al-bar|restaurant|fandian|饭店|sigdang|식당|meal/i, cover: '/covers/coffee-cafe.webp' },
  // Umbrella & rain
  { pattern: /umbrella|yu-san|guarda-chuva|우산|雨伞|伞/i, cover: '/covers/rainy-umbrella.webp' },
  // Bicycle
  { pattern: /biciclet|bisiklet|bicycl/i, cover: '/covers/bicycle-street.webp' },
  // Bus stop & transportation
  { pattern: /bus|autobus|avtobus|transport/i, cover: '/covers/bus-stop-evening.webp' },
  // Train, station, platform, ticket
  { pattern: /train|treno|eki|駅|platform|ticket|billet|biglietto|bilhete|guichet/i, cover: '/covers/the-last-train-home.webp' },
  // Bridge & closed road
  { pattern: /bridge|pont|bruecke|ponte|tariq|الطريق/i, cover: '/covers/pedestrian-bridge.webp' },
  // Office, work hours, interview, committee, review
  { pattern: /office|bureau|buero|gabinete|hours|horaire|arbeitszeit|horarios|grafik|mawa3id|entrevista|colloquio|comit|comis|ausschuss|sovet|kurul|tahrir|iinkai|proje|review|criti|recensione/i, cover: '/covers/empty-office.webp' },
  // Key, garden, park, yard, bench
  { pattern: /key|schlussel|schluessel|cle|chave|mifta|klyuch|hadiqa|حديقة|niwa|庭|dvor|skameyka|wallet|mihfaza/i, cover: '/covers/garden-key.webp' },
  // Market, fruit, shop, groceries
  { pattern: /market|mercato|fruteria|manav|pazar|shop|kombini|mise|店|magazin|bottega|coat|jihaz|aparato|henpin|tovar|iade/i, cover: '/covers/a-morning-at-the-market.webp' },
  // Cat, dog, animals & fables (birds, crow, raven, fox, lion)
  { pattern: /cat|chat|gatto|neko|猫|kot|wagahai/i, cover: '/covers/the-missing-cat.webp' },
  { pattern: /crow|corbeau|voron|raben|fox|lion|leon|leone|asad|hamama|cigale|cigarra|asino|chien|hund|cao|fable|favola|fabula|حكاية|басня/i, cover: '/covers/fable-crow-pitcher.webp' },
  // Maps, cities, plazas, travel, directions, classics
  { pattern: /cartograph|map|city|citta|piazza|plaza|direction|otel|sunzi|孫子|moinho|poeta|traduttore|silenzio|escuchar|tishina/i, cover: '/covers/the-cartographer-of-quiet-cities.webp' },
  // Lighthouse, coast, mystery, night
  { pattern: /lighthouse|secret|blue-door|alquiler|affitto|ijar|arende|yachin|kira|casa|terrazza|terraza/i, cover: '/covers/the-lighthouse-secret.webp' },
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/**
 * Returns the best topic-matched cover image for a single story.
 */
export function getStoryCoverUrl(slug?: string, index = 0, title = '', genre = ''): string {
  if (slug && SLUG_COVERS[slug]) return SLUG_COVERS[slug];
  const haystack = `${slug || ''} ${title} ${genre}`;
  for (const rule of TOPIC_RULES) {
    if (rule.pattern.test(haystack)) return rule.cover;
  }
  const seed = slug ? hashString(slug) : Math.abs(index);
  return ALL_COVERS[seed % ALL_COVERS.length];
}

/**
 * Assigns a cover URL to every story in a list, prioritizing exact topic match
 * while avoiding duplicate covers across the shelf (zero repeats for <= 18 stories,
 * and zero adjacent repeats for larger shelves).
 */
export function buildStoryCoverMap(
  stories: { id: string; slug?: string; title?: string; genre?: string }[],
): Map<string, string> {
  const result = new Map<string, string>();
  const usedCounts = new Map<string, number>();
  let lastCover = '';

  for (let i = 0; i < stories.length; i++) {
    const s = stories[i];
    const preferred = getStoryCoverUrl(s.slug, i, s.title || '', s.genre || '');
    const preferredCount = usedCounts.get(preferred) || 0;

    let chosen = preferred;
    if (preferredCount > 0 || preferred === lastCover) {
      // Find an unused (or least-used) cover that differs from the immediately previous card
      let minCount = Infinity;
      for (const c of ALL_COVERS) {
        const cnt = usedCounts.get(c) || 0;
        if (cnt < minCount) minCount = cnt;
      }
      const start = hashString(s.slug || s.id) % ALL_COVERS.length;
      for (let step = 0; step < ALL_COVERS.length; step++) {
        const candidate = ALL_COVERS[(start + step) % ALL_COVERS.length];
        if ((usedCounts.get(candidate) || 0) === minCount && candidate !== lastCover) {
          chosen = candidate;
          break;
        }
      }
    }

    result.set(s.id, chosen);
    usedCounts.set(chosen, (usedCounts.get(chosen) || 0) + 1);
    lastCover = chosen;
  }

  return result;
}
