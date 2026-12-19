// The questions. All are original, and all figures are invented for practice.
// To add a mock, copy one block in MOCKS and change it.
var INK = '#191919', SOFT = '#555', GRID = '#dcdcdc';
var COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'];

function svg(w, h, label, body) {
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + label + '" font-family="Arial, sans-serif" font-size="14" fill="' + INK + '">' + body + '</svg>';
}
function txt(x, y, s, extra) { return '<text x="' + x + '" y="' + y + '" ' + (extra || '') + '>' + s + '</text>'; }
function legend(names, y, w) {
  var widths = names.map(function (n) { return 26 + n.length * 7.6 + 18; });
  var x = (w - widths.reduce(function (a, b) { return a + b; }, 0)) / 2 + 8;
  return names.map(function (n, i) {
    var out = '<rect x="' + x + '" y="' + (y - 11) + '" width="13" height="13" rx="2" fill="' + COLORS[i] + '"/>' + txt(x + 20, y, n);
    x += widths[i];
    return out;
  }).join('');
}
function axis(o, X0, X1, Y) {
  var s = '';
  for (var v = 0; v <= o.max; v += o.step) {
    s += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="' + (v ? GRID : '#888') + '"/>' +
      txt(X0 - 9, Y(v) + 5, v, 'text-anchor="end" fill="' + SOFT + '"');
  }
  return s + txt(18, 190, o.unit, 'text-anchor="middle" fill="' + SOFT + '" transform="rotate(-90 18 190)"');
}
function seriesNames(o) { return o.series.map(function (r) { return r[0]; }); }
function lineChart(o) {
  var Y = function (v) { return 340 - v / o.max * 290; }, X = function (i) { return 85 + i * 520 / (o.cats.length - 1); };
  var s = txt(320, 24, o.title, 'text-anchor="middle" font-weight="bold" font-size="15"') + axis(o, 65, 625, Y);
  o.cats.forEach(function (c, i) { s += txt(X(i), 364, c, 'text-anchor="middle" fill="' + SOFT + '"'); });
  o.series.forEach(function (r, k) {
    s += '<polyline fill="none" stroke="' + COLORS[k] + '" stroke-width="2.5" stroke-linejoin="round" points="' + r[1].map(function (v, i) { return X(i) + ',' + Y(v); }).join(' ') + '"/>';
    r[1].forEach(function (v, i) { s += '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="5" fill="' + COLORS[k] + '" stroke="#fff" stroke-width="2"/>'; });
  });
  return svg(640, 420, o.title, s + legend(seriesNames(o), 402, 640));
}
function barChart(o) {
  var Y = function (v) { return 340 - v / o.max * 290; }, band = 560 / o.cats.length, n = o.series.length;
  var s = txt(320, 24, o.title, 'text-anchor="middle" font-weight="bold" font-size="15"') + axis(o, 65, 625, Y);
  o.cats.forEach(function (c, i) {
    var mid = 65 + band * (i + .5);
    s += txt(mid, 364, c, 'text-anchor="middle" fill="' + SOFT + '"');
    o.series.forEach(function (r, k) {
      var x = mid + (k - n / 2) * 26 + 1, y = Y(r[1][i]);
      s += '<path fill="' + COLORS[k] + '" d="M' + x + ' 340V' + (y + 4) + 'q0-4 4-4h16q4 0 4 4V340z"/>';
    });
  });
  return svg(640, 420, o.title, s + legend(seriesNames(o), 402, 640));
}
function pies(o) {
  var s = '';
  o.series.forEach(function (r, k) {
    var cx = o.series.length === 1 ? 320 : 165 + k * 310, cy = 185, a = -Math.PI / 2, R = 108;
    s += txt(cx, 26, r[0], 'text-anchor="middle" font-weight="bold" font-size="16"');
    r[1].forEach(function (v, i) {
      var b = a + v / 100 * 2 * Math.PI, m = (a + b) / 2;
      var p = function (t, d) { return (cx + Math.cos(t) * d).toFixed(1) + ' ' + (cy + Math.sin(t) * d).toFixed(1); };
      s += '<path fill="' + COLORS[i] + '" stroke="#fff" stroke-width="2" d="M' + cx + ' ' + cy + 'L' + p(a, R) + 'A' + R + ' ' + R + ' 0 ' + (v > 50 ? 1 : 0) + ' 1 ' + p(b, R) + 'z"/>';
      s += txt((cx + Math.cos(m) * (R + 21)).toFixed(1), (cy + Math.sin(m) * (R + 19) + 5).toFixed(1), v + '%', 'text-anchor="middle"');
      a = b;
    });
  });
  return svg(640, 370, o.title, s + legend(o.cats, 352, 640));
}
// A chart's numbers as rows. The first row is the header.
function rowsOf(o) {
  return [[''].concat(seriesNames(o))].concat(o.cats.map(function (c, i) {
    return [c].concat(o.series.map(function (r) { return r[1][i]; }));
  }));
}
function tableHTML(rows) {
  return '<div class="tablewrap"><table class="data"><thead><tr>' + rows[0].map(function (c) { return '<th scope="col">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
    rows.slice(1).map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
}

/* ---------- Process diagram ---------- */
function oliveOil() {
  var L = 'stroke="#333" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"', N = 'fill="none" ' + L;
  function olives(pts) { return pts.map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="6" ry="8" fill="#7d9147" stroke="#333"/>'; }).join(''); }
  var icons = [
    '<path d="M-5 40V5h10v35z" fill="#a87b52" ' + L + '/><circle cx="0" cy="-12" r="31" fill="#c3d3a1" ' + L + '/>' + olives([[-14, -18], [4, -26], [15, -6], [-6, 2]]),
    '<path d="M-38 -5h76l-9 42h-58z" fill="#cfe6f5" ' + L + '/>' + olives([[-16, 12], [0, 18], [16, 11]]) + '<path d="M-18-38v18M0-38v18M18-38v18" stroke="#257de0" stroke-width="3" stroke-dasharray="6 5"/>',
    '<circle cx="-19" cy="4" r="18" fill="#ddd" ' + L + '/><circle cx="19" cy="4" r="18" fill="#ddd" ' + L + '/>' + olives([[-8, -28], [8, -30]]) + '<path d="M-22 37q22-15 44 0z" fill="#7d9147" ' + L + '/>',
    '<path d="M-36-12h72v30q0 18-18 18h-36q-18 0-18-18z" fill="#b9c48a" ' + L + '/><path d="M0-38v52M-20 14h40M-20 7v14M20 7v14" ' + N + '/>',
    '<path d="M-38-20h76v40h-76z" fill="#ddd" ' + L + '/><path d="M-12-9a13 13 0 1 1-1 17M-12-9l-2-8M-12-9l9-1" ' + N + '/><path d="M-25 20v16M25 20v16" ' + N + '/>',
    '<path d="M-26-26v54q0 10 26 10t26-10v-54" fill="#e8e8e8" ' + L + '/><path d="M-20 2v24q0 7 20 7t20-7V2z" fill="#e9c94f"/><ellipse cx="0" cy="-26" rx="26" ry="9" fill="#f7f7f7" ' + L + '/>',
    [-24, 0, 24].map(function (x) { return '<path d="M' + (x - 4) + '-34h8v16q6 4 6 12v42h-20v-42q0-8 6-12z" fill="#e9c94f" ' + L + '/><path d="M' + (x - 7) + ' 8h14v14h-14z" fill="#fff" stroke="#333"/>'; }).join('')
  ];
  var t = [['1. Harvesting', 'by hand or machine', '(October to December)'], ['2. Washing', 'leaves and stones', 'removed'], ['3. Crushing', 'olives ground', 'into a paste'], ['4. Mixing', '30 to 40 minutes', 'at 27°C'],
    ['5. Separating', 'in a spinning machine', ''], ['6. Filtering and storing', 'in steel tanks', '(up to 12 months)'], ['7. Bottling', 'dark glass bottles,', 'then sent to shops']];
  var pos = [[95, 70], [285, 70], [475, 70], [665, 70], [665, 290], [400, 290], [135, 290]];
  var ar = function (d) { return '<path d="' + d + '" fill="none" stroke="#555" stroke-width="2.5" marker-end="url(#ah)"/>'; };
  var s = '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#555"/></marker></defs>';
  pos.forEach(function (p, i) {
    s += '<g transform="translate(' + p[0] + ' ' + p[1] + ')">' + icons[i] + '</g>' + txt(p[0], p[1] + 62, t[i][0], 'text-anchor="middle" font-weight="bold"') +
      txt(p[0], p[1] + 80, t[i][1], 'text-anchor="middle"') + txt(p[0], p[1] + 98, t[i][2], 'text-anchor="middle"');
  });
  s += ar('M145 70H230') + ar('M338 70H420') + ar('M528 70H612') + ar('M665 178V240') + ar('M612 290H446') + ar('M352 290H195');
  s += txt(528, 280, 'oil', 'text-anchor="middle"') + ar('M645 380L590 415') + ar('M685 380V415');
  s += txt(570, 435, 'water (removed)', 'text-anchor="middle"') + txt(690, 435, 'solid waste', 'text-anchor="middle"') + txt(690, 452, '(used as fuel)', 'text-anchor="middle"');
  return svg(760, 465, 'Seven stages in the production of olive oil', s);
}

/* ---------- Maps ---------- */
function village() {
  function trees(a) { return a.map(function (p) { return '<path d="M' + p[0] + ' ' + (p[1] + 12) + 'v8" stroke="#6b4a2b" stroke-width="3"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="12" fill="#86a86a"/>'; }).join(''); }
  function houses(a) { return a.map(function (p) { return '<path d="M' + p[0] + ' ' + p[1] + 'l12-11 12 11v14h-24z" fill="#e8c9a8" stroke="#333"/>'; }).join(''); }
  function box(x, y, w, h, c, a, b) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '" stroke="#333"/>' + txt(x + w / 2, y + h / 2 + (b ? -3 : 5), a, 'text-anchor="middle"') + (b ? txt(x + w / 2, y + h / 2 + 14, b, 'text-anchor="middle"') : '');
  }
  function base(title, inside) {
    return svg(640, 370, title, txt(320, 20, title, 'text-anchor="middle" font-weight="bold" font-size="16"') +
      '<rect x="10" y="32" width="620" height="328" fill="#f3f5ea" stroke="#333"/>' +
      '<path d="M10 300Q160 275 320 300T630 295V340Q480 350 320 342T10 342z" fill="#b5d9ee"/>' + txt(90, 325, 'River', 'font-style="italic"') +
      '<path d="M10 185H630" stroke="#bbb" stroke-width="24"/>' + txt(75, 190, 'Main road', 'text-anchor="middle"') + inside +
      '<path d="M605 82V48m-6 9l6-10 6 10" fill="none" stroke="#333" stroke-width="2"/>' + txt(605, 98, 'N', 'text-anchor="middle" font-weight="bold"'));
  }
  var oldHouses = houses([[400, 80], [440, 80], [480, 80], [400, 135], [440, 135], [480, 135], [520, 135]]) + txt(460, 62, 'Houses', 'text-anchor="middle"');
  var school = box(430, 215, 110, 48, '#fff', 'Primary', 'school');
  var a = base('Stanbrook in 1995',
    '<rect x="25" y="45" width="235" height="115" fill="#dbe8cb"/>' + trees([[45, 65], [85, 60], [125, 68], [165, 60], [205, 66], [240, 62], [45, 125], [85, 135], [125, 128], [165, 136], [205, 128], [240, 134]]) + txt(142, 102, 'Woodland', 'text-anchor="middle"') +
    box(290, 115, 70, 42, '#fff', 'Shop') + oldHouses +
    '<rect x="25" y="210" width="360" height="66" fill="#efe0a6" stroke="#333"/>' + txt(205, 248, 'Farmland', 'text-anchor="middle"') + school);
  var b = base('Stanbrook today',
    '<rect x="25" y="45" width="110" height="115" fill="#dbe8cb"/>' + trees([[45, 65], [85, 60], [118, 66], [45, 130], [85, 136], [118, 130]]) + txt(80, 102, 'Woodland', 'text-anchor="middle"') +
    box(150, 60, 105, 95, '#fff', 'Hotel') + box(275, 115, 105, 42, '#fff', 'Supermarket') + box(275, 60, 105, 46, '#e3e3e3', 'Car park') + oldHouses +
    '<rect x="25" y="210" width="360" height="66" fill="#f6ead9" stroke="#333"/>' + houses([[40, 226], [75, 226], [110, 226], [145, 226], [40, 256], [75, 256], [110, 256], [145, 256], [345, 226], [345, 256]]) +
    txt(258, 240, 'New housing', 'text-anchor="middle"') + txt(258, 257, 'estate', 'text-anchor="middle"') + school +
    '<path d="M585 197V350" stroke="#8d6b4a" stroke-width="9"/>' + txt(573, 284, 'Footbridge', 'text-anchor="end"'));
  return '<div class="stack">' + a + b + '</div>';
}

var SUMMARISE = 'Summarise the information by selecting and reporting the main features, and make comparisons where relevant.';
var news = { title: 'Main source of news, 2000 to 2020', unit: '% of adults', max: 60, step: 10, cats: ['2000', '2005', '2010', '2015', '2020'],
  series: [['Television', [52, 50, 44, 36, 28]], ['Newspapers', [30, 25, 17, 10, 6]], ['Radio', [14, 13, 11, 9, 8]], ['Online', [4, 12, 28, 45, 58]]] };
var leisure = { title: 'Hours per week spent on leisure activities, 2022', unit: 'Hours per week', max: 16, step: 2, cats: ['Watching TV', 'Socialising', 'Sport', 'Reading', 'Gaming'],
  series: [['Men', [14, 7, 6, 3, 9]], ['Women', [12, 9, 4, 5, 5]]] };
var power = { title: 'Electricity generation by source, 2000 and 2020', cats: ['Coal', 'Gas', 'Nuclear', 'Hydro', 'Wind and solar'],
  series: [['2000', [48, 22, 18, 8, 4]], ['2020', [17, 31, 14, 9, 29]]] };
var bikes = [['City', 'Year opened', 'Docking stations', 'Bicycles', 'Trips per day', 'Average trip (minutes)'],
  ['City A', '2007', '1,200', '14,500', '85,000', '17'], ['City B', '2010', '780', '11,000', '31,000', '21'], ['City C', '2013', '610', '10,200', '62,000', '14'], ['City D', '2018', '150', '1,800', '3,600', '28']];

var visitors = { title: 'Visitors to a city museum, 2005 to 2025', unit: 'Visitors (thousands)', max: 500, step: 100, cats: ['2005', '2010', '2015', '2020', '2025'],
  series: [['Visitors (thousands)', [210, 260, 340, 180, 420]]] };
var origin = { title: 'Where visitors came from in 2025', cats: ['Same city', 'Rest of country', 'Europe', 'Asia', 'Elsewhere'],
  series: [['Where visitors came from, 2025', [35, 25, 22, 12, 6]]] };
var museumRows = [['Measure', 'Value']].concat(visitors.cats.map(function (c, i) { return ['Visitors in ' + c + ' (thousands)', visitors.series[0][1][i]]; }),
  origin.cats.map(function (c, i) { return ['From ' + c.toLowerCase() + ', 2025 (%)', origin.series[0][1][i]]; }));

// Add new mocks at the end of this list. The home page shows the newest first.
var MOCKS = [
  { id: 'm1',
    t1: { kind: 'Line graph', prompt: 'The graph below shows the main source of news for adults in one country between 2000 and 2020.', ask: SUMMARISE, figure: lineChart(news), rows: rowsOf(news),
      points: ['Overview: online news grew sharply while the other three sources all declined.', 'Online rose from 4% to 58% and finished as the most common source.', 'Television fell from 52% to 28%, and online passed it between 2010 and 2015.', 'Newspapers had the steepest relative fall, from 30% to 6%.', 'Radio changed least, slipping from 14% to 8%.'] },
    t2: { kind: 'Opinion', topic: 'Some people believe that university education should be free for every student, whatever their family income.', ask: 'To what extent do you agree or disagree?',
      points: ['Your position is clear in the introduction and stays the same throughout.', 'You deal with “every student, whatever their family income”, not just free education in general.', 'You address cost: who pays, and what else the money could fund.', 'Each main idea has an explanation and a specific example.'] } },
  { id: 'm2',
    t1: { kind: 'Bar chart', prompt: 'The chart below shows the average number of hours per week that men and women in one country spent on five leisure activities in 2022.', ask: SUMMARISE, figure: barChart(leisure), rows: rowsOf(leisure),
      points: ['Overview: watching TV was the most popular activity for both, but preferences differed elsewhere.', 'TV took 14 hours for men and 12 for women.', 'Gaming had the widest gap: 9 hours for men against 5 for women.', 'Women spent 2 hours more than men on both socialising and reading.', 'Reading was lowest for men (3 hours), while sport was lowest for women (4 hours).'] },
    t2: { kind: 'Discuss both views', topic: 'Some people think that children should begin learning a foreign language at primary school. Others believe it is better to wait until secondary school.', ask: 'Discuss both these views and give your own opinion.',
      points: ['Both views are developed, with roughly equal care.', 'Your own opinion is stated, not just implied.', 'You compare the two ages directly, for example pronunciation early against study skills later.', 'Each main idea has an explanation and a specific example.'] } },
  { id: 'm3',
    t1: { kind: 'Process diagram', prompt: 'The diagram below shows how olive oil is produced.', ask: SUMMARISE, figure: oliveOil(),
      desc: 'Stages: 1 harvesting by hand or machine, October to December; 2 washing, with leaves and stones removed; 3 crushing into a paste; 4 mixing for 30 to 40 minutes at 27°C; 5 separating in a spinning machine into oil, water (removed) and solid waste (used as fuel); 6 filtering and storing in steel tanks for up to 12 months; 7 bottling in dark glass, then sent to shops.',
      points: ['Overview: a linear, seven-stage process from harvesting to bottling.', 'All seven stages appear, in order.', 'You mostly use the passive (“the olives are crushed”).', 'Key details are included: 30 to 40 minutes, 27°C, up to 12 months.', 'You explain what happens to the water and the solid waste.'] },
    t2: { kind: 'Causes and solutions', topic: 'In many countries, large amounts of food that is still safe to eat are thrown away every day.', ask: 'Why does this happen? What can be done to reduce the problem?',
      points: ['Both questions are answered, with at least one developed paragraph each.', 'Each solution matches a cause you described.', 'You say who should act: shops, households or governments.', 'Each main idea has an explanation and a specific example.'] } },
  { id: 'm4',
    t1: { kind: 'Maps', prompt: 'The maps below show the village of Stanbrook in 1995 and today.', ask: SUMMARISE, figure: village(),
      desc: '1995: woodland in the north-west, a shop just north of the main road, houses in the north-east, farmland south-west of the road, a primary school in the south-east, a river along the south. Today: the eastern part of the woodland is a hotel; the shop is now a supermarket with a car park to its north; the farmland is a housing estate; a footbridge crosses the river in the south-east; the original houses, school, road and river are unchanged.',
      points: ['Overview: the village became more built-up, losing much of its woodland and all of its farmland.', 'The farmland was replaced by a housing estate.', 'The eastern part of the woodland was cleared for a hotel.', 'The shop became a supermarket with a car park, and a footbridge was built.', 'You mention what stayed the same: the school, original houses, road and river.', 'You use location language and suitable tenses.'] },
    t2: { kind: 'Advantages and disadvantages', topic: 'An increasing number of people work from home and rarely meet their colleagues in person.', ask: 'Do the advantages of this development outweigh the disadvantages?',
      points: ['You answer “outweigh” directly and say which side is stronger.', 'Both advantages and disadvantages are covered.', 'You deal with rarely meeting colleagues, not only with saving travel time.', 'Each main idea has an explanation and a specific example.'] } },
  { id: 'm5',
    t1: { kind: 'Pie charts', prompt: 'The charts below show how electricity was generated in one country in 2000 and 2020.', ask: SUMMARISE, figure: pies(power), rows: rowsOf(power),
      points: ['Overview: coal lost its dominance, while wind and solar grew to become a major source.', 'Coal fell from 48% to 17%, roughly a third of its earlier share.', 'Wind and solar rose about sevenfold, from 4% to 29%.', 'Gas rose from 22% to 31% and became the largest source.', 'Nuclear and hydro changed little (18% to 14%, and 8% to 9%).'] },
    t2: { kind: 'Two-part question', topic: 'In many countries, more and more young adults are choosing to live alone.', ask: 'Why is this happening? Do you think it is a positive or a negative development?',
      points: ['Both questions are fully answered.', 'You clearly say whether it is positive or negative overall.', 'Your reasons fit young adults in particular.', 'Each main idea has an explanation and a specific example.'] } },
  { id: 'm6',
    t1: { kind: 'Table', prompt: 'The table below gives information about bicycle-sharing schemes in four cities.', ask: SUMMARISE, figure: tableHTML(bikes), rows: bikes, isTable: true,
      points: ['Overview: the oldest scheme, City A, was the largest and busiest; the newest, City D, was the smallest.', 'City A led on stations (1,200), bicycles (14,500) and daily trips (85,000).', 'City C had fewer bicycles than City B but twice as many daily trips (62,000 against 31,000).', 'City D had the fewest trips (3,600) but the longest average trip (28 minutes).', 'City C had the shortest average trip, at 14 minutes.'] },
    t2: { kind: 'Opinion', topic: 'Some people say that the best way to reduce traffic in cities is to make public transport free.', ask: 'To what extent do you agree or disagree?',
      points: ['You address “the best way” by comparing free transport with at least one alternative.', 'Your position is clear and consistent.', 'You consider how free transport would be paid for, or whether price is the real barrier.', 'Each main idea has an explanation and a specific example.'] } },
  { id: 'm7',
    t1: { kind: 'Mixed charts', prompt: 'The bar chart below shows the number of visitors to a city museum between 2005 and 2025, and the pie chart shows where visitors came from in 2025.', ask: SUMMARISE, figure: '<div class="stack">' + barChart(visitors) + pies(origin) + '</div>', rows: museumRows,
      points: ['Overview: visitor numbers doubled despite a sharp fall in 2020, and most visitors in 2025 were from within the country.', 'Visitors rose from 210,000 in 2005 to 340,000 in 2015.', 'The figure nearly halved to 180,000 in 2020, then reached a high of 420,000 in 2025.', 'The same city (35%) and the rest of the country (25%) together made up 60%.', 'Europe (22%) supplied almost twice the share of Asia (12%).', 'Both charts are covered, each with its own figures.'] },
    t2: { kind: 'Positive or negative development', topic: 'More and more people are buying goods online rather than in local shops.', ask: 'Is this a positive or a negative development?',
      points: ['You say clearly whether it is positive or negative and keep that view.', 'You compare online buying with local shops, not just describe online buying.', 'You consider effects on more than one group, such as buyers, shop workers or towns.', 'Each main idea has an explanation and a specific example.'] } }
];
