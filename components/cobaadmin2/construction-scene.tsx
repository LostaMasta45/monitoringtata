"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";

export function ConstructionScene() {
  const [paused, setPaused] = useState(false);
  return <section className="v2-construction" data-paused={paused} aria-labelledby="construction-title">
    <div className="v2-scene-heading"><span className="v2-eyebrow">DARI RENCANA KE REALISASI</span><h2 id="construction-title">Setiap tahap.<br />Satu pandangan.</h2><p>Pekerjaan lapangan, dokumen, dan PO.<br />Terhubung dalam satu ruang kerja.</p></div>
    <svg className="v2-site-art" viewBox="0 0 640 440" fill="none" aria-hidden="true">
      <defs><pattern id="site-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" stroke="currentColor" strokeOpacity=".07" /></pattern></defs>
      <rect width="640" height="440" fill="url(#site-grid)" />
      <g stroke="currentColor" strokeWidth="1.5" opacity=".22"><path d="M48 372H596M64 388H580M78 404H566M70 349H567" /><path d="M120 340V210H280V340M128 218H272M128 253H272M128 291H272M165 218V340M226 218V340" /><path d="M384 340V152H504V340M384 194H504M384 235H504M384 278H504M425 152V340M465 152V340" /></g>
      <g stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><path d="M325 346V66H349V346M325 98L349 122L325 146L349 170L325 194L349 218L325 242L349 266L325 290L349 314L325 338" /><path d="M242 98H551V113H242V98ZM255 98L279 113L303 98L327 113L351 98L375 113L399 98L423 113L447 98L471 113L495 98L519 113L543 98" /><path d="M266 98L337 57L527 98M337 57V43M313 346H361" /></g>
      <rect x="242" y="114" width="51" height="22" rx="3" fill="currentColor" opacity=".55" />
      <path d="M350 114H377V141H350Z" fill="currentColor" opacity=".9" /><path d="M355 119H372V132H355Z" fill="#0F3937" />
      <g className="v2-crane-trolley"><rect x="461" y="108" width="21" height="9" rx="2" fill="currentColor" /><path className="v2-crane-cable" d="M472 116V235" stroke="currentColor" strokeWidth="2" /><g className="v2-crane-load"><path d="M466 235C466 246 478 246 478 235M472 244L446 263M472 244L499 263" stroke="currentColor" strokeWidth="2" /><rect x="436" y="263" width="72" height="25" rx="3" fill="currentColor" /><path d="M448 263V288M463 263V288M478 263V288M493 263V288" stroke="#0F3937" strokeOpacity=".45" strokeWidth="2" /></g></g>
      <g className="v2-site-beam" fill="currentColor"><rect x="115" y="199" width="170" height="11" rx="2" /><rect x="380" y="142" width="128" height="10" rx="2" /></g>
      <g className="v2-site-truck"><path d="M94 338H171V309H146L135 293H111V338" fill="currentColor" opacity=".85" /><path d="M117 300H132L141 313H117Z" fill="#0F3937" /><rect x="151" y="296" width="68" height="35" rx="3" fill="currentColor" opacity=".45" /><path d="M164 301V325M179 301V325M194 301V325M209 301V325" stroke="currentColor" strokeWidth="1.5" /><circle cx="119" cy="339" r="10" fill="#0F3937" stroke="currentColor" strokeWidth="3" /><circle cx="191" cy="339" r="10" fill="#0F3937" stroke="currentColor" strokeWidth="3" /></g>
      <g fill="currentColor" opacity=".5"><path d="M540 344L548 321L556 344ZM564 344L572 321L580 344Z" /><rect x="534" y="344" width="28" height="4" rx="2" /><rect x="558" y="344" width="28" height="4" rx="2" /></g>
      <g stroke="currentColor" opacity=".32"><path d="M88 174H287M88 169V179M287 169V179M535 145V342M530 145H540M530 342H540" /></g>
      <g fill="currentColor" fontSize="9" fontFamily="inherit" letterSpacing="2" opacity=".6"><text x="135" y="164">STRUKTUR</text><text x="405" y="372">AJM / PROJECT WORKSPACE</text></g>
    </svg>
    <div className="v2-scene-bottom"><div><span className="v2-scene-dot" />Dibangun dengan ketelitian.</div><button type="button" onClick={() => setPaused(v => !v)} aria-label={paused ? "Putar animasi konstruksi" : "Jeda animasi konstruksi"} aria-pressed={paused}>{paused ? <Play size={15} /> : <Pause size={15} />}<span>{paused ? "Putar" : "Jeda"}</span></button></div>
  </section>;
}
