import type { SVGProps } from "react";

/**
 * Small sitting purple owl mascot icon matching the Lingora brand lockup.
 */
export function LingoraSittingOwlLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 88 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="logoOwlBody" x1="44" y1="10" x2="44" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8A58F2" />
          <stop offset="60%" stopColor="#7240E0" />
          <stop offset="100%" stopColor="#5D2EC8" />
        </linearGradient>
        <linearGradient id="logoOwlWing" x1="16" y1="42" x2="26" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7745E5" />
          <stop offset="100%" stopColor="#5828C0" />
        </linearGradient>
        <linearGradient id="logoOwlBelly" x1="44" y1="50" x2="44" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EFE9FE" />
        </linearGradient>
        <linearGradient id="logoOwlBeak" x1="44" y1="36" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFC83D" />
          <stop offset="100%" stopColor="#F59316" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="44" cy="83" rx="22" ry="4.5" fill="#C9B7F5" fillOpacity="0.65" />

      {/* Ear tufts */}
      <path d="M23 23C17 16 14 10 15 6C22 8 28 13 32 19Z" fill="#7C49EA" stroke="#4D24AD" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M65 23C71 16 74 10 73 6C66 8 60 13 56 19Z" fill="#7C49EA" stroke="#4D24AD" strokeWidth="1.8" strokeLinejoin="round" />

      {/* Main rounded body & head */}
      <path
        d="M44 12C26 12 16 24 16 42C16 61 25 77 44 77C63 77 72 61 72 42C72 24 62 12 44 12Z"
        fill="url(#logoOwlBody)"
        stroke="#4D24AD"
        strokeWidth="2"
      />

      {/* Subtle crown feather accents */}
      <path d="M40 16.5L42 19.5M44 15.5L44 19M48 16.5L46 19.5" stroke="#A882FA" strokeWidth="1.6" strokeLinecap="round" />

      {/* Left & Right Wings */}
      <path
        d="M17 44C11 49 11 63 18 70C22 73 26 70 25 64C24 58 22 49 17 44Z"
        fill="url(#logoOwlWing)"
        stroke="#4D24AD"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M71 44C77 49 77 63 70 70C66 73 62 70 63 64C64 58 66 49 71 44Z"
        fill="url(#logoOwlWing)"
        stroke="#4D24AD"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* White Belly with scalloped feather lines */}
      <path
        d="M27 54C27 47 35 44 44 44C53 44 61 47 61 54C61 67 54 75 44 75C34 75 27 67 27 54Z"
        fill="url(#logoOwlBelly)"
      />
      <path d="M35 58C37 60 39 60 41 58M43 58C45 60 47 60 49 58M51 58C52.5 59.5 54 59.5 55 58" stroke="#D5C6FA" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M38 64C40 66 42 66 44 64M45 64C47 66 49 66 51 64" stroke="#D5C6FA" strokeWidth="1.5" strokeLinecap="round" />

      {/* Heart-shaped white facial disc */}
      <path
        d="M44 26C39 20 26 20 22 30C19 38 25 48 36 49.5C40 50 42.5 48.5 44 46.5C45.5 48.5 48 50 52 49.5C63 48 69 38 66 30C62 20 49 20 44 26Z"
        fill="#FFFFFF"
        stroke="#6133CB"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Soft pink blush cheeks */}
      <ellipse cx="27.5" cy="41.5" rx="3.5" ry="2" fill="#F8B4C8" fillOpacity="0.55" />
      <ellipse cx="60.5" cy="41.5" rx="3.5" ry="2" fill="#F8B4C8" fillOpacity="0.55" />

      {/* Left Eye */}
      <circle cx="33" cy="34.5" r="6.8" fill="#23164B" />
      <circle cx="31" cy="32.2" r="2.3" fill="#FFFFFF" />
      <circle cx="35.3" cy="36.8" r="1" fill="#FFFFFF" fillOpacity="0.8" />

      {/* Right Eye */}
      <circle cx="55" cy="34.5" r="6.8" fill="#23164B" />
      <circle cx="53" cy="32.2" r="2.3" fill="#FFFFFF" />
      <circle cx="57.3" cy="36.8" r="1" fill="#FFFFFF" fillOpacity="0.8" />

      {/* Beak */}
      <path
        d="M40.5 38.5C40.5 36.8 42.2 35.5 44 35.5C45.8 35.5 47.5 36.8 47.5 38.5C47.5 41.2 45.2 45.5 44 46.2C42.8 45.5 40.5 41.2 40.5 38.5Z"
        fill="url(#logoOwlBeak)"
        stroke="#C87008"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Little yellow feet */}
      <g fill="#FFB82E" stroke="#C87008" strokeWidth="1.3" strokeLinejoin="round">
        <ellipse cx="33" cy="77.5" rx="2.4" ry="4" />
        <ellipse cx="36.5" cy="78" rx="2.4" ry="4.2" />
        <ellipse cx="40" cy="77.5" rx="2.2" ry="3.8" />

        <ellipse cx="48" cy="77.5" rx="2.2" ry="3.8" />
        <ellipse cx="51.5" cy="78" rx="2.4" ry="4.2" />
        <ellipse cx="55" cy="77.5" rx="2.4" ry="4" />
      </g>
    </svg>
  );
}

