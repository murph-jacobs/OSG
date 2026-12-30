import React from "react";
export function Links({ links, style, handlers, classes }) {
  const active = handlers?.hover ?? handlers?.key;
  function events(b, i) {
    return handlers
      ? {
          "data-item": i,
          onPointerEnter: () => handlers.highlight(b.key),
          onPointerLeave: () => handlers.highlight(null),
          "data-focus":
            active === b.key ? "on" : handlers.hover ? "off" : undefined,
        }
      : {};
  }
  return (
    <>
      {" "}
      {style.leaders &&
        links.map((b, i) => (
          <g className="leader" key={b.key} {...events(b, i)}>
            {style.halo && (
              <polyline
                points={b.path.join(" ")}
                stroke="white"
                fill="none"
                strokeWidth={style.weight + 2.4}
                strokeLinejoin="round"
              />
            )}
            <polyline
              data-leader={b.num}
              points={b.path.join(" ")}
              stroke={style.color}
              strokeWidth={style.weight}
              fill="none"
              strokeLinejoin="round"
            />
            {handlers &&
              b.path
                .slice(1)
                .map(([x, y], j) => (
                  <line
                    key={j}
                    data-preview="true"
                    data-item={i}
                    data-segment={j}
                    x1={b.path[j][0]}
                    y1={b.path[j][1]}
                    x2={x}
                    y2={y}
                    stroke="transparent"
                    strokeWidth="10"
                    cursor="crosshair"
                  />
                ))}
          </g>
        ))}
      {links.map((b, i) => {
        const result = classes?.get(b.key);
        const [x, y] = b.point,
          [a, c] = b.badge ?? b.point;
        return (
          <g
            key={b.key}
            data-group={b.group}
            data-context={b.group ? "no" : undefined}
            {...events(b, i)}
          >
            {b.badge && (
              <>
                <line
                  x1={x}
                  y1={y}
                  x2={a}
                  y2={c}
                  stroke="black"
                  strokeWidth="1.4"
                />
                <circle
                  cx={a}
                  cy={c}
                  r={style.radius}
                  fill="#ffcf20"
                  stroke="black"
                  strokeWidth="1.4"
                />
                <text
                  x={a}
                  y={c + style.radius * 0.39}
                  fontSize={style.radius * 1.12}
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {b.num}
                </text>
              </>
            )}
            {b.tag && (
              <g transform={`translate(${b.tag.x} ${b.tag.y})`}>
                <rect
                  width={b.tag.w}
                  height={b.tag.h}
                  fill="white"
                  stroke="#15384a"
                  rx="3"
                />
                <text
                  x={b.tag.w / 2}
                  y="12"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {b.tag.text}
                </text>
              </g>
            )}
            <circle
              cx={x}
              cy={y}
              data-concentration={result?.label}
              r={result ? Math.max(6, style.symbol) : style.symbol}
              fill={
                result?.color ??
                (style.marker === "Traditional" ? "white" : "#ffcf20")
              }
              stroke="black"
              strokeWidth="1.6"
            />
            {style.marker === "Traditional" && (
              <path d={`M${x - 7} ${y}h14 M${x} ${y - 7}v14`} stroke="black" />
            )}
            {active === b.key && (
              <circle
                data-preview="true"
                cx={x}
                cy={y}
                r="10"
                fill="none"
                stroke="#00ffdc"
                strokeWidth="3"
              />
            )}
          </g>
        );
      })}
    </>
  );
}
