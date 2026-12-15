# Pumping Lemma Playground

An interactive playground for the pumping lemma for regular languages, made for a Theory of Computation presentation.

Pick a language, a pumping length `p` and a string `w`, and the app tries every split `w = xyz` with `|y| >= 1` and `|xy| <= p`. For each split it pumps `y` for `i = 0..5` and checks whether the new string is still in the language.

- If **every** split fails for some `i`, then `w` is a counterexample and the language is not regular.
- If **some** split survives every `i`, then `w` does not prove anything.

## Languages

- `0^n 1^n`
- Palindromes over `{0,1}`
- `ss`
- `0^(n^2)`
- `0^m 1^n` with `m > n`
- Even number of 0s (regular, so it never breaks)

## Running it

```
npm install
npm run dev     # start the dev server
npm test        # run the tests
npm run build   # type check and build
```

Built with React, TypeScript, Vite, Vitest and Framer Motion. There is no backend.
