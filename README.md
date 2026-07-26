# LOTUSim UI — frontend

A browser map view of a running LOTUSim simulation: where each vessel is, where it
has been, and controls to spawn vessels, edit scenarios and launch them.

It talks to nothing but [LOTUSim-UI-backend](https://github.com/naval-group/LOTUSim-UI-backend).
The backend is the piece that speaks ROS 2. If you would rather not use this UI at
all, drive the backend's REST API or the ROS 2 topics directly.

## What runs where

Three processes, and you need all three to see a moving vessel:

| process | port | started by | without it |
| --- | --- | --- | --- |
| this frontend | 5173 | `bun run dev` | nothing to open |
| UI backend | 5000 | `npx ts-node src/main.ts` | page loads, every panel empty |
| LOTUSim simulation | — | `lotusim run` | page works, no vessels to show |

The frontend never contacts the simulation directly, so starting them in any order
is fine — the feed reconnects on its own.

## Launching it

### Once, per clone

```shell
# frontend — bun
bun install

# backend, in its own clone — npm, see below
cd ../LOTUSim-UI-backend
npm install
npx generate-ros-messages      # needs ROS 2 sourced; see the backend README
```

`generate-ros-messages` writes the ROS message bindings the backend imports. Skip
it and the backend dies on startup with a missing-module error that says nothing
about ROS.

The two halves use different installers on purpose: the backend depends on
`rclnodejs`, a native addon whose install drives that generator, and that has not
been verified under bun. Only the frontend moved.

### Every session — two terminals

**Terminal 1, the backend.** It needs ROS 2 and the LOTUSim workspace on its
environment, so source them first:

```shell
source /opt/ros/jazzy/setup.bash              # humble on Ubuntu 22.04
source "$LOTUSIM_WS/install/setup.bash"
cd path/to/LOTUSim-UI-backend
npx ts-node src/main.ts
```

It prints `Express & WebSocket server running on http://localhost:5000`.

Two environment variables are worth knowing:

- `PORT` — where it listens. Default 5000. On macOS, AirPlay Receiver already holds
  5000; use another port here and enter it in the sidebar rather than editing any
  default.
- `WS_BROADCAST_MS` — how often vessel positions are pushed. Default 2000, which is
  too coarse to watch anything manoeuvre: a vessel at 0.35 m/s moves 70 cm between
  frames and a tack is over before the next one arrives. Use `WS_BROADCAST_MS=200`
  when you are watching a run.

**Terminal 2, the frontend.** No ROS, no special environment:

```shell
bun run dev
```

Open the URL it prints (http://localhost:5173). If 5173 is taken, vite silently
picks 5174 — read the line it prints rather than assuming.

**Then start a simulation** with `lotusim run`, or launch a scenario from the
sidebar once the backend is up.

### Getting `lotusim` onto your PATH

`lotusim` is a script in the LOTUSim clone, not an installed binary, and nothing
adds it to your shell for you — no install step writes to `~/.bashrc`, on purpose.
Source the regatta environment, which puts it there along with ROS 2, the workspace
overlay and tab completion:

```shell
cd path/to/LOTUSim-regatta && . ./env.sh
lotusim --help
```

Sourcing is idempotent, and it exports nothing permanent — a new terminal needs it
again. Without that repo, the equivalent by hand:

```shell
export LOTUSIM_WS="$HOME/lotusim_ws"
export PATH="$LOTUSIM_WS/src/LOTUSim/launch:$PATH"
source /opt/ros/jazzy/setup.bash          # humble on Ubuntu 22.04
source "$LOTUSIM_WS/install/setup.bash"
```

`lotusim --help` lists `install`, `clean`, `build`, `clean_build`, `doc`, `ui` and
`run`. It also accepts `install_lotus` and `install_ui`, which the help does not
mention.

### Pointing the UI at the backend

The server address and the instance name live in the sidebar, not in any config
file, and are kept in `localStorage` — so they survive a refresh and you set them
once per browser. Defaults are `localhost:5000` and instance `lotusim`.

The dot at the right of the header is the websocket feed:

| dot | meaning |
| --- | --- |
| grey, "connecting" | first attempt in flight |
| green, "live" | socket open — an empty map here means an empty simulation, not a broken UI |
| amber, "reconnecting" | retrying, backing off 1 → 2 → 4 → 8 s |
| red, "offline" | still retrying every 15 s; the backend is most likely not running |

### One command instead of two: `lotusim ui`

The LOTUSim launcher starts both processes and stops both on Ctrl+C:

```shell
lotusim ui                      # or: PORT=5099 lotusim ui
```

It needs the two clones to be reachable at the paths it expects — a symlink is
enough, and this is the only setup step:

```shell
ln -s /path/to/LOTUSim-UI-backend  "$LOTUSIM_WS/src/LOTUSim-UI-backend"
ln -s /path/to/LOTUSim-UI-frontend "$LOTUSIM_WS/src/LOTUSim-UI-frontend"
```

Both repositories carry a `COLCON_IGNORE` marker, because `$LOTUSIM_WS/src` is a
colcon workspace: without it colcon walks `node_modules` and adopts the CMake-based
native addons in there (`nan`, `bare-fs`, `bare-path`, `bare-url`) as workspace
packages, then tries to build them.

Two caveats. It runs `npm run dev`, not bun — harmless, the script is the same. And
on stock upstream its environment check demands nvm at `$HOME/.nvm/nvm.sh` and
refuses to start when node came from anywhere else, and its shutdown signals the
`npx`/`npm` wrappers rather than the servers under them, leaving a process holding
its port. Both are fixed in this lab's LOTUSim fork and proposed upstream; until
that lands, two terminals is the reliable path on an unpatched launcher.

## Docker

```shell
docker build -t lotusim-frontend .
docker run --rm -p 8080:80 lotusim-frontend
```

This serves the production build through nginx on port 8080, with a
`try_files … /index.html` fallback so client-side routes work on reload. The
container holds no backend address: it is baked into nothing, so set it in the
sidebar as usual.

`LOTUSim/docker/docker-compose.yml` also composes the two UI services with the
simulation, but note it publishes the backend on `3000:3000` while the backend
listens on 5000 — that mapping is wrong upstream and the service is unreachable
as written.

## When the map stays empty

Work down this list; it is ordered by how often each one is the answer.

1. **Header dot red or amber** → the backend is not running, or the sidebar address
   is wrong. Check `curl http://localhost:5000/instances`.
2. **Dot green, still no vessels** → the socket is open but the simulation has no
   vessels, or the sidebar's instance name does not match the running one. The
   instance selector lists what the backend can see.
3. **Vessels listed but not on the map** → they are being reported without a
   `geoPoint`. The list shows "Position unavailable" for those.
4. **Positions frozen** → look at the dot before suspecting the map. A live feed
   with unchanging positions means the simulation is paused or the vessels are not
   being driven.

## Three calls that answer 404

Verified against a running backend: `src/services/api.ts` asks for routes the backend
does not declare, so these actions fail silently from the UI.

| the UI calls | the backend serves |
| --- | --- |
| `POST /instances` | `POST /instance` |
| `DELETE /instances/:name` | `DELETE /instance/:name` |
| `DELETE /model` with the name in the body | `DELETE /model/:name` |

So creating an instance, deleting an instance and deleting a model do nothing.
Everything the map and the scenario editor need is unaffected. Fixing it means
picking one spelling on both sides, which is a change worth agreeing with upstream
rather than diverging on.

## Development

```shell
bun run dev            # dev server, hot reload
bun run build          # production build into dist/
bun run type-check     # tsc --noEmit
bun run lint           # eslint
bun run test           # vitest, watch mode
bun run test --run     # vitest, once
bun run format         # prettier --write
```

Heads-up on the two quality gates: `type-check` and `test` **do not pass on a clean
upstream checkout** — there are 15 type errors and 16 failing tests in code this
fork inherited, all of them in upstream's own test files. Judge a change by whether
it moves those counts, not by whether they are zero.

## Notes on this fork

- Installs with [bun](https://bun.sh). `bun.lock` is tracked and
  `package-lock.json` is not kept, so there is one set of pinned versions rather
  than two that drift. The scripts are unchanged, so `npm run <script>` still works
  once dependencies are installed.
- `main` carries this fork's UI. `upstream-main` mirrors naval-group for rebasing.
  `lab-patches` is the archived pre-realignment work.
- Added on top of upstream: a centralised dark theme (`src/theme.ts`), vessel
  trails with derived speed (`src/components/map/tracks.ts`), and a websocket feed
  that reconnects and reports its state (`src/services/websocketClient.ts`).
