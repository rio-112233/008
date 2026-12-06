# Token Radar — pre-token protocols ranked by implied value

[![Token Radar](https://make.fun/badge/token-radar-01.svg)](https://make.fun/competitions/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/rio-112233/008/rank.svg)](https://make.fun/competitions/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/rio-112233/008/reward.svg)](https://make.fun/competitions/token-radar-01)

A token launch radar for the make.fun bounty **Build the best token launch radar** ($1,325). It reads the sealed DefiLlama snapshot (758 protocols, as of 2026-11-14), ranks every pre-token protocol by an implied token value, and shows a reader how to farm each one.

## The board

197 rows: all 40 watchlist protocols, plus every other rankable pre-token protocol in the snapshot — the early finds below the watchlist floor. Wrapped, staked and bridged products of tokens that already trade (WBTC, Binance staked ETH) are set aside, not ranked. Protocols whose token already trades are kept apart in the Live view and shown at the market's own capitalisation, never mixed into the ranking.

## The model (radar-2)

Implied value = TVL × category multiple × growth × maturity × chain breadth.

- **Category multiple (0.12–0.45):** a token's value tracks the fees its protocol can capture. Dexs and derivatives (0.45) keep a share of every trade; lending and CDPs (0.40) earn on every loan; bridges and wrappers (0.12–0.15) move other people's assets for a thin fee.
- **Growth:** the 7-day TVL change, clamped from −50% to +150%, so one hot week cannot crown a protocol and one bad week cannot bury a large one.
- **Maturity:** how long the protocol has run with no token yet — 0.65 for a new listing, up to 1.00 after three years.
- **Chain breadth:** 1% per extra chain, capped at 10%.

The same formula scores every protocol; no name is ever special-cased. Every row carries a 6-step farm plan derived from the protocol's own category, chains, TVL and age — and because the snapshot records no token for these protocols, no step ever names a ticker or claims a token exists.

## The dashboard

A static page (no network, no framework): a sortable, filterable board, a detail view for every protocol with the model's full breakdown, and a Live view for tokens that already trade.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json|directory>
```

Writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` into the output directory.
