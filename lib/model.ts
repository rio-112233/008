// Token Radar model: one sealed snapshot in, one ranked board out.
//
// The board ranks every pre-token protocol the snapshot can rank (197 here):
// the 40 watchlist slugs are the floor, never the ceiling, and the other 157
// rankable pre-token protocols are the early rows the radar exists to find.
// Wrapped, staked and bridged products of tokens that already trade, and
// exchanges' own products, are set aside, not ranked: WBTC is Bitcoin on
// Ethereum, not a protocol still waiting on a launch of its own.
// Protocols whose token already trades are kept apart and shown with the
// market's own capitalisation, never mixed into the ranked board.
//
// Implied value follows only from the snapshot's own figures. For a protocol:
//
//   base      = tvl_usd x CATEGORY_MULTIPLE[category]
//   growth    = clamp(change_7d, -50, +150) per cent, 0 when unreported
//   growthMult= 1 + growth/100 x 0.6
//   maturity  = 0.65 + min(age_days, 1095)/1095 x 0.35   (unknown age: 0.80)
//   breadth   = 1 + min(chains - 1, 10) x 0.01
//   implied   = max(1, round(base x growthMult x maturity x breadth))
//
// Why a multiple per category: a token's value tracks the fees its protocol
// can capture, and fee capture differs by what the protocol does. Dexs,
// derivatives and lending keep a share of every trade or loan, so they carry
// the highest multiples; bridges and wrappers move other people's assets for
// a thin fee, so they carry the lowest. The table is a property of the
// category, never of a name: the same function scores every protocol, and no
// protocol name is ever special-cased.
//
// Growth is clamped so one hot week cannot crown a protocol, and one bad week
// cannot bury a large one. Maturity rewards a protocol that has run a long
// time with no token yet: it has survived, built a user base and still has a
// launch ahead of it. Breadth rewards distribution across chains, capped so
// a protocol listed on dozens of chains does not run away with the board.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_multiplier: number;
  breadth_per_chain: number;
  breadth_chain_cap: number;
  default_multiple: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.6,
  growth_floor: -50,
  growth_cap: 150,
  maturity_floor: 0.65,
  maturity_range: 0.35,
  maturity_days: 1095,
  unknown_age_multiplier: 0.8,
  breadth_per_chain: 0.01,
  breadth_chain_cap: 10,
  default_multiple: 0.28,
};

export const MODEL_VERSION = 'radar-2';

/** How many live-token protocols the Live view carries, by market cap. */
export const LIVE_ROWS = 24;

/**
 * The value multiple per category: what a dollar of TVL is worth as a future
 * token, by what the protocol does. Fee-capturing categories (trading,
 * lending, derivatives) sit at the top; thin-fee movers of other assets
 * (bridges, wrappers, staked products) sit at the bottom. A category the
 * table does not name takes the default multiple.
 */
export const CATEGORY_MULTIPLES: Record<string, number> = {
  Dexs: 0.45,
  Derivatives: 0.45,
  'Interest Rate Derivatives': 0.4,
  'Options Vault': 0.4,
  Lending: 0.4,
  CDP: 0.4,
  'CDP Manager': 0.38,
  'Collateral Markets': 0.38,
  'Prediction Market': 0.4,
  'Leveraged Farming': 0.38,
  'Yield Aggregator': 0.35,
  Yield: 0.35,
  'Liquidity Manager': 0.35,
  'Uncollateralized Lending': 0.35,
  Chain: 0.35,
  Payments: 0.35,
  RWA: 0.32,
  'Basis Trading': 0.32,
  'Risk Curators': 0.3,
  'Onchain Capital Allocator': 0.3,
  Restaking: 0.3,
  Privacy: 0.3,
  Insurance: 0.3,
  Indexes: 0.3,
  Farm: 0.3,
  'OTC Marketplace': 0.3,
  'Crypto Card Issuer': 0.3,
  'Decentralized BTC': 0.28,
  'Liquid Staking': 0.25,
  'Staking Pool': 0.25,
  CeDeFi: 0.25,
  'Governance Incentives': 0.25,
  'Anchor BTC': 0.22,
  'Stablecoin Wrapper': 0.2,
  'Dual-Token Stablecoin': 0.2,
  Bridge: 0.15,
  'Canonical Bridge': 0.12,
  'Cross Chain Bridge': 0.15,
  'Liquid Restaking': 0.22,
  'Restaked BTC': 0.2,
};

/** The multiple a category earns, or the default when the table names none. */
export function categoryMultiple(category: string | null): number {
  if (category === null) return MODEL.default_multiple;
  return CATEGORY_MULTIPLES[category] ?? MODEL.default_multiple;
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    category_multiple: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  category_multiple: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  breadth_multiplier: number;
  on_watchlist: boolean;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** A pre-token protocol set aside from the ranking: a wrapped, staked or bridged product, or an exchange's own product — not a launch of its own. */
export interface SetAsideRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  reason: string;
}

