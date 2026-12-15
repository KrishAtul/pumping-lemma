# How it works

A short tour of every file, in the order the app uses them.

## The big idea

The code is split into two halves:

- **`src/logic/`** is the maths. Plain functions that take strings and numbers and give back results. No buttons, no colours, no React. This is the part the tests check.
- **`src/components/`** is the screen. React components that call the logic and draw the result.

So if someone asks "where is the pumping lemma in your code?", the answer is `src/logic/pumping.ts`. Everything else is either a language definition or the display.

## Starting point

| File | What it does |
|---|---|
| `index.html` | The only HTML page. It has one empty `<div id="root">` and loads `src/main.tsx`. |
| `src/main.tsx` | Finds that div and tells React to draw the `App` component inside it. |
| `src/App.tsx` | The top of the app: the header, the three tab buttons, and one panel per tab. All three panels stay loaded and only the active one is shown, so switching tabs does not lose what you typed. |
| `src/index.css` | All the styling in one file: colours for x, y and z, big fonts for the projector, layouts for small screens, and the DFA drawing styles. |

## Logic (`src/logic/`)

| File | What it does |
|---|---|
| `types.ts` | The shapes of our data. A **Language** has a name, an `isMember(s)` check and a `suggestW(p)` that gives the standard w. A **Split** is `{ x, y, z }`. A **PumpResult** is one pumped string and whether it is in L. **Verdict** is "every split fails" or "some split survives". |
| `languages.ts` | The six languages. Each `isMember` is a direct check, for example 0ⁿ1ⁿ checks the string looks like 0…01…1 and counts both. Each `suggestW` is the w from slides 8 and 10, for example `0ᵖ1ᵖ`. Also `largestFittingP`, which finds the biggest p whose standard w still fits in 30 characters. |
| `pumping.ts` | The heart of the project. `checkInput` rejects a bad p or w (empty, shorter than p, longer than 30, not in L). `getAllSplits(w, p)` uses two loops: where y starts and where y ends, keeping only `|y| ≥ 1` and `|xy| ≤ p`. `pump(split, i)` builds `x + y repeated i times + z`. `analyzeSplit` pumps one split for i = 0 to 5 and finds the first i that falls out of L. `analyzeAll` does this for every split and gives the verdict. |
| `format.ts` | Turns `00000` into runs like `{ char: '0', count: 5 }`, so long strings can be shown short as 0⁵. |
| `game.ts` | The game from slide 7. `pickP` picks the adversary's p (3 to 6). `chooseAdversarySplit` tries every split and keeps the one that stays in L for the most values of i, because that is what a clever adversary would do. `hintFor` gives the Choose / Pump / Result hint from the slides. `gameReducer` holds the game rules: which moves are allowed in which step, and when the score goes up. |
| `dfa.ts` | The DFA from the DFA View. It has four states and counts 0s mod 4, so q0 and q2 mean "even". `runDfa` gives the list of states visited. `findFirstRepeat` finds the first state that shows up twice: that is the pigeonhole step. `loopSplit` cuts w into x (before the repeat), y (the loop) and z (the rest). |

### Tests

| File | What it checks |
|---|---|
| `pumping.test.ts` | The splits for p = 4 and w = 00001111 (exactly 10, all fail at i = 0), the pump function, and that the standard w beats every non-regular language for p = 1 to 5. |
| `format.test.ts` | The run grouping, and every input warning including empty w, w shorter than p and w longer than 30. |
| `game.test.ts` | The adversary always picks a valid split, the i from the slides breaks every split for p = 1 to 8, and a whole game round from start to score. |
| `dfa.test.ts` | The DFA accepts exactly the strings with an even number of 0s (checked for every string up to length 9), and the loop it finds always obeys `|y| ≥ 1` and `|xy| ≤ p`. |

Run them with `npm test`.

## Screen (`src/components/`)

### The three tabs

| File | What it does |
|---|---|
| `Tabs.tsx` | The tab buttons. The underline slides to the chosen tab, and the left and right arrow keys move between tabs. |
| `ExploreTab.tsx` | The first tab. Keeps the language, p, w and chosen split in state, calls `checkInput` and `analyzeAll`, and passes the results down to the pieces below. |
| `GameTab.tsx` | The second tab. Uses `useReducer` with `gameReducer` from the logic, and shows the steps, the score, the hint, the adversary's split and the result. |
| `DfaTab.tsx` | The third tab. Draws the DFA with plain SVG: circles for states, lines and curves for transitions, and arrowheads. A timer moves one step at a time on Play. Once a state repeats, its loop is coloured as y and the pumped strings are checked below. |

### Pieces used by the tabs

| File | What it does |
|---|---|
| `Header.tsx` | The dark title bar. |
| `Controls.tsx` | The language dropdown, the p box, the w box, the Auto-fill button and the warnings. |
| `RulesPanel.tsx` | The three conditions of the lemma, worded like slide 6. |
| `VerdictBanner.tsx` | The big red or amber banner with the result. |
| `SplitsTable.tsx` | The table of all splits. Click a row, or press Enter on it, to choose that split. |
| `SplitDetail.tsx` | The panel for the chosen split: Prev and Next, Pump up and Pump down, the tiles, and the list of x yⁱ z for i = 0 to 5. |
| `PumpVisualizer.tsx` | The letter tiles. Each letter of w keeps the same id, so when the split changes Framer Motion slides it into its new group. Copies of y fade in and out when i changes. |
| `StatusBadge.tsx` | The small "breaks at i = 0" or "survives" label. |
| `Part.tsx` | One coloured piece of a string (blue x, purple y, teal z), or ε when it is empty. |
| `PumpedText.tsx` | A whole x yⁱ z string with each part in its colour. |
| `CompactText.tsx` | Shows long runs as powers, for example 0⁵. |
| `motion.ts` | One shared animation setting. If the computer is set to "reduce motion", every animation becomes instant. |

## Setup files

| File | What it does |
|---|---|
| `package.json` | The list of libraries and the commands: `dev`, `build`, `test`, `lint`, `preview`. |
| `vite.config.ts` | Settings for Vite. `base` is `/pumping-lemma/` for the built site, because GitHub Pages serves it from that folder. |
| `tsconfig*.json` | TypeScript settings. `strict` is on, so the compiler catches mistakes like a value that might be missing. |
| `.oxlintrc.json` | Settings for the linter, which looks for common bugs in the code. |
| `.github/workflows/deploy.yml` | On every push to `main`, GitHub installs the libraries, runs the tests, builds the site and publishes it to GitHub Pages. |
| `public/favicon.svg` | The small icon in the browser tab. |

## One full example, step by step

Take L = { 0ⁿ1ⁿ }, p = 4 and w = 00001111.

1. `checkInput` says w is fine: it is 8 long (at least 4, at most 30) and in L.
2. `getAllSplits` makes 10 splits. y has to sit in the first 4 characters, so y is always some 0s.
3. For each split, `analyzeSplit` pumps i = 0 to 5. With i = 0 some 0s are removed, so there are fewer 0s than 1s and the string is not in L. Only i = 1 (the original w) stays in L.
4. Every split has a failing i, so `analyzeAll` returns "ALL_SPLITS_FAIL" and the red banner appears.
5. The detail panel opens on x = 0, y = 00, z = 01111 with i = 2, giving 0000001111: six 0s and four 1s, just like slide 9.
