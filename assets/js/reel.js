// assets/js/reel.js
import {
    STRIP_LENGTH,
    VISIBLE_TOTAL,
    BUFFER,
    SYMBOL_HEIGHT,
    symbolUrl,
} from "./config.js";

export class Reel {
    constructor(el, direction, weightedRandomFn) {
        this.el = el;
        this.direction = direction; // 1 = down, -1 = up
        this.weightedRandom = weightedRandomFn;

        this.symbols = [];
        this.position = 0;
        this.offset = 0;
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
            const sym = this.weightedRandom(last); // never repeat consecutively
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
        return this.symbols[(index + STRIP_LENGTH) % STRIP_LENGTH];
    }

    render() {
        for (let i = 0; i < VISIBLE_TOTAL; i++) {
            const sym = this.getSymbolAt(this.position + i - BUFFER);
            this.items[i].querySelector("img").src = symbolUrl(sym);
        }
        this.el.style.transform = `translateY(${this.offset}px)`;
    }

    start() {
        // If you want a “fresh strip” every spin, uncomment this:
        // this.buildStrip();
        this.speed = 18 * this.direction;
        this.spinning = true;
    }

    stop() {
        this.spinning = false;
        this.offset = 0;
        this.render();
        return this.getSymbolAt(this.position); // middle symbol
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

export function startReelLoop(reels) {
    function loop() {
        reels.forEach(r => r.update());
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
}