/**
 * Central left-panel illustration: 2D purple owl wearing white headphones,
 * winking, holding an open purple book, sitting on two stacked purple books
 * with muted lavender botanical leaves, golden burst lines, and purple heart.
 */
export function LingoraReadingOwlIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 400 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="owlPurpleGrad" x1="170" y1="90" x2="170" y2="305" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8D5CF5" />
          <stop offset="55%" stopColor="#723FE3" />
          <stop offset="100%" stopColor="#5827C5" />
        </linearGradient>
        <linearGradient id="owlWingGrad" x1="95" y1="195" x2="135" y2="285" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7E4BED" />
          <stop offset="100%" stopColor="#5726C3" />
        </linearGradient>
        <linearGradient id="headbandGrad" x1="185" y1="78" x2="185" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B3154" />
          <stop offset="100%" stopColor="#1D1630" />
        </linearGradient>
        <linearGradient id="earcupGrad" x1="82" y1="150" x2="122" y2="215" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#EFE9FE" />
          <stop offset="100%" stopColor="#D6C7FA" />
        </linearGradient>
        <linearGradient id="topBookCover" x1="65" y1="295" x2="295" y2="345" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8253EB" />
          <stop offset="100%" stopColor="#6333D1" />
        </linearGradient>
        <linearGradient id="bottomBookCover" x1="45" y1="335" x2="320" y2="385" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B896F8" />
          <stop offset="100%" stopColor="#9269EA" />
        </linearGradient>
        <linearGradient id="heldBookCover" x1="205" y1="205" x2="305" y2="275" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7947E6" />
          <stop offset="100%" stopColor="#592AC6" />
        </linearGradient>
        <linearGradient id="leafLeftGrad" x1="40" y1="195" x2="95" y2="310" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9FA3C9" />
          <stop offset="100%" stopColor="#7B7FA8" />
        </linearGradient>
        <linearGradient id="leafRightGrad" x1="300" y1="225" x2="355" y2="335" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A6A9CF" />
          <stop offset="100%" stopColor="#7E82AB" />
        </linearGradient>
        <linearGradient id="beakGrad" x1="195" y1="165" x2="195" y2="198" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFCA3E" />
          <stop offset="100%" stopColor="#F28F14" />
        </linearGradient>
      </defs>

      {/* Soft floor shadow beneath stacked books */}
      <ellipse cx="195" cy="392" rx="145" ry="14" fill="#B9A3F0" fillOpacity="0.45" />
      <path d="M56 368L318 394L345 376L108 352Z" fill="#5D37B8" fillOpacity="0.72" />

      {/* Left botanical sprig behind owl & books */}
      <g opacity="0.88">
        <path d="M96 318C74 275 56 242 46 196" stroke="#7A7DA8" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="42" cy="192" rx="10" ry="18" transform="rotate(-24 42 192)" fill="url(#leafLeftGrad)" />
        <ellipse cx="67" cy="216" rx="9" ry="16" transform="rotate(26 67 216)" fill="url(#leafLeftGrad)" />
        <ellipse cx="47" cy="236" rx="10" ry="18" transform="rotate(-38 47 236)" fill="url(#leafLeftGrad)" />
        <ellipse cx="77" cy="252" rx="10" ry="17" transform="rotate(22 77 252)" fill="url(#leafLeftGrad)" />
        <ellipse cx="58" cy="274" rx="10" ry="17" transform="rotate(-32 58 274)" fill="url(#leafLeftGrad)" />
        <ellipse cx="86" cy="288" rx="9" ry="15" transform="rotate(20 86 288)" fill="url(#leafLeftGrad)" />
      </g>

      {/* Right botanical sprig behind books & held book */}
      <g opacity="0.88">
        <path d="M294 340C312 302 325 270 335 232" stroke="#7A7DA8" strokeWidth="2.8" strokeLinecap="round" />
        <ellipse cx="337" cy="230" rx="8.5" ry="16" transform="rotate(22 337 230)" fill="url(#leafRightGrad)" />
        <ellipse cx="315" cy="252" rx="8.5" ry="15" transform="rotate(-26 315 252)" fill="url(#leafRightGrad)" />
        <ellipse cx="342" cy="268" rx="9" ry="16" transform="rotate(34 342 268)" fill="url(#leafRightGrad)" />
        <ellipse cx="309" cy="286" rx="8.5" ry="15" transform="rotate(-25 309 286)" fill="url(#leafRightGrad)" />
        <ellipse cx="333" cy="303" rx="8.5" ry="15" transform="rotate(32 333 303)" fill="url(#leafRightGrad)" />
        <ellipse cx="316" cy="322" rx="8" ry="14" transform="rotate(28 316 322)" fill="url(#leafRightGrad)" />
      </g>

      {/* 3 Golden-orange burst dashes (top-left of headphones) */}
      <g fill="#FFBA26">
        <rect x="74" y="88" width="10" height="24" rx="5" transform="rotate(-14 74 88)" />
        <rect x="44" y="108" width="9" height="24" rx="4.5" transform="rotate(-48 44 108)" />
        <rect x="35" y="140" width="9" height="22" rx="4.5" transform="rotate(-82 35 140)" />
      </g>

      {/* Tilted purple heart (top-right of headphones) */}
      <path
        d="M312 103C312 96 303 91 297 96C293 99 293 105 297 110L308 122L322 111C327 107 328 100 324 96C319 91 313 96 312 103Z"
        fill="#7E4CEC"
        stroke="#6232CE"
        strokeWidth="1.5"
        strokeLinejoin="round"
        transform="rotate(14 310 107)"
      />

      {/* BOTTOM BOOK (Light lavender hardcover with white pages) */}
      <g>
        {/* Bottom cover edge */}
        <path
          d="M48 364L162 389C168 390 175 389 181 386L322 349C328 347 330 341 326 336L318 332L52 352Z"
          fill="#8256E2"
          stroke="#5A30BC"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* White/cream page block */}
        <path
          d="M52 338L165 362L320 328L318 345L168 383L52 358Z"
          fill="#F9F4FF"
          stroke="#7549DC"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M62 346L164 369L312 335" stroke="#DFD2FA" strokeWidth="1.4" />
        <path d="M62 352L164 375L312 341" stroke="#DFD2FA" strokeWidth="1.4" />
        {/* Book spine curve on left */}
        <path
          d="M52 332C42 338 42 357 52 364L62 361C54 354 54 340 62 335Z"
          fill="#966FF0"
          stroke="#5A30BC"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Top cover of bottom book */}
        <path
          d="M52 332L180 304L324 326L170 361C165 362 160 362 155 361L52 332Z"
          fill="url(#bottomBookCover)"
          stroke="#5A30BC"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>

      {/* TOP BOOK (Darker purple hardcover) */}
      <g>
        {/* Bottom cover & shadow */}
        <path
          d="M66 327L160 350C165 351 171 350 176 348L298 313C302 311 304 307 301 303L70 315Z"
          fill="#4A21A8"
          stroke="#3E1A94"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Pages block */}
        <path
          d="M68 304L162 325L295 294L294 310L164 345L68 323Z"
          fill="#F5EEFF"
          stroke="#592EC5"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M78 311L162 331L288 301" stroke="#D8C7FA" strokeWidth="1.3" />
        <path d="M78 317L162 337L288 307" stroke="#D8C7FA" strokeWidth="1.3" />
        {/* Spine */}
        <path
          d="M68 299C59 304 59 321 68 327L78 324C70 318 70 306 78 301Z"
          fill="#6C3CE0"
          stroke="#431C9F"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Top cover */}
        <path
          d="M68 299L184 274L300 293L167 325C162 326 157 326 153 325L68 299Z"
          fill="url(#topBookCover)"
          stroke="#431C9F"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>

      {/* Headphone band behind owl head */}
      <path
        d="M96 175C96 112 135 76 188 76C242 76 280 112 280 175"
        stroke="url(#headbandGrad)"
        strokeWidth="17"
        strokeLinecap="round"
      />
      <path
        d="M114 140C128 96 156 80 188 80C220 80 248 96 262 140"
        stroke="#524672"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />

      {/* Owl tail feathers peeking left */}
      <path
        d="M104 260C88 265 82 276 88 282C96 285 106 280 112 274Z"
        fill="#6232CE"
        stroke="#461EA4"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M108 271C94 279 90 289 96 294C104 295 113 289 118 282Z"
        fill="#5727C2"
        stroke="#461EA4"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Owl Body */}
      <path
        d="M188 94C132 94 104 134 104 192C104 252 134 298 188 298C242 298 270 252 270 192C270 134 242 94 188 94Z"
        fill="url(#owlPurpleGrad)"
        stroke="#4920A8"
        strokeWidth="2.4"
      />

      {/* Ear tufts */}
      <path
        d="M118 122C106 106 104 94 114 91C124 94 134 104 142 115Z"
        fill="#8452EF"
        stroke="#4920A8"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M254 126C266 112 270 100 262 96C252 98 242 106 234 116Z"
        fill="#8452EF"
        stroke="#4920A8"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* White chest / belly */}
      <path
        d="M142 228C142 206 164 198 190 198C216 198 238 208 238 232C238 268 218 294 190 294C162 294 142 268 142 228Z"
        fill="#FBF9FF"
      />
      {/* Subtle scalloped belly feathers */}
      <path
        d="M162 246C166 251 172 251 176 246M180 246C184 251 190 251 194 246M198 246C202 251 208 251 212 246"
        stroke="#E2D6FA"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M170 264C174 269 180 269 184 264M188 264C192 269 198 269 202 264"
        stroke="#E2D6FA"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Left Wing (resting with layered feathers) */}
      <path
        d="M114 202C94 218 96 258 120 278C135 288 152 278 150 256C148 234 138 210 114 202Z"
        fill="url(#owlWingGrad)"
        stroke="#4920A8"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M112 232C122 236 130 232 135 225" stroke="#5B2CC7" strokeWidth="2" strokeLinecap="round" />
      <path d="M116 252C126 256 136 252 141 244" stroke="#5B2CC7" strokeWidth="2" strokeLinecap="round" />

      {/* White heart-shaped facial disc */}
      <path
        d="M192 136C180 115 142 115 128 144C116 168 134 204 170 207C182 208 188 204 192 198C196 204 202 208 214 207C250 204 266 168 254 144C240 115 204 115 192 136Z"
        fill="#FFFFFF"
        stroke="#5E2FCA"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Subtle lavender eyebrow tufts */}
      <path d="M148 136C155 132 164 132 170 136" stroke="#C5B0F8" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M214 136C220 132 229 132 236 136" stroke="#C5B0F8" strokeWidth="2.5" strokeLinecap="round" />

      {/* Soft rosy cheek blush */}
      <ellipse cx="139" cy="182" rx="9" ry="5" fill="#F9B5CA" fillOpacity="0.48" />
      <ellipse cx="242" cy="182" rx="9" ry="5" fill="#F9B5CA" fillOpacity="0.48" />

      {/* Left Eye (large glossy eye) */}
      <circle cx="163" cy="164" r="19" fill="#23164B" />
      <circle cx="165" cy="165" r="14" fill="#321F69" />
      <circle cx="163" cy="164" r="10.5" fill="#180E38" />
      <circle cx="156" cy="156" r="6" fill="#FFFFFF" />
      <circle cx="171" cy="171" r="2.6" fill="#FFFFFF" fillOpacity="0.88" />

      {/* Right Eye (happy winking arc) */}
      <path
        d="M210 165C216 154 233 154 239 165"
        stroke="#23164B"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M236 161L243 157"
        stroke="#23164B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Smiling open beak */}
      <path
        d="M181 174C181 167 187 163 194 163C201 163 207 167 207 174C207 182 200 197 194 198C188 197 181 182 181 174Z"
        fill="url(#beakGrad)"
        stroke="#B86206"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Open mouth + tongue */}
      <path
        d="M185 178C188 189 192 195 194 195C196 195 200 189 203 178C199 180 196 181 194 181C192 181 189 180 185 178Z"
        fill="#8E221A"
      />
      <path
        d="M188 187C190 193 193 195 194 195C195 195 198 193 200 187C197 184 191 184 188 187Z"
        fill="#FF7A6B"
      />

      {/* Left Headphone Earcup (prominent white with purple owl emblem) */}
      <g>
        {/* Purple inner ear cushion */}
        <ellipse cx="114" cy="186" rx="18" ry="27" transform="rotate(-10 114 186)" fill="#5828C3" stroke="#3E1994" strokeWidth="2" />
        {/* White outer earcup */}
        <ellipse cx="101" cy="186" rx="22" ry="30" transform="rotate(-10 101 186)" fill="url(#earcupGrad)" stroke="#4C26A8" strokeWidth="2.2" />
        <ellipse cx="100" cy="186" rx="15" ry="22" transform="rotate(-10 100 186)" stroke="#DDD0FB" strokeWidth="1.5" />
        {/* Tiny purple owl logo on earcup */}
        <g transform="translate(88, 174) rotate(-10)">
          <circle cx="12" cy="13" r="9" fill="#7745E5" />
          <path d="M5 7L7 3L10 6M19 7L17 3L14 6" fill="#7745E5" />
          <circle cx="9.5" cy="12" r="2.2" fill="#FFFFFF" />
          <circle cx="14.5" cy="12" r="2.2" fill="#FFFFFF" />
          <circle cx="9.5" cy="12" r="1.1" fill="#23164B" />
          <circle cx="14.5" cy="12" r="1.1" fill="#23164B" />
          <polygon points="12,13.5 10.6,15.5 13.4,15.5" fill="#FFB82E" />
        </g>
      </g>

      {/* Right Headphone Earcup (partially behind cheek) */}
      <g>
        <ellipse cx="264" cy="176" rx="13" ry="22" transform="rotate(10 264 176)" fill="#4D24AD" stroke="#33157C" strokeWidth="2" />
        <ellipse cx="272" cy="176" rx="12" ry="23" transform="rotate(10 272 176)" fill="url(#earcupGrad)" stroke="#4C26A8" strokeWidth="2" />
      </g>

      {/* OPEN PURPLE BOOK HELD BY OWL */}
      <g>
        {/* Cream curved pages */}
        <path
          d="M214 205C228 197 244 198 256 206C268 196 286 190 298 193L288 232C272 232 260 238 252 246C240 239 224 238 212 242Z"
          fill="#FFFDF9"
          stroke="#592AC6"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M256 206L250 245" stroke="#D7C7FA" strokeWidth="1.8" />
        <path d="M222 213C232 208 242 209 249 214" stroke="#E7DCFC" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M262 210C271 204 282 201 290 202" stroke="#E7DCFC" strokeWidth="1.4" strokeLinecap="round" />

        {/* Front/Right Purple Cover */}
        <path
          d="M204 208L252 232L245 278L198 254Z"
          fill="url(#heldBookCover)"
          stroke="#461DA6"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Back/Right Wing Cover */}
        <path
          d="M252 232L304 194L284 260L245 278Z"
          fill="#6C3CE0"
          stroke="#461DA6"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Subtle owl emblem on held book cover */}
        <g transform="translate(263, 224) rotate(-14)">
          <circle cx="11" cy="11" r="8.5" fill="#9D79F2" fillOpacity="0.8" />
          <circle cx="8.5" cy="10" r="2.2" fill="#EFE8FE" />
          <circle cx="13.5" cy="10" r="2.2" fill="#EFE8FE" />
          <circle cx="8.5" cy="10" r="1" fill="#592AC6" />
          <circle cx="13.5" cy="10" r="1" fill="#592AC6" />
          <polygon points="11,12 9.5,14 12.5,14" fill="#EFE8FE" />
        </g>
      </g>

      {/* Owl Right Wing holding left edge of book */}
      <path
        d="M168 232C184 230 204 232 216 240C220 244 216 254 204 256C188 258 172 250 168 232Z"
        fill="#7E4BED"
        stroke="#4920A8"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Tiny right fingers on right side of book */}
      <ellipse cx="288" cy="233" rx="8" ry="6" transform="rotate(-15 288 233)" fill="#7E4BED" stroke="#4920A8" strokeWidth="2" />

      {/* Plump yellow feet perched on top book */}
      <g fill="#FFB627" stroke="#BA6705" strokeWidth="1.8" strokeLinejoin="round">
        {/* Left foot */}
        <ellipse cx="152" cy="296" rx="6" ry="10.5" transform="rotate(-6 152 296)" />
        <ellipse cx="162" cy="298" rx="6.2" ry="11" />
        <ellipse cx="172" cy="296" rx="5.8" ry="10" transform="rotate(6 172 296)" />
        {/* Right foot */}
        <ellipse cx="206" cy="293" rx="5.5" ry="9.5" transform="rotate(-6 206 293)" />
        <ellipse cx="215" cy="295" rx="5.8" ry="10" />
        <ellipse cx="224" cy="293" rx="5.5" ry="9.5" transform="rotate(6 224 293)" />
      </g>
    </svg>
  );
}

