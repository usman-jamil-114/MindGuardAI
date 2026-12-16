// Runs a browser-side server call and turns an unexpected failure into a normal error message instead of a crash.

export const CONNECTION_ERROR = "Could not reach the server. Check your internet, refresh the page, and try again.";

export async function runSafely(action: () => Promise<unknown>, onFailure: (message: string) => void) {
  try {
    await action();
  } catch (error) {
    console.error(error);
    onFailure(CONNECTION_ERROR);
  }
}
