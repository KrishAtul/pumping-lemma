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
| `src/main.tsx` | Sets the saved theme, then finds that div and tells React to draw the `App` component inside it. |
| `src/App.tsx` | The top of the app: the header, the three tab buttons, and one panel per tab. All three panels stay loaded and only the active one is shown, so switching tabs does not lose what you typed. The panel you switch to fades and slides in. |
| `src/theme.ts` | Light or dark theme. Reads and saves the choice in localStorage, and follows the computer's setting the first time. |
| `src/index.css` | All the styling in one file: colours for x, y and z (for both themes), big fonts for the projector, layouts for small screens, the DFA drawing styles, and the CSS keyframe animations (pop, fade-slide, number roll, red-cross stamp, banner and burst). |
| `src/animations/animations.ts` | Every animation done from code, using `element.animate()`. `popIn` and `shrinkOut` for copies of y, `bounce` and `shake` for the status chip and the handles, `slideIn` for tabs, `staggerIn` for table rows, and `flip`/`measure` for tiles sliding to a new spot. Each one checks "reduce motion" first and does nothing if it is on. Only `transform` and `opacity` are animated. |

## Logic (`src/logic/`)

| File | What it does |
|---|---|
| `types.ts` | The shapes of our data. A **Language** has a name, an `isMember(s)` check and a `suggestW(p)` that gives the standard w. A **Split** is `{ x, y, z }`. A **PumpResult** is one pumped string and whether it is in L. **Verdict** is "every split fails" or "some split survives". |
| `languages.ts` | The six languages. Each `isMember` is a direct check, for example 0ⁿ1ⁿ checks the string looks like 0…01…1 and counts both. Each `suggestW` is the w from slides 8 and 10, for example `0ᵖ1ᵖ`. Also `largestFittingP`, which finds the biggest p whose standard w still fits in 30 characters. |
| `pumping.ts` | The heart of the project. `checkInput` rejects a bad p or w (empty, shorter than p, longer than 30, not in L). `getAllSplits(w, p)` uses two loops: where y starts and where y ends, keeping only `|y| ≥ 1` and `|xy| ≤ p`. `pump(split, i)` builds `x + y repeated i times + z`. `analyzeSplit` pumps one split for i = 0 up to a limit (6 in the Explore tab, 5 in the game) and finds the first i that falls out of L. `analyzeAll` does this for every split and gives the verdict. |
| `format.ts` | Turns `00000` into runs like `{ char: '0', count: 5 }`, so long strings can be shown short as 0⁵. |
| `game.ts` | The game from slide 7. `pickP` picks the adversary's p (3 to 6). `chooseAdversarySplit` tries every split and keeps the one that stays in L for the most values of i, because that is what a clever adversary would do. `hintFor` gives the Choose / Pump / Result hint from the slides. `gameReducer` holds the game rules: which moves are allowed in which step, and when the score goes up. |
| `splitter.ts` | Rules for the two drag handles. `moveHandle` takes where a handle wants to go and gives back the nearest allowed place, plus which rule stopped it (`|y| ≥ 1` or `|xy| ≤ p`) so the screen can shake and explain. `nearestBoundary` turns the mouse position into a gap between letters. |
| `proof.ts` | "Run proof" as data. `buildProof` turns the analysis into a list of steps (assume, pick p, pick w, then for each split: try it, pump i = 0, 1, 2, mark it). `viewAt` says what the screen should show after any step: which split, which i, which splits have a red cross, and the ending. |
| `dfa.ts` | The DFA from the DFA View. It has four states and counts 0s mod 4, so q0 and q2 mean "even". `runDfa` gives the list of states visited. `findFirstRepeat` finds the first state that shows up twice: that is the pigeonhole step. `loopSplit` cuts w into x (before the repeat), y (the loop) and z (the rest). |

### Tests

