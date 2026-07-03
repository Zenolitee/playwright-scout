const destructivePattern = /\b(delete|remove|archive|deactivate|disable|cancel subscription|pay|purchase|checkout|submit payment|transfer|withdraw|confirm deletion|reset database|drop|destroy)\b/i;
export function isPotentiallyDestructive(text = "") {
    return destructivePattern.test(text);
}
export function locatorForElement(element) {
    if (element.testId)
        return `page.getByTestId(${JSON.stringify(element.testId)})`;
    if (element.role && (element.name || element.text)) {
        return `page.getByRole(${JSON.stringify(element.role)}, { name: ${regexLiteral(element.name ?? element.text ?? "")} })`;
    }
    if (element.label)
        return `page.getByLabel(${regexLiteral(element.label)})`;
    if (element.placeholder)
        return `page.getByPlaceholder(${regexLiteral(element.placeholder)})`;
    if (element.text)
        return `page.getByText(${regexLiteral(element.text)})`;
    if (element.selector)
        return `page.locator(${JSON.stringify(element.selector)})`;
    return `page.locator(${JSON.stringify(element.tag)})`;
}
export function regexLiteral(value) {
    const escaped = value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return `/${escaped}/i`;
}
export function safeTestName(value) {
    return value.replace(/\s+/g, " ").replace(/[^\w .:/-]/g, "").trim().slice(0, 100);
}
