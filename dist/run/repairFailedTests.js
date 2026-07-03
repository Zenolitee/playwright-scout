export async function repairFailedTests(result) {
    if (!result.attempted || result.passed)
        return { attempted: false, notes: [] };
    return {
        attempted: false,
        notes: [
            "Locator repair is structured for a later version. This MVP does not rewrite tests automatically because failures may indicate real application defects."
        ]
    };
}
