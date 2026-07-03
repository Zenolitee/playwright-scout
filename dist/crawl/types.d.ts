export type QAMode = "frontend" | "functionality" | "backend" | "full";
export type QAGeneratorInput = {
    url: string;
    mode: QAMode;
    maxPages: number;
    maxDepth: number;
    safeMode: boolean;
    allowDestructiveActions: boolean;
    install: boolean;
    run: boolean;
    outputDir: string;
    authFile?: string;
    hintsFile?: string;
};
export type ElementSummary = {
    tag: string;
    role?: string;
    text?: string;
    name?: string;
    id?: string;
    testId?: string;
    href?: string;
    type?: string;
    ariaLabel?: string;
    placeholder?: string;
    label?: string;
    selector?: string;
    isVisible?: boolean;
    isDisabled?: boolean;
    isPotentiallyDestructive?: boolean;
};
export type FormSummary = {
    inferredPurpose: string;
    confidence: number;
    action?: string;
    method?: string;
    fields: ElementSummary[];
    submitButtons: ElementSummary[];
    validationMessages: string[];
};
export type TableSummary = {
    caption?: string;
    headers: string[];
    rowCount: number;
    hasSearch?: boolean;
    hasPagination?: boolean;
    hasSortControls?: boolean;
    actionButtons: ElementSummary[];
};
export type ApiCallSummary = {
    method: string;
    url: string;
    status?: number;
    resourceType?: string;
    requestBodyPreview?: string;
    responseBodyPreview?: string;
};
export type PageInventory = {
    url: string;
    path: string;
    title?: string;
    headings: string[];
    importantText: string[];
    links: ElementSummary[];
    buttons: ElementSummary[];
    forms: FormSummary[];
    tables: TableSummary[];
    dialogs: ElementSummary[];
    apiCalls: ApiCallSummary[];
    consoleErrors: string[];
    failedRequests: string[];
    inferredIntent: string;
    confidence: number;
};
export type CrawlResult = {
    pages: PageInventory[];
    skippedDestructiveActions: string[];
    crawler: "playwright" | "crawlee";
};
export type AuthConfig = {
    loginUrl: string;
    username: string;
    password: string;
    usernameSelectorHint?: string;
    passwordSelectorHint?: string;
    expectedRedirect?: string;
};
export type RunResult = {
    attempted: boolean;
    passed: boolean;
    exitCode?: number;
    output?: string;
};
