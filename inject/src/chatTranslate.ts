export const chatTranslate = (): void => {
    const frame = document.getElementsByClassName("gameframe")[0] as HTMLIFrameElement;
    const win = frame.contentWindow as any;
    const doc: Document = win.document;
    const KEY = "haxChatTranslateTarget";

    const translate = async (text: string, target: string): Promise<string> => {
        const url = "https://api.mymemory.translated.net/get?langpair=en|" + target + "&q=" + encodeURIComponent(text);
        const data = await (await win.fetch(url)).json();
        if (Number(data.responseStatus) !== 200) throw new Error(data.responseDetails);
        return data.responseData.translatedText;
    };

    const addBar = (): void => {
        const input = doc.querySelector('.game-view input[data-hook="input"]') as HTMLInputElement | null;
        if (!input || !input.parentElement || input.dataset.translateBar) return;
        input.dataset.translateBar = "1";

        const bar = doc.createElement("div");
        bar.style.cssText = "display:flex;gap:6px;align-items:center;margin-top:4px;font-size:12px;color:#fff;opacity:0.85";

        const select = doc.createElement("select");
        select.style.cssText = "background:#1a2125;color:#fff;border:0;border-radius:4px;padding:2px 4px;font-size:12px";
        for (const [code, name] of [["es", "English → Spanish"], ["fr", "English → French"]]) {
            const option = doc.createElement("option");
            option.value = code;
            option.textContent = name;
            select.appendChild(option);
        }
        select.value = win.localStorage.getItem(KEY) === "fr" ? "fr" : "es";
        select.onchange = () => win.localStorage.setItem(KEY, select.value);

        const button = doc.createElement("button");
        button.textContent = "Translate (Crtl+T)";
        button.style.cssText = "background:#244967;color:#fff;border:0;border-radius:4px;padding:2px 10px;font-size:12px;cursor:pointer";

        const run = async (): Promise<void> => {
            const text = input.value.trim();
            if (!text || button.disabled) return;
            button.disabled = true;
            button.textContent = "Translating…";
            try {
                input.value = await translate(text, select.value);
                button.textContent = "Translate (Ctrl+T)";
            } catch {
                button.textContent = "Failed, try again";
                setTimeout(() => (button.textContent = "Translate (Alt+T)"), 2000);
            }
            button.disabled = false;
            input.focus();
        };
        button.onmousedown = (e) => e.preventDefault(); // keep focus in the chat box
        button.onclick = run;
        input.addEventListener("keydown", (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "t") {
                e.preventDefault();
                run();
            }
        });

        bar.append(select, button);
        input.parentElement.insertAdjacentElement("afterend", bar);
    };

    new win.MutationObserver(addBar).observe(doc.body, { childList: true, subtree: true });
    addBar();
};