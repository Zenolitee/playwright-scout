import { pathFromUrl } from "../utils/url.js";
import { extractElements } from "./extractElements.js";
import { inferPageIntent } from "./inferIntent.js";
export async function analyzePage(page, url, apiCalls, consoleErrors, failedRequests) {
    const elements = await extractElements(page);
    const base = {
        url,
        path: pathFromUrl(url),
        ...elements,
        apiCalls,
        consoleErrors,
        failedRequests
    };
    const inferred = inferPageIntent(base);
    return {
        ...base,
        inferredIntent: inferred.intent,
        confidence: inferred.confidence
    };
}
