const UPPERCASE_TOKENS = new Set([
  'stem',
  'it',
  'ai',
  'hr',
  'erp',
  'crm',
  'ict',
  'ngo',
  'ui',
  'ux',
]);

export const formatSlug = (slug: string): string =>
  slug
    .replaceAll('-', ' ')
    .split(' ')
    .map((word) =>
      UPPERCASE_TOKENS.has(word.toLowerCase())
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
