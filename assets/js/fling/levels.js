/* Small broken web pages, 240 by 170. Everything on them does what it would do on a real page, more or less.
   wall: solid.  btn: bounces him higher.  pop: goes away when he hits it.  link: takes him to the other link.
   toggle: opens every gate.  gate: solid until then.  move: a slider that slides.  hole: 404, start again. */
export const W = 240,
  H = 170,
  R = 6;
export const LEVELS = [
  {
    file: 'hello.html',
    par: 1,
    start: [34, H - R],
    home: [206, H],
    bugs: [[120, 66]],
    parts: [{ k: 'wall', x: 96, y: 112, w: 48, h: 58, label: 'Hello' }]
  },
  {
    file: 'button.html',
    par: 2,
    start: [24, H - R],
    home: [214, 66],
    bugs: [[118, 44]],
    parts: [
      { k: 'btn', x: 92, y: 156, w: 52, h: 14, label: 'Click me' },
      { k: 'wall', x: 176, y: 66, w: 64, h: 12, label: 'Submit' },
      { k: 'wall', x: 176, y: 0, w: 12, h: 30 }
    ]
  },
  {
    file: 'cookies.html',
    par: 2,
    start: [30, H - R],
    home: [212, H],
    bugs: [[212, 90]],
    parts: [
      { k: 'wall', x: 92, y: 0, w: 66, h: 88, label: 'Your ad here' },
      { k: 'pop', x: 84, y: 94, w: 82, h: 76, label: 'Cookies?' }
    ]
  },
  {
    file: 'links.html',
    par: 2,
    start: [30, H - R],
    home: [212, H],
    bugs: [[160, 40]],
    parts: [
      { k: 'wall', x: 114, y: 0, w: 12, h: 170 },
      { k: 'link', x: 62, y: 46, w: 36, h: 14, label: '#there' },
      { k: 'link', x: 142, y: 62, w: 36, h: 14, label: '#here' }
    ]
  },
  {
    file: 'settings.html',
    par: 2,
    start: [60, H - R],
    home: [212, H],
    bugs: [[24, 116]],
    parts: [
      { k: 'wall', x: 132, y: 0, w: 12, h: 112 },
      { k: 'gate', x: 132, y: 112, w: 12, h: 58 },
      { k: 'toggle', x: 18, y: 40, w: 30, h: 16, label: 'Dark mode' }
    ]
  },
  {
    file: 'slider.html',
    par: 2,
    start: [28, H - R],
    home: [214, H],
    bugs: [[124, 112]],
    parts: [
      { k: 'wall', x: 112, y: 0, w: 24, h: 92, label: 'Vol' },
      { k: 'move', x: 66, y: 132, w: 38, h: 10, dx: 70, period: 3.6 },
      { k: 'hole', x: 60, y: 160, w: 126, h: 10 }
    ]
  },
  {
    file: '404.html',
    par: 2,
    start: [22, H - R],
    home: [216, 96],
    bugs: [[116, 128]],
    parts: [
      { k: 'wall', x: 0, y: 62, w: 170, h: 12, label: 'Page not found' },
      { k: 'hole', x: 46, y: 160, w: 52, h: 10 },
      { k: 'hole', x: 134, y: 160, w: 106, h: 10 },
      { k: 'wall', x: 194, y: 96, w: 46, h: 12, label: 'Retry' }
    ]
  },
  {
    file: 'home.html',
    par: 4,
    start: [24, H - R],
    home: [26, 52],
    bugs: [
      [120, 24],
      [214, 60]
    ],
    parts: [
      { k: 'wall', x: 0, y: 52, w: 84, h: 12, label: 'Almost' },
      { k: 'pop', x: 70, y: 0, w: 14, h: 52, label: '' },
      { k: 'wall', x: 128, y: 104, w: 14, h: 66 },
      { k: 'btn', x: 180, y: 156, w: 48, h: 14, label: 'Go up' },
      { k: 'link', x: 88, y: 128, w: 32, h: 14, label: '#up' },
      { k: 'link', x: 186, y: 34, w: 36, h: 14, label: '#down' }
    ]
  }
];
