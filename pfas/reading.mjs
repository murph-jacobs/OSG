// USGS tuple order is value, remark, flags, MDL, RL/MQL.
// Keep the reported bound separate even when no lab limit was supplied.
export function reading(t) {
  return t ? t[1] + t[0] + (t[2] ? " " + t[2] : "") : "—";
}

export function labLimit(t) {
  return "RL/MQL " + (t[4] ? t[4] + " ng/L" : "not provided");
}
