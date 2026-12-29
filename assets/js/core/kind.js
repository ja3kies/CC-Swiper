// Type de pièce deviné à partir des mots du titre. Vide = pas sûr, on ne classe pas.
export const KINDS = { hair: 'Coiffure', hat: 'Couvre-chef', face: 'Maquillage', glasses: 'Lunettes', jewelry: 'Bijou',
  top: 'Haut', bottom: 'Bas', full: 'Robe ou ensemble', shoes: 'Chaussures', bag: 'Sac, écharpe ou ceinture' };

const SKIP = /tattoo|tatou|beard|barbe|brow|sourcil|lash|\bcils\b|stubble|mu?oustache|body ?hair|\bpoils?\b|skin|peau/;
const RULES = [
  ['face', /eye ?bags?\b|cernes/],
  ['shoes', /\bshoes?\b|\bboots?\b|sneaker|\bheels?\b|sandal|loafer|chaussure|\bbottes?\b|\bbaskets?\b|talons/],
  ['jewelry', /earring|necklace|\brings?\b|bracelet|anklet|piercing|septum|choker|jewel|boucles? d|collier|\bbagues?\b|bijou/],
  ['glasses', /glasses|lunettes|goggles/],
  ['hat', /\bhat\b|\bcap\b|beanie|beret|crown|tiara|bonnet|chapeau|casquette|couvre-chef|headphones/],
  ['bag', /\bbags?\b|purse|backpack|scarf|écharpe|echarpe|\bsacs?\b|gloves|\bgants\b|\bbelts?\b|ceinture/],
  ['full', /dress|\brobe\b|jumpsuit|romper|outfit|bodysuit|full ?body|\bsuit\b|\bgown\b|overall|\btenue\b|ensemble|combinaison/],
  ['bottom', /\bpants?\b|jeans|skirt|\bshorts?\b(?! ?sleeve)|trouser|legging|jogger|pantalon|\bjupe\b|tights|denim/],
  ['top', /\btop\b|shirt|\btee\b|hoodie|sweat|sweater|jacket|\bcoat\b|cardigan|\bvest\b|blouse|blazer|corset|\bhaut\b|\bveste\b|\bpull\b|chemise|\btank\b|windbreaker/],
  ['face', /blush|\blips?\b|lipgloss|lipstick|eyeshadow|eyeliner|highlight|freckle|makeup/],
];

export function kindOf({ title = '', filename = '', category = '', subcategory = '' }) {
  if (category && category !== 'CAS' && category !== 'À examiner') return '';
  const text = `${title} ${filename}`.toLowerCase().replace(/_/g, ' ');
  const sub = subcategory.toLowerCase();
  if (SKIP.test(text)) return '';
  if (sub.startsWith('cheveux') && /hair|cheveux|braid|\bbun\b|pony|bangs|curls|frange|coiffure/.test(text)) return /accessoire/.test(text) ? 'hat' : 'hair';
  if (sub.startsWith('chaussures')) return 'shoes';
  if (sub.endsWith('· haut')) return 'top';
  if (sub.endsWith('· bas')) return 'bottom';
  if (sub.endsWith('· ensembles')) return 'full';
  const hit = RULES.find(([, re]) => re.test(text));
  if (hit) return hit[0];
  if (sub.startsWith('cheveux')) return 'hair';
  return sub.startsWith('maquillage') ? 'face' : '';
}

// Public visé, lu dans les marques explicites du titre ou du fichier. Vide = rien d’écrit, on ne devine pas.
export const AUDIENCES = { f: 'Femme', m: 'Homme', k: 'Enfant' };
const CHILD = /^(child|children|kids?|toddlers?|infants?|enfant|bebe|bébé|cf|cu|pf|pu|iu)$/i;
const FEMALE = /^(female|famale|femme|fem|[yate]f)$/i;
const MALE = /^(male|homme|masc|[yate]m)$/i;
const BOTH = /^(unisex|[yate]u)$/i;

export function audienceOf({ title = '', filename = '', category = '' }) {
  if (category && category !== 'CAS' && category !== 'À examiner') return [];
  const found = new Set();
  for (const text of [title, filename.replace(/\.(package|ts4script|zip)$/i, '')]) {
    const tokens = text.replace(/(^|[_\s-])([fm])(?=[A-Z])/g, (_, sep, c) => `${sep}${c.toUpperCase()} `)
      .replace(/([a-z])([A-Z][a-z])/g, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    tokens.forEach((token, i) => {
      // « F » ou « M » seul : pas une taille (« M-SIZE ») ni un code (« B M »).
      const letter = (token === 'F' || token === 'M') && !/^size$/i.test(tokens[i + 1] || '') && !/^[A-Z]$/.test(tokens[i - 1] || '');
      if (CHILD.test(token)) found.add('k');
      if (FEMALE.test(token) || (letter && token === 'F')) found.add('f');
      if (MALE.test(token) || (letter && token === 'M')) found.add('m');
      if (BOTH.test(token)) { found.add('f'); found.add('m'); }
    });
  }
  return found.has('k') ? ['k'] : [...found].sort();
}
