/* MAX: LOST IN DREAMS - sprite store.
 * Art is kept as run-length pixel data: each letter is one palette color, a number before it repeats it.
 * Frames are decoded once and painted to small canvases, one per pajama palette. */
(function (root) {
  'use strict';
  const G = root.MAXGAME = root.MAXGAME || {};
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-./:;<=>?@[]^_{|}~';
  const CODE = {};
  for (let i = 0; i < ABC.length; i++) CODE[ABC[i]] = i;

  function encode(px) {
    let out = '';
    for (let i = 0; i < px.length;) {
      let n = 1;
      while (i + n < px.length && px[i + n] === px[i]) n++;
      out += (n > 1 ? n : '') + ABC[px[i]];
      i += n;
    }
    return out;
  }

  function decode(str, size) {
    const px = new Uint8Array(size);
    let n = 0, at = 0;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c >= 48 && c <= 57) { n = n * 10 + c - 48; continue; }
      const v = CODE[str[i]], run = n || 1;
      if (v) px.fill(v, at, at + run);
      at += run; n = 0;
    }
    return px;
  }

  /** A sheet = { frames: [[w, h, anchorX, anchorY, pixels], ...], anims: {...} } */
  class Sheet {
    constructor(data) { this.data = data; this.anims = data.anims; this.px = []; this.cache = new Map(); }
    pixels(id) {
      const f = this.data.frames[id];
      return this.px[id] || (this.px[id] = decode(f[4], f[0] * f[1]));
    }
    /** Canvas for one frame in one pajama palette. */
    canvas(id, power) {
      const key = power + id;
      let cv = this.cache.get(key);
      if (cv) return cv;
      const f = this.data.frames[id], px = this.pixels(id), lut = G.palette.buildLut(power);
      cv = document.createElement('canvas'); cv.width = f[0]; cv.height = f[1];
      const cx = cv.getContext('2d'), im = cx.createImageData(f[0], f[1]);
      for (let i = 0; i < px.length; i++) if (px[i]) { const c = px[i] * 4; im.data[i * 4] = lut[c]; im.data[i * 4 + 1] = lut[c + 1]; im.data[i * 4 + 2] = lut[c + 2]; im.data[i * 4 + 3] = 255; }
      cx.putImageData(im, 0, 0);
      this.cache.set(key, cv);
      return cv;
    }
    /** Hard-edged glow: two crisp bands of translucent pixels around the body, never a blur. */
    glow(id, color) {
      const key = 'glow' + color + id;
      let cv = this.cache.get(key);
      if (cv) return cv;
      const f = this.data.frames[id], px = this.pixels(id), w = f[0] + 6, h = f[1] + 6, dist = new Uint8Array(w * h).fill(9);
      for (let y = 0; y < f[1]; y++) for (let x = 0; x < f[0]; x++) if (px[y * f[0] + x]) dist[(y + 3) * w + x + 3] = 0;
      for (let pass = 0; pass < 3; pass++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x; if (dist[i] === 9 && Math.min(dist[i - 1], dist[i + 1], dist[i - w], dist[i + w]) === pass) dist[i] = pass + 1;
      }
      cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'), im = cx.createImageData(w, h), c = G.palette.hexToRgb(color);
      for (let i = 0; i < w * h; i++) if (dist[i] === 1 || dist[i] === 2) { im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = dist[i] === 1 ? 150 : 62; }
      cx.putImageData(im, 0, 0);
      this.cache.set(key, cv);
      return cv;
    }
    /** Draw with the anchor (between the feet, on the ground line) at x, y. */
    draw(ctx, id, x, y, power) {
      const f = this.data.frames[id];
      ctx.drawImage(this.canvas(id, power || 'none'), Math.round(x) - f[2], Math.round(y) - f[3]);
    }
    drawGlow(ctx, id, x, y, color) {
      const f = this.data.frames[id];
      ctx.drawImage(this.glow(id, color), Math.round(x) - f[2] - 3, Math.round(y) - f[3] - 3);
    }
  }

  G.sprites = G.sprites || {};
  G.spriteTools = { ABC, encode, decode, Sheet };
})(typeof globalThis !== 'undefined' ? globalThis : window);
