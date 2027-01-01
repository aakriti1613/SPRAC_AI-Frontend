import { apiFetch } from "../lib/api";
import { readProgressStream } from "../lib/progressStream";

export async function provisionPortal(payload, onProgress) {
  const response = await apiFetch("/api/portal/provision", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `Provisioning failed (${response.status})`);
  }
  return readProgressStream(response, onProgress, "Provisioning ended without a completion event.");
}
