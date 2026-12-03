export const OUTFITS = {
  Mayor_Tuxedo: 'assets/outfits/Outfit_Mayor_Tuxedo/Outfit_Mayor_Tuxedo.glb',
  Businessman_Suit: 'assets/outfits/Outfit_Businessman_Suit/Outfit_Businessman_Suit.glb',
  Dark_Suit_Jacket: 'assets/outfits/Outfit_Dark_Suit_Jacket/Outfit_Dark_Suit_Jacket.glb',
  Office_RedTie: 'assets/outfits/Outfit_Office_RedTie/Outfit_Office_RedTie.glb',
  Police_Blue: 'assets/outfits/Outfit_Police_Blue/Outfit_Police_Blue.glb',
  Police_Dark: 'assets/outfits/Outfit_Police_Dark/Outfit_Police_Dark.glb',
  Security_Guard: 'assets/outfits/Outfit_Security_Guard/Outfit_Security_Guard.glb',
  Doctor_LabCoat: 'assets/outfits/Outfit_Doctor_LabCoat/Outfit_Doctor_LabCoat.glb',
  Hospital_Patient: 'assets/outfits/Outfit_Hospital_Patient/Outfit_Hospital_Patient.glb',
  Teacher_Suspenders: 'assets/outfits/Outfit_Teacher_Suspenders/Outfit_Teacher_Suspenders.glb',
  School_Blazer_Girl: 'assets/outfits/Outfit_School_Blazer_Girl/Outfit_School_Blazer_Girl.glb',
  School_Cardigan: 'assets/outfits/Outfit_School_Cardigan/Outfit_School_Cardigan.glb',
  Street_Hoodie_Green: 'assets/outfits/Outfit_Street_Hoodie_Green/Outfit_Street_Hoodie_Green.glb',
  Casual_GreyHoodie: 'assets/outfits/Outfit_Casual_GreyHoodie/Outfit_Casual_GreyHoodie.glb',
  Casual_Bacon_Jacket: 'assets/outfits/Outfit_Casual_Bacon_Jacket/Outfit_Casual_Bacon_Jacket.glb',
  Waiter_Vest: 'assets/outfits/Outfit_Waiter_Vest/Outfit_Waiter_Vest.glb',
  Chef_Checkered: 'assets/outfits/Outfit_Chef_Checkered/Outfit_Chef_Checkered.glb',
  Worker_HiVis: 'assets/outfits/Outfit_Worker_HiVis/Outfit_Worker_HiVis.glb',
  Mechanic_Coveralls: 'assets/outfits/Outfit_Mechanic_Coveralls/Outfit_Mechanic_Coveralls.glb',
  Pilot_Captain: 'assets/outfits/Outfit_Pilot_Captain/Outfit_Pilot_Captain.glb',
} as const;

export type OutfitId = keyof typeof OUTFITS;

export const HAIRSTYLES = {
  Black_Messy_Anime: 'assets/hairstyles/Hair_Black_Messy_Anime/Hair_Black_Messy_Anime.glb',
  Brown_Floof: 'assets/hairstyles/Hair_Brown_Floof/Hair_Brown_Floof.glb',
  Cute_Girl: 'assets/hairstyles/Hair_Cute_Girl/Hair_Cute_Girl.glb',
  Blonde: 'assets/hairstyles/Hair_Blonde/Hair_Blonde.glb',
  Bacon_Brown: 'assets/hairstyles/Hair_Bacon_Brown/Hair_Bacon_Brown.glb',
  Blonde_Bob: 'assets/hairstyles/Hair_Blonde_Bob/Hair_Blonde_Bob.glb',
} as const;

export type HairId = keyof typeof HAIRSTYLES;

export const FACE_EMOTIONS = {
  happy: 'assets/faces/emotions/expressions/003_smile_275329018.png',
  closedSmile: 'assets/faces/emotions/expressions/006_Closed_smile_221827945.png',
  bigSmile: 'assets/faces/emotions/expressions/018_D_Face_638471026.png',
  calmSmile: 'assets/faces/emotions/animation_faces/031_Closed_smile_293147344.png',
  neutral: 'assets/faces/emotions/expressions/010_Straight_face_168047665.png',
  simple: 'assets/faces/emotions/expressions/004_SimpleFace_336220079.png',
  smug: 'assets/faces/emotions/expressions/001_hey_641605776.png',
  yeah: 'assets/faces/emotions/animation_faces/041_yeah_1560869162.png',
  angry: 'assets/faces/emotions/expressions/002_Angry_face_304904077.png',
  hmph: 'assets/faces/emotions/animation_faces/027_hmph_-_-_405140818.png',
  crying: 'assets/faces/emotions/expressions/011_Crying_730644967.png',
  scared: 'assets/faces/emotions/expressions/017_Scared_face_308541535.png',
  ohMy: 'assets/faces/emotions/expressions/012_oh_my_345986261.png',
  woah: 'assets/faces/emotions/expressions/007_woah_641688284.png',
  shocked: 'assets/faces/emotions/animation_faces/019_OOAAA_383877195.png',
  confused: 'assets/faces/emotions/expressions/008_Confused_face_304905063.png',
  tired: 'assets/faces/emotions/expressions/015_Tired_face_316543791.png',
  disgusted: 'assets/faces/emotions/expressions/005_Disguested_323571670.png',
  laugh: 'assets/faces/emotions/expressions/009_haaa_346556360.png',
  silly: 'assets/faces/emotions/expressions/013_pea_brain_346551563.png',
} as const;

export type FaceId = keyof typeof FACE_EMOTIONS;

export const SKIN_TONES = [
  '#F5DEC9',
  '#F2CCA8',
  '#E6B891',
  '#D9A173',
  '#C68659',
  '#8D5524',
  '#F7E06E', // classic Roblox yellow
] as const;

export interface CharacterSeedConfig {
  outfit: OutfitId;
  hair?: HairId | null;
  face: FaceId;
  /** Optional raw path under public/, e.g. 'assets/accessories/hats/...' */
  hatPath?: string | null;
  skinColor?: string;
}

const OUTFIT_KEYS = Object.keys(OUTFITS) as OutfitId[];
const HAIR_KEYS = Object.keys(HAIRSTYLES) as HairId[];
const FACE_KEYS = Object.keys(FACE_EMOTIONS) as FaceId[];

/** Deterministic Mulberry32 PRNG for reproducible character seeds */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCharacterFromSeed(
  seed: number,
  overrides: Partial<CharacterSeedConfig> = {},
): CharacterSeedConfig {
  const rand = mulberry32(seed);
  const outfit = OUTFIT_KEYS[Math.floor(rand() * OUTFIT_KEYS.length)];
  const hair = HAIR_KEYS[Math.floor(rand() * HAIR_KEYS.length)];
  const face = FACE_KEYS[Math.floor(rand() * FACE_KEYS.length)];
  const skinColor = SKIN_TONES[Math.floor(rand() * (SKIN_TONES.length - 1))];
  return {
    outfit,
    hair,
    face,
    skinColor,
    ...overrides,
  };
}
