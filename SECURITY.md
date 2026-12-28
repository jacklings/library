# Security

## Report a problem

Privately, please, not as an issue:

- on GitHub: [Report a vulnerability](https://github.com/jacklings/library/security/advisories/new), or
- by email to info@jacklings.ai, with "Security" in the subject.

Say what you found, how to see it happen, and which version you have. One person makes and answers this: expect a first answer within a week
or so, not within hours. You are told when it is fixed, and named in the release if you like. There is no money for reports.

Please give us time to fix it before you write about it, and try things out on your own computer and account only, not on those of others.

## What counts

Whatever lets somebody do more than they should. Above all:

- a stage, a lens or a scene, all written by strangers, that gets out of its sandbox or reads from or writes to your computer;
- an AI that, as a jackling, uses a tool of its own ([how each is started](https://github.com/jacklings/jacklings/blob/main/recorder/README.md#what-each-ai-is-started-with));
- the recorder's local API answering somebody without its token;
- a file (`.jacky`, `.jackstage`, `.jacklens`, `.jackpack`) that does more than its reader should let it;
- an update of the app that is not ours, or a way into someone else's account on [jacklings.ai](https://jacklings.ai).

What is known and meant to be so: a JackPack is code like any npm package. Where you test or build with it, it runs with all your rights
([docs/jackpacks.md](https://github.com/jacklings/jacklings/blob/main/docs/jackpacks.md#adding-one)).

Problems of the AIs themselves (Claude Code, Codex, Antigravity, pi, Ollama …) go to those who make them.

## Which versions

The newest. The app updates itself; fixes are not brought to older versions.
