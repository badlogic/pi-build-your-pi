# Build your Pi (prototype)

A p4 plugin with one app, "Build your Pi": a first-start walk-through that explains Pi's concepts by building the
person's real Pi, one thing at a time.

- The Pi Roam logo builds itself, "This is your Pi.", and Global draws itself as a box.
- Model provider (sign-in in place), machine, session defaults, coding tools, AGENTS.md files and skills: each shown
  big under its sentence, then moved into the box, its real settings fading in.
- A real session in Global (a workspace inside it), its agent, then the session itself embedded: ask it what tools it
  has, hide the coding tools in the session and ask again, let it make a widget.
- A project (the session moved into it), instructions only for the project, sharing it, and plugins.

Open it at `/?app=demo.build.app`; `&step=<step>` jumps to a step (`logo`, `provider`, `machine`, `defaults`, `tools`,
`agents`, `skills`, `workspaces`, `session`, `agent`, `first`, `hide`, `make`, `project`, `projectThing`, `share`,
`plugins`). Reset (top right) removes the model providers and puts the first-start things back as a first start makes
them.

Install: put this folder in a Pi's plugin folder (`<data>/plugins/build-your-pi`) and apply.

Prototype: `logo.tsx` and `intro-blocks.ts` are a smooth copy of the home plugin's intro; the composer prefill types
into the session's composer (the transcript plugin has no API for it yet).
