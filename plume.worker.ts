import { predict } from "./plume";
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ grid: predict(data.inputs, data.radius) });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
