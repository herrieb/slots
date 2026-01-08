// =====================
// CONFIG
// =====================

// Symbols (filenames must exist in /assets/images/fruit/)
const SYMBOLS = [
    "cherry", "lemon", "seven", "grape",
    "bell", "strawberry", "bar", "orange",
];

const ASSET_PATH = "assets/images/fruit/";
const BET_MIN = 1;
const BET_MAX = 20; // cap for sanity; MAX BET still limited by credits

// Payout table (per 1 credit bet)
const PAYOUTS = {
    cherry: 5,
    lemon: 6,
    orange: 6,
    grape: 8,
    strawberry: 8,
    bell: 15,
    bar: 25,
    seven: 50,
};

const TWO_OF_A_KIND_PAYOUT = 1;

// Reel animation/render params
const SYMBOL_HEIGHT = 170;     // MUST match CSS .reel-symbol height
const STRIP_LENGTH = 40;       // reel strip length
const VISIBLE_TOTAL = 5;       // 5 items: 2 above, middle, 2 below
const BUFFER = 2;              // middle index = 2

// Higher payout => lower chance
// We'll use weight = 1 / payout, scaled into an integer pool.
const WEIGHT_POOL = (() => {
    const pool = [];
    const SCALE = 600; // increase for smoother distribution
    for (const s of SYMBOLS) {
        const w = 1 / (PAYOUTS[s] || 10);
        const count = Math.max(1, Math.round(w * SCALE));
        for (let i = 0; i < count; i++) pool.push(s);
    }
    return pool;
})();

function weightedRandom(exclude = null) {
    let sym;
    do {
        sym = WEIGHT_POOL[Math.floor(Math.random() * WEIGHT_POOL.length)];
    } while (sym === exclude);
    return sym;
}

function symbolUrl(s) {
    return `${ASSET_PATH}${s}.png`;
}

// =====================
// STATE
// =====================

const state = {
    credits: 0,
    bet: BET_MIN,
    holds: [false, false, false],
    reels: ["cherry", "lemon", "orange"], // middle symbols
    spinning: false,
    holdsUsed: false, // holds valid for only one round, then need coin to re-enable
};

// =====================
// DOM
// =====================

const stageEl = document.getElementById("stage");

const reelEls = [
    document.getElementById("reel0"),
    document.getElementById("reel1"),
    document.getElementById("reel2"),
];

const holdBtns = [
    document.getElementById("hold0"),
    document.getElementById("hold1"),
    document.getElementById("hold2"),
];

const btnSpin = document.getElementById("btnSpin");
const btnCoin = document.getElementById("btnCoin");
const btnPayout = document.getElementById("btnPayout");

const btnBetUp = document.getElementById("btnBetUp");
const btnBetDown = document.getElementById("btnBetDown");
const btnMaxBet = document.getElementById("btnMaxBet");

const btnInfo = document.getElementById("btnInfo");
const modal = document.getElementById("paytableModal");
const btnCloseInfo = document.getElementById("btnCloseInfo");
const btnCloseInfo2 = document.getElementById("btnCloseInfo2");
const paytableGrid = document.getElementById("paytableGrid");

const elCredits = document.getElementById("credits");
const elBet = document.getElementById("bet");
const elMsg = document.getElementById("message");
const elStatus = document.getElementById("status");

// =====================
// RESPONSIVE SCALE (1920x1080 stage)
// =====================

function applyStageScale() {
    const baseW = 1920;
    const baseH = 1080;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const scale = Math.min(vw / baseW, vh / baseH);

    // Apply scale and center nicely
    stageEl.style.transform = `scale(${scale})`;
}

window.addEventListener("resize", applyStageScale);

// =====================
// REEL ENGINE
// =====================

class Reel {
    constructor(el, direction) {
        this.el = el;
        this.direction = direction; // 1 = down, -1 = up
        this.symbols = [];
        this.position = 0; // middle position index in strip
        this.offset = 0;   // pixel offset (smooth movement)
        this.speed = 0;
        this.spinning = false;

        this.items = [];
        this.buildStrip();
        this.buildDOM();
        this.render();
    }

    buildStrip() {
        this.symbols = [];
        let last = null;

        for (let i = 0; i < STRIP_LENGTH; i++) {
            const sym = weightedRandom(last); // prevent repeats on strip
            this.symbols.push(sym);
            last = sym;
        }

        this.position = Math.floor(STRIP_LENGTH / 2);
    }

