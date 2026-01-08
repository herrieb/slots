// assets/js/config.js

export const SYMBOLS = [
    "cherry", "lemon", "seven", "grape",
    "bell", "strawberry", "bar", "orange",
];

export const ASSET_PATH = "assets/images/fruit/";

export const BET_MIN = 1;
export const BET_MAX = 200;
export const CREDITS_PER_COIN = 10;

// Payouts (higher payout = rarer)
export const PAYOUTS = {
    cherry: 5,
    lemon: 6,
    orange: 6,
    grape: 8,
    strawberry: 8,
    bell: 15,
    bar: 25,
    seven: 50,
};

export const TWO_OF_A_KIND_PAYOUT = 1;

// Reel render settings (must match CSS)
export const SYMBOL_HEIGHT = 170;
export const STRIP_LENGTH = 40;
export const VISIBLE_TOTAL = 5; // 2 above, middle, 2 below
export const BUFFER = 1;

export function symbolUrl(sym) {
    return `${ASSET_PATH}${sym}.png`;
}

/**
 * Weighted pool: weight = 1 / payout (rarer for higher payout)
 */
export function buildWeightPool() {
    const pool = [];
    const SCALE = 600;

    for (const sym of SYMBOLS) {
        const payout = PAYOUTS[sym] ?? 10;
        const w = 1 / payout;
        const count = Math.max(1, Math.round(w * SCALE));
        for (let i = 0; i < count; i++) pool.push(sym);
    }
    return pool;
}
