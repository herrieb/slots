// assets/js/state.js
import { BET_MIN } from "./config.js";

export const state = {
    credits: 0,
    bet: BET_MIN,

    // Middle symbols (the ones that count)
    reels: ["cherry", "lemon", "orange"],

    // HOLD state
    holds: [false, false, false],

    /**
     * true  = HOLD has been consumed (only if actually used in a spin)
     * false = HOLD is available
     */
    holdsConsumed: false,

    spinning: false,
};

/**
 * Called after a spin finishes.
 * HOLD is consumed ONLY if it was actually used.
 */
export function handleHoldsAfterSpin() {
    const usedHoldThisSpin = state.holds.some(h => h === true);

    if (usedHoldThisSpin) {
        state.holdsConsumed = true;
    }

    // Always reset visual hold buttons after spin
    state.holds = [false, false, false];
}

/**
 * Called when a coin is inserted.
 * This re-enables HOLD availability.
 */
export function enableHoldsOnCoin() {
    state.holdsConsumed = false;
}

/**
 * Ensure bet is always valid relative to credits.
 */
export function clampBetToCredits() {
    if (state.credits <= 0) {
        state.bet = BET_MIN;
        return;
    }

    if (state.bet > state.credits) {
        state.bet = Math.max(BET_MIN, state.credits);
    }
}