    buildDOM() {
        this.el.innerHTML = "";
        this.items = [];
        for (let i = 0; i < VISIBLE_TOTAL; i++) {
            const div = document.createElement("div");
            div.className = "reel-symbol";
            const img = document.createElement("img");
            img.alt = "symbol";
            div.appendChild(img);
            this.el.appendChild(div);
            this.items.push(div);
        }
    }

    getSymbolAt(index) {
        const idx = (index + STRIP_LENGTH) % STRIP_LENGTH;
        return this.symbols[idx];
    }

    render() {
        // Fill 5 visible items based on current position
        for (let i = 0; i < VISIBLE_TOTAL; i++) {
            const sym = this.getSymbolAt(this.position + i - BUFFER);
            const img = this.items[i].querySelector("img");
            img.src = symbolUrl(sym);
        }
        this.el.style.transform = `translateY(${this.offset}px)`;
    }

    start() {
        // If you want "reel refresh" each spin, uncomment next line:
        // this.buildStrip();
        this.speed = 18 * this.direction;
        this.spinning = true;
    }

    stop() {
        this.spinning = false;
        this.offset = 0;
        this.render();
        // middle symbol:
        return this.getSymbolAt(this.position);
    }

    update() {
        if (!this.spinning) return;

        this.offset += this.speed;

        if (Math.abs(this.offset) >= SYMBOL_HEIGHT) {
            this.offset = 0;
            this.position = (this.position + this.direction + STRIP_LENGTH) % STRIP_LENGTH;
        }

        this.render();
    }
}

// Create reels (left/down, middle/up, right/down)
const reels = [
    new Reel(reelEls[0],  1),
    new Reel(reelEls[1], -1),
    new Reel(reelEls[2],  1),
];

// Initialize state middle symbols from reels
state.reels = reels.map(r => r.getSymbolAt(r.position));