/** How many set-aside protocols the Live view carries, by TVL. */
export const SET_ASIDE_ROWS = 24;

/** Everything the dashboard needs: the board, the live set, and the model. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  set_aside_size: number;
  rows: RadarRow[];
  live: LiveRow[];
  set_aside: SetAsideRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The four multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
): { implied: number; categoryMult: number; growthPct: number; growthMult: number; maturityMult: number; breadthMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const maturityMult =
    age === null
      ? model.unknown_age_multiplier
      : model.maturity_floor + (Math.min(Math.max(age, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const extraChains = Math.min(Math.max(protocol.chains.length - 1, 0), model.breadth_chain_cap);
  const breadthMult = 1 + extraChains * model.breadth_per_chain;
  const categoryMult = categoryMultiple(protocol.category);
  const base = protocol.tvl_usd * categoryMult;
  const implied = Math.max(1, Math.round(base * growthMult * maturityMult * breadthMult));
  return { implied, categoryMult, growthPct, growthMult, maturityMult, breadthMult, age };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/**
 * The categories whose products are not a launch of their own: a bridge
 * moves another chain's asset, a liquid staking or restaking product is a
 * receipt for a token that already trades.
 */
const NOT_A_LAUNCH_CATEGORY = new Set([
  'Bridge',
  'Canonical Bridge',
  'Cross Chain Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

/** Exchange names: a product beginning with one is that exchange's product. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;

/** A whole word wrapped, staked or staking anywhere in the name. */
const WRAPPED_OR_STAKED = /\bwrapped\b|\bstaked\b|\bstaking\b/i;

/**
 * Whether a protocol is a wrapped, staked or bridged product of a token that
 * already trades, or an exchange's own product: WBTC is Bitcoin on Ethereum,
 * Binance staked ETH is ETH in Binance's staking product, and neither is a
 * protocol still waiting on a launch of its own.
 */
export function isWrappedOrStakedProduct(p: SnapshotProtocol): boolean {
  return NOT_A_LAUNCH_CATEGORY.has(p.category ?? '') || EXCHANGE_PREFIX.test(p.name) || WRAPPED_OR_STAKED.test(p.name);
}

/** Whether a protocol is one the board may rank: pre-token, not an exchange, not a versioned pool, and not a wrapped, staked or bridged product. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && !isWrappedOrStakedProduct(p) && !VERSIONED.test(p.name);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The chains a protocol names, as a short phrase for a farm step. */
function chainPhrase(p: SnapshotProtocol): string {
  if (p.chains.length === 0) return 'its main chain';
  if (p.chains.length === 1) return p.chains[0]!;
  return `${p.chains[0]} and ${p.chains[1]}`;
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one core action, in words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chains: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Supply $${capital} of USDC to ${name} on ${chains}, borrow a small amount against it, then repay the borrow so the loan cycle is on record.`;
  if (c.includes('dex'))
    return `Provide $${capital} of liquidity to ${name}'s main pool on ${chains} in a narrow price range and keep the position open.`;
  if (c.includes('derivative') || c.includes('perpetual') || c.includes('options'))
    return `Deposit $${capital} of USDC as margin on ${name} on ${chains} and open one small hedged position.`;
  if (c.includes('bridge'))
    return `Bridge $${capital} of USDC to ${chains} through ${name} and use the bridged funds in an app on the destination chain.`;
  if (c.includes('staking') || c.includes('restak'))
    return `Stake $${capital} of the chain's staking asset through ${name} on ${chains} and keep the receipt token in the same wallet.`;
  if (c.includes('yield') || c.includes('farm') || c.includes('leveraged'))
    return `Deposit $${capital} into ${name}'s highest-TVL vault on ${chains} and let the yield compound in the position.`;
  if (c.includes('curator') || c.includes('allocator'))
    return `Deposit $${capital} into a ${name} vault on ${chains} and keep the vault shares in the farming wallet.`;
  if (c.includes('rwa'))
    return `Mint $${capital} of the protocol's yield-bearing asset on ${chains} and hold it through one full distribution cycle.`;
  if (c.includes('prediction'))
    return `Fund $${capital} and place one small position on a ${name} market on ${chains} that settles within the month.`;
  if (c.includes('stable'))
    return `Mint or deposit $${capital} of the stable asset through ${name} on ${chains} and keep it in the position.`;
  if (c.includes('insurance'))
    return `Buy $${capital} of cover from ${name} on ${chains} and keep the policy active for the full term.`;
  if (c.includes('payment') || c.includes('card'))
    return `Spend $${capital} through ${name} on ${chains} for a real purchase and keep the receipt in the app.`;
  if (c.includes('chain'))
    return `Bridge $${capital} of USDC onto the ${name} chain and use it in one of the chain's own apps.`;
  return `Deposit $${capital} of USDC into ${name} on ${chains} and keep the position open.`;
}

/** A second, category-specific action so the plan is not one move repeated. */
function secondActionFor(p: SnapshotProtocol, capital: number, chains: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('dex') || c.includes('yield') || c.includes('farm'))
    return `Swap $${Math.max(10, Math.round(capital / 5))} of USDC for another asset inside ${name} on ${chains} so the wallet shows trading activity as well as liquidity.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Supply a second, smaller deposit of $${Math.max(10, Math.round(capital / 5))} to ${name} on ${chains} a week later so the wallet shows repeated use.`;
  if (c.includes('bridge'))
    return `Bridge a second, smaller amount of $${Math.max(10, Math.round(capital / 5))} back through ${name} so the wallet shows two-way use.`;
  if (c.includes('staking') || c.includes('restak'))
    return `Top up the stake by $${Math.max(10, Math.round(capital / 5))} through ${name} on ${chains} after the first week.`;
  if (c.includes('derivative') || c.includes('perpetual') || c.includes('options') || c.includes('prediction'))
    return `Close the first position on ${name} and open a second one half its size, so the wallet shows more than one trade.`;
  return `Make a second deposit of $${Math.max(10, Math.round(capital / 5))} into ${name} on ${chains} a week later so the wallet shows repeated use.`;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time.
 * The plan is derived from the protocol's own record (category, chains, TVL,
 * age), never from a hand-written list of names. The snapshot records no
 * token for these protocols, so no step ever names a ticker or claims a
 * token exists: the plan farms the protocol itself, and says so.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chains = chainPhrase(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = capital >= 150 ? 8 : 4;
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm with ${p.name}, and keep its seed phrase offline.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chains),
      cost: `$${capital} of capital and about $${gas} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: secondActionFor(p, capital, chains),
      cost: `about $${Math.max(10, Math.round(capital / 5))} of capital and $2 of gas`,
      time: '10 minutes',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot, and check the protocol's own points or rewards page once a week.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `This snapshot records no token for ${p.name}, so never pay anyone to claim one: only trust a launch the protocol itself announces on its own page.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, even one the snapshot no longer carries.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other rankable pre-token protocol, at any TVL.
  // No cap, no TVL sort: the model, not size alone, decides the order.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, model);
    return { p, v };
  });
  scored.sort((a, b) => b.v.implied - a.v.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    age_days: s.v.age,
    implied_value_usd: s.v.implied,
    model: {
      category_multiple: s.v.categoryMult,
      growth_pct: s.v.growthPct,
      growth_multiplier: round4(s.v.growthMult),
      maturity_multiplier: round4(s.v.maturityMult),
      breadth_multiplier: round4(s.v.breadthMult),
      age_days: s.v.age,
    },
    farm_steps: farmSteps(s.p, s.v.age).map(stepText),
  }));
}

