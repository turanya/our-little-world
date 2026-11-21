/**
 * wardrobeData.js
 *
 * Milestone 17: Rocky's Wardrobe & Full Outfit Customization
 *
 * Defines the complete clothing inventory, complete presets, pixel-art palettes,
 * and contextual dialogue reactions for Anya.
 * All items are free and unlocked from the beginning.
 */

export const WARDROBE_TOPS = [
  {
    id: 'black_tshirt',
    name: 'Black T-Shirt',
    category: 'Casual',
    description: 'Classic fitted black crewneck tee. Sleek, minimal, and comfortable.',
    style: 'tshirt',
    palette: {
      base: '#212124',
      light: '#323238',
      shadow: '#141416',
      collar: '#19191c',
      cuff: null,
      buttons: null,
      strings: null,
    },
    swatch: '#212124',
  },
  {
    id: 'white_tshirt',
    name: 'White T-Shirt',
    category: 'Casual',
    description: 'Crisp, clean white crewneck tee. Timeless campus casual.',
    style: 'tshirt',
    palette: {
      base: '#f0f2f5',
      light: '#ffffff',
      shadow: '#cbd2db',
      collar: '#d9e0ea',
      cuff: null,
      buttons: null,
      strings: null,
    },
    swatch: '#f0f2f5',
  },
  {
    id: 'navy_tshirt',
    name: 'Navy Blue T-Shirt',
    category: 'Casual',
    description: 'Deep navy cotton tee. Cool, relaxed everyday wear.',
    style: 'tshirt',
    palette: {
      base: '#1f3354',
      light: '#2d4875',
      shadow: '#132036',
      collar: '#182842',
      cuff: null,
      buttons: null,
      strings: null,
    },
    swatch: '#1f3354',
  },
  {
    id: 'olive_tshirt',
    name: 'Olive Green T-Shirt',
    category: 'Casual',
    description: "Rocky's signature BPUT campus tee. Earthy olive green with athletic trim.",
    style: 'tshirt',
    palette: {
      base: '#2f5638',
      light: '#3d6f49',
      shadow: '#1e3824',
      collar: '#213d28',
      cuff: null,
      buttons: null,
      strings: null,
    },
    swatch: '#2f5638',
  },
  {
    id: 'oxford_shirt',
    name: 'Oxford Blue Shirt',
    category: 'Formal',
    description: 'Tailored button-down formal shirt in light Oxford blue. Clean collar and white buttons.',
    style: 'formal_shirt',
    palette: {
      base: '#bfd8f2',
      light: '#d6e7f7',
      shadow: '#9ebfe0',
      collar: '#a9c8e8',
      cuff: '#ffffff',
      buttons: '#ffffff',
      strings: null,
    },
    swatch: '#bfd8f2',
  },
  {
    id: 'white_formal_shirt',
    name: 'White Formal Shirt',
    category: 'Formal',
    description: 'Crisp full-sleeve dress shirt. Sharp, professional, and well-pressed.',
    style: 'formal_shirt',
    palette: {
      base: '#f5f7fa',
      light: '#ffffff',
      shadow: '#d2d9e3',
      collar: '#e4ebf5',
      cuff: '#e4ebf5',
      buttons: '#9fa8b8',
      strings: null,
    },
    swatch: '#f5f7fa',
  },
  {
    id: 'black_hoodie',
    name: 'Black Cozy Hoodie',
    category: 'Hoodie',
    description: 'Heavyweight black fleece pullover hoodie. Warm and comfortable for evening strolls.',
    style: 'hoodie',
    palette: {
      base: '#1e1e22',
      light: '#2e2e34',
      shadow: '#121215',
      collar: '#28282e',
      cuff: '#18181b',
      buttons: null,
      strings: '#e5e7eb',
    },
    swatch: '#1e1e22',
  },
  {
    id: 'grey_hoodie',
    name: 'Grey Heather Hoodie',
    category: 'Hoodie',
    description: 'Soft heather grey pullover hoodie with front kangaroo pocket.',
    style: 'hoodie',
    palette: {
      base: '#6b7280',
      light: '#828a99',
      shadow: '#4b525e',
      collar: '#757d8c',
      cuff: '#5b626e',
      buttons: null,
      strings: '#ffffff',
    },
    swatch: '#6b7280',
  },
  {
    id: 'maroon_kurta',
    name: 'Maroon Traditional Kurta',
    category: 'Traditional',
    description: 'Refined Indian ethnic kurta in rich deep maroon with subtle golden placket accents.',
    style: 'kurta',
    palette: {
      base: '#6b1d2e',
      light: '#87263b',
      shadow: '#47121e',
      collar: '#9c324a',
      cuff: '#87263b',
      buttons: '#d4af37',
      strings: null,
    },
    swatch: '#6b1d2e',
  },
];

