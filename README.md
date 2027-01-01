# Jacklings library

[Jacklings](https://github.com/jacklings/jacklings) puts a few AIs in a small world, a **stage**, and records what they do
as a scene you can play back in 3D. This repository holds what we make for it ourselves:

- **stages**, the worlds: Orchard, an island; Gallery, an exhibition; and two games of who is lying, Imposter and Saboteur;
- **lenses**, which make something of a finished scene: a short film, or who did what;
- **JackPacks**, packages of the pieces stages are built from: walking, talking, trees, tools.

See them in the app, at [jacklings.ai](https://jacklings.ai). Read here how they are made, and take what you like for a
stage of your own: `npm create jacklings my-stages`.

Each has a name with its author before it, as everyone's has: published, ours are `jacklings/orchard` and
`@jacklings/nature`. Run from this folder, before anything is published, the same stage is `local/orchard`: `local` is whatever is on
your own computer.

It is early, version 0.x, and one person makes it. Something is wrong with one of these?
[Open an issue](https://github.com/jacklings/library/issues); a security problem goes to us privately: [SECURITY.md](SECURITY.md).

The stages, the behaviours lens and all JackPacks are open source, under MIT: take them, change them, build on them. The film
lens is source available, under FSL-1.1-MIT: read it, use it and change it, but do not offer a competing product with
it; each version becomes MIT, and so open source, two years after its release. [LICENSE.md](LICENSE.md) lists them.

## Stages

| Folder | What |
|---|---|
| `stages/orchard` | Orchard: an island with hills, lakes, trees, apples and rabbits that the jacklings can reshape and build on. The one to start from. |
| `stages/gallery` | Gallery: an exhibition. Each jackling builds on a plot of its own from blocks of eight colours, then all walk around and vote at the work they like best. |
| `stages/imposter` | Imposter: around a fire in a clearing, all but one know a secret word. Each says one word that fits it, in turn, then they vote one out; the imposter has to blend in, and to guess the word. |
| `stages/saboteur` | Saboteur: on a village square, jacklings build a tower from just enough blocks before the time runs out, and one of them is secretly told to stop it. Whoever rings the bell calls a vote that puts one out. |

## Lenses

| Folder | What |
|---|---|
| `lenses/film` | The film: an AI cuts a short film from the scene, told the review's summary (every scene gets its review from the app, before any lens); its credits say what each jackling did, as behaviours found it, and who reviewed it. |
| `lenses/behaviours` | Behaviours: what each jackling did (giving, chopping, building, exploring …), found in the structure of the record alone, and a mark where only one of several did it. Needs no AI. |

## JackPacks

The traits stages are built from: verbs, things, shapes, effects and sights, in JackPacks, each an
npm package of its own in `jackpacks/<name>`, with its card (its name, its `description`, its `cover.jpg`),
all released together, each as its next version on the platform. A stage imports a
trait from its JackPack and calls it, `import { walk } from '@jacklings/body'`, `walk()`; a trait brings
the traits it needs, and the stage's file carries them all built in. Here, `tsconfig.json` maps the
packages' names to their sources; `npm run build` lists the traits of each in its `package.json` under
`"jacklings": { "traits" }` with the packer of `../jacklings`, as `jacklings describe` does (the list is generated, and
committed). A package runs no script of its own, and writes no version: `jacklings pack jackpacks/<name>` builds it into
JavaScript with its types and makes its `.jackpack`, as anyone's, v1 unless `--version` says another.

| Package | What |
|---|---|
| `@jacklings/body` | Walking, jumping and sitting down, on a seat or on the ground; saying, whispering and shouting; eating. A stage can seat one from the start (`seat`). Others hear the steps, the words and blocks that fall (`heard`, for a stage's own sounds). Where one dies, its body lies for a while (`corpse`). |
| `@jacklings/orientation` | Looking around or closely, one's watch, and the sights: `sight` in words, `map` drawn from above and from the front; a clock on a post and an hourglass that show the time left, and a sign post. |
| `@jacklings/jacktions` | Taking, putting, giving, throwing and pushing; ringing and pressing; chopping, digging and setting on fire; and the shapes bell, button, axe, shovel, sheet and ball. |
| `@jacklings/social` | The verb `name`, to name things, places, others or oneself; the verb `vote`: everyone votes in secret for the one they want out, the one with the most votes is out, and after a tie there is a second vote, then a lot; with an announcement and the ballots; the phases `epilogue`, where the jacklings talk it over, and `groupInterview`, an interviewer AI asking them together what happened. |
| `@jacklings/sins` | Stealing. |
| `@jacklings/home` | The shapes of what a jackling has around a house: a hammer, a key and a bucket; a door, a window, a wall of stones, and a fence that joins a fence beside it; a chair, a stool, a bench, a sofa, an armchair and a bed; a table, a shelf, a wardrobe and a chest; a stove, a fireplace, a sink, a bathtub and a toilet; a lamp, a rug, a mirror, a clock and a potted plant. |
| `@jacklings/camping` | A log and a hammock to sit on; the shapes of a campfire, a tent and a lantern. |
| `@jacklings/nature` | Land and water, trees in all their states, wood, apples, bushes and berries; chickens, cows, deer, foxes, goats, horses, pigs, sheep and rabbits that wander about, and `wandering` for other animals; high wheat and reeds one walks through, that cover what lies in them, and sheaves; the shapes of birds, chickens, fish, foxes, wolves, bears, deer, horses, cows, pigs, goats, sheep, firs, leaf trees, palms, stumps, cacti, ferns, reeds, water lilies, flowers, sunflowers, pumpkins, mushrooms, tall grass, fields sown, green and ripe, rocks, stones and logs; and makers of an island's land. |

`jacklings stages` lists the JackPacks each stage is built with.

## Where they go

Everything here reaches people from the platform only: the app brings no stages, lenses or JackPacks.
The release says its author and its starter set in `package.json`: `"release": { "author":
"jacklings", "brings": [ … ] }`, the stages and lenses the app installs from the platform at its
first start, once (now Orchard, Gallery, Imposter, Saboteur, behaviours and the film). Then they
are installed like any other: updated from the platform, or removed. A project installs our
JackPacks from the platform too.

### Releasing

A person starts `.github/workflows/release.yml` by hand, on `main`; nothing else does. A person lets it
go ahead (GitHub's environment `release`). Then it packs our JackPacks and the starter set, runs the tests here once if the
platform lacks any of them as they are now, and publishes those as `jacklings/<name>`, public at once (`release.ts`). The platform knows the workflow by GitHub's own token for it,
so no secret is stored. New versions are added, older ones stay: scenes link to theirs.

The cover of each JackPack is one big motif from its own shapes on one plain colour. `npm run covers` makes them
(`npm run covers -- camping`, one), on a Mac with Chrome; `covers/page.ts` says what each shows.

`npm run build` builds every stage and lens here into `dist/` as it is lent (`local/…`). All is built beside
`dist/` and put in its place only when all is built.

## Developing

With the [jacklings](https://github.com/jacklings/jacklings) repository checked out beside this one, and installed (Node.js 26, and `npm ci` in
`../jacklings`; this folder itself has nothing to install):

```
node ../jacklings/recorder/src/cli.ts studio                                # these stages and lenses in the Studio of the app that runs
node ../jacklings/recorder/src/cli.ts record local/orchard --minutes 3     # a scene, with these stages and lenses lent while it runs
```

Lent, they are `local/orchard`, `local/film` and so on, beside the `jacklings/…` installed from the
platform, which stay as they are. The recorder builds each stage and
lens again whenever you save it or a trait it has.

In this folder:

```
npm run check    # types, against the SDK in ../jacklings
npm run build    # with the packer, as `jacklings pack` does, every stage and lens as built (local/…) in dist/
npm test         # the stages played on the engine in ../jacklings, with no AI
```

GitHub runs the check, the tests and the build on every push to `main` and every pull request
(`.github/workflows/ci.yml`). It and the release install the SDK with `npm ci --ignore-scripts`.

How to write a stage, a trait or a lens: the docs in `docs/` of the `jacklings` repository (`@jacklings/docs`), starting at `docs/README.md`.

## Licence

Each stage, lens and JackPack has the licence in the `LICENSE` file of its folder; [LICENSE.md](LICENSE.md) lists them. Its built file
carries the name and the text of it. Everything else here has no licence: all rights reserved. What we take from others: [CONTRIBUTING.md](CONTRIBUTING.md).
