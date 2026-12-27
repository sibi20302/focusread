# FocusRead

Reads your text to you one word at a time, with one red letter that never moves. Your eyes stay still and the words come to them.

Paste text or open a `.txt` or `.md` file. It all runs in the browser: the text is never uploaded, and only your chosen speed is saved.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

## Controls

| Action | Keyboard | Mouse or touch |
|---|---|---|
| Play or pause | Space | Play button; click or tap the word to pause |
| Back or forward 5 words | Left / Right arrow | « and » |
| Speed, 150 to 800 words a minute | Arrows on the slider | Slider |

At the end of each paragraph it stops and shows the whole paragraph, so you can check you took it in before carrying on.

## Three decisions worth explaining

**The red letter is held in place by layout, not by measuring.** The letters on each side of it get equal width, so it stays in the centre for any word, font or screen. Long words shrink to fit a phone.

**The clock carries leftover time forward.** Screens only redraw about 60 times a second. Restarting the timer on every word lost a few milliseconds each time, so a setting of 800 words a minute really ran at about 719. It now measures 800.

**One function decides what a word is.** Word order and paragraph ends are both counted with it, so they can't disagree. It keeps accents, curly apostrophes, decimals, prices and emoji whole.

## What it doesn't do

- It doesn't claim to make you read faster with the same understanding. Research on this style of display generally finds that understanding drops as speed goes up. Nobody has tested comprehension with this app yet.
- It doesn't remember your place in a text after you close the tab.
- It doesn't split languages written without spaces, such as Chinese or Japanese, into words.
- It doesn't open PDF or Word files.

## Tests

```bash
npm test
npm run lint
npm run build
```

The tests in `src/App.test.tsx` drive the real app with nothing mocked. `src/utils/tokenize.test.ts` also feeds in random text to check that words and paragraph ends always agree.

## How it was built

Written with AI coding tools. `.kiro/specs` holds the original spec; a few parts listed there, such as saved sessions, were left out. Built with React, TypeScript, Zustand, Tailwind and Vite.
