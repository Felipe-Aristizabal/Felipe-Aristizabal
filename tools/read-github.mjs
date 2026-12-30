// Reads public facts from GitHub: the contributions of a year and the tools inside each project.
const API = 'https://api.github.com';
const FILES_THAT_NAME_TOOLS = /(^|\/)(Packages\/manifest\.json|requirements\.txt|pyproject\.toml|[^/]+\.ipynb)$/;

async function ask(path, token, options = {}) {
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...options.headers };
  const answer = await fetch(API + path, { ...options, headers });
  if (!answer.ok) throw new Error(`GitHub answered ${answer.status} for ${path}`);
  return answer;
}

export async function readContributions(login, token) {
  const query = `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
    totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } } } }`;
  const answer = await ask('/graphql', token, { method: 'POST', body: JSON.stringify({ query, variables: { login } }) });
  const { data, errors } = await answer.json();
  if (errors) throw new Error(errors[0].message);
  return data.user.contributionsCollection.contributionCalendar;
}

export async function readProjects({ login, skip, alsoWorkedOn }, token) {
  const own = await (await ask(`/users/${login}/repos?per_page=100&type=owner`, token)).json();
  const chosen = own.filter((repo) => !repo.fork && !repo.private && !skip.includes(repo.full_name));
  const all = [...chosen.map((repo) => ({ name: repo.full_name })), ...alsoWorkedOn];
  return Promise.all(all.map((project) => readProject(project, token)));
}

async function readProject({ name, branch = 'HEAD' }, token) {
  const [languages, { tree }] = await Promise.all([
    ask(`/repos/${name}/languages`, token).then((answer) => answer.json()),
    ask(`/repos/${name}/git/trees/${branch}?recursive=1`, token).then((answer) => answer.json()),
  ]);
  const files = tree.map((entry) => entry.path);
  const texts = await Promise.all(files.filter((file) => FILES_THAT_NAME_TOOLS.test(file)).map((file) => readText(name, branch, file, token)));
  return { name, languages: Object.keys(languages), files, text: texts.join('\n') };
}

async function readText(name, branch, file, token) {
  const path = file.split('/').map(encodeURIComponent).join('/');
  const headers = { Accept: 'application/vnd.github.raw+json' };
  return (await ask(`/repos/${name}/contents/${path}?ref=${branch}`, token, { headers })).text();
}

/** The projects in which each tool of settings.json was found. */
export function findTools(tools, projects) {
  const uses = (tool, project) =>
    (tool.file && project.files.some((file) => file.endsWith(tool.file))) ||
    (tool.languages && tool.languages.some((language) => project.languages.includes(language))) ||
    (tool.mentions && new RegExp(tool.mentions, 'i').test(project.text));
  return tools.map((tool) => ({ name: tool.name, projects: projects.filter((project) => uses(tool, project)).map((project) => project.name) }));
}
