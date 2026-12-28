// All distances are in logical pixels, shared by the page and the runner.
export function landscape(ctx, width, ground, scroll = 0, day = 0, clouds = true, night) {
  const block = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  const [mist, hill, pine, shade] = (
    night
      ? [
          ['#2a1a56', '#38246e', '#5d43a8', '#442e88'],
          ['#47233f', '#5d2f4b', '#8a4a68', '#653050'],
          ['#143352', '#1c4666', '#2f7189', '#20526c'],
          ['#332060', '#432a79', '#6b4fb5', '#4d3690'],
          ['#512340', '#6c314b', '#9a4d69', '#713553']
        ]
      : [
          ['#eeeaff', '#d6cbff', '#a189fc', '#7854db'],
          ['#ffe2b6', '#f6bb91', '#be7397', '#804779'],
          ['#cbecff', '#98d6ec', '#4fa5b7', '#386987'],
          ['#e4dbff', '#c7afff', '#9773dc', '#6252a1'],
          ['#ffcebf', '#ffa790', '#bf668c', '#703975']
        ]
  )[day];
  // Count clouds from the start of the world, so each keeps its height as it drifts by.
  const drift = Math.floor(scroll * 0.2),
    first = Math.floor(drift / 76);
  for (let i = first; clouds && i < first + width / 76 + 2; i++) {
    const x = 76 * i - drift,
      y = ground - 44 - (i % 3) * 11;
    block(x, y, 29, 3, mist);
    block(x + 4, y - 3, 18, 3, mist);
    block(x + 9, y - 6, 9, 3, mist);
    block(x + 33, y, 4, 2, mist);
  }
  for (let x = 0; x < width; x += 2) {
    const t = x + scroll * 0.45;
    const h = Math.round(13 + 7 * Math.sin(t * 0.064) + 4 * Math.cos(t * 0.14));
    block(x, ground - h, 2, h, mist);
    const near = Math.round(
      7 + 4 * Math.sin((x + scroll) * 0.09) + 2 * Math.cos((x + scroll) * 0.19)
    );
    block(x, ground - near, 2, near, hill);
  }
  for (let i = -1; i < width / 100 + 1; i++) {
    const base = i * 100 - Math.floor((scroll * 1.6) % 100);
    for (const [offset, h] of [
      [6, 18],
      [14, 26],
      [24, 14],
      [75, 11]
    ]) {
      const x = base + offset;
      block(x - 1, ground - h, 2, h, shade);
      for (let y = 2; y < h - 2; y += 2) {
        const w = Math.floor(y / 6) + 1 + (y % 6 === 0 ? 1 : 0);
        block(x - w, ground - h + y, w, 2, pine);
        block(x, ground - h + y, w, 2, shade);
      }
    }
    for (const x of [base + 41, base + 46, base + 85]) {
      block(x, ground - 4, 1, 4, shade);
      block(x - 1, ground - 5, 3, 2, '#ff872f');
      block(x, ground - 6, 1, 2, '#ffda51');
    }
  }
}
