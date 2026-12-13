export const hideNames = (): void => {
    const frame = document.getElementsByClassName("gameframe")[0] as HTMLIFrameElement;
    const win = frame.contentWindow as any;
    const proto = win.CanvasRenderingContext2D.prototype;
    const labels = new WeakSet<object>();
    const enabled = () => win.localStorage.getItem("haxHideNames") === "true";
    // names use a small font; large text such as goal messages is left alone
    const isSmall = (font: string) => parseFloat(/([\d.]+)px/.exec(font)?.[1] ?? "99") < 40;

    for (const method of ["fillText", "strokeText"]) {
        const original = proto[method];
        proto[method] = function (this: any, ...args: any[]) {
            if (isSmall(this.font)) {
                if (!this.canvas.isConnected) labels.add(this.canvas); // pre-drawn label
                else if (enabled()) return; // drawn straight onto the field
            }
            return original.apply(this, args);
        };
    }

    const drawImage = proto.drawImage;
    proto.drawImage = function (this: any, ...args: any[]) {
        if (labels.has(args[0]) && enabled()) return;
        return drawImage.apply(this, args);
    };
};