// File 33 — lib/run-safely.ts
// What it does: runs a browser-side server call and turns an unexpected failure into a normal error message instead
// of a crash.

export const CONNECTION_ERROR = "Could not reach the server. Check your internet, refresh the page, and try again.";

/**
 * Runs a form action that talks to the server. A dropped connection (common on mobile data) or an
 * out-of-date page throws instead of returning an error, which would leave the button disabled for good.
 */
export async function runSafely(action: () => Promise<unknown>, onFailure: (message: string) => void) {
  try {
    await action();
  } catch (error) {
    console.error(error);
    onFailure(CONNECTION_ERROR);
  }
}
