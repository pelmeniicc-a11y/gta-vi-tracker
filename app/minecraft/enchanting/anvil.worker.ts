import { planAnvil, type PlanInput } from "./anvil-optimizer.mjs";

self.onmessage = (event: MessageEvent<PlanInput>) => {
  try {
    const result = planAnvil({ ...event.data, onProgress: (progress) => self.postMessage({ progress }) });
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ result: { status: "error", message: error instanceof Error ? error.message : "The calculation could not complete.", plans: [] } });
  }
};
