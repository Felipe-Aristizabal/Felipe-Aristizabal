// Draws the pictures as SVG. Letters are shapes from letters.json, so no font has to load.
import { readFileSync } from 'node:fs';

const readJson = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const alphabets = readJson('letters.json');
const icons = readJson('icons.json');

const INK = '#070707', CARBON = '#28231c', PLUM = '#513b3c', TAUPE = '#655356', WHITE = '#ffffff', SOFT = '#cfc4c0';
/** From no contributions to many: one colour that gets lighter. */
const LEVELS = { NONE: '#3b342c', FIRST_QUARTILE: '#75615f', SECOND_QUARTILE: '#a18b86', THIRD_QUARTILE: '#d0c0ba', FOURTH_QUARTILE: WHITE };
/** How far a line moves to the side for each pixel down, as in the pictures of the games. */
const LEAN = 0.2;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const round = (number) => Math.round(number * 100) / 100;
const picture = (width, height, content, view = `0 0 ${width} ${height}`) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${view}">${content}</svg>\n`;
const box = (x, y, width, height, color) => `<path fill="${color}" d="M${round(x)} ${round(y)}h${round(width)}v${round(height)}h${round(-width)}z"/>`;
const slantedBox = (x, y, width, height, color) => {
  const shift = height * LEAN;
  return `<path fill="${color}" d="M${round(x + shift)} ${round(y)}h${round(width)}l${round(-shift)} ${round(height)}h${round(-width)}z"/>`;
};

export function widthOf(words, size, style = 'text') {
  const { unitsPerEm, letters } = alphabets[style];
  return [...words].reduce((sum, letter) => sum + letters[letter][0], 0) * (size / unitsPerEm);
}

/** `y` is the line on which the letters stand. */
function write(words, x, y, size, { style = 'text', color = WHITE } = {}) {
  const { unitsPerEm, letters } = alphabets[style];
  const scale = size / unitsPerEm;
  let position = 0;
  const shapes = [...words].map((letter) => {
    const [width, shape] = letters[letter];
    const placed = shape && `<path transform="translate(${position})" d="${shape}"/>`;
    position += width;
    return placed;
  });
  return `<g fill="${color}" transform="translate(${round(x)} ${round(y)}) scale(${scale.toFixed(5)} -${scale.toFixed(5)})">${shapes.join('')}</g>`;
}

const icon = (name, x, y, size) => `<path fill="${WHITE}" transform="translate(${round(x)} ${round(y)}) scale(${round(size / 24)})" d="${icons[name]}"/>`;

/** Every tile is one day. A phone shows half a year, so the tiles stay large enough. */
export function drawYear({ weeks, totalContributions }, phone) {
  const shown = phone ? weeks.slice(-26) : weeks;
  const total = phone ? sumOf(shown) : totalContributions;
  const width = phone ? 312 : 846, side = phone ? 16 : 24, gridTop = 80;
  const shift = (width - 2 * side) * 0.026;
  const step = (width - 2 * side - shift) / shown.length;
  const tile = step - (phone ? 2 : 2.6), gridHeight = 7 * step;
  const height = Math.round(gridTop + gridHeight + 40);
  const xOf = (week, y) => side + week * step + (gridHeight - y) * LEAN;
  const days = shown.flatMap(({ contributionDays }, week) => contributionDays.map((day) => {
    const row = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    return slantedBox(xOf(week, (row + 1) * step), gridTop + row * step, tile, tile, LEVELS[day.contributionLevel]);
  }));
  const title = `${total.toLocaleString('en-US')} contributions`;
  const size = phone ? 26 : 32;
  const more = side + widthOf('Less', 13) + 8;
  const legend = write('Less', side, height - 16, 13, { color: SOFT })
    + Object.values(LEVELS).map((color, at) => slantedBox(more + at * 16, height - 26, 12, 12, color)).join('')
    + write('More', more + 5 * 16 + 8, height - 16, 13, { color: SOFT });
  return picture(width, height, box(0, 0, width, height, CARBON)
    + write(title, side, 40, size, { style: 'title' })
    + write(phone ? 'in half a year' : 'in the last year', side + widthOf(title, size, 'title') + 8, 40, phone ? 14 : 16, { color: SOFT })
    + monthNames(shown, (week) => xOf(week, 0), gridTop - 8) + days.join('') + legend);
}

