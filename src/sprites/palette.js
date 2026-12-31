/* MAX: LOST IN DREAMS - master palette for Max and his powers.
 * Every sprite pixel is an index into this list. Pajama entries (B*, W*) are the
 * only ones a power is allowed to change, so his face, skin and hair never shift. */
(function (root) {
  'use strict';
  const G = root.MAXGAME = root.MAXGAME || {};

  // name -> hex. Order is the pixel index. Index 0 is transparent.
  const COLORS = [
    ['__', null],
    // hair ramp, base #6B3F24
    ['H0', '#27120F'], ['H1', '#472516'], ['H2', '#6B3F24'], ['H3', '#935C31'], ['H4', '#C48A4A'],
    // skin ramp, base #F2B98C
    ['S0', '#5E2A28'], ['S1', '#B0664C'], ['S2', '#D98F69'], ['S3', '#F2B98C'], ['S4', '#FFDDB8'],
    // pajama blue ramp, base #5B8DEF
    ['B0', '#1B2559'], ['B1', '#2F4FA8'], ['B2', '#4470D2'], ['B3', '#5B8DEF'], ['B4', '#8FB6FF'],
    // pajama pale stripe ramp, base #DCE9FF
    ['W1', '#7F93CF'], ['W2', '#AFC3F0'], ['W3', '#DCE9FF'], ['W4', '#FFFFFF'],
    // face details
    ['E0', '#241423'], ['E1', '#5A3420'], ['EW', '#FFFFFF'], ['M0', '#7C2A33'], ['M1', '#E27A78'], ['C1', '#EE9A80'],
    // pillow ramp (warm cream with lavender shade)
    ['P0', '#4B3A6B'], ['P1', '#A596C9'], ['P2', '#D3C7E4'], ['P3', '#F7EEE6'], ['P4', '#FFFFFF'],
    // pillow trim
    ['T1', '#B8506E'], ['T2', '#F07C8E'], ['T3', '#FFB3B8'],
    // effects: fire
    ['F0', '#7A1C1C'], ['F1', '#D93A1E'], ['F2', '#FF7A2A'], ['F3', '#FFC23D'], ['F4', '#FFF3B0'],
    // effects: water / bubble / ice
    ['I0', '#1D5E86'], ['I1', '#3FA0CC'], ['I2', '#7CD0EE'], ['I3', '#BDEBFB'], ['I4', '#F4FDFF'],
    // effects: gold / clock / light
    ['Y0', '#6A4212'], ['Y1', '#B07C1E'], ['Y2', '#E8B53A'], ['Y3', '#FFE27A'], ['Y4', '#FFF9D2'],
    // effects: dream magic
    ['V0', '#3B1F6B'], ['V1', '#7A46C2'], ['V2', '#B57BEA'], ['V3', '#E3BEFF'],
    ['K1', '#E0357F'], ['K2', '#FF7FB4'], ['G1', '#2B8F6A'], ['G2', '#7BE0AD'], ['Z1', '#6CE5FF']
  ];

  const index = {};
  COLORS.forEach((c, i) => { index[c[0]] = i; });

  // Pajama recolors per power: [outline, dark, shade, base, light] and [dark, shade, base, light]
  const POWERS = {
    none:    { name: 'No power',       glow: null,      B: ['#1B2559', '#2F4FA8', '#4470D2', '#5B8DEF', '#8FB6FF'], W: ['#7F93CF', '#AFC3F0', '#DCE9FF', '#FFFFFF'] },
    slam:    { name: 'Pillow Slam',    glow: '#FFC1CC', B: ['#5B1D3C', '#A83A63', '#D45C80', '#F2829B', '#FFB2BE'], W: ['#C99A8F', '#EBCDB4', '#FFF3D6', '#FFFFFF'] },
    dash:    { name: 'Rocket Dash',    glow: '#FF9A3C', B: ['#4F1218', '#9C2420', '#CC3B24', '#EE5A2C', '#FF9150'], W: ['#C98338', '#F0B848', '#FFE08A', '#FFF8D8'] },
    bubble:  { name: 'Bubble',         glow: '#8DE4D3', B: ['#0B3550', '#137082', '#1E9AA0', '#35C3BE', '#7DE8D6'], W: ['#6FB3B8', '#A4DDD6', '#D6FFF3', '#FFFFFF'] },
    time:    { name: 'Time Yawn',      glow: '#FFE27A', B: ['#452A10', '#86601A', '#B0841F', '#D3A92F', '#F2D260'], W: ['#B39A68', '#DDC890', '#FFF2C4', '#FFFFFF'] },
    paper:   { name: 'Paper Form',     glow: '#FFFFFF', B: ['#2B2B3A', '#7B7A86', '#B4B0AE', '#DDD6C6', '#F3ECDC'], W: ['#A8A5A2', '#D5CFC2', '#FBF5E6', '#FFFFFF'] },
    gravity: { name: 'Gravity Flip',   glow: '#D79BFF', B: ['#2A1450', '#54309A', '#7646C0', '#9A66E0', '#C39AFA'], W: ['#A083C4', '#CBB0E8', '#EFDDFF', '#FFFFFF'] },
    firework:{ name: 'Firework Throw', glow: '#FF7FB0', B: ['#4A0F3E', '#A01E62', '#D42C74', '#FF4A88', '#FF8DB2'], W: ['#CF8A2E', '#F2B53A', '#FFD95A', '#FFF6C2'] },
    frost:   { name: 'Frost Breath',   glow: '#CFF1FF', B: ['#1F3F6E', '#3F7DB0', '#5EA6D6', '#86CBF0', '#BEE8FC'], W: ['#92B2D6', '#C2DCF0', '#EEF9FF', '#FFFFFF'] },
    light:   { name: 'Night Light',    glow: '#F3EC9A', B: ['#123A38', '#1F6E5A', '#319A78', '#52C596', '#92EBBE'], W: ['#B0A858', '#D8D07A', '#F6F1A8', '#FFFFE4'] },
    lucid:   { name: 'Lucid Form',     glow: '#6CE5FF', B: ['#3A1466', '#8A2F9E', '#C94AA8', '#F56CB4', '#FFA6D4'], W: ['#5FA8D8', '#8AD8F4', '#C4F7FF', '#FFFFFF'] }
  };

  function hexToRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

  /** Flat RGBA lookup (Uint8 x4 per index) for one power's pajama colors. */
  function buildLut(powerId) {
    const p = POWERS[powerId] || POWERS.none;
    const lut = new Uint8Array(COLORS.length * 4);
    COLORS.forEach(([name, hex], i) => {
      if (!hex) return;
      let h = hex;
      if (name[0] === 'B') h = p.B[+name[1]];
      else if (name[0] === 'W') h = p.W[+name[1] - 1];
      const c = hexToRgb(h);
      lut[i * 4] = c[0]; lut[i * 4 + 1] = c[1]; lut[i * 4 + 2] = c[2]; lut[i * 4 + 3] = 255;
    });
    return lut;
  }

  G.palette = { COLORS, index, POWERS, buildLut, hexToRgb };
})(typeof globalThis !== 'undefined' ? globalThis : window);
