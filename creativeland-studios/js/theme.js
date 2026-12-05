// Brand tokens for the 3D world, taken from the motion logo: a sunlit valley,
// sandstone temples, jungle green and heavy gold lettering.
// The matching CSS variables are at the top of css/style.css.
export const theme = {
  skyTop: 0x2f7ad8,
  skyHorizon: 0xf6dfb4,
  haze: 0xe9dcc0,        // fog: distance fades into warm haze
  sun: 0xffd9a0,
  grass: 0x3f6b2a,
  path: 0xdcc89c,
  stone: 0xcdb78c,
  stoneDark: 0x9a865f,
  gold: 0xeaa932,
  water: 0x3f8794,
  lotus: 0xf0a6c4,
  // one accent per place, used for its label, dock button and panel
  accents: {
    production: 0xf0b445,
    distribution: 0x5cc4b4,
    marketing: 0xf29bbd,
    theatre: 0xf07a55,
    syndication: 0x8fb8f0,
    backlot: 0xa9d46a,
    recording: 0xb99cff,
    vision: 0xffd98a,
    contact: 0xf0b445,
  },
  logoVideo: 'media/logo.mp4',
  logoPoster: 'media/logo-poster.jpg',
  // what is showing in the preview theatre
  trailerVideo: 'media/trailer.mp4',
  trailerPoster: 'media/trailer-poster.jpg',
  // posters on the marketing banners, left to right
  posters: ['media/poster-1.jpg', 'media/poster-2.jpg', 'media/poster-3.jpg'],
  trailerTitle: 'Krishnavataram Part 1: The Heart (Hridayam)',
};
