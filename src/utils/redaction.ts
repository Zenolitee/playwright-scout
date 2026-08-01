const sensitiveKeyPattern = /(?:api[-_]?key|authorization|auth[-_]?token|cookie|credential|password|passwd|refresh[-_]?token|secret|session|token)/i;

export function isSensitiveKey(key: string): boolean {
  return sensitiveKeyPattern.test(key);
}

export function containsSensitiveUrlData(rawUrl: string): boolean {
  try {
    return [...new URL(rawUrl).searchParams.keys()].some(isSensitiveKey);
  } catch {
    return sensitiveKeyPattern.test(rawUrl);
  }
}

export function redactSensitiveUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    for (const key of [...url.searchParams.keys()]) {
      if (isSensitiveKey(key)) url.searchParams.set(key, "[REDACTED]");
    }
    return url.toString();
  } catch {
    return redactSensitiveText(rawUrl);
  }
}

export function redactSensitiveText(value: string): string {
  return value
    .replace(/((?:Bearer|Basic)\s+)[A-Za-z0-9._~+/=-]+/gi, "$1[REDACTED]")
    .replace(/((?:api[-_]?key|authorization|auth[-_]?token|cookie|credential|password|passwd|refresh[-_]?token|secret|session|token)\s*[=:]\s*)(?:(Bearer|Basic)\s+)?([^&\s,;}'"]+)/gi, (_match, prefix: string, scheme: string | undefined) => prefix + (scheme ? scheme + " " : "") + "[REDACTED]")
    .replace(/("(?:api[-_]?key|authorization|auth[-_]?token|cookie|credential|password|passwd|refresh[-_]?token|secret|session|token)"\s*:\s*)"[^"]*"/gi, "$1\"[REDACTED]\"");
}
