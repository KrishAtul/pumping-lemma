# Pumping Lemma Playground

An interactive playground for the pumping lemma for regular languages, made for a Theory of Computation presentation.

Pick a language, a pumping length `p` and a string `w`, and the app tries every split `w = xyz` with `|y| >= 1` and `|xy| <= p`. For each split it pumps `y` for `i = 0..5` and checks whether the new string is still in the language.

- If **every** split fails for some `i`, then `w` is a counterexample and the language is not regular.
- If **some** split survives every `i`, then `w` does not prove anything.

## Play the Game

The second tab turns the proof into a game against an adversary:

1. The adversary picks `p` (3 to 6).
2. You pick `w`. It has to be in L and at least `p` long.
3. The adversary picks the split `x y z` that survives the most values of `i`.
4. You pick `i` from 0 to 5. If `x y^i z` is not in L, you win.

There is a score counter, a "New round" button and a hint button that shows the standard `w` for each language.

## DFA View

The third tab shows where the lemma comes from (the pigeonhole idea). It draws a 4-state DFA for strings with an even number of 0s and steps through any input you type with Play, Step and Reset. Once a state is visited twice, that state is `qi`, the loop is `y`, the part before it is `x` and the rest is `z`. Below it, `xz`, `xyz` and `xyyz` are run through the same DFA to show they all end in the same state.

## Languages

- { 0ⁿ1ⁿ | n ≥ 0 }
- Palindromes over {0, 1}
- { ss | s ∈ {0, 1}* }
- { 0ⁿ² | n ≥ 0 }
- { 0ᵐ1ⁿ | m > n }
- Even number of 0s (regular, so it never breaks)

## Running it

```
npm install
npm run dev     # start the dev server
npm test        # run the tests
npm run build   # type check and build
```

Built with React, TypeScript, Vite, Vitest and Framer Motion. There is no backend.
