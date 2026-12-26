import { analyze } from "./trends";
self.onmessage = ({ data }) => self.postMessage(analyze(data.ids, data.rows));
