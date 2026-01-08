// assets/js/main.js
import { state } from "./state.js";
import { startReelLoop } from "./reel.js";
import {
    applyStageScale,
    buildPaytableUI,
    openModal,
    closeModal,
    renderHUD,
    setMessage,
    setStatus,
} from "./ui.js";
import {
    createReels,
    insertCoin,
    payout,
    toggleHold,
    increaseBet,
    decreaseBet,
    maxBet,
    spin,
} from "./game.js";

function getDom() {
    return {
        stageEl: document.getElementById("stage"),

        reelEls: [
            document.getElementById("reel0"),
            document.getElementById("reel1"),
            document.getElementById("reel2"),
        ],

        holdBtns: [
            document.getElementById("hold0"),
            document.getElementById("hold1"),
            document.getElementById("hold2"),
        ],

        btnSpin: document.getElementById("btnSpin"),
        btnCoin: document.getElementById("btnCoin"),
        btnPayout: document.getElementById("btnPayout"),

        btnBetUp: document.getElementById("btnBetUp"),
        btnBetDown: document.getElementById("btnBetDown"),
        btnMaxBet: document.getElementById("btnMaxBet"),

        btnInfo: document.getElementById("btnInfo"),
        modal: document.getElementById("paytableModal"),
        btnCloseInfo: document.getElementById("btnCloseInfo"),
        btnCloseInfo2: document.getElementById("btnCloseInfo2"),
        paytableGrid: document.getElementById("paytableGrid"),

        elCredits: document.getElementById("credits"),
        elBet: document.getElementById("bet"),
        elMsg: document.getElementById("message"),
        elStatus: document.getElementById("status"),
    };
}

function init() {
    const dom = getDom();

    // Stage scaling
    applyStageScale(dom.stageEl);
    window.addEventListener("resize", () => applyStageScale(dom.stageEl));

    // Build reels + start animation loop
    const reels = createReels(dom.reelEls);
    startReelLoop(reels);

    // Paytable UI
    buildPaytableUI(dom.paytableGrid);

    // Initial UI
    setStatus(dom.elStatus, "READY");
    setMessage(dom.elMsg, "INSERT COIN TO START");
    renderHUD(dom);

    // Buttons
    dom.btnCoin.addEventListener("click", () => insertCoin(dom));
    dom.btnPayout.addEventListener("click", () => payout(dom));
    dom.btnSpin.addEventListener("click", () => spin(dom, reels));

    dom.holdBtns.forEach((btn, idx) => {
        btn.addEventListener("click", () => toggleHold(dom, idx));
    });

    dom.btnBetUp.addEventListener("click", () => increaseBet(dom));
    dom.btnBetDown.addEventListener("click", () => decreaseBet(dom));
    dom.btnMaxBet.addEventListener("click", () => maxBet(dom));

    // Info modal
    dom.btnInfo.addEventListener("click", () => {
        buildPaytableUI(dom.paytableGrid);
        openModal(dom.modal);
        renderHUD(dom);
    });

    [dom.btnCloseInfo, dom.btnCloseInfo2].forEach(b => {
        b.addEventListener("click", () => {
            closeModal(dom.modal);
            renderHUD(dom);
        });
    });

    dom.modal.addEventListener("click", (e) => {
        if (e.target === dom.modal) {
            closeModal(dom.modal);
            renderHUD(dom);
        }
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
        if (dom.modal.classList.contains("open")) {
            if (e.key === "Escape") {
                closeModal(dom.modal);
                renderHUD(dom);
            }
            return;
        }

        if (e.key === "c") insertCoin(dom);
        if (e.key === "p") payout(dom);

        if (e.key === " ") {
            e.preventDefault();
            spin(dom, reels);
        }

        if (e.key === "1") toggleHold(dom, 0);
        if (e.key === "2") toggleHold(dom, 1);
        if (e.key === "3") toggleHold(dom, 2);

        if (e.key === "+") increaseBet(dom);
        if (e.key === "-") decreaseBet(dom);
    });
}

init();
