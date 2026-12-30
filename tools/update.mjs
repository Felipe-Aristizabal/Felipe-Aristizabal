// Draws the graphs and links of the profile page into img/.
// Everything is read and drawn first. If one step fails, nothing is written and the old pictures stay.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { drawButton, drawLinks, drawTools, drawYear } from './draw.mjs';
import { findTools, readContributions, readProjects } from './read-github.mjs';

const settings = JSON.parse(readFileSync(new URL('settings.json', import.meta.url), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error('Set GITHUB_TOKEN first');

const [year, projects] = await Promise.all([readContributions(settings.login, token), readProjects(settings, token)]);
const tools = findTools(settings.tools, projects).filter((tool) => tool.projects.length > 0);
if (year.weeks.length < 52 || year.totalContributions === 0) throw new Error('The year is not complete');
if (tools.length === 0) throw new Error('No tools were found');
tools.sort((one, other) => other.projects.length - one.projects.length);

const pictures = new Map();
for (const phone of [false, true]) {
  const ending = phone ? '-phone' : '';
  pictures.set(`year${ending}`, drawYear(year, phone));
  pictures.set(`tools${ending}`, drawTools(tools, projects.length, phone));
  drawLinks(settings.links, phone).forEach((drawing, at) => pictures.set(`link-${nameOf(settings.links[at])}${ending}`, drawing));
}
for (const button of settings.buttons) pictures.set(`button-${button.file}`, drawButton(button));

const folder = new URL('../img/', import.meta.url);
mkdirSync(folder, { recursive: true });
for (const [name, drawing] of pictures) writeFileSync(new URL(`${name}.svg`, folder), drawing);
for (const tool of tools) console.log(`${tool.projects.length} ${tool.name}: ${tool.projects.join(', ')}`);
console.log(`${year.totalContributions} contributions, ${pictures.size} pictures`);

function nameOf({ label }) {
  return label.toLowerCase().replace('.', '');
}
