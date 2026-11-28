# mf-voxel-twist

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/Andy-6969/mf-voxel-twist/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/Andy-6969/mf-voxel-twist/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

**LOADSTONE** — a voxel sandbox on a floating island where every block you place carries the weight of everything above it, so a tower is only as good as the bracing under it. Mine five keelstones out of the sky, carry each one home to the sky anchor, and keep ahead of the gloam eating the island from below.

## The twist

Blocks are not free scaffolding: each one has a mass and a bearing capacity. A block carries the weight of the blocks stacked in its column, and a block pressed between solid neighbours carries almost twice as much. Overload a column and it cracks — the tile flashes red and shows its load percentage — and a second later it comes down, taking the rest of the tower with it, and possibly the keelwright underneath.

So a good build changes shape: wide at the foot, braced at the waist, light where it matters. A one-wide spine of slate dies at around twenty blocks; a two-wide, girder-bandit tower stands. Topsoil carries very little, so a foundation is not optional, and brambles are plants, not footing.

| Block | Mass | Bear capacity | Where it comes from |
| --- | --- | --- | --- |
| Loam | 3 | 46 | the island's topsoil — building on it is a gamble |
| Slate | 3 | 72 | the island's rock |
| Bramble | 1 | 18 | the plants on the surface (timber, and a bad footing) |
| Timber | 1 | 36 | brambles you cut |
| Girder | 2 | 175 | buried bracing, and forged by the anchor on every delivery |
| Keelstone | 2 | ∞ | the five trophies hanging in the sky |
| Amber | 2 | 60 | buried, worth 75 points, and the gloam is climbing |
| Rootrock | 0 | ∞ | the island's anchor: unbreakable |

## How a run goes

1. The island holds five keelstones at rising heights: the first is a short tower, the last is a climb of about two dozen blocks. The first is reachable with slate and two-wide bracing; the last needs the girders the anchor forges.
2. Dig, stack, and brace. The load readout in the corner names the block under the lantern and its load percentage; a red label hangs over any block that is cracking.
3. Mine a keelstone and carry it home to the sky anchor. Each delivery pays more than the last, and forges four girders for the next tower.
4. The gloam climbs out of the void, one tile every eighteen seconds, and every delivery wakes it: it eats the island's underside, then the island, then the towers standing on it.
5. Five keelstones home wins. Three ways to lose: the tower falls on you, the void takes you, the gloam swallows you.

Score comes from placing blocks, from amber, from each delivery (200, then more, plus a bonus for the height you reached), and it is docked for every collapse.

## Controls

- **A / D** or **← / →** — walk
- **Space** or **W** — jump
- **Hold left mouse** — dig the tile under the lantern
- **Right mouse** — place the selected block
- **1 / 2 / 3** — slate, timber, girder
- **R** — rebuild the island (restart)

## Run it

```sh
node serve.ts
```

Then open <http://localhost:8080>. The game is static files under `game/`: no build step, no network request, no library. Its block textures are painted in code on canvas and every sound is synthesised with WebAudio.

`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json` from `game/` and `screenshots/`, which is what the entry hands in.

See [make.fun](https://make.fun/) for the bounty and the rest of the field.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