| File | What it checks |
|---|---|
| `pumping.test.ts` | The splits for p = 4 and w = 00001111 (exactly 10, all fail at i = 0), the pump function, and that the standard w beats every non-regular language for p = 1 to 5. |
| `format.test.ts` | The run grouping, and every input warning including empty w, w shorter than p and w longer than 30. |
| `game.test.ts` | The adversary always picks a valid split, the i from the slides breaks every split for p = 1 to 8, and a whole game round from start to score. |
| `splitter.test.ts` | The handles can never make y empty or let y end after p, and the proof steps for 0ⁿ1ⁿ with p = 4 are 10 splits, 30 pumps and 10 red crosses, ending in "not regular". |
| `dfa.test.ts` | The DFA accepts exactly the strings with an even number of 0s (checked for every string up to length 9), and the loop it finds always obeys `|y| ≥ 1` and `|xy| ≤ p`. |

Run them with `npm test`.

## Screen (`src/components/`)

### The three tabs

| File | What it does |
|---|---|
| `Tabs.tsx` | The tab buttons. The underline slides to the chosen tab, and the left and right arrow keys move between tabs. |
| `ExploreTab.tsx` | The first tab. Keeps the language, p, w, the chosen split, the current i and the running proof in state, calls `checkInput` and `analyzeAll`, and passes the results down to the pieces below. While the proof plays, a timer moves it one step forward and `viewAt` decides what is on screen. |
| `GameTab.tsx` | The second tab. Uses `useReducer` with `gameReducer` from the logic, and shows the steps, the score, the hint, the adversary's split and the result. |
| `DfaTab.tsx` | The third tab. Draws the DFA with plain SVG: circles for states, lines and curves for transitions, and arrowheads. A timer moves one step at a time on Play. Once a state repeats, its loop is coloured as y and the pumped strings are checked below. |

### Pieces used by the tabs

| File | What it does |
|---|---|
| `Header.tsx` | The title bar with the light/dark toggle. |
| `Controls.tsx` | The language dropdown, the p box, the w box, the Auto-fill button and the warnings. |
| `RulesPanel.tsx` | The three conditions of the lemma, worded like slide 6. |
| `VerdictBanner.tsx` | The big red or amber banner with the result. |
| `SplitsTable.tsx` | The table of all splits. Click a row, or press Enter on it, to choose that split. |
| `SplitDetail.tsx` | The panel for the chosen split: Prev and Next, and the list of x yⁱ z for i = 0 to 6 (click one to jump the slider there). |
| `StringVisualizer.tsx` | The centrepiece. Two rows of letter tiles: w split into x, y, z, and the pumped x yⁱ z. Each tile has a blue, orange and green face stacked on top of each other, so changing its part only fades between faces. Each letter of w keeps the same id, so after a change the tiles slide from their old spot to the new one. It also draws the "|xy| ≤ p" bracket and the two drag handles. |
| `PumpControl.tsx` | The i slider, the live pumped string and the "in L" / "NOT in L" chip that bounces or shakes when it flips. |
| `ProofPanel.tsx` | The Run proof button and its Play, Pause, Step, Stop and speed controls, the sentences that explain each step, and the final banner with the CSS burst. |
| `AnimatedNumber.tsx` | A number that rolls up or down when it changes (used for p, the split count and the score of broken splits). |
| `StatusBadge.tsx` | The small "breaks at i = 0" or "survives" label. |
| `Part.tsx` | One coloured piece of a string (blue x, orange y, green z), or ε when it is empty. |
| `PumpedText.tsx` | A whole x yⁱ z string with each part in its colour. |
| `CompactText.tsx` | Shows long runs as powers, for example 0⁵. |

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
3. For each split, `analyzeSplit` pumps i = 0 to 6. With i = 0 some 0s are removed, so there are fewer 0s than 1s and the string is not in L. Only i = 1 (the original w) stays in L.
4. Every split has a failing i, so `analyzeAll` returns "ALL_SPLITS_FAIL" and the red banner appears.
5. The string view opens on x = 0, y = 00, z = 01111 with i = 2, giving 0000001111: six 0s and four 1s, just like slide 9.
6. Pressing "Run proof" calls `buildProof`, which makes 54 steps: assume, p, w, then 5 steps for each of the 10 splits (try, pump with i = 0, 1, 2, mark), then the conclusion. Every split gets a red cross and the "Contradiction, NOT regular" banner appears.
