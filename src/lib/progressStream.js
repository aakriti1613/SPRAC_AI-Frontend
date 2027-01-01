// Reads a progress stream from the server ("data: {json}" events) and returns the final
// event's data. No React or Vite here, so tests can use it too.

function parseSseChunk(buffer, onEvent) {
  const events = buffer.split(/\n\n/);
  const remainder = events.pop() || "";

  for (const event of events) {
    const dataLines = event
      .split(/\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart());
    if (!dataLines.length) continue;
    onEvent(JSON.parse(dataLines.join("\n")));
  }

  return remainder;
}

/** onProgress(event) for every event; throws on an "error" event; returns the "complete" event's data. */
export async function readProgressStream(response, onProgress, failedText = "The server stopped before it was finished.") {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalEvent = null;
  const handle = (event) => {
    onProgress?.(event);
    if (event.status === "complete") finalEvent = event;
    if (event.status === "error") throw new Error(event.error || event.message || failedText);
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    buffer = parseSseChunk(buffer, handle);
  }
  if (buffer.trim()) parseSseChunk(`${buffer}\n\n`, handle);
  if (!finalEvent?.data) throw new Error(failedText);
  return finalEvent.data;
}
