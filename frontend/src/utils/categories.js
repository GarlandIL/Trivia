export const CATEGORY_META = {
  science: {
    color: 'var(--cat-science)',
    tint: 'var(--cat-science-tint)',
    border: 'var(--cat-science-border)',
    tagline: 'Physics, biology & discovery',
  },
  art: {
    color: 'var(--cat-art)',
    tint: 'var(--cat-art-tint)',
    border: 'var(--cat-art-border)',
    tagline: 'Fine art, design & masters',
  },
  geography: {
    color: 'var(--cat-geography)',
    tint: 'var(--cat-geography-tint)',
    border: 'var(--cat-geography-border)',
    tagline: 'Landmarks, capitals & terrain',
  },
  history: {
    color: 'var(--cat-history)',
    tint: 'var(--cat-history-tint)',
    border: 'var(--cat-history-border)',
    tagline: 'Eras, figures & turning points',
  },
  entertainment: {
    color: 'var(--cat-entertainment)',
    tint: 'var(--cat-entertainment-tint)',
    border: 'var(--cat-entertainment-border)',
    tagline: 'Cinema, literature & culture',
  },
  sports: {
    color: 'var(--cat-sports)',
    tint: 'var(--cat-sports-tint)',
    border: 'var(--cat-sports-border)',
    tagline: 'Tournaments, records & legends',
  },
};

export const DIFFICULTY_LABELS = {
  1: 'Warmup',
  2: 'Accessible',
  3: 'Standard',
  4: 'Challenging',
  5: 'Expert',
};

export function getCategoryMeta(categoryName) {
  const key = (categoryName || '').toLowerCase().trim();
  return (
    CATEGORY_META[key] || {
      color: 'var(--cat-default)',
      tint: 'var(--cat-default-tint)',
      border: 'var(--cat-default-border)',
      tagline: 'General knowledge archive',
    }
  );
}

export function getDifficultyLabel(level) {
  return DIFFICULTY_LABELS[Number(level)] || 'Standard';
}
