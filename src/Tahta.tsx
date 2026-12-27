import { useEffect, useRef, useState } from 'react'
import { TURLER, type Benzetim, type Devre, type Kablo, type Parca } from './devre'
import { Sekil, YANIK } from './Sekil'

export interface Gorunum {
  x: number
  y: number
  k: number
}
type Uc = { id: number; no: number; giris: boolean; x: number; y: number }
type Is =
  | { tur: 'kaydir'; bx: number; by: number; g: Gorunum }
  | { tur: 'tasi'; id: number; dx: number; dy: number; bx: number; by: number; oynadi: boolean; once: Devre }
  | { tur: 'kablo'; uc: Uc; x: number; y: number }

interface Ozellik {
  devre: Devre
  b: Benzetim
  gorunum: Gorunum
  setGorunum: (g: Gorunum) => void
  secili: number
  setSecili: (id: number) => void
  /** kaydet: geri alınabilecek yeni bir adım mı? */
  degis: (d: Devre, once?: Devre) => void
  bas: (p: Parca, basili: boolean) => void
  svg: React.RefObject<SVGSVGElement | null>
}

export const ucYeri = (p: Parca, no: number, giris: boolean) => {
  const t = TURLER[p.tur]
  return [p.x + (giris ? 0 : t.en), p.y + (giris ? t.girisler : t.cikislar)[no]] as const
}

function egri(x0: number, y0: number, x1: number, y1: number) {
  // Geriye giden kablo parçaların etrafından dolanır
  const d = x1 > x0 + 20 ? Math.max(24, (x1 - x0) / 2) : 60 + Math.min(90, (x0 - x1) / 4)
  return `M${x0} ${y0} C${x0 + d} ${y0} ${x1 - d} ${y1} ${x1} ${y1}`
}

