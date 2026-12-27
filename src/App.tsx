import { useCallback, useEffect, useRef, useState } from 'react'
import { anahtarlar, Benzetim, dogrulukTablosu, ifade, lambalar, TURLER, type Devre, type Parca, type Tur } from './devre'
import { GOREVLER, gorevTahtasi, ORNEKLER } from './ornekler'
import { Sekil } from './Sekil'
import { Tahta, type Gorunum } from './Tahta'

const KUTU: Tur[] = ['ve', 'veya', 'degil', 'ozel', 'vedegil', 'veyadegil', 'dff', 'anahtar', 'dugme', 'saat', 'lamba', 'gosterge']
const GIRIS_CIKIS: Tur[] = ['anahtar', 'lamba']

type Kip = { tur: 'serbest'; ad: string } | { tur: 'gorev'; no: number }

function hatirla<T>(ad: string, yoksa: T): T {
  try {
    return JSON.parse(localStorage.getItem(ad) ?? '') as T
  } catch {
    return yoksa
  }
}
function sakla(ad: string, deger: unknown) {
  try {
    localStorage.setItem(ad, JSON.stringify(deger))
  } catch {
    // Tarayıcı izin vermiyorsa yalnızca hatırlamaz
  }
}

export function App() {
  const [kip, setKip] = useState<Kip>({ tur: 'serbest', ad: ORNEKLER[0].ad })
  const [devre, setDevre] = useState<Devre>(() => ORNEKLER[0].kur())
  const [gecmis, setGecmis] = useState<Devre[]>([])
  const [gorunum, setGorunum] = useState<Gorunum>({ x: 0, y: 0, k: 1 })
  const [secili, setSecili] = useState(-1)
  const [biten, setBiten] = useState<number[]>(() => hatirla('devre-biten', []))
  const [b] = useState(() => new Benzetim())
  const svg = useRef<SVGSVGElement>(null)
  b.kur(devre) // hızlı ve sonucu yalnızca devreye bağlı

  const degis = useCallback(
    (d: Devre, once?: Devre) => {
      setDevre(d)
      // Sürüklerken ara adımlar değil, yalnızca başlangıç hatırlanır
      setGecmis((g) => {
        const e = once ?? devre
        return g.at(-1) === e ? g : [...g.slice(-60), e]
      })
    },
    [devre],
  )
  const geriAl = useCallback(() => {
    const e = gecmis.at(-1)
    if (!e) return
    setDevre(e)
    setGecmis(gecmis.slice(0, -1))
  }, [gecmis])
  const sil = useCallback(() => {
    if (secili < 0) return
    degis({ parcalar: devre.parcalar.filter((p) => p.id !== secili), kablolar: devre.kablolar.filter((k) => k.c[0] !== secili && k.g[0] !== secili) })
    setSecili(-1)
  }, [secili, devre, degis])

  /** Devreyi ekrana sığdır */
  const sigdir = (d: Devre) => {
    const r = svg.current?.getBoundingClientRect()
    if (!r || !d.parcalar.length) return
    const x0 = Math.min(...d.parcalar.map((p) => p.x)) - 40
    const y0 = Math.min(...d.parcalar.map((p) => p.y)) - 40
    const x1 = Math.max(...d.parcalar.map((p) => p.x + TURLER[p.tur].en)) + 40
    const y1 = Math.max(...d.parcalar.map((p) => p.y + TURLER[p.tur].boy)) + 50
    const k = Math.min(1.5, r.width / (x1 - x0), r.height / (y1 - y0))
    setGorunum({ k, x: (r.width - (x0 + x1) * k) / 2, y: (r.height - (y0 + y1) * k) / 2 })
  }
  const ac = (k: Kip, d: Devre) => {
    setKip(k)
    setDevre(d)
    setGecmis([])
    setSecili(-1)
    sigdir(d)
  }
  useEffect(() => sigdir(ORNEKLER[0].kur()), [])

  // Saatler yarım saniyede bir değişir
  const saatVar = devre.parcalar.some((p) => p.tur === 'saat')
  useEffect(() => {
    if (!saatVar) return
    const z = setInterval(() => setDevre((d) => ({ ...d, parcalar: d.parcalar.map((p) => (p.tur === 'saat' ? { ...p, acik: !p.acik } : p)) })), 450)
    return () => clearInterval(z)
  }, [saatVar])

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.key === 'Delete' || e.key === 'Backspace') sil()
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        geriAl()
      }
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [sil, geriAl])

  const gorev = kip.tur === 'gorev' ? GOREVLER[kip.no] : null
  const kutu = gorev ? (gorev.kapilar ?? KUTU.slice(0, 6)) : KUTU
  const ekle = (tur: Tur, x?: number, y?: number) => {
    const r = svg.current!.getBoundingClientRect()
    const t = TURLER[tur]
    // Yer söylenmediyse ortaya, üst üste gelmeyecek şekilde
    let [px, py] = [((x ?? r.width / 2) - gorunum.x) / gorunum.k - t.en / 2, ((y ?? r.height / 2) - gorunum.y) / gorunum.k - t.boy / 2]
    ;[px, py] = [px, py].map((v) => Math.round(v / 10) * 10)
    while (devre.parcalar.some((p) => Math.abs(p.x - px) < 40 && Math.abs(p.y - py) < 40)) py += 60
    const yeni: Parca = { id: Math.max(0, ...devre.parcalar.map((p) => p.id)) + 1, tur, x: px, y: py }
    if (tur === 'anahtar') yeni.ad = [...'ABCDEFGHJKLMNPRSTUVYZ'].find((h) => !devre.parcalar.some((p) => p.ad === h)) ?? '?'
    if (tur === 'lamba') yeni.ad = `Lamba ${lambalar(devre).length + 1}`
    degis({ ...devre, parcalar: [...devre.parcalar, yeni] })
    setSecili(yeni.id)
  }

  const tablo = dogrulukTablosu(devre)
  const dogrular = gorev && tablo?.satirlar.map((s) => gorev.dogru(s.g))
  // Görevde anahtarların sırası bozulursa tablo yanlış okunmasın
  const sirali = !gorev || (anahtarlar(devre).map((p) => p.ad).join() === gorev.girisler.join() && lambalar(devre).map((p) => p.ad).join() === gorev.cikislar.join())
  const tamam = !!(gorev && sirali && tablo && dogrular && tablo.satirlar.every((s, i) => s.c.join() === dogrular[i].join()))
  useEffect(() => {
    if (!tamam || kip.tur !== 'gorev' || biten.includes(kip.no)) return
    const y = [...biten, kip.no]
    setBiten(y)
    sakla('devre-biten', y)
  }, [tamam, kip, biten])

  const simdi = anahtarlar(devre).map((p) => !!p.acik).join()
  const parca = devre.parcalar.find((p) => p.id === secili)
  const kilitli = !!gorev && !!parca && GIRIS_CIKIS.includes(parca.tur)
  const ornek = kip.tur === 'serbest' ? ORNEKLER.find((o) => o.ad === kip.ad) : undefined

  return (
    <div className="mx-auto max-w-[1700px] px-4 py-6 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <div>
          <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">Devre Tahtası</h1>
          <p className="mt-2 max-w-[60ch] text-xl text-acik">Kapıları sürükle, uçlarını kabloyla bağla. Elektrik gelen her yer sarı olur.</p>
        </div>
        <nav aria-label="Hazır devreler" className="flex flex-wrap gap-2">
          {ORNEKLER.map((o) => (
            <Dugme key={o.ad} secili={ornek === o} onClick={() => ac({ tur: 'serbest', ad: o.ad }, o.kur())}>
              {o.ad}
            </Dugme>
          ))}
          <Dugme secili={kip.tur === 'serbest' && !kip.ad} onClick={() => ac({ tur: 'serbest', ad: '' }, { parcalar: [], kablolar: [] })}>
            Boş tahta
          </Dugme>
        </nav>
      </header>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="flex gap-1 overflow-x-auto rounded-t-lg bg-gece p-2 [scrollbar-color:#5b7be8_transparent]" role="toolbar" aria-label="Alet kutusu">
            {kutu.map((t) => (
              <KutuParcasi key={t} tur={t} svg={svg} ekle={ekle} />
            ))}
          </div>
          <div className="relative h-[min(70vh,640px)] min-h-[380px] overflow-hidden rounded-b-lg border-2 border-gece">
            <Tahta
              devre={devre}
              b={b}
              gorunum={gorunum}
              setGorunum={setGorunum}
              secili={secili}
              setSecili={setSecili}
              degis={degis}
              svg={svg}
              bas={(p, acik) => setDevre((d) => ({ ...d, parcalar: d.parcalar.map((q) => (q.id === p.id ? { ...q, acik } : q)) }))}
            />
            {!devre.parcalar.length && <p className="pointer-events-none absolute inset-0 grid place-items-center text-xl text-acik">Yukarıdan bir parça sürükle ya da üstüne tıkla.</p>}
            {b.kararsiz && <p className="absolute top-3 left-3 rounded-md bg-elektrik px-4 py-2 font-semibold text-gece">Bu devre durulmuyor: bir çıkış kendi girişini sürekli değiştiriyor.</p>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Dugme disabled={!gecmis.length} onClick={geriAl}>
              Geri al
            </Dugme>
            <Dugme disabled={!parca || kilitli} onClick={sil}>
              Seçileni sil
            </Dugme>
            <Dugme onClick={() => sigdir(devre)}>Ekrana sığdır</Dugme>
            {parca && !kilitli && ['anahtar', 'dugme', 'lamba'].includes(parca.tur) && (
              <label className="flex items-center gap-2">
                Adı
                <input
                  value={parca.ad ?? ''}
                  maxLength={12}
                  onChange={(e) => setDevre({ ...devre, parcalar: devre.parcalar.map((p) => (p === parca ? { ...p, ad: e.target.value } : p)) })}
                  className="h-11 w-36 rounded-md bg-white px-3 text-gece"
                />
              </label>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <section className={`rounded-lg p-5 ${tamam ? 'bg-elektrik text-gece' : 'bg-gece'}`}>
            {gorev ? (
              <div role="status">
                <h2 className="text-2xl font-semibold">{tamam ? 'Oldu!' : gorev.ad}</h2>
                <p className="mt-1">{tamam ? `${gorev.ad} görevi tamam, tablonun hepsi doğru.` : gorev.istek}</p>
                {tamam && kip.tur === 'gorev' && kip.no + 1 < GOREVLER.length && (
                  <button
                    type="button"
                    className="mt-3 min-h-11 cursor-pointer rounded-md bg-gece px-4 font-semibold text-white"
                    onClick={() => ac({ tur: 'gorev', no: kip.no + 1 }, gorevTahtasi(GOREVLER[kip.no + 1]))}
                  >
                    Sonraki görev
                  </button>
                )}
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-semibold">{ornek?.ad ?? 'Kendi devren'}</h2>
                <p className="mt-1">{ornek?.anlat ?? 'Anahtar, kapı ve lamba koy. Çıkıştan girişe sürükleyerek kablo çek. Dolu girişten çekersen kablo sökülür.'}</p>
              </>
            )}
          </section>

          <section className="rounded-lg bg-gece p-5">
            <h2 className="text-xl font-semibold">Doğruluk tablosu</h2>
            {tablo ? (
              <>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-center tabular-nums">
                    <thead>
                      <tr>
                        {tablo.girisler.map((a, i) => (
                          <th key={i} scope="col" className="px-1 pb-1 font-medium text-acik">
                            {a}
                          </th>
                        ))}
                        {tablo.cikislar.map((a, i) => (
                          <th key={i} scope="col" className="border-l-2 border-ozalit px-1 pb-1 font-semibold">
                            {a}
                          </th>
                        ))}
                        {gorev && (
                          <th scope="col" className="pb-1 pl-2 text-left font-medium text-acik">
                            İstenen
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {tablo.satirlar.map((s, i) => {
                        const dogru = dogrular?.[i].join() === s.c.join()
                        return (
                          <tr key={i} className={s.g.join() === simdi ? 'bg-ozalit' : ''}>
                            {s.g.map((v, j) => (
                              <td key={j}>{Number(v)}</td>
                            ))}
                            {s.c.map((v, j) => (
                              <td key={j} className={`border-l-2 border-ozalit font-semibold ${v ? 'text-elektrik' : ''}`}>
                                {Number(v)}
                              </td>
                            ))}
                            {dogrular && (
                              <td className="pl-2 text-left">
                                {dogrular[i].map(Number).join(' ')} {dogru ? '✓' : <b className="text-[#ffb3a7]">yanlış</b>}
                              </td>
                            )}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                {!gorev &&
                  lambalar(devre).map((l) => {
                    const s = ifade(devre, l.id)
                    return (
                      s && (
                        <p key={l.id} className="mt-2 text-acik">
                          <b className="font-semibold text-white">{l.ad}</b> = {s}
                        </p>
                      )
                    )
                  })}
              </>
            ) : (
              <p className="mt-1 text-acik">
                {!anahtarlar(devre).length && !devre.parcalar.some((p) => p.tur === 'dff')
                  ? 'Tablo için en az bir anahtar ve bir lamba koy.'
                  : anahtarlar(devre).length > 4
                    ? `${anahtarlar(devre).length} anahtarla ${2 ** anahtarlar(devre).length} satır olurdu, burada en çok 4 anahtar gösteriliyor.`
                    : lambalar(devre).length
                      ? 'Bu devre geçmişi hatırlıyor. Sonuç yalnızca anahtarlara bağlı olmadığı için tablosu yok.'
                      : 'Tablo için bir lamba koy.'}
              </p>
            )}
          </section>

          <section className="rounded-lg bg-gece p-5">
            <h2 className="text-xl font-semibold">
              Görevler <span className="font-normal text-acik">{biten.length} / {GOREVLER.length}</span>
            </h2>
            <ol className="mt-2 grid gap-1">
              {GOREVLER.map((g, i) => (
                <li key={g.ad}>
                  <button
                    type="button"
                    aria-current={gorev === g}
                    onClick={() => ac({ tur: 'gorev', no: i }, gorevTahtasi(g))}
                    className={`flex min-h-10 w-full cursor-pointer items-center justify-between rounded-md px-3 text-left font-medium ${gorev === g ? 'bg-elektrik text-gece' : 'hover:bg-ozalit'}`}
                  >
                    <span>
                      {i + 1}. {g.ad}
                    </span>
                    {biten.includes(i) && <span aria-label="tamamlandı">✓</span>}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  )
}

/** Alet kutusundaki parça: tıklayınca ortaya, sürükleyince bırakılan yere konur */
function KutuParcasi({ tur, svg, ekle }: { tur: Tur; svg: React.RefObject<SVGSVGElement | null>; ekle: (t: Tur, x?: number, y?: number) => void }) {
  const [yer, setYer] = useState<[number, number] | null>(null)
  const bas = useRef<[number, number] | null>(null)
  const surukledi = useRef(false)
  const t = TURLER[tur]
  const p: Parca = { id: 0, tur, x: 0, y: 0 }
  const olcek = Math.min(1, 44 / t.boy)
  return (
    <button
      type="button"
      className="flex min-w-[94px] lg:min-w-[74px] shrink-0 grow basis-0 cursor-grab touch-pan-x flex-col items-center justify-between gap-1 rounded-md px-1 py-2 text-[13px] whitespace-nowrap font-medium hover:bg-ozalit"
      onPointerDown={(e) => {
        if (e.pointerType === 'touch') return // dokunmatikte kutu kayar, parça tıklayınca eklenir
        bas.current = [e.clientX, e.clientY]
        surukledi.current = false
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!bas.current) return
        if (Math.hypot(e.clientX - bas.current[0], e.clientY - bas.current[1]) > 6) surukledi.current = true
        if (surukledi.current) setYer([e.clientX, e.clientY])
      }}
      onPointerUp={(e) => {
        bas.current = null
        setYer(null)
        if (!surukledi.current) return
        const r = svg.current!.getBoundingClientRect()
        const [x, y] = [e.clientX - r.left, e.clientY - r.top]
        if (x > 0 && y > 0 && x < r.width && y < r.height) ekle(tur, x, y)
      }}
      onClick={() => {
        if (!surukledi.current) ekle(tur)
        surukledi.current = false
      }}
    >
      <svg width={t.en * olcek + 8} height={48} viewBox={`-4 ${(t.boy - 48 / olcek) / 2} ${t.en + 8} ${48 / olcek}`} aria-hidden="true">
        <Sekil p={p} />
      </svg>
      {t.ad}
      {yer && (
        <svg className="pointer-events-none fixed z-50" width={t.en} height={t.boy} style={{ left: yer[0] - t.en / 2, top: yer[1] - t.boy / 2 }} aria-hidden="true">
          <Sekil p={p} />
        </svg>
      )}
    </button>
  )
}

function Dugme({ secili, ...kalan }: React.ButtonHTMLAttributes<HTMLButtonElement> & { secili?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={secili}
      className={`min-h-11 cursor-pointer rounded-md px-4 font-medium disabled:cursor-default disabled:opacity-45 ${secili ? 'bg-elektrik text-gece' : 'bg-gece text-white enabled:hover:bg-white enabled:hover:text-gece'}`}
      {...kalan}
    />
  )
}
