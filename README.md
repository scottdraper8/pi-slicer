# pi-slicer

Workspace for Scott Draper's [Pi](https://pi.dev) packages. Each package is its own repository,
included here as a git submodule.

## Packages

| Package                                                    | Path                    | Purpose                                                   |
| ---------------------------------------------------------- | ----------------------- | --------------------------------------------------------- |
| [paneopticon](https://github.com/scottdraper8/paneopticon) | `packages/paneopticon`  | Long-lived child Pi sessions in live kitty and tmux panes |
| [pi-deny](https://github.com/scottdraper8/pi-deny)         | `packages/pi-deny`      | Repository path policy for Pi's tools and shell commands  |
| [rosetta-pi](https://github.com/scottdraper8/rosetta-pi)   | `packages/rosetta-pi`   | Claude Code, Codex, and Antigravity parity, goals, and session import |

## Setup

```sh
git clone --recurse-submodules git@github.com:scottdraper8/pi-slicer.git
cd pi-slicer
git submodule update --init --remote
```

`git submodule update --remote` moves each package to the head of its `main` branch; commit the
updated submodule pointers to record them here.

## Development

Requires Node.js 22.19 or later, pnpm 12.18.0, pre-commit 4.7.0, and unstale.

```sh
pnpm install
pre-commit install
pnpm run check
```

Each submodule has its own toolchain, hooks, and CI; run the same commands inside a package
directory to work on it.

## License

[AGPL-3.0-only](LICENSE)
