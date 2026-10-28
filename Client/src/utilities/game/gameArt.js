// Game art is looked up by slug. Vite needs each glob spelled out at build time. The `?no-inline`
// ones stay files rather than inlined, so no bundle carries the bytes of all of them.
const itemIcons = import.meta.glob('../../assets/items/*/icon.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const itemVideos = import.meta.glob('../../assets/items/*/video.mp4', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const abilityIcons = import.meta.glob('../../assets/eternals/*/ability.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const abilityVideos = import.meta.glob('../../assets/eternals/*/video.mp4', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const auras = import.meta.glob('../../assets/eternals/*/aura.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const setBonusIcons = import.meta.glob('../../assets/eternals/*/setbonus.webp', {
  eager: true,
  import: 'default',
});
const keyarts = import.meta.glob('../../assets/eternals/*/keyart.webp', { eager: true, import: 'default' });
const smallKeyarts = import.meta.glob('../../assets/eternals/*/keyart-small.webp', {
  eager: true,
  import: 'default',
});
const cardArts = import.meta.glob('../../assets/eternals/*/card.webp', { eager: true, import: 'default' });
const thumbnails = import.meta.glob('../../assets/eternals/*/thumbnail.webp', { eager: true, import: 'default' });
const eternalIcons = import.meta.glob('../../assets/eternals/*/icon.webp', { eager: true, import: 'default' });

export function getItemIcon(slug) {
  return itemIcons[`../../assets/items/${slug}/icon.webp`];
}

export function getItemVideo(slug) {
  return itemVideos[`../../assets/items/${slug}/video.mp4`];
}

export function getAbilityIcon(eternalSlug) {
  return abilityIcons[`../../assets/eternals/${eternalSlug}/ability.webp`];
}

export function getAbilityVideo(eternalSlug) {
  return abilityVideos[`../../assets/eternals/${eternalSlug}/video.mp4`];
}

export function getAura(eternalSlug) {
  return auras[`../../assets/eternals/${eternalSlug}/aura.webp`];
}

export function getSetBonusIcon(eternalSlug) {
  return setBonusIcons[`../../assets/eternals/${eternalSlug}/setbonus.webp`];
}

export function getKeyart(eternalSlug) {
  return keyarts[`../../assets/eternals/${eternalSlug}/keyart.webp`];
}

export function getSmallKeyart(eternalSlug) {
  return smallKeyarts[`../../assets/eternals/${eternalSlug}/keyart-small.webp`];
}

export function getThumbnail(eternalSlug) {
  return thumbnails[`../../assets/eternals/${eternalSlug}/thumbnail.webp`];
}

// A small portrait for icon-sized spots, so they don't load the full thumbnail.
export function getEternalIcon(eternalSlug) {
  return eternalIcons[`../../assets/eternals/${eternalSlug}/icon.webp`];
}

export function getCardArt(eternalSlug) {
  return cardArts[`../../assets/eternals/${eternalSlug}/card.webp`];
}
