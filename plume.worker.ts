import { predict } from "./plume";
self.onmessage = ({ data }) => {
  try {
    self.postMessage({
      grid: predict(data.inputs, data.radius, data.fine, data.power),
    });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
