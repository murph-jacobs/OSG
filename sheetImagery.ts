// Share an exact imagery request across sheets while their previews are mounted.
type Request = {
  subscribers: number;
  controller: AbortController;
  data: Promise<string>;
};
const active = new Map<string, Request>();
async function load(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error();
  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);
  bitmap.close();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export function imagery(url: string, receive: (value: string) => void) {
  let request = active.get(url);
  if (!request) {
    const controller = new AbortController();
    request = {
      subscribers: 0,
      controller,
      data: load(url, controller.signal),
    };
    active.set(url, request);
  }
  const shared = request;
  shared.subscribers++;
  let live = true;
  shared.data.then(
    (data) => {
      if (live) receive(data);
    },
    () => {
      if (active.get(url) === shared) active.delete(url);
      if (live) receive("failed");
    },
  );
  return () => {
    live = false;
    if (--shared.subscribers === 0) {
      shared.controller.abort();
      if (active.get(url) === shared) active.delete(url);
    }
  };
}
