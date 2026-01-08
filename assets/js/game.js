// assets/js/game.js
import {
    BET_MIN,
    BET_MAX,
    CREDITS_PER_COIN,
    PAYOUTS,
    TWO_OF_A_KIND_PAYOUT,
    buildWeightPool,
} from "./config.js";
import { state, handleHoldsAfterSpin, enableHoldsOnCoin, clampBetToCredits } from "./state.js";
import { renderHUD, setMessage, setStatus } from "./ui.js";
import { Reel } from "./reel.js";

// ----- Weighted random with “no consecutive same” support -----
const WEIGHT_POOL = buildWeightPool();

export function weightedRandom(exclude = null) {
    let sym;
    do {
        sym = WEIGHT_POOL[Math.floor(Math.random() * WEIGHT_POOL.length)];
    } while (sym === exclude);
    return sym;
}

// ----- Create reels (down, up, down) -----
export function createReels(reelEls) {
    const reels = [
        new Reel(reelEls[0],  1, weightedRandom),
        new Reel(reelEls[1], -1, weightedRandom),
        new Reel(reelEls[2],  1, weightedRandom),
    ];

    // initialize middle symbols
    state.reels = reels.map(r => r.getSymbolAt(r.position));
    return reels;
}

// ----- Win logic -----
export function calcWin() {
    const [a, b, c] = state.reels;

    if (a === b && b === c) {
        return (PAYOUTS[a] ?? 0) * state.bet;
    }

    if (a === b || b === c || a === c) {
        return TWO_OF_A_KIND_PAYOUT * state.bet;
    }

    return 0;
}

// ----- Actions -----
export function insertCoin(dom) {
    state.credits += CREDITS_PER_COIN;

    enableHoldsOnCoin();
    clampBetToCredits();

    setMessage(dom.elMsg, `+${CREDITS_PER_COIN} CREDITS`);
    setStatus(dom.elStatus, "READY");
    renderHUD(dom);
}

export function payout(dom) {
    if (state.credits <= 0) {
        setMessage(dom.elMsg, "NO CREDITS");
        return;
    }

    const coins = Math.floor(state.credits / CREDITS_PER_COIN);
    const remainder = state.credits % CREDITS_PER_COIN;

    if (coins <= 0) {
        setMessage(dom.elMsg, "NOT ENOUGH CREDITS FOR PAYOUT");
        return;
    }

    state.credits = remainder;
    state.bet = BET_MIN;
    state.holds = [false, false, false];
    state.holdsConsumed = false;
    state.spinning = false;

    setMessage(dom.elMsg, `PAYOUT: ${coins} COIN(S)`);
    setStatus(dom.elStatus, "READY");
    renderHUD(dom);
}

export function toggleHold(dom, idx) {
    if (state.spinning) return;

    // Holds only when available (and you asked: after win should be possible once a coin was inserted)
    if (state.holdsUsed || state.credits <= 0) {
        setMessage(dom.elMsg, "HOLD NOT AVAILABLE");
        return;
    }

    state.holds[idx] = !state.holds[idx];
    setMessage(dom.elMsg, `HOLD ${idx + 1}: ${state.holds[idx] ? "ON" : "OFF"}`);
    renderHUD(dom);
}

export function increaseBet(dom) {
    const maxAllowed = Math.min(state.credits, BET_MAX);
    if (state.bet < maxAllowed) {
        state.bet += 1;
        setMessage(dom.elMsg, `BET: ${state.bet}`);
    } else {
        setMessage(dom.elMsg, state.credits === 0 ? "INSERT COIN" : "BET AT MAX");
    }
    renderHUD(dom);
}

export function decreaseBet(dom) {
    if (state.bet > BET_MIN) {
        state.bet -= 1;
        setMessage(dom.elMsg, `BET: ${state.bet}`);
    }
    renderHUD(dom);
}

export function maxBet(dom) {
    const maxAllowed = Math.min(state.credits, BET_MAX);
    if (maxAllowed >= BET_MIN) {
        state.bet = maxAllowed;
        setMessage(dom.elMsg, `MAX BET: ${state.bet}`);
    } else {
        setMessage(dom.elMsg, "INSERT COIN");
    }
    renderHUD(dom);
}

// ----- Spin logic -----
export function spin(dom, reels) {
    if (state.spinning) return;
    if (dom.modal.classList.contains("open")) return;

    if (state.credits < state.bet) {
        setMessage(dom.elMsg, `NEED ${state.bet} CREDIT(S)`);
        setStatus(dom.elStatus, "INSERT COIN");
        renderHUD(dom);
        return;
    }

    state.credits -= state.bet;
    state.spinning = true;

    setStatus(dom.elStatus, "SPINNING");
    setMessage(dom.elMsg, "GOOD LUCK!");
    renderHUD(dom);

    const stopTimes = [
        1200 + Math.random() * 250,
        1600 + Math.random() * 250,
        2000 + Math.random() * 250,
    ];

    // Start reels (skip held)
    for (let i = 0; i < 3; i++) {
        if (state.holds[i]) continue;
        reels[i].start();
    }

    let stoppedCount = 0;

    function markStopped() {
        stoppedCount += 1;
        if (stoppedCount === 3) finishSpin();
    }

    // Stop reels at their stop time
    for (let i = 0; i < 3; i++) {
        if (state.holds[i]) {
            // held reel is effectively "already stopped"
            markStopped();
            continue;
        }

        setTimeout(() => {
            const mid = reels[i].stop();
            state.reels[i] = mid;
            markStopped();
        }, stopTimes[i]);
    }

    function finishSpin() {
        const win = calcWin();

        if (win > 0) {
            state.credits += win;
            setMessage(dom.elMsg, `WIN! +${win}`);
            setStatus(dom.elStatus, "WIN");
        } else {
            setMessage(dom.elMsg, "NO WIN");
            setStatus(dom.elStatus, "READY");
        }

        handleHoldsAfterSpin();

        state.spinning = false;
        renderHUD(dom);
    }
}
