# South Park FingersBrawl

A fast, funny 2D typing fighting game starring Kenny, Butters, Kyle, Cartman and Stan.

**▶ Play it live: [phoenix.users.skycastle.ai/12302](https://phoenix.users.skycastle.ai/12302/)**

You fight by typing. Every word you finish is an attack: short words are quick jabs, long words are big kicks and punches. Type cleanly to build combos and fill your special meter, then unleash your character's special move.

## How to play

- Pick a fighter, face a random opponent, and fight three 25-second rounds.
- Round 1: lowercase sentences. Round 2: Capitals. Round 3: Capitals and punctuation.
- Your typing is your guard: keep typing steadily without typos and incoming hits are blocked automatically (works in multiplayer too). Esc pauses.
- Too many typos and your opponent punishes you.
- Win on the clock and your fighter finishes the round with a special move.
- Win the match and your fighter finishes off the loser in a cinematic finisher cutscene.
- Multiplayer: create a party, share the 5-letter code, and fight a friend online.

## Run it locally

It's a static site, no build step:

```
python -m http.server 8765
```

Then open http://localhost:8765.
