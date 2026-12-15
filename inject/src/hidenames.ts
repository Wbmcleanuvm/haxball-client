export const hideNames = (): void => {
    const frame = document.getElementsByClassName("gameframe")[0] as HTMLIFrameElement;
    const win = frame.contentWindow as any;
    const proto = win.CanvasRenderingContext2D.prototype;
    const labels = new WeakMap<object, string>(); // name-label canvas -> player name
    const enabled = () => win.localStorage.getItem("haxHideNames") === "true";
    // recent chat lines, remembered for 2 seconds
    let recent: { line: any; until: number }[] = [];
    const seen = new WeakSet<object>();
    new win.MutationObserver((mutations: any[]) => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                // the translate button moves lines, so only count each one once
                if (node.tagName !== "P" || seen.has(node)) continue;
                seen.add(node);
                recent = recent.filter((m) => m.until > Date.now());
                recent.push({ line: node, until: Date.now() + 2000 });
            }
        }
    }).observe(win.document, { childList: true, subtree: true });

    const messageFrom = (name: string): string | undefined => {
        for (let i = recent.length - 1; i >= 0; i--) {
            const { line, until } = recent[i];
            const text: string = line.textContent;
            if (until > Date.now() && !line.hidden && text.startsWith(name + ": ")) {
                const message = text.slice(name.length + 2);
                return message.length > 40 ? message.slice(0, 40) + "…" : message;
            }
        }
        return undefined;
    };

    // names use a small font; large text such as goal messages is left alone
    const isSmall = (font: string) => parseFloat(/([\d.]+)px/.exec(font)?.[1] ?? "99") < 40;

    const fillText = proto.fillText; // saved before the override, for bubble text
    for (const method of ["fillText", "strokeText"]) {
        const original = proto[method];
        proto[method] = function (this: any, ...args: any[]) {
            if (isSmall(this.font)) {
                if (!this.canvas.isConnected) labels.set(this.canvas, String(args[0])); // pre-drawn label
                else if (enabled()) return; // drawn straight onto the field
            }
            return original.apply(this, args);
        };
    }

    const drawImage = proto.drawImage;
    // read the current zoom from the circles the game draws on the field
    let zoom = 1;
    const arc = proto.arc;
    proto.arc = function (this: any, ...args: any[]) {
        if (this.canvas.isConnected) {
            const t = this.getTransform();
            zoom = Math.hypot(t.a, t.b);
        }
        return arc.apply(this, args);
    };
    proto.drawImage = function (this: any, ...args: any[]) {
        const name = labels.get(args[0]);
        if (name === undefined) return drawImage.apply(this, args);

        if (!enabled()) drawImage.apply(this, args);

        if (win.localStorage.getItem("haxChatBubbles") !== "true") return;
        const message = messageFrom(name);
        if (!message) return;

        // find where the name sits on screen, then draw at a fixed size above it
        const width = args.length >= 9 ? args[7] : args[3] ?? args[0].width;
        const x = args.length >= 9 ? args[5] : args[1];
        const y = args.length >= 9 ? args[6] : args[2];
        const point = this.getTransform().transformPoint({ x: x + width / 2, y });

        this.save();
        this.setTransform(1, 0, 0, 1, 0, 0);
        this.globalAlpha = 1;
        this.font = '11px "Open Sans", "Segoe UI", sans-serif';   
        this.textAlign = "center";
        this.textBaseline = "middle";
        const boxWidth = this.measureText(message).width + 10;
        // names are drawn under the player, so lift the bubble clear of the disc
        const boxY = point.y - (45 * zoom + 12);
        this.fillStyle = "rgba(0, 0, 0, 0.3)";
        this.beginPath();
        this.roundRect(point.x - boxWidth / 2, boxY - 8, boxWidth, 16, 8);
        this.fill();
        this.fillStyle = "#fff";
        fillText.call(this, message, point.x, boxY);
        this.restore();
    };
    // the faint circle around your own dot (radius 25, players are 15)
    const radiusArc = proto.arc;
    proto.arc = function (this: any, ...args: any[]) {
        this.lastRadius = args[2];
        return radiusArc.apply(this, args);
    };
    const stroke = proto.stroke;
    proto.stroke = function (this: any, ...args: any[]) {
        const isRing = this.canvas.isConnected && this.lastRadius === 25;
        if (isRing && win.localStorage.getItem("haxHideRing") === "true") return;
        return stroke.apply(this, args);
    };
};