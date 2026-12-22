const SLUG_COVERS: Record<string, string> = {
  'the-red-balloon': '/covers/the-red-balloon.webp',
  'a-morning-at-the-market': '/covers/a-morning-at-the-market.webp',
  'the-missing-cat': '/covers/the-missing-cat.webp',
  'the-lighthouse-secret': '/covers/the-lighthouse-secret.webp',
  'the-last-train-home': '/covers/the-last-train-home.webp',
  'the-cartographer-of-quiet-cities': '/covers/the-cartographer-of-quiet-cities.webp',
  'la-mochila-azul': '/covers/the-last-train-home.webp',
  'le-chat-de-madame-petit': '/covers/the-missing-cat.webp',
  'der-schluessel-im-garten': '/covers/the-red-balloon.webp',
  'al-kitab-al-saghir': '/covers/the-cartographer-of-quiet-cities.webp',
  'hong-yu-san': '/covers/the-red-balloon.webp',
  'eki-no-neko': '/covers/the-missing-cat.webp',
  'il-caffe-di-marco': '/covers/a-morning-at-the-market.webp',
  'mavi-bisiklet': '/covers/the-red-balloon.webp',
  'kot-i-okno': '/covers/the-missing-cat.webp',
};

const FALLBACK_POOL = [
  '/covers/the-red-balloon.webp',
  '/covers/a-morning-at-the-market.webp',
  '/covers/the-missing-cat.webp',
  '/covers/the-lighthouse-secret.webp',
  '/covers/the-last-train-home.webp',
  '/covers/the-cartographer-of-quiet-cities.webp',
];

export function getStoryCoverUrl(slug?: string, index = 0): string {
  if (slug && SLUG_COVERS[slug]) return SLUG_COVERS[slug];
  return FALLBACK_POOL[Math.abs(index) % FALLBACK_POOL.length];
}
