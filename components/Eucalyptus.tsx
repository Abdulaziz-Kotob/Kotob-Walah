// eucalyptus branches lying on the shelf: they run along the plank, bend over the front edge and cascade down,
// with origami-folded leaves spread one by one along every stem
function draw() {
  const greens = ['#5f8a7e', '#86ad9f', '#4f7a70', '#a6c6ba', '#6f9a8d', '#9bbfb2'];
  // [width, points]: four main branches lying on the plank and spilling over the edge, then side twigs.
  // Leaves grow one by one along every stem, on alternate sides, drooping like a real eucalyptus.
  const stems: [number, number[][]][] = [
    [5.5, [[6, 116], [40, 116], [80, 114], [110, 113], [124, 122], [128, 145], [126, 175], [130, 205], [128, 232]]],
    [4.5, [[18, 117], [60, 117], [96, 116], [114, 120], [119, 140], [114, 162], [108, 188], [103, 212]]],
    [4, [[30, 116], [70, 114], [104, 110], [126, 112], [138, 126], [142, 150], [145, 180]]],
    [3.6, [[10, 115], [34, 108], [58, 96], [78, 84], [98, 74]]],
    [2.4, [[50, 116], [54, 98], [60, 80], [64, 64]]],
    [2, [[86, 115], [96, 100], [108, 90]]],
    [2, [[123, 130], [112, 140], [98, 148]]],
    [2, [[128, 168], [138, 182], [142, 198]]],
    [1.8, [[115, 178], [104, 192], [97, 208]]],
    [2, [[24, 116], [18, 100], [14, 84]]],
    [1.8, [[66, 90], [76, 70], [80, 56]]],
    [1.6, [[141, 140], [147, 128]]]
  ];
  let branches = '', leaves = '', n = 0;
  function leaf(x: number, y: number, a: number, s: number) {
    leaves += '<use href="#euc-leaf" fill="' + greens[(n++) % greens.length] + '" transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + a.toFixed(0) + ') scale(' + (s * .6).toFixed(2) + ',' + s.toFixed(2) + ')"/>';
  }
  function norm(a: number) { while (a > 180) a -= 360; while (a < -180) a += 360; return a; }
  stems.forEach(function (st, si) {
    let w = st[0], p = st[1], d = 'M' + p[0][0] + ' ' + p[0][1];
    for (let i = 1; i < p.length - 1; i++) d += ' Q' + p[i][0] + ' ' + p[i][1] + ' ' + ((p[i][0] + p[i + 1][0]) / 2) + ' ' + ((p[i][1] + p[i + 1][1]) / 2);
    d += ' L' + p[p.length - 1][0] + ' ' + p[p.length - 1][1];
    branches += '<path d="' + d + '" stroke="#7a4f3c" stroke-width="' + w + '"/>';
    if (w >= 4) branches += '<path d="' + d + '" stroke="#a9765c" stroke-width="' + (w * .3).toFixed(1) + '" transform="translate(-1,-1.2)"/>';
    // leaves along the stem, alternating sides
    let side = si % 2 ? 1 : -1, gap = w >= 4 ? 26 : 20, next = 10;
    for (let k = 1, run = 0; k < p.length; k++) {
      let dx = p[k][0] - p[k - 1][0], dy = p[k][1] - p[k - 1][1], len = Math.sqrt(dx * dx + dy * dy), dir = Math.atan2(-dx, dy) * 180 / Math.PI;
      while (next <= run + len) {
        let t = (next - run) / len, a = norm(dir + side * 60) * .55;
        leaf(p[k - 1][0] + dx * t, p[k - 1][1] + dy * t, a, 1.1 + ((n * 7) % 5) * .08);
        side = -side; next += gap;
      }
      run += len;
    }
    // a few leaves cover the tip, so no cut end shows
    let e = p[p.length - 1], f = p[p.length - 2], tip = Math.atan2(-(e[0] - f[0]), e[1] - f[1]) * 180 / Math.PI;
    leaf(e[0], e[1], norm(tip) * .7, 1.3); leaf(e[0], e[1], norm(tip + 35) * .6, 1.1); leaf(e[0], e[1], norm(tip - 35) * .6, 1.1);
  });
  return '<svg viewBox="0 0 150 240" aria-hidden="true" style="overflow:visible"><defs><symbol id="euc-leaf" overflow="visible"><polygon points="0,0 -7,9 -8,24 0,40"/><polygon points="0,0 7,11 7,26 0,40"/>' +
    '<polygon points="0,0 -7,9 -8,24 0,40" fill="#000" opacity=".16"/><polygon points="0,0 7,11 7,26 0,40" fill="#fff" opacity=".2"/></symbol></defs>' +
    '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    branches + '</g>' +
    leaves + '</svg>';
}

const SVG = draw(); // the same drawing every time

export default function Eucalyptus() {
  return <span className="prop plant" aria-hidden="true" dangerouslySetInnerHTML={{ __html: SVG }} />;
}
