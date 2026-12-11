// =========================================================
// ELLETHESAINT — MESSAGE FORM
// Draws each message as an image and sends it to a
// Cloudflare Worker, which delivers it to Discord.
// =========================================================

const MESSAGE_ENDPOINT = "https://elle-message-relay.ellethesaint.workers.dev";

const MAX_PER_HOUR = 5;        // per visitor's browser
const COOLDOWN_SECONDS = 30;   // wait between messages

const messageForm = document.getElementById("messageForm");
const messageContent = document.getElementById("messageContent");
const messageCounter = document.getElementById("messageCounter");
const messageStatus = document.getElementById("messageStatus");
const submitButton = messageForm.querySelector(".message-submit");

messageContent.addEventListener("input", () => {
    messageCounter.textContent = `${messageContent.value.length} / 1000`;
});

function showStatus(text) {
    messageStatus.textContent = text;
    messageStatus.classList.add("is-visible");
}

// ---- simple per-browser limit (storage may be blocked, so guarded) ----
function checkLimit() {
    try {
        const now = Date.now();
        const sent = JSON.parse(localStorage.getItem("sentMessages") || "[]")
            .filter(t => now - t < 3600000);
        if (sent.length && now - sent[sent.length - 1] < COOLDOWN_SECONDS * 1000) {
            return "Please wait a moment before sending another message.";
        }
        if (sent.length >= MAX_PER_HOUR) {
            return "You've sent a few messages already. Please try again later.";
        }
    } catch (e) {}
    return null;
}

function recordSent() {
    try {
        const now = Date.now();
        const sent = JSON.parse(localStorage.getItem("sentMessages") || "[]")
            .filter(t => now - t < 3600000);
        sent.push(now);
        localStorage.setItem("sentMessages", JSON.stringify(sent));
    } catch (e) {}
}

// ---- word-wrap helper (also splits very long words) ----
function wrapText(ctx, text, maxWidth) {
    const lines = [];
    for (const paragraph of text.split("\n")) {
        if (paragraph.trim() === "") { lines.push(""); continue; }
        let line = "";
        for (const word of paragraph.split(/\s+/)) {
            let chunk = word;
            while (ctx.measureText(chunk).width > maxWidth) {
                let cut = chunk.length;
                while (cut > 1 && ctx.measureText(chunk.slice(0, cut)).width > maxWidth) cut--;
                if (line) { lines.push(line); line = ""; }
                lines.push(chunk.slice(0, cut));
                chunk = chunk.slice(cut);
            }
            const test = line ? line + " " + chunk : chunk;
            if (ctx.measureText(test).width > maxWidth && line) {
                lines.push(line);
                line = chunk;
            } else {
                line = test;
            }
        }
        lines.push(line);
    }
    return lines;
}

// ---- draw the message as an image ----
function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