export const WARDROBE_BOTTOMS = [
  {
    id: 'black_trackpants',
    name: 'Black Track Pants',
    category: 'Athletic',
    description: 'Athletic jogger track pants with classic white dual side stripes.',
    style: 'trackpants',
    palette: {
      base: '#23262d',
      shadow: '#16171b',
      stripe: '#e4e7ed',
    },
    swatch: '#23262d',
  },
  {
    id: 'grey_trackpants',
    name: 'Grey Track Pants',
    category: 'Athletic',
    description: 'Comfortable grey heather athletic pants for studying or campus walking.',
    style: 'trackpants',
    palette: {
      base: '#4b5563',
      shadow: '#374151',
      stripe: '#d1d5db',
    },
    swatch: '#4b5563',
  },
  {
    id: 'navy_trackpants',
    name: 'Navy Track Pants',
    category: 'Athletic',
    description: 'Deep navy track pants with light blue side stripes.',
    style: 'trackpants',
    palette: {
      base: '#1e293b',
      shadow: '#0f172a',
      stripe: '#94a3b8',
    },
    swatch: '#1e293b',
  },
  {
    id: 'blue_jeans',
    name: 'Classic Blue Jeans',
    category: 'Casual',
    description: 'Straight-leg denim jeans in medium blue wash. Versatile and durable.',
    style: 'jeans',
    palette: {
      base: '#2b5078',
      shadow: '#1a3452',
      stripe: null,
    },
    swatch: '#2b5078',
  },
  {
    id: 'black_jeans',
    name: 'Black Denim Jeans',
    category: 'Casual',
    description: 'Sleek dark wash black denim jeans with a modern tailored cut.',
    style: 'jeans',
    palette: {
      base: '#1c1f26',
      shadow: '#111317',
      stripe: null,
    },
    swatch: '#1c1f26',
  },
  {
    id: 'beige_trousers',
    name: 'Beige Chinos',
    category: 'Smart Casual',
    description: 'Smart casual warm beige cotton trousers. Perfect for campus outings.',
    style: 'trousers',
    palette: {
      base: '#c2a884',
      shadow: '#9e8360',
      stripe: null,
    },
    swatch: '#c2a884',
  },
  {
    id: 'formal_trousers',
    name: 'Formal Dark Trousers',
    category: 'Formal',
    description: 'Crisp pressed charcoal dress slacks with clean crease lines.',
    style: 'trousers',
    palette: {
      base: '#242938',
      shadow: '#191c26',
      stripe: null,
    },
    swatch: '#242938',
  },
  {
    id: 'white_pajama',
    name: 'Traditional White Pajama',
    category: 'Traditional',
    description: 'Comfortable pure white cotton ethnic pajama with relaxed straight fit.',
    style: 'pajama',
    palette: {
      base: '#f3f4f6',
      shadow: '#d1d5db',
      stripe: null,
    },
    swatch: '#f3f4f6',
  },
];

export const WARDROBE_FOOTWEAR = [
  {
    id: 'white_sneakers',
    name: 'White Sneakers',
    category: 'Casual',
    description: 'Clean white athletic low-top sneakers with dark rubber soles.',
    palette: {
      main: '#f2f4f8',
      accent: '#353a45',
      sole: '#18191d',
    },
    swatch: '#f2f4f8',
  },
  {
    id: 'black_sneakers',
    name: 'Black Low-Tops',
    category: 'Casual',
    description: 'Sporty black casual sneakers with white accents.',
    palette: {
      main: '#1f232b',
      accent: '#ffffff',
      sole: '#111317',
    },
    swatch: '#1f232b',
  },
  {
    id: 'formal_shoes',
    name: 'Brown Formal Shoes',
    category: 'Formal',
    description: 'Polished brown leather Oxford dress shoes.',
    palette: {
      main: '#3d2616',
      accent: '#5a3921',
      sole: '#1f130a',
    },
    swatch: '#3d2616',
  },
  {
    id: 'traditional_jutti',
    name: 'Traditional Leather Juttis',
    category: 'Traditional',
    description: 'Handcrafted tan leather ethnic juttis with subtle golden embroidery.',
    palette: {
      main: '#7a4419',
      accent: '#d4af37',
      sole: '#3b200a',
    },
    swatch: '#7a4419',
  },
];

