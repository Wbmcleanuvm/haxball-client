export const teamColors = (): void => {
    const frame = document.getElementsByClassName("gameframe")[0] as HTMLIFrameElement;
    const win = frame.contentWindow as any;
    const proto = win.CanvasRenderingContext2D.prototype;
    const original = Object.getOwnPropertyDescriptor(proto, "fillStyle")!;
    // HaxBall's default team colors, and where your choice is saved
    const defaults: Record<string, string> = { "#e56e56": "haxRedColor", "#5689e5": "haxBlueColor" };

    Object.defineProperty(proto, "fillStyle", {
        ...original,
        set(this: any, value: any) {
            original.set!.call(this, value);
            // reading it back gives the same #rrggbb format however it was written
            const key = defaults[original.get!.call(this)];
            const chosen = key && win.localStorage.getItem(key);
            if (chosen) original.set!.call(this, chosen);
        },
    });

    // the small team squares on the scoreboard
    const style = win.document.createElement("style");
    win.document.head.appendChild(style);
    const update = () => {
        style.textContent = ["red", "blue"].map((team) => {
            const color = win.localStorage.getItem(team === "red" ? "haxRedColor" : "haxBlueColor");
            return color ? `.teamicon.${team} { background-color: ${color} !important; }` : "";
        }).join("\n");
    };
    update();
    setInterval(update, 1000);
};