// A transient interruption during a static download should not force a
// visitor to discard their comparison. Never retry a missing file, a rate
// limit or a response with an explicit backoff period.
export async function readStatic<T>(
  url: string,
  body: (response: Response) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, attempt ? { cache: "reload" } : {});
      if (response.ok) return await body(response);
      if (
        attempt ||
        ![408, 500, 502, 503, 504].includes(response.status) ||
        response.headers.has("Retry-After")
      )
        throw Error("Could not load " + url);
      await response.body?.cancel();
    } catch (error) {
      // Fetch and body streaming both use TypeError for a lost connection.
      if (attempt || !(error instanceof TypeError)) throw error;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 400));
  }
}
