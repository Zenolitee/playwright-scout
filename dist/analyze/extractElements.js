import { isPotentiallyDestructive } from "../utils/selectors.js";
import { buildFormSummary } from "./extractForms.js";
import { normalizeTable } from "./extractTables.js";
export async function extractElements(page) {
    const raw = await page.evaluate(() => {
        const visible = (element) => {
            const style = window.getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return style.visibility !== "hidden" && style.display !== "none" && rect.width > 0 && rect.height > 0;
        };
        const textOf = (element) => (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 180);
        const labelFor = (element) => {
            const id = element.getAttribute("id");
            if (id) {
                const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
                if (label?.textContent)
                    return label.textContent.replace(/\s+/g, " ").trim();
            }
            return element.closest("label")?.textContent?.replace(/\s+/g, " ").trim();
        };
        const summarize = (element) => ({
            tag: element.tagName.toLowerCase(),
            role: element.getAttribute("role") || undefined,
            text: textOf(element) || undefined,
            name: element.getAttribute("name") || undefined,
            id: element.getAttribute("id") || undefined,
            testId: element.getAttribute("data-testid") || element.getAttribute("data-test-id") || undefined,
            href: element instanceof HTMLAnchorElement ? element.href : undefined,
            type: element.getAttribute("type") || undefined,
            ariaLabel: element.getAttribute("aria-label") || undefined,
            placeholder: element.getAttribute("placeholder") || undefined,
            label: labelFor(element) || undefined,
            selector: element.getAttribute("id") ? `#${CSS.escape(element.getAttribute("id"))}` : undefined,
            isVisible: visible(element),
            isDisabled: element instanceof HTMLButtonElement || element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement ? element.disabled : undefined
        });
        const headings = [...document.querySelectorAll("h1,h2,h3")].filter(visible).map(textOf).filter(Boolean).slice(0, 20);
        const importantText = [...document.querySelectorAll("main p, main li, [role='alert'], .error, .success, .description")]
            .filter(visible)
            .map(textOf)
            .filter((text) => text.length > 0)
            .slice(0, 30);
        const links = [...document.querySelectorAll("a[href]")].filter(visible).map(summarize).slice(0, 100);
        const buttons = [...document.querySelectorAll("button, input[type='button'], input[type='submit'], [role='button']")].filter(visible).map(summarize).slice(0, 100);
        const dialogs = [...document.querySelectorAll("dialog, [role='dialog'], [aria-modal='true']")].filter(visible).map(summarize).slice(0, 20);
        const forms = [...document.querySelectorAll("form")].filter(visible).map((form) => {
            const fields = [...form.querySelectorAll("input, select, textarea")].filter(visible).map(summarize);
            const submitButtons = [...form.querySelectorAll("button, input[type='submit'], [role='button']")].filter(visible).map(summarize);
            const validationMessages = [...form.querySelectorAll("[role='alert'], .error, .invalid-feedback, [aria-live]")]
                .filter(visible)
                .map(textOf)
                .filter(Boolean);
            return {
                action: form.getAttribute("action") || undefined,
                method: form.getAttribute("method") || "get",
                fields,
                submitButtons,
                validationMessages
            };
        });
        const tables = [...document.querySelectorAll("table")].filter(visible).map((table) => {
            const headers = [...table.querySelectorAll("th")].map(textOf).filter(Boolean);
            const actionButtons = [...table.querySelectorAll("button, a[role='button'], input[type='button'], input[type='submit']")].filter(visible).map(summarize);
            const nearbyText = textOf(table.parentElement ?? table).toLowerCase();
            return {
                caption: table.querySelector("caption")?.textContent?.replace(/\s+/g, " ").trim() || undefined,
                headers,
                rowCount: table.querySelectorAll("tbody tr").length || table.querySelectorAll("tr").length,
                hasSearch: nearbyText.includes("search") || nearbyText.includes("filter"),
                hasPagination: /\b(next|previous|page)\b/.test(nearbyText),
                hasSortControls: table.querySelectorAll("[aria-sort], button").length > 0,
                actionButtons
            };
        });
        return { title: document.title, headings, importantText, links, buttons, forms, tables, dialogs };
    });
    return {
        ...raw,
        buttons: raw.buttons.map(markDestructive),
        links: raw.links.map(markDestructive),
        dialogs: raw.dialogs.map(markDestructive),
        forms: raw.forms.map(buildFormSummary),
        tables: raw.tables.map((table) => normalizeTable({ ...table, actionButtons: table.actionButtons.map(markDestructive) }))
    };
}
function markDestructive(element) {
    return {
        ...element,
        isPotentiallyDestructive: isPotentiallyDestructive(`${element.text ?? ""} ${element.name ?? ""} ${element.ariaLabel ?? ""}`)
    };
}