/** The live-token protocols, by market cap, for the dashboard's Live view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** Why a pre-token protocol is set aside from the ranking, in one phrase. */
export function setAsideReason(p: SnapshotProtocol): string {
  if (p.category === 'CEX' || EXCHANGE_PREFIX.test(p.name)) return 'exchange product';
  if ((p.category ?? '').includes('Bridge')) return 'bridge product';
  if ((p.category ?? '').includes('Staking') || (p.category ?? '').includes('Restak')) return 'staked product';
  if (WRAPPED_OR_STAKED.test(p.name)) return 'wrapped / staked product';
  if (VERSIONED.test(p.name)) return 'versioned pool of another protocol';
  return 'not a launch of its own';
}

/** The pre-token protocols set aside from the ranking, by TVL, for the dashboard's Live view. */
export function setAsideRows(snapshot: Snapshot): SetAsideRow[] {
  return snapshot.protocols
    .filter((p) => isPreToken(p) && !isRankable(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd)
    .slice(0, SET_ASIDE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      change_7d: p.change_7d,
      reason: setAsideReason(p),
    }));
}

/** A board row's compact form for data.js. */
export function radarRow(row: BoardRow, onWatchlist: boolean): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    category_multiple: row.model.category_multiple,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    breadth_multiplier: row.model.breadth_multiplier,
    on_watchlist: onWatchlist,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const setAside = setAsideRows(snapshot);
  const watch = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watch.has(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    set_aside_size: snapshot.protocols.filter((p) => isPreToken(p) && !isRankable(p)).length,
    rows: board.map((r) => radarRow(r, watch.has(r.slug))),
    live,
    set_aside: setAside,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100) return `the board holds ${board.length} rows, fewer than 100`;
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