async function renderMessageImage(name, message) {
    try {
        await Promise.all([
            document.fonts.load('700 34px "Orbitron"'),
            document.fonts.load('34px "Space Grotesk"')
        ]);
    } catch (e) {}

    const W = 1000;          // image width
    const M = 30;            // margin around the card
    const CARD_W = W - M * 2;
    const TOP_BAR_H = 80;
    const BOX_X = M + 40;
    const BOX_W = CARD_W - 80;
    const BOX_PAD = 36;
    const LINE_H = 50;
    const FOOTER_H = 80;
    const bodyFont = '34px "Space Grotesk", sans-serif';

    // measure the message so the image height fits it
    const probe = document.createElement("canvas").getContext("2d");
    probe.font = bodyFont;
    const lines = wrapText(probe, message, BOX_W - BOX_PAD * 2);

    const dividerTop = M + TOP_BAR_H;
    const boxTop = dividerTop + 160;
    const boxH = lines.length * LINE_H + BOX_PAD * 2 - 8;
    const dividerBottom = boxTop + boxH + 44;
    const cardBottom = dividerBottom + FOOTER_H;
    const H = cardBottom + M;

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // page background + glow
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, 650);
    glow.addColorStop(0, "rgba(22,119,255,0.30)");
    glow.addColorStop(1, "rgba(22,119,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // card
    roundedRect(ctx, M, M, CARD_W, cardBottom - M, 22);
    ctx.fillStyle = "#0a0f1a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#3b97ff";
    ctx.stroke();

    // top bar: three dots + site address
    ctx.fillStyle = "#3b97ff";
    [0, 1, 2].forEach(i => {
        ctx.beginPath();
        ctx.arc(M + 44 + i * 30, M + TOP_BAR_H / 2, 9, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    ctx.fillStyle = "#65b5ff";
    ctx.font = '500 20px "Orbitron", sans-serif';
    ctx.fillText("saintmikha.github.io/art-portfolio", W - M - 36, M + TOP_BAR_H / 2 + 1);

    // dividers
    ctx.fillStyle = "#3b97ff";
    ctx.fillRect(M, dividerTop - 1, CARD_W, 3);
    ctx.fillRect(M, dividerBottom - 1, CARD_W, 3);

    // title + sender
    ctx.textAlign = "center";
    ctx.fillStyle = "#65b5ff";
    ctx.font = '700 34px "Orbitron", sans-serif';
    ctx.fillText("LEAVE ME A MESSAGE!", W / 2, dividerTop + 62);

    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = '500 18px "Orbitron", sans-serif';
    ctx.fillText("FROM: " + name.toUpperCase(), W / 2, dividerTop + 112);

    // message box
    roundedRect(ctx, BOX_X, boxTop, BOX_W, boxH, 14);
    ctx.fillStyle = "rgba(22,119,255,0.12)";
    ctx.fill();

    ctx.fillStyle = "#e8eefc";
    ctx.font = bodyFont;
    let y = boxTop + BOX_PAD + LINE_H / 2 - 4;
    for (const line of lines) {
        ctx.fillText(line, W / 2, y);
        y += LINE_H;
    }

    // footer: date and time in GMT+8
    const now = new Date();
    const datePart = now.toLocaleDateString("en-US", {
        timeZone: "Asia/Manila", year: "numeric", month: "long", day: "numeric"
    });
    const timePart = now.toLocaleTimeString("en-US", {
        timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit", hour12: true
    });

    ctx.textAlign = "left";
    ctx.fillStyle = "#65b5ff";
    ctx.font = '500 22px "Orbitron", sans-serif';
    ctx.fillText(`${datePart}  \u00b7  ${timePart} GMT+8`, M + 40, dividerBottom + FOOTER_H / 2 + 1);

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            blob => blob ? resolve(blob) : reject(new Error("Could not create image.")),
            "image/png"
        );
    });
}

// ---- submit ----
messageForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!messageForm.reportValidity()) return;

    // hidden field: bots fill it in, people don't
    if (messageForm.elements.website.value) return;

    if (!MESSAGE_ENDPOINT) {
        showStatus("The message system isn't set up yet. Please check back later.");
        return;
    }

    const limitError = checkLimit();
    if (limitError) {
        showStatus(limitError);
        return;
    }

    const name = (messageForm.elements.name.value.trim().replace(/\s+/g, " ") || "Anonymous").slice(0, 40);
    const message = messageContent.value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
        .replace(/\r\n?/g, "\n")
        .trim()
        .slice(0, 1000);

    if (!message) {
        showStatus("Please write a message first.");
        return;
    }

    submitButton.disabled = true;
    showStatus("Sending...");

    try {
        const image = await renderMessageImage(name, message);

        const formData = new FormData();
        formData.append("image", image, "message.png");

        const response = await fetch(MESSAGE_ENDPOINT, {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            const result = await response.json().catch(() => ({}));
            throw new Error(result.error || "Could not send your message.");
        }

        recordSent();
        messageForm.reset();
        messageCounter.textContent = "0 / 1000";
        showStatus("Message sent! Thank you \u2661");

    } catch (error) {
        showStatus(
            error instanceof TypeError
                ? "Sorry, your message couldn't be sent. Please try again later."
                : error.message
        );
    } finally {
        submitButton.disabled = false;
    }
});