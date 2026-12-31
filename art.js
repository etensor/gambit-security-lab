export function illustration() {
  const layer = (y) => `<g transform="translate(225,${y})">
 <path d="M-115 0v10L0 65l115-55V0" fill="#608eff" stroke="#2957cf"/><path d="M0 55v10l115-55V0" fill="#295ad9"/>
 <path d="M-115 0 0-55 115 0 0 55Z" fill="url(#glass)" stroke="#275bd5" stroke-width="1.5"/>
 <path d="M-104 0 0-49 104 0 0 49Z" stroke="white"/>
 ${Array.from({ length: 9 }, (_, i) => `<path d="M${-92 + i * 23} ${-11 - i * 5}l115 55" stroke="#5483e3" opacity=".45"/>`).join('')}
 <path d="m-99 12 15 7m4 2 5 2" stroke="white" stroke-width="2"/>
 </g>`
  return `<svg class="art security" aria-hidden="true" viewBox="0 0 450 224" fill="none">
 <defs><linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#81acff"/></linearGradient><linearGradient id="shield" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#779ffe"/><stop offset=".55" stop-color="#336cee"/><stop offset="1" stop-color="#123cae"/></linearGradient></defs>
 ${[1, -1]
   .map(
     (d) => `<g transform="translate(225 112) scale(${d} 1)" stroke="#4478e2" stroke-width="1.25">
 <path d="M77 13 179-35h40M50 27l110 54h38M65 0l91-43v-26M94 15l55 27 47-22" />
 ${[
   [179, -35],
   [160, 81],
   [156, -69],
   [196, 20],
   [149, 42],
 ]
   .map(
     ([x, y]) =>
       `<circle cx="${x}" cy="${y}" r="5" fill="#e9f2ff"/><circle cx="${x}" cy="${y}" r="2" fill="#2167dc"/>`,
   )
   .join('')}</g>`,
   )
   .join('')}
 ${layer(148)}${layer(123)}${layer(98)}
 <path d="M181 41Q214 35 225 17Q245 36 279 40V86Q279 121 225 148Q181 127 181 86Z" fill="#89b4fc" stroke="#2054d4" stroke-width="2"/>
 <path d="M171 43Q202 37 219 18Q241 37 269 43V86Q269 121 219 148Q171 125 171 86Z" fill="url(#shield)" stroke="#244ab6" stroke-width="2"/>
 <path d="M178 49Q205 42 219 27Q236 43 262 49V85Q262 117 219 140Q178 118 178 85Z" stroke="#cee5ff" stroke-width="1.6"/>
 <path d="M205 80V69a15 15 0 0130 0V80" stroke="white" stroke-width="6"/><rect x="196" y="76" width="48" height="34" rx="7" fill="white"/>
 <circle cx="220" cy="90" r="5" fill="#3260e0"/><path d="M220 90v11" stroke="#3260e0" stroke-width="5"/>
 </svg>`
}
