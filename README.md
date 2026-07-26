# Lotusim_UI

The goal for this UI is for user to easily interact with the Lotusim system.

The UI is based on REACT framework.

The UI is interfacing with a backend and if user choose not to use this UI, feel free to interact with the backend server API or even directly with ROS2 topics.

## Getting started

This fork installs with [bun](https://bun.sh); `bun.lock` is the tracked lockfile
and `package-lock.json` is not kept, so there is only one set of pinned versions
to trust. The scripts themselves are unchanged, so `npm run <script>` still works
once dependencies are installed.

Starting [backend](https://github.com/naval-group/LOTUSim-UI-backend)

```shell
bun install
bun x ts-node src/main.ts
```

The backend listens on port 5000 by default (`PORT` overrides it) and broadcasts
vessel positions every 2 s (`WS_BROADCAST_MS` overrides it — 200 ms is a better
fit for watching a vessel manoeuvre).

Starting frontend

```shell
bun install
bun run dev
```

The frontend's server address and instance are set in the sidebar and kept in
`localStorage`, so on a host where something else already holds port 5000
(macOS AirPlay Receiver, for one) start the backend on another port and enter it
there rather than editing the default.

## Functions

1. Instance (**TBD**) : The backend server will be capable of launching different Lotusim Instance on it. User will be able to use UI to create new instance.

2. Models (**TBD**) : The user will be able to create models.

3. Scenario (**TBD**) : The user will be able to create scenario with multiple vessel.

4. Launching scenario (**TBD**) : The user will be able to launch scenario in the UI

## Scenario

Scenario consist of Vessels name, position and models. The individual model will not be allowed to be change to reduce complication. If similar models with different sensors are used, please create a seperate model for it.

Environment variables will not be tied to scenario to allow scenario to run in different environments.

Instead environment will be set in the Home screen.