const sumOf = (weeks) => weeks.flatMap((week) => week.contributionDays).reduce((sum, day) => sum + day.contributionCount, 0);

function monthNames(weeks, xOf, y) {
  const monthOf = (week) => Number(week.contributionDays[0].date.slice(5, 7)) - 1;
  return weeks.map((week, at) => {
    const starts = at > 0 && monthOf(week) !== monthOf(weeks[at - 1]);
    return starts && at < weeks.length - 1 ? write(MONTHS[monthOf(week)], xOf(at), y, 13, { color: SOFT }) : '';
  }).join('');
}

/** Every tile is one public project in which the tool was found. */
export function drawTools(tools, projectCount, phone) {
  const width = phone ? 312 : 846, side = phone ? 16 : 24, top = 64, row = phone ? 44 : 28;
  const height = top + tools.length * row + 16;
  const names = phone ? side : side + 208;
  const step = phone ? 24 : 32, tile = step - 4;
  const lines = tools.map(({ name, projects }, at) => {
    const y = top + at * row;
    const tiles = projects.map((_, index) => slantedBox(names + index * step, y + (phone ? 22 : 6), tile, 12, WHITE)).join('');
    const isShort = !phone && projects.length <= 3;
    const where = isShort ? projects.map((project) => project.split('/')[1]).join(', ') : String(projects.length);
    const count = write(where, names + projects.length * step + 8, y + (phone ? 33 : 17), 15, { color: SOFT });
    return write(name, side, y + (phone ? 16 : 17), 16) + tiles + count;
  });
  const size = phone ? 26 : 32, title = phone ? 'Tools in my code' : 'Tools in my public code';
  const note = phone ? `${projectCount} projects` : `one tile is one of ${projectCount} public projects`;
  return picture(width, height, box(0, 0, width, height, INK)
    + write(title, side, 40, size, { style: 'title' })
    + write(note, side + widthOf(title, size, 'title') + 8, 40, phone ? 14 : 16, { color: SOFT }) + lines.join(''));
}

/** One strip cut into equal parts, so that every part can be its own link. */
export function drawLinks(links, phone) {
  const width = phone ? 312 : 846, height = phone ? 64 : 52, part = width / links.length, shift = height * LEAN;
  const strip = box(0, 0, width, height, PLUM) + links.map(({ label, icon: name }, at) => {
    const last = at === links.length - 1, x = at === 0 ? -shift : at * part - shift / 2;
    const back = slantedBox(x, 0, last ? part + 2 * shift : (at + 1) * part - shift / 2 - x, height, at % 2 ? TAUPE : PLUM);
    const size = phone ? 13 : 17, words = widthOf(label, size);
    if (phone) return back + icon(name, at * part + part / 2 - 10, 10, 20) + write(label, at * part + (part - words) / 2, 50, size);
    const start = at * part + (part - words - 28) / 2;
    return back + icon(name, start, 16, 20) + write(label, start + 28, 32, size);
  }).join('');
  return links.map((_, at) => picture(round(part), height, strip, `${round(at * part)} 0 ${round(part)} ${height}`));
}

/** The empty space on top keeps the button away from the text above it. */
export function drawButton({ label, icon: name }) {
  const space = 8, height = 28, shift = height * LEAN, size = 14, start = 16, words = start + 24;
  const width = Math.ceil(words + widthOf(label, size) + 16);
  return picture(width, space + height, slantedBox(0, space, width - shift, height, PLUM)
    + icon(name, start, space + 6, 16) + write(label, words, space + 19, size));
}