export const WARDROBE_PRESETS = [
  {
    id: 'everyday_casual',
    name: 'Everyday Casual',
    badge: 'DEFAULT',
    description: "Rocky's everyday relaxed campus outfit.",
    top: 'black_tshirt',
    bottom: 'black_trackpants',
    footwear: 'white_sneakers',
  },
  {
    id: 'college_casual',
    name: 'College Casual',
    badge: 'CLASSIC',
    description: 'Navy blue tee with classic blue denim jeans.',
    top: 'navy_tshirt',
    bottom: 'blue_jeans',
    footwear: 'white_sneakers',
  },
  {
    id: 'formal',
    name: 'Formal (Oxford Blue)',
    badge: 'SMART',
    description: 'Tailored Oxford blue button-down shirt with dress slacks and leather shoes.',
    top: 'oxford_shirt',
    bottom: 'formal_trousers',
    footwear: 'formal_shoes',
  },
  {
    id: 'white_formal',
    name: 'White Formal',
    badge: 'DRESS',
    description: 'Crisp white formal shirt, dark slacks and polished dress shoes.',
    top: 'white_formal_shirt',
    bottom: 'formal_trousers',
    footwear: 'formal_shoes',
  },
  {
    id: 'cozy_hoodie',
    name: 'Cozy Hoodie',
    badge: 'WARM',
    description: 'Comfortable heather grey fleece hoodie with black track pants.',
    top: 'grey_hoodie',
    bottom: 'black_trackpants',
    footwear: 'black_sneakers',
  },
  {
    id: 'traditional_kurta',
    name: 'Traditional Indian Kurta',
    badge: 'ETHNIC',
    description: 'Rich maroon ethnic kurta, white cotton pajama, and leather juttis.',
    top: 'maroon_kurta',
    bottom: 'white_pajama',
    footwear: 'traditional_jutti',
  },
  {
    id: 'smart_casual',
    name: 'Smart Casual',
    badge: 'CHIC',
    description: 'Olive green t-shirt with beige chinos and clean white sneakers.',
    top: 'olive_tshirt',
    bottom: 'beige_trousers',
    footwear: 'white_sneakers',
  },
];

export const DEFAULT_OUTFIT = {
  top: 'black_tshirt',
  bottom: 'black_trackpants',
  footwear: 'white_sneakers',
  preset: 'everyday_casual',
};

export function getTop(id) {
  return WARDROBE_TOPS.find((t) => t.id === id) || WARDROBE_TOPS[0];
}

export function getBottom(id) {
  return WARDROBE_BOTTOMS.find((b) => b.id === id) || WARDROBE_BOTTOMS[0];
}

export function getFootwear(id) {
  return WARDROBE_FOOTWEAR.find((f) => f.id === id) || WARDROBE_FOOTWEAR[0];
}

export function getPreset(id) {
  return WARDROBE_PRESETS.find((p) => p.id === id) || null;
}

/**
 * Returns a playful, context-appropriate comment from Anya when Rocky asks about his outfit.
 */
export function getAnyaOutfitComment(outfit) {
  if (!outfit) return 'Classic Rocky comfort! Looking good as always.';

  const { top, bottom, preset } = outfit;

  if (preset === 'traditional_kurta' || top === 'maroon_kurta') {
    return 'Oh, the traditional kurta-pajama! It suits you so well, Rocky — very festive and elegant.';
  }
  if (preset === 'formal' || preset === 'white_formal' || top === 'oxford_shirt' || top === 'white_formal_shirt') {
    return 'Looking very sharp and dapper in that formal shirt, Rocky! Quite the gentleman.';
  }
  if (preset === 'cozy_hoodie' || top === 'grey_hoodie' || top === 'black_hoodie') {
    return 'That hoodie looks super warm and comfortable, Rocky. Very cozy campus vibes!';
  }
  if (preset === 'smart_casual' || bottom === 'beige_trousers') {
    return "That's a really sharp combination, Rocky! The colors look wonderful on you.";
  }
  if (bottom === 'blue_jeans' || bottom === 'black_jeans') {
    return 'Nice jeans, Rocky! Ready for CSE labs or walking over to Plutone Mall.';
  }
  return 'Classic Rocky comfort! Simple, relaxed, and ready for campus life.';
}
