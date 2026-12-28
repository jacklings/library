# For AI agents

This repository holds the stages, lenses and JackPacks of Jacklings, built the way anyone's are (see
README.md). The SDK, the engine, the recorder and their docs are in the jacklings repository, found
here as the sibling folder `../jacklings`; read its OVERVIEW.md and docs/ first.

## Rules

- **No special cases.** A special case is always a sign of a bad design: when you meet one, simplify
  the design until it is gone, instead of handling it. One part never asks what another part means.
- **Know the concept before you change code.** Read what the part is for (the README, the comments at
  the top of the files you touch). Which concept does this belong to, who else uses it, what would the
  person who designed it expect?
- **One source of truth.** Before you add a list, a type, a constant or a rule, look whether one
  exists, and derive from it. Two places kept in sync by hand are a design problem: solve it, or name it.
- **Fix the cause, not the symptom.** If the right fix is bigger than the task, say so before you patch
  around it.
- **Strict concepts, clear names and types.** One concept for a thing. Short names that say what things
  are. Think it through with real examples.
- **Old scene files keep working.** Every bump of the scene FORMAT comes with its upgrade step in @jacklings/scene, which brings an older file up to date wherever it is read.
- **Review your own work before you commit**, against these rules: special cases, duplication, names.
- **When in doubt about the concept, ask. Don't guess.** The person decides the design.
