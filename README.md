# Words6e

An English vocabulary game for children, played in the browser. The child explores rooms (real photos) and finds, names, and spells everyday objects.

Rooms are made from a phone photo and a word list: the objects are found in the photo automatically, so adding a room needs no drawing or programming.

- Production: https://words6e.parjupiter.cloud
- Test: https://testwords6e.parjupiter.cloud

## Documents

- [Functional specification](docs/functional-spec.md)
- [Decisions](docs/decisions.md)
- [UI first cut](docs/ui/ui-proposal.md) (agreed)
- [Architecture options](docs/architecture-options.md) (Option A chosen)

## Development

Node 24 and npm. TypeScript + Vite (no framework), Vitest, Playwright, ESLint + Prettier. Conventions and the contract between parts: [docs/conventions.md](docs/conventions.md).

```sh
npm ci                                  # install
npm run dev                             # dev server (test site mode)
npm run lint && npm run typecheck       # ESLint + Prettier check, TypeScript
npm test                                # unit and component tests (Vitest)
npm run validate:rooms                  # check rooms/ and the fixtures against the schemas
VITE_SITE_MODE=prod npm run build       # build the production site into dist/ (default: test)
npx playwright install chromium         # once
npm run test:e2e                        # build, serve and run the end-to-end tests
npm run fixtures                        # regenerate tests/fixtures from tests/fixtures/scenes.ts
npm run fixtures:data -- test           # copy fixture game data into public/data for dev
```

Successor to [truffio/Words](https://github.com/truffio/Words), which is discontinued.

## Backlog

Epics: [Play a room](https://github.com/truffio/Words6e/issues/10) · [Add a room from a photo](https://github.com/truffio/Words6e/issues/19) · [Publish for the child](https://github.com/truffio/Words6e/issues/23) · [Play on the iPad](https://github.com/truffio/Words6e/issues/27) · [Polish](https://github.com/truffio/Words6e/issues/30) · [Voice](https://github.com/truffio/Words6e/issues/34)

- **[M1: First photo room](https://github.com/truffio/Words6e/milestone/1)**: a room made from a photo is playable on the test site. #1 Choose a room, #2 Listen and find, #3 Feedback and reveal, #4 Score, #5 Round summary, #11 Submit a room, #12 Room appears on test, #13 Words not found, #14 Missing words on the photo, #15 Review view, #20 Test and production sites (test part), #35 Test-site banner, #36 Room status in the test list, #37 Name the tapped object, #38 Words to practise.
- **[M2: MVP](https://github.com/truffio/Words6e/milestone/2)**: #6 Choose an activity, #7 Look and identify, #8 Recall and spell, #9 Leave a round, #16 Fix a room problem, #17 Change a room, #18 Remove a room, #21 Promote a room, #22 Production shows only promoted rooms.
- **[M3: iPad and polish](https://github.com/truffio/Words6e/milestone/3)**: #24 Touch in landscape, #25 On-screen keyboard, #26 Add to Home Screen, #28 Celebration, #29 Feedback animations.
- **[Later: Voice](https://github.com/truffio/Words6e/milestone/4)**: #31 Spoken prompts, #32 Hear again, #33 Feedback sounds.