export function Tahta({ devre, b, gorunum, setGorunum, secili, setSecili, degis, bas, svg }: Ozellik) {
  const [is, setIs] = useState<Is | null>(null)
  const parmaklar = useRef(new Map<number, [number, number]>())
  const parca = new Map(devre.parcalar.map((p) => [p.id, p]))

  const yer = (e: { clientX: number; clientY: number }) => {
    const r = svg.current!.getBoundingClientRect()
    return [(e.clientX - r.left - gorunum.x) / gorunum.k, (e.clientY - r.top - gorunum.y) / gorunum.k] as const
  }
  const yakinlas = (cx: number, cy: number, oran: number) => {
    const k = Math.min(2.5, Math.max(0.3, gorunum.k * oran))
    setGorunum({ k, x: cx - ((cx - gorunum.x) * k) / gorunum.k, y: cy - ((cy - gorunum.y) * k) / gorunum.k })
  }
  // React tekerleği pasif dinler, sayfa kaymasın diye elle bağlanıyor
  const tekerlek = useRef(yakinlas)
  useEffect(() => {
    tekerlek.current = yakinlas
  })
  useEffect(() => {
    const el = svg.current!
    const f = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      tekerlek.current(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0012))
    }
    el.addEventListener('wheel', f, { passive: false })
    return () => el.removeEventListener('wheel', f)
  }, [svg])

  const enYakinUc = (x: number, y: number, giris: boolean, r = 26): Uc | null => {
    let en: Uc | null = null
    for (const p of devre.parcalar)
      TURLER[p.tur][giris ? 'girisler' : 'cikislar'].forEach((_, no) => {
        const [ux, uy] = ucYeri(p, no, giris)
        const u = Math.hypot(ux - x, uy - y)
        if (u < r) {
          r = u
          en = { id: p.id, no, giris, x: ux, y: uy }
        }
      })
    return en
  }

  const ucBas = (e: React.PointerEvent, uc: Uc) => {
    e.stopPropagation()
    svg.current!.setPointerCapture(e.pointerId)
    const [x, y] = yer(e)
    const takili = uc.giris ? devre.kablolar.find((k) => k.g[0] === uc.id && k.g[1] === uc.no) : undefined
    if (takili) {
      // Dolu girişten çekince kablo sökülür, öbür ucu bağlı kalır
      degis({ ...devre, kablolar: devre.kablolar.filter((k) => k !== takili) })
      const [cx, cy] = ucYeri(parca.get(takili.c[0])!, takili.c[1], false)
      setIs({ tur: 'kablo', uc: { id: takili.c[0], no: takili.c[1], giris: false, x: cx, y: cy }, x, y })
    } else setIs({ tur: 'kablo', uc, x, y })
  }

  const oynat = (e: React.PointerEvent) => {
    const el = parmaklar.current
    if (el.has(e.pointerId)) {
      const once = [...el.values()]
      el.set(e.pointerId, [e.clientX, e.clientY])
      if (el.size === 2) {
        // İki parmakla yakınlaştır
        const son = [...el.values()]
        const ara = (p: [number, number][]) => Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])
        const r = svg.current!.getBoundingClientRect()
        yakinlas((son[0][0] + son[1][0]) / 2 - r.left, (son[0][1] + son[1][1]) / 2 - r.top, ara(son) / Math.max(1, ara(once)))
        return
      }
    }
    if (!is) return
    if (is.tur === 'kaydir') setGorunum({ ...is.g, x: is.g.x + e.clientX - is.bx, y: is.g.y + e.clientY - is.by })
    const [x, y] = yer(e)
    if (is.tur === 'kablo') setIs({ ...is, x, y })
    if (is.tur === 'tasi') {
      if (!is.oynadi && Math.hypot(e.clientX - is.bx, e.clientY - is.by) < 5) return
      const [nx, ny] = [Math.round((x - is.dx) / 10) * 10, Math.round((y - is.dy) / 10) * 10]
      const p = parca.get(is.id)!
      if (!is.oynadi) setIs({ ...is, oynadi: true })
      if (p.x !== nx || p.y !== ny) degis({ ...devre, parcalar: devre.parcalar.map((q) => (q === p ? { ...p, x: nx, y: ny } : q)) }, is.once)
    }
  }

  const birak = (e: React.PointerEvent) => {
    parmaklar.current.delete(e.pointerId)
    if (is?.tur === 'kablo') {
      const [x, y] = yer(e)
      const h = enYakinUc(x, y, !is.uc.giris)
      if (h) {
        const [c, g] = is.uc.giris ? [h, is.uc] : [is.uc, h]
        const yeni: Kablo = { c: [c.id, c.no], g: [g.id, g.no] }
        degis({ ...devre, kablolar: [...devre.kablolar.filter((k) => k.g.join() !== yeni.g.join()), yeni] })
      }
    }
    if (is?.tur === 'tasi') {
      const p = parca.get(is.id)
      if (p?.tur === 'dugme') bas(p, false)
      else if (p?.tur === 'anahtar' && !is.oynadi && e.type === 'pointerup') bas(p, !p.acik)
    }
    setIs(null)
  }

  const hedef = is?.tur === 'kablo' ? enYakinUc(is.x, is.y, !is.uc.giris) : null
  return (
    <svg
      ref={svg}
      role="application"
      aria-label="Devre tahtası. Parçaları sürükle, uçları kabloyla bağla."
      className="block size-full touch-none select-none"
      onPointerDown={(e) => {
        parmaklar.current.set(e.pointerId, [e.clientX, e.clientY])
        svg.current!.setPointerCapture(e.pointerId)
        setSecili(-1)
        setIs(parmaklar.current.size > 1 ? null : { tur: 'kaydir', bx: e.clientX, by: e.clientY, g: gorunum })
      }}
      onPointerMove={oynat}
      onPointerUp={birak}
      onPointerCancel={birak}
    >
      <defs>
        <pattern id="kareli" width={20 * gorunum.k} height={20 * gorunum.k} x={gorunum.x} y={gorunum.y} patternUnits="userSpaceOnUse">
          <path d={`M0 0 H${20 * gorunum.k} M0 0 V${20 * gorunum.k}`} stroke="#fff" strokeOpacity={0.13} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#kareli)" />
      <g transform={`translate(${gorunum.x} ${gorunum.y}) scale(${gorunum.k})`}>
        {devre.kablolar.map((k) => {
          const [c, g] = [parca.get(k.c[0]), parca.get(k.g[0])]
          if (!c || !g) return null
          const canli = b.cikis(...k.c)
          return <path key={k.g.join()} d={egri(...ucYeri(c, k.c[1], false), ...ucYeri(g, k.g[1], true))} fill="none" stroke={canli ? YANIK : '#a9bcf5'} strokeWidth={canli ? 4 : 2.5} strokeLinecap="round" />
        })}
        {is?.tur === 'kablo' && (
          <path
            d={is.uc.giris ? egri(hedef?.x ?? is.x, hedef?.y ?? is.y, is.uc.x, is.uc.y) : egri(is.uc.x, is.uc.y, hedef?.x ?? is.x, hedef?.y ?? is.y)}
            fill="none"
            stroke="#fff"
            strokeWidth={3}
            strokeDasharray={hedef ? undefined : '8 7'}
            strokeLinecap="round"
          />
        )}
        {devre.parcalar.map((p) => {
          const t = TURLER[p.tur]
          return (
            <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
              <g
                className="cursor-pointer"
                onPointerDown={(e) => {
                  e.stopPropagation()
                  svg.current!.setPointerCapture(e.pointerId)
                  const [x, y] = yer(e)
                  setSecili(p.id)
                  if (p.tur === 'dugme') bas(p, true)
                  setIs({ tur: 'tasi', id: p.id, dx: x - p.x, dy: y - p.y, bx: e.clientX, by: e.clientY, oynadi: false, once: devre })
                }}
              >
                <rect x={-4} y={-4} width={t.en + 8} height={t.boy + 8} fill="transparent" />
                <Sekil p={p} b={b} secili={p.id === secili} />
              </g>
              {p.ad && (
                <text x={p.tur === 'lamba' ? 22 : 20} y={t.boy + 15} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={500} pointerEvents="none">
                  {p.ad}
                </text>
              )}
              {[true, false].map((giris) =>
                t[giris ? 'girisler' : 'cikislar'].map((y, no) => {
                  const uygun = is?.tur === 'kablo' && is.uc.giris !== giris
                  const secilen = hedef?.id === p.id && hedef.no === no && hedef.giris === giris
                  return (
                    <g key={`${giris}${no}`} className="cursor-crosshair" onPointerDown={(e) => ucBas(e, { id: p.id, no, giris, x: p.x + (giris ? 0 : t.en), y: p.y + y })}>
                      <circle cx={giris ? 0 : t.en} cy={y} r={11} fill="transparent" />
                      <circle
                        cx={giris ? 0 : t.en}
                        cy={y}
                        r={secilen ? 8 : uygun ? 6 : 4.5}
                        fill={secilen ? '#fff' : (giris ? b.giris(p.id, no) : b.cikis(p.id, no)) ? YANIK : '#1b45c4'}
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    </g>
                  )
                }),
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}
