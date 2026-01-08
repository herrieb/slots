// assets/js/ui.js
import { PAYOUTS, symbolUrl } from "./config.js";
import { state } from "./state.js";

export function applyStageScale(stageEl) {
    const baseW = 1920;
    const baseH = 1080;

    const scale = Math.min(
        window.innerWidth / baseW,
        window.innerHeight / baseH
    );

    stageEl.style.transform = `scale(${scale})`;
}

export function pad3(n) {
    return String(n).padStart(3, "0");
}

export function setMessage(elMsg, text) {
    elMsg.textContent = text;
}

export function setStatus(elStatus, text) {
    elStatus.textContent = text;
}

export function buildPaytableUI(paytableGrid) {
    paytableGrid.innerHTML = Object.entries(PAYOUTS)
        .sort((a, b) => b[1] - a[1])
        .map(([sym, pay]) => `
      <div class="paytable-row">
        <img src="${symbolUrl(sym)}" alt="${sym}">
        <div class="paytable-name">${sym.toUpperCase()}</div>
        <div class="paytable-pay">${pay}×</div>
      </div>
    `).join("");
}

export function openModal(modal) {
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
}

export function closeModal(modal) {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
}

/**
 * HOLD visuals:
 * - available (flash): !spinning && !holdsUsed && credits > 0 && !modalOpen
 * - active (shine): hold is true
 */
export function renderHUD(dom) {
    const {
        elCredits, elBet, elMsg, elStatus,
        btnSpin, btnCoin, btnPayout,
        btnBetUp, btnBetDown, btnMaxBet,
        holdBtns,
        modal,
    } = dom;

    elCredits.textContent = pad3(state.credits);
    elBet.textContent = String(state.bet);

    const locked = state.spinning || modal.classList.contains("open");

    btnSpin.disabled = locked;
    btnCoin.disabled = locked;
    btnPayout.disabled = locked;

    btnBetUp.disabled = locked;
    btnBetDown.disabled = locked;
    btnMaxBet.disabled = locked;

    const holdAvailable =
        !locked &&
        !state.holdsUsed &&
        state.credits > 0;

    for (let i = 0; i < 3; i++) {
        const btn = holdBtns[i];

        btn.disabled = !holdAvailable;

        // Active state in your existing CSS
        btn.classList.toggle("active", state.holds[i]);

        // NEW visual states you asked for:
        btn.classList.toggle("flash", holdAvailable && !state.holds[i]);
        btn.classList.toggle("shine", state.holds[i]);
    }

    // Optional: keep status readable even if caller forgets
    if (!elStatus.textContent) elStatus.textContent = "READY";
    if (!elMsg.textContent) elMsg.textContent = "INSERT COIN";
}
