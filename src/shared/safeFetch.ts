export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  isHtml: boolean;
  errorMessage?: string;
}

export async function parseJsonSafe<T>(res: Response): Promise<SafeJsonResult<T>> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  let rawText = '';
  try {
    rawText = await res.text();
  } catch {
    return {
      ok: false,
      status: res.status,
      data: null,
      isHtml: false,
      errorMessage: `Network read failed (HTTP ${res.status}).`,
    };
  }

  const trimmed = rawText.trim();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<') ||
    trimmed.toLowerCase().startsWith('<!doctype');

  if (looksLikeHtml || !trimmed) {
    return {
      ok: false,
      status: res.status,
      data: null,
      isHtml: looksLikeHtml,
      errorMessage: looksLikeHtml
        ? `Server returned an HTML page instead of JSON (HTTP ${res.status}).`
        : `Empty response (HTTP ${res.status}).`,
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as T & { error?: string };
    return {
      ok: res.ok,
      status: res.status,
      data: parsed,
      isHtml: false,
      errorMessage:
        !res.ok && parsed && typeof parsed.error === 'string' ? parsed.error : undefined,
    };
  } catch {
    return {
      ok: false,
      status: res.status,
      data: null,
      isHtml: false,
      errorMessage: `Invalid JSON response (HTTP ${res.status}).`,
    };
  }
}
