// Key poses used to judge the base design.
const f = (o) => ({ frames: [o] });
export const ANIMS = {
  stand: f({ hip: [0, -15], neck: [0.5, -22], head: { dx: 0 }, armN: { a: [-14, 2] }, armF: { a: [18, 16] }, legN: { to: [-4, -2], foot: 'flat' }, legF: { to: [4, -2], foot: 'flat' } }),
  run_contact: f({ hip: [0, -13.5], neck: [3, -21], twist: -0.2, hipTwist: 0.6, armN: { a: [50, 112] }, armF: { a: [-85, -35] }, legN: { to: [-10, -6], foot: 'toe' }, legF: { to: [7, -2], foot: 'heel' } }),
  run_pass: f({ hip: [0, -15], neck: [2.5, -22], twist: 0.6, hipTwist: 0.4, armN: { a: [-60, 20] }, armF: { a: [35, 125] }, legN: { a: [42, -78], foot: 'toe' }, legF: { to: [0.5, -2], foot: 'flat' } }),
  jump_up: f({ hip: [0, -15], neck: [1.5, -23], twist: 0.9, armN: { a: [-55, -38] }, armF: { a: [115, 140] }, legN: { a: [78, -5], foot: 'down' }, legF: { a: [-15, -40], foot: 'down' }, head: { hair: 'down' } }),
  crouch: f({ hip: [-3, -7], neck: [1, -14], twist: 0.6, armN: { to: [6, -8] }, armF: { to: [8, -7] }, legN: { to: [0, -2], foot: 'flat' }, legF: { to: [4.5, -2], foot: 'flat' } }),
};