// Main animation loop
function loop() {
    reels.forEach(r => r.update());
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// =====================
// PAYTABLE / INFO
// =====================

function buildPaytableUI() {
    // Sort by payout descending (most exciting at top)
    const entries = Object.entries(PAYOUTS).sort((a, b) => b[1] - a[1]);

    paytableGrid.innerHTML = entries.map(([sym, pay]) => {
        return `
      <div class="paytable-row">
        <img src="${symbolUrl(sym)}" alt="${sym}">
        <div class="paytable-name">${sym.toUpperCase()}</div>
        <div class="paytable-pay">${pay}×</div>
      </div>
    `;
    }).join("");
}

function openModal() {
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
}

// =====================
// WIN LOGIC
// =====================

function calcWin(reels3, bet) {
    const [a, b, c] = reels3;

    // 3 of a kind
    if (a === b && b === c) {
        const base = PAYOUTS[a] ?? 0;
        return base * bet;
    }

    // any 2 of a kind
    if (a === b || b === c || a === c) {
        return TWO_OF_A_KIND_PAYOUT * bet;
    }

    return 0;
}

// =====================
// UI RENDER
// =====================

function setMessage(text) {
    elMsg.textContent = text;
}

function setStatus(text) {
    elStatus.textContent = text;
}

function pad3(n) {
    return String(n).padStart(3, "0");
}

function renderHUD() {
    elCredits.textContent = pad3(state.credits);
    elBet.textContent = String(state.bet);

    // Disable rules
    const disabled = state.spinning || modal.classList.contains("open");

    btnSpin.disabled = disabled;
    btnCoin.disabled = disabled;
    btnPayout.disabled = disabled;

    btnBetUp.disabled = disabled;
    btnBetDown.disabled = disabled;
    btnMaxBet.disabled = disabled;

    // Hold buttons: disabled during spin, disabled after holdsUsed until coin inserted
    for (let i = 0; i < 3; i++) {
        holdBtns[i].disabled = disabled || state.holdsUsed;
        holdBtns[i].classList.toggle("active", state.holds[i]);
    }
}

// =====================
// BET CONTROLS
// =====================

function increaseBet() {
    // You can bet up to your credits, also bounded by BET_MAX
    const maxAllowed = Math.min(state.credits, BET_MAX);
    if (state.bet < maxAllowed) {
        state.bet += 1;
        setMessage(`BET: ${state.bet}`);
    } else {
        setMessage(state.credits === 0 ? "INSERT COIN" : "BET AT MAX");
    }
    renderHUD();
}

function decreaseBet() {
    if (state.bet > BET_MIN) {
        state.bet -= 1;
        setMessage(`BET: ${state.bet}`);
    }
    renderHUD();
}

function maxBet() {
    const maxAllowed = Math.min(state.credits, BET_MAX);
    if (maxAllowed >= BET_MIN) {
        state.bet = Math.max(BET_MIN, maxAllowed);
        setMessage(`MAX BET: ${state.bet}`);
    } else {
        setMessage("INSERT COIN");
    }
    renderHUD();
}

// =====================
// ACTIONS
// =====================

function insertCoin() {
    state.credits += 1;

    // Unlock holds again after inserting coin
    state.holdsUsed = false;

    // If bet is higher than credits, clamp bet down
    if (state.bet > state.credits) state.bet = Math.max(BET_MIN, state.credits);

    setMessage("+1 CREDIT");
    setStatus("READY");
    renderHUD();
}

function payout() {
    if (state.credits <= 0) {
        setMessage("NO CREDITS");
        return;
    }
    const amount = state.credits;
    state.credits = 0;
    state.bet = BET_MIN;
    state.holds = [false, false, false];
    state.holdsUsed = false;

    setMessage(`PAYOUT: ${amount}`);
    setStatus("READY");
    renderHUD();
}

function toggleHold(idx) {
    if (state.holdsUsed) {
        setMessage("HOLD USED - INSERT COIN");
        return;
    }
    if (state.spinning) return;

    state.holds[idx] = !state.holds[idx];
    setMessage(`HOLD ${idx + 1}: ${state.holds[idx] ? "ON" : "OFF"}`);
    renderHUD();
}

// =====================
// SPIN LOGIC
// =====================

function spin() {
    if (state.spinning) return;
    if (modal.classList.contains("open")) return;

    if (state.credits < state.bet) {
        setMessage(`NEED ${state.bet} CREDIT(S)`);
        setStatus("INSERT COIN");
        return;
    }

    // Deduct bet
    state.credits -= state.bet;

    state.spinning = true;
    setStatus("SPINNING");
    setMessage("GOOD LUCK!");
    renderHUD();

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
        const win = calcWin(state.reels, state.bet);

        if (win > 0) {
            state.credits += win;
            setMessage(`WIN! +${win}`);
            setStatus("WIN");
        } else {
            setMessage("NO WIN");
            setStatus("READY");
        }

        // Holds expire after one round
        state.holds = [false, false, false];
        state.holdsUsed = true;

        state.spinning = false;
        renderHUD();
    }
}

// =====================
// EVENTS
// =====================

btnCoin.addEventListener("click", insertCoin);
btnPayout.addEventListener("click", payout);
btnSpin.addEventListener("click", spin);

holdBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => toggleHold(idx));
});

btnBetUp.addEventListener("click", increaseBet);
btnBetDown.addEventListener("click", decreaseBet);
btnMaxBet.addEventListener("click", maxBet);

// Info modal events
btnInfo.addEventListener("click", () => {
    buildPaytableUI();
    openModal();
    renderHUD();
});
btnCloseInfo.addEventListener("click", () => { closeModal(); renderHUD(); });
btnCloseInfo2.addEventListener("click", () => { closeModal(); renderHUD(); });

// Click outside modal to close
modal.addEventListener("click", (e) => {
    if (e.target === modal) { closeModal(); renderHUD(); }
});

// ESC to close modal
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
        closeModal(); renderHUD();
    }
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
    if (modal.classList.contains("open")) return;

    if (e.key === "c") insertCoin();
    if (e.key === " ") { e.preventDefault(); spin(); }
    if (e.key === "p") payout();

    if (e.key === "1") toggleHold(0);
    if (e.key === "2") toggleHold(1);
    if (e.key === "3") toggleHold(2);

    if (e.key === "+") increaseBet();
    if (e.key === "-") decreaseBet();
});

// =====================
// INIT
// =====================

function init() {
    applyStageScale();
    buildPaytableUI();
    setStatus("READY");
    setMessage("INSERT COIN TO START");
    renderHUD();
}

init();
