# RGB Wordle

A five-letter Wordle-style clone with RGB clues:

- Red means the nearest matching solution letter is to the left.
- Green means the nearest matching solution letter is to the right.
- Blue measures positional closeness, from `255` for the same slot down to `0` for the farthest slot.
- Present letters start at `128` on the active red or green channel and scale upward with distance.

## Run it

Open [index.html](./index.html) directly in a browser, or serve the folder with any static file server.
