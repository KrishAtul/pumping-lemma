# Pumping Lemma Playground

An interactive web app for the pumping lemma for regular languages, made for our Theory of Computation presentation. Everything on screen follows the examples and notation from our slides.

**Live site:** https://krishatul.github.io/pumping-lemma/

## Purpose

The pumping lemma is usually taught on a whiteboard: pick w, split it into x y z, pump y, and check what happens. That is hard to follow when there are many splits. This app does the boring part for you. It lists every allowed split, pumps each one, and colours the results, so the audience can see why every split fails for a language like { 0ⁿ1ⁿ | n ≥ 0 }.

## How to run it

**Easiest:** open the live site above in any browser. Nothing to install.

**On your own computer** (needs [Node.js](https://nodejs.org) 20 or newer):

```
npm install
npm run dev       # opens the app at http://localhost:5173
```

Other commands:

```
npm test          # run the tests
npm run build     # type check and build the site into dist/
npm run preview   # serve the built site at http://localhost:4173/pumping-lemma/
```

You cannot just double-click `index.html` or `dist/index.html`. The app is split into JavaScript modules, and browsers block modules on pages opened straight from disk. Use the live site, `npm run dev` or `npm run preview` instead.

## Features

**Explore tab**
- Pick one of six languages: { 0ⁿ1ⁿ | n ≥ 0 }, palindromes over {0, 1}, { ss | s ∈ {0, 1}* }, { 0ⁿ² | n ≥ 0 }, { 0ᵐ1ⁿ | m > n } and "even number of 0s" (a regular language, for comparison).
- Choose p (1 to 12) and type w, or press "Auto-fill w" to get the standard w from the slides.
- Warnings when w is empty, shorter than p, longer than 30 characters, or not in L.
- An animated string view: w is a row of letter tiles, x in blue, y in orange and z in green. When you pick another split the tiles slide and change colour into their new group.
- Two drag handles over the tiles to choose x, y and z yourself. They snap to the gaps between letters and keep |y| ≥ 1 and |xy| ≤ p: a handle pushed too far stops, shakes and shows a tooltip saying which rule it hit. A bracket over the first p letters is labelled "|xy| ≤ p". The handles also work with the arrow keys.
- An i slider from 0 to 6. Moving it pops in extra copies of y one after another, or shrinks and fades them away, and the pumped string updates live. A chip next to it bounces for "in L" and shakes for "NOT in L".
- "Run proof" plays the whole argument step by step: assume L is regular, take p, take w, then try every split, pump it with i = 0, 1, 2 and stamp a red cross on it when it breaks. When every split is broken a "Contradiction, NOT regular" banner pops up with a small burst. Play, Pause, Step, Stop and a speed choice (0.5× to 4×).
- A table with every split w = xyz where |y| ≥ 1 and |xy| ≤ p, the pumped string for i = 0 to 3, and a status badge. The rows come in one by one when a new table is made.
- A detail panel for one split showing x yⁱ z for i = 0 to 6, green when in L and red when not, with the first failing i marked.
- A verdict banner: every split breaks (red) or some split survives (amber).
- Opens on the trace from slide 9: w = 00001111, x = 0, y = 00, z = 01111, i = 2.

**Play the Game tab**
- The proof game from slide 7. The adversary picks p, you pick w, the adversary picks the split that survives the most values of i, you pick i.
- Score counter, "New round", "Try another i" and "Try another w".
- A hint button with the standard choice of w, the i to pump with and why it works, as on slides 8 and 10.
- The "Golden Rules" from slide 7.

**DFA View tab**
- A drawing of a 4-state DFA (q0 to q3) for strings with an even number of 0s.
- Play, Step and Reset to follow any input through the DFA one symbol at a time.
- When a state is visited twice it is marked as qᵢ, and the loop becomes y (the pigeonhole idea from slides 4 and 5).
- xz, xyz and xyyz are run through the same DFA to show they all end in the same state.

**General**
- Large fonts and strong colours for a projector. x, y and z always have the same three colours.
- Light and dark theme, with a toggle in the header. The choice is saved in the browser (localStorage).
- Tabs switch with a sliding underline and a fade-and-slide, buttons react to hover and press, and numbers roll when they change.
- Works on phones and small screens.
- Respects the "reduce motion" setting of the operating system: everything still works, it just appears in place without moving.

## Tech stack and why

| Part | What we used |
|---|---|
| Language | TypeScript (strict mode) |
| UI | React 19 |
| Build tool | Vite |
| Animation | CSS animations and transitions, and the Web Animations API (no animation library) |
| Tests | Vitest |
| Hosting | GitHub Pages (static files, no server) |

### Why no backend

Everything the app does is small and fast: splitting a string of at most 30 characters and checking a few pumped strings. That runs instantly in the browser, so a server would add nothing.

- **Advantages:** free hosting on GitHub Pages, works offline once loaded, nothing to set up or keep running, no data about users is stored anywhere.
- **Disadvantages:** nothing is saved between visits (for example the game score resets when you reload), and there is no way to share results between users.

### Why React with TypeScript

The app has three tabs with a lot of state that changes together (the chosen language, p, w, the selected split, the current i, the game phase, the DFA step).

- **Advantages:** React redraws the page from the state, so we never update the DOM by hand. TypeScript in strict mode catches mistakes before running the app, for example a missing case in a switch statement. The pumping logic is kept in plain functions with no React in them, so it is easy to test.
- **Disadvantages:** needs Node.js and a build step, the page cannot be opened straight from disk, and the download is bigger than a hand-written page (about 90 KB compressed, mostly React).

### Why no animation library

All the movement is done with CSS keyframes and transitions plus `element.animate()` from the Web Animations API, which every modern browser has. The helpers are in `src/animations/animations.ts`.

- **Advantages:** nothing extra to download (dropping Framer Motion took the page from about 135 KB to about 90 KB compressed), and we only ever animate `transform` and `opacity`, which the browser can do on the graphics card, so it stays smooth on a slow laptop. Turning motion off for "reduce motion" is one check in one file plus one CSS rule.
- **Disadvantages:** some things a library does for free we had to write ourselves, for example sliding tiles to their new place (we remember where each tile was, let the page move it, then animate it back from the old spot: the "FLIP" trick).

### Other options we looked at

**Plain HTML, CSS and JavaScript (no framework)**
- Advantages: no build step, no installs, you can open `index.html` directly, smallest download.
- Disadvantages: every change on screen (table rows, the detail panel, the score, the DFA highlight) has to be done by hand with DOM code, which gets messy across three tabs. No type checking, and animations like tiles sliding between groups would have to be written from scratch.

**Streamlit (Python)**
- Advantages: very quick to build simple data apps, and the pumping logic is easy to write in Python.
- Disadvantages: needs a Python server running the whole time, so it cannot be hosted on GitHub Pages. The whole script reruns on every click, which makes step-by-step animation (like the DFA view) awkward, and custom layouts and animations are hard.

**Java (Swing or JavaFX)**
- Advantages: strong typing and a familiar language from our courses, runs as a desktop app without a browser.
- Disadvantages: everyone needs Java installed to run it, it cannot be shared as a link, drawing and animating the DFA takes much more code, and it is harder to make it look good on a projector.

## Limitations

- The app only tests the w and the splits it is given. It tries every split of **your** w for **your** p and checks i = 0 to 6. It cannot decide whether a language is regular. No program can do that in general: for languages described by a grammar or a program, "is this language regular?" is an undecidable question. A red banner means "this w beats every split for this p", and a full proof still needs the argument for every p (which is why the slides write w in terms of p).
- An amber banner does not prove the language is regular. The pumping lemma is a necessary condition, not a sufficient one.
- Only the six built-in languages are available, all over the alphabet {0, 1}. You cannot type in your own language.
- Limits to keep the screen readable: p is 1 to 12 on the Explore tab and 3 to 6 in the game, w is at most 30 characters, and i is checked from 0 to 5.
- The DFA view uses one fixed DFA (even number of 0s).
- The game score is not saved after a page reload.

## Project files

See [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) for a short explanation of every file.