/**
 * Bottom-right globe peeking from card edge with dashed flight trail & paper airplane.
 */
export function AuthCornerGlobeIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 210 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="globeSphere" x1="90" y1="54" x2="90" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CEB8FA" />
          <stop offset="100%" stopColor="#B395F5" />
        </linearGradient>
      </defs>

      {/* Half-globe peeking up from bottom edge */}
      <circle cx="95" cy="108" r="50" fill="url(#globeSphere)" />
      {/* Subtle continent silhouettes */}
      <path
        d="M62 84C68 77 79 75 86 81C92 86 88 96 80 99C70 101 58 93 62 84Z"
        fill="#A484EF"
        fillOpacity="0.65"
      />
      <path
        d="M104 71C114 68 126 74 130 84C132 91 124 98 115 96C106 94 98 76 104 71Z"
        fill="#A484EF"
        fillOpacity="0.65"
      />
      <path
        d="M84 62C92 59 102 60 105 64C102 69 91 71 84 66Z"
        fill="#A484EF"
        fillOpacity="0.55"
      />

      {/* Curved dashed flight path */}
      <path
        d="M134 62C146 66 164 62 174 49"
        stroke="#A484EF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="4 6"
      />

      {/* Purple Paper Airplane */}
      <g transform="translate(174, 24) rotate(-8)">
        <path
          d="M2 15L30 2L20 26L14 18L2 15Z"
          fill="#9E7AF2"
        />
        <path
          d="M14 18L30 2L18 20L15 25L14 18Z"
          fill="#7649E3"
        />
      </g>
    </svg>
  );
}
