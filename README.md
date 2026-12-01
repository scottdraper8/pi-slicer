# pi-slicer

Workspace for Scott Draper's [Pi](https://pi.dev) packages. Each package is its own repository,
included here as a git submodule. This repository also contains the footer extension.

## Packages

| Package                                                    | Path                    | Purpose                                                   |
| ---------------------------------------------------------- | ----------------------- | --------------------------------------------------------- |
| [paneopticon](https://github.com/scottdraper8/paneopticon) | `packages/paneopticon`  | Long-lived child Pi sessions in live kitty and tmux panes |
| [pi-deny](https://github.com/scottdraper8/pi-deny)         | `packages/pi-deny`      | Repository path policy for Pi's tools and shell commands  |
| [rosetta-pi](https://github.com/scottdraper8/rosetta-pi)   | `packages/rosetta-pi`   | Claude Code, Codex, and Antigravity parity, goals, and session import |
| footer                                                     | `footer`                | Themed status footer with a live session-goal pill        |

## Setup

```sh
git clone --recurse-submodules git@github.com:scottdraper8/pi-slicer.git
cd pi-slicer
git submodule update --init --remote
```

`git submodule update --remote` moves each package to the head of its `main` branch; commit the
updated submodule pointers to record them here.

## Footer

The footer renders theme-colored pills for the working directory and branch, model, thinking level,
and context use. A right-aligned pill shows the session goal from rosetta-pi as `goal active 4m
12s`, `goal paused`, `goal completed`, or `goal cancelled`, and redraws when the displayed time
changes.

```sh
pi install git:github.com/scottdraper8/pi-slicer
```

The footer may be replaced by a published footer package such as
[pi-powerline-footer](https://github.com/nicobailon/pi-powerline-footer).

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
