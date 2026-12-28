import type { ReactElement } from "react";
import type { Presentation } from "./Cape";
export function PresentationPicker(props: {
  value?: Presentation["style"];
  change: (s: Presentation["style"]) => void;
}): ReactElement;
