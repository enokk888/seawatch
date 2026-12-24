import { useId } from "react";
import type { Specimen } from "./specimens";
const repeat = (n: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);
export function Plate({
  item,
  focus = false,
}: {
  item: Specimen;
  focus?: boolean;
}) {
  const { kind, color, point } = item;
  const id = useId();
  const fill = `url(#${id})`;
  const spot = `url(#${id}s)`;
  const fish = kind === "salema" || kind === "wrasse" || kind === "hake";
  const stripe = kind === "salema";
  const rainbow = kind === "wrasse";
  const body = stripe
    ? "M38 92Q125 -6 241 81L254 84V99Q231 98 210 115Q116 171 38 92Z"
    : "M26 92Q97 44 221 82L253 85V98Q224 98 180 109Q91 132 26 92Z";
  return (
    <svg className="specimen" viewBox="0 0 320 180" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={rainbow ? "#03878b" : "#1c5167"} />
          <stop offset=".34" stopColor={rainbow ? "#5fcdb4" : color} />
          <stop offset=".68" stopColor="#f4efdb" />
          <stop offset="1" stopColor="#43869b" />
        </linearGradient>
        <radialGradient id={`${id}s`}>
          <stop stopColor="#edfdfc" />
          <stop offset=".4" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}b`}>
          <path d={body} />
        </clipPath>
      </defs>
      {fish && (
        <g strokeLinejoin="round">
          <g fill={color} fillOpacity=".53" stroke={color} strokeWidth=".8">
            <path
              d={
                rainbow
                  ? "M242 88Q290 55 288 90Q290 126 242 95Z"
                  : "M238 88L288 61Q264 91 289 121L238 96Z"
              }
            />
            {repeat(13, (i) => (
              <path
                d={`M248 ${88 + i * 0.6}l${29 - Math.sin(i * 0.26) * 10} ${i * 4 - 24}`}
              />
            ))}
            <path
              d={
                stripe
                  ? "M89 59L124 28 210 55 227 78Z"
                  : rainbow
                    ? "M77 72L101 54 210 66 229 85Z"
                    : "M84 71L116 43 127 72M131 73Q146 42 177 59L236 83Z"
              }
            />
            <path d="M132 108Q183 142 225 98L194 95Z" />
            {repeat(20, (i) => (
              <path
                d={`M${103 + i * 6} 82l12 ${stripe ? -43 + i * 1.35 : -22 + i * 0.68}`}
              />
            ))}
          </g>
          <path d={body} fill={fill} stroke="#bbf5ed" strokeWidth=".8" />
          <g clipPath={`url(#${id}b)`}>
            {repeat(13, (j) =>
              repeat(22, (i) => (
                <path
                  transform={`translate(${95 + i * 7 + (j % 2) * 3} ${45 + j * 7})`}
                  d="M0 0q7 3 0 7"
                  fill="none"
                  stroke="#154761"
                  opacity=".19"
                />
              )),
            )}
            {stripe &&
              repeat(11, (i) => (
                <path
                  d={`M65 ${67 + i * 5} Q126 ${26 + i * 13} 252 ${80 + i * 2}`}
                  stroke="#d09a2e"
                  strokeWidth="2"
                  fill="none"
                />
              ))}
            {rainbow && (
              <>
                <path
                  d="M25 92Q99 65 150 87T270 92Q191 112 158 101T25 92"
                  fill="#ed5d21"
                />
                <path d="M116 85L145 88 159 110 128 100Z" fill="#132f40" />
              </>
            )}
            {kind === "hake" && (
              <path
                d="M90 95Q132 76 251 91"
                stroke="#294559"
                fill="none"
                strokeWidth="2"
              />
            )}
          </g>
          <path
            d="M83 72Q104 97 82 110M32 92L66 98"
            fill="none"
            stroke="#325a6a"
            strokeWidth="1.6"
          />
          <path
            d="M99 93Q120 95 141 109Q102 111 99 93"
            fill="#477783"
            opacity=".8"
          />
          {stripe && <circle cx="100" cy="93" r="3" fill="#071325" />}
          <circle cx="66" cy="82" r="9" fill="#ffc965" />
          <circle cx="66" cy="82" r="6.5" fill="#02111f" />
          <circle cx="64" cy="80" r="2" fill="white" />
        </g>
      )}
      {kind === "squid" && (
        <g transform="rotate(-8 160 90)">
          <path
            d="M179 86Q231 -4 287 85Q239 177 179 86"
            fill="#c06f63"
            stroke="#ffd0b5"
            opacity=".85"
          />
          <path d="M108 68Q190 46 292 86Q210 122 108 109L115 90Z" fill={fill} />
          {repeat(105, (i) => (
            <circle
              cx={129 + ((i * 29) % 122)}
              cy={87 + Math.sin(i * 37) * (19 - ((i * 29) % 122) * 0.08)}
              r={(i % 4) * 0.48 + 0.5}
              fill="#923a2c"
              opacity=".63"
            />
          ))}
          <path d="M117 75Q73 59 67 86Q76 107 117 101" fill={fill} />
          {repeat(8, (i) => (
            <path
              d={`M84 88Q57 ${54 + i * 9} 44 ${87 + (i - 4) * 6}T15 ${69 + i * 6}`}
              fill="none"
              stroke={i % 2 ? "#fdc5a5" : "#b97968"}
              strokeWidth={2 + (i % 3) * 0.6}
              strokeLinecap="round"
            />
          ))}
          <path
            d="M82 84Q49 120 25 107M85 81Q49 33 19 46"
            fill="none"
            stroke="#ffc7b7"
            strokeWidth="3"
          />
          <path
            d="M38 111Q20 114 14 103M32 44L14 47"
            fill="none"
            stroke="#ffc7b7"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="94" cy="85" r="12" fill="#ffe4cf" />
          <circle cx="94" cy="85" r="9" fill="#0c2536" />
          <circle cx="92" cy="82" r="3" fill="#fff" />
        </g>
      )}
      {kind === "coral" && (
        <g strokeLinecap="round">
          {repeat(13, (i) => (
            <g
              transform={`translate(156 156) rotate(${(i - 6) * 11}) scale(${0.65 + 0.34 * Math.abs(Math.cos(i * 1.4))})`}
            >
              <path
                d="M0 0L6 -28 -3 -59 5 -86 -4 -115"
                stroke={i % 3 ? "#ffdab8" : "#cc8e76"}
                fill="none"
                strokeWidth="7"
              />
              {repeat(9, (j) => (
                <g
                  transform={`translate(${5 * Math.sin(j)} ${-31 - j * 10}) scale(${j % 2 ? 1 : -1} 1)`}
                >
                  <path
                    d="M0 0L13 -12 12 -20"
                    stroke="#f1b08a"
                    fill="none"
                    strokeWidth="4"
                  />
                  <ellipse
                    cx="12"
                    cy="-19"
                    rx="4"
                    ry="3"
                    fill="#bb7258"
                    stroke="#ffedd5"
                    strokeWidth="2"
                  />
                </g>
              ))}
            </g>
          ))}
        </g>
      )}
      {kind === "grass" &&
        repeat(24, (i) => (
          <g
            transform={`translate(${80 + (i % 5) * 37} 159) scale(${i % 2 ? 1 : -1} ${0.54 + ((i * 13) % 21) / 48})`}
          >
            <path
              d={`M0 0 C${(i % 6) * 8} -56 -25 -88 ${36 + (i % 5) * 11} -143 C-9 -87 ${(i % 6) * 8 + 9} -46 0 0`}
              fill={["#a9d260", "#237965", "#77ae40", "#c2da67"][i % 4]}
              stroke="#bcf68c"
              strokeWidth=".7"
            />
          </g>
        ))}
      {kind === "sparkle" && (
        <g>
          <circle cx="142" cy="88" r="86" fill={spot} opacity=".35" />
          <circle
            cx="142"
            cy="88"
            r="56"
            stroke={color}
            strokeWidth="3"
            fill="#1e839b66"
          />
          <path
            d="M95 70Q142 0 191 80Q137 39 95 70M145 69Q184 49 197 98Q176 131 145 69"
            fill="#aff7ff"
            opacity=".47"
          />
          <path
            d="M172 89C201 78 191 163 252 126Q288 99 254 91"
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
          />
          {repeat(99, (i) => (
            <circle
              cx={142 + Math.sin(i * 17) * (i % 51)}
              cy={88 + Math.cos(i * 17) * (i % 51)}
              r={1 + (i % 3)}
              fill={spot}
            />
          ))}
        </g>
      )}
      {focus && (
        <g
          transform={`translate(${point.join(" ")})`}
          fill="none"
          stroke="white"
        >
          <circle r="19" strokeWidth="1.6" />
          <circle r="24" opacity=".5" />
          <path d="M0 -29V-13M0 13V29M-29 0H-13M13 0H29" />
        </g>
      )}
    </svg>
  );
}
