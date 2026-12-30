# The tool behind the graphs

It reads public facts from GitHub and draws the graphs, links and buttons of the [profile page](../README.md) as SVG files in `img/`. No outside service, no packages, and no font to load.

- **Tools in my public code**: it opens every public project and looks for the files that prove a tool, such as `ProjectVersion.txt` for Unity or `pyproject.toml` for PyTorch. The rules are in [settings.json](settings.json).
- **Contributions**: the same numbers that GitHub shows on the profile.
- **If GitHub gives an error, nothing is written.** The page keeps its last good pictures.

Run it with Node 20 or newer and a GitHub token:

```sh
GITHUB_TOKEN=... node tools/update.mjs
```

The letters are outlines of [Saira](https://github.com/Omnibus-Type/Saira) by Omnibus-Type (SIL Open Font License 1.1). The brand icons come from [Simple Icons](https://simpleicons.org) (CC0).
