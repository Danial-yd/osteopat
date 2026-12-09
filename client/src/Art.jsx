import React from "react";
export function Face({ x = 50, y = 53 }) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      stroke="#503b35"
      strokeWidth="2.4"
      strokeLinecap="round"
      fill="#503b35"
    >
      <ellipse cx="-24" cy="5" rx="6" ry="3.7" fill="#f79b8c" stroke="none" />
      <ellipse cx="24" cy="5" rx="6" ry="3.7" fill="#f79b8c" stroke="none" />
      <path d="M-15 -3v2m30-2v2M-5 6q5 7 10 0" fill="none" />
      <path d="M-2 1h4l-2 2z" />
    </g>
  );
}
export function Animal({ n = 0 }) {
  let c = ["#eab377", "#fff9ec", "#f7c590", "#a4cbbc"][n];
  return (
    <g stroke="#654538" strokeWidth="2.5" strokeLinejoin="round" fill={c}>
      {n === 1 ? (
        <>
          <ellipse
            cx="34"
            cy="19"
            rx="10"
            ry="24"
            transform="rotate(-12 34 19)"
          />
          <ellipse
            cx="66"
            cy="19"
            rx="10"
            ry="24"
            transform="rotate(12 66 19)"
          />
          <path
            d="M32 9l3 13m33-13-3 13"
            stroke="#ffb9af"
            strokeLinecap="round"
            strokeWidth="6"
          />
        </>
      ) : n === 2 ? (
        <path d="M12 49L16 13 42 30H58L85 13 88 50Z" />
      ) : (
        [21, 79].map((x) => (
          <g key={x}>
            <circle cx={x} cy="30" r="14" />
            <circle cx={x} cy="30" r="7" fill="#d98e69" stroke="none" />
          </g>
        ))
      )}
      <path d="M11 57C11 10 89 10 89 57C96 96 4 96 11 57Z" />
      {n === 0 && (
        <ellipse cx="50" cy="60" rx="15" ry="11" fill="#ffdfae" stroke="none" />
      )}
      <Face />
      {n === 2 && <path d="M42 27v6m8-7v9m8-8v6" stroke="#bb7040" />}
    </g>
  );
}
export function Avatar({ n }) {
  return (
    <svg aria-hidden="true" className={"avatar av" + n} viewBox="0 0 100 100">
      <g transform="translate(0 7)">
        <Animal n={n} />
      </g>
    </svg>
  );
}
export function Hero() {
  return (
    <svg
      aria-hidden="true"
      className="heroArt"
      viewBox="0 0 550 194"
      preserveAspectRatio="xMaxYMax meet"
    >
      <path fill="#a8d8b9" d="M0 194Q110 120 235 163Q355 190 550 94V194" />
      <path fill="#80c7a7" d="M155 194Q260 130 367 161T550 142V194" />
      <g fill="#fffdf1">
        <path d="M65 70q-17-15 9-19 12-34 38-9 24-4 24 15 17 2 9 13z" />
        <path d="M457 102q-12-16 12-15 15-32 34-5 22 0 22 20z" />
      </g>
      <g
        transform="translate(473 44)"
        stroke="#efae46"
        strokeWidth="4"
        strokeLinecap="round"
      >
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} transform={"rotate(" + i * 30 + ")"} d="M0-32v-6" />
        ))}
        <circle r="25" fill="#ffda78" stroke="none" />
        <g transform="scale(.6)">
          <Face x={0} y={0} />
        </g>
      </g>
      <g transform="translate(135 4) rotate(-7 90 100) scale(1.87)">
        <Animal />
      </g>
      <g transform="translate(290 15) rotate(9 76 90) scale(1.61)">
        <Animal n={1} />
      </g>
      <g stroke="#594637" strokeWidth="4" strokeLinejoin="round">
        <path
          fill="#fffbdf"
          d="M218 144Q260 122 302 149Q347 122 384 144L376 183H227Z"
        />
        <path
          fill="#70b7c8"
          d="M207 144Q259 133 302 155Q346 133 396 144L383 205H217Z"
        />
        <path d="M302 155v42" />
        <ellipse cx="218" cy="164" rx="17" ry="14" fill="#eab377" />
        <ellipse cx="387" cy="164" rx="17" ry="14" fill="#fff9ec" />
      </g>
      <path
        fill="#ff887b"
        d="M307 48C273 26 300 12 308 29C321 9 341 31 307 48"
      />
      {[
        [108, 160],
        [151, 180],
        [448, 169],
        [504, 147],
        [64, 185],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 0v30" stroke="#589b76" strokeWidth="3" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              transform={"rotate(" + a + ")"}
              cy="-7"
              rx="5"
              ry="7"
              fill="#fffbea"
            />
          ))}
          <circle r="5" fill="#ffc457" />
        </g>
      ))}
      <path
        fill="#ffb849"
        d="M163 55l4 12 10 4-10 4-4 12-4-12-10-4 10-4zM415 78l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"
      />
    </svg>
  );
}
export function Tile({ art }) {
  if (art === "palm" || art === "arm")
    return (
      <svg aria-hidden="true" className={"tile " + art} viewBox="0 0 100 100">
        <g
          transform={art === "arm" ? "rotate(32 50 50)" : "rotate(-12 50 50)"}
          stroke="#654538"
          strokeWidth="2.5"
          strokeLinejoin="round"
        >
          <path
            fill="#ffd0aa"
            d="M39 90V80L16 49Q13 36 25 41L34 51V23Q39 14 44 23V42V15Q49 6 54 15V42V20Q60 12 64 20V45V29Q70 22 74 30V60Q74 71 64 80V90Z"
          />
          <path
            fill="#ef8377"
            stroke="none"
            d="M53 72C24 51 49 44 53 56C65 42 78 57 53 72"
          />
          <path d="M33 88h36" stroke="#499b89" strokeWidth="9" />
        </g>
        <path
          d="M17 13v14m-7-7h14m59 40v12m-6-6h12"
          stroke="#d69332"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );

  return (
    <svg aria-hidden="true" className={"tile " + art} viewBox="0 0 100 100">
      <g stroke="#6a5540" strokeWidth="2.3" strokeLinejoin="round">
        {art === "cloud" ? (
          <path
            fill="#fffdf6"
            d="M23 73C1 67 9 41 27 42C32 15 69 15 72 42C94 40 99 70 78 73Z"
          />
        ) : art === "sun" ? (
          <>
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                transform={"rotate(" + i * 30 + " 50 50)"}
                d="M50 10v7"
                stroke="#ed9c41"
                strokeWidth="4"
                strokeLinecap="round"
              />
            ))}
            <circle cx="50" cy="50" r="27" fill="#ffcf63" />
          </>
        ) : (
          <rect x="19" y="17" width="62" height="66" rx="9" fill="#91cdb7" />
        )}
      </g>
      <g transform="translate(50 52) scale(.7)">
        <Face x={0} y={0} />
      </g>
    </svg>
  );
}
