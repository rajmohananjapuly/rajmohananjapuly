// Brand tokens for the 3D world. When the motion logo arrives, set these to
// its colours (and the matching CSS variables in css/style.css).
export const theme = {
  ink: 0x06080e,        // sky and fog
  horizon: 0x1b2a4a,    // glow at the horizon
  ground: 0x0b0f18,
  wall: 0x141a28,
  wallLight: 0x232c40,
  ivory: 0xf4ecdc,
  gold: 0xffb866,       // the studio's signature light
  // one accent per place, used for its lights, label and panel
  accents: {
    production: 0xffb866,
    distribution: 0x6fc3ff,
    marketing: 0xff6f91,
    theatre: 0xe5484d,
    syndication: 0xa78bfa,
    backlot: 0x7fd8a8,
    contact: 0xffb866,
  },
  wordmark: ['CREATIVELAND', 'STUDIOS'],
  // Drop the motion logo here and it plays as the opening ident, on the
  // central beacon and on the preview theatre screen.
  logoVideo: 'media/logo.mp4',
};
