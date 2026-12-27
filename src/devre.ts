/** Devrenin kendisi: parçalar, kablolar ve çalıştırılması. Ekranla ilgisi yok. */

export type Tur = 'anahtar' | 'dugme' | 'saat' | 'lamba' | 'gosterge' | 've' | 'veya' | 'degil' | 'vedegil' | 'veyadegil' | 'ozel' | 'dff'

export interface Parca {
  id: number
  tur: Tur
  x: number
  y: number
  ad?: string
  acik?: boolean // anahtar, düğme ve saat için
}
/** Çıkıştan girişe: [parça, çıkış no] -> [parça, giriş no] */
export interface Kablo {
  c: [number, number]
  g: [number, number]
}
export interface Devre {
  parcalar: Parca[]
  kablolar: Kablo[]
}

interface Bilgi {
  ad: string
  en: number
  boy: number
  girisler: number[] // uçların y'si, x=0
  cikislar: number[] // uçların y'si, x=en
  islem?: (g: boolean[]) => boolean
}
const kapi = (ad: string, islem: (g: boolean[]) => boolean): Bilgi => ({ ad, en: 60, boy: 40, girisler: [10, 30], cikislar: [20], islem })

export const TURLER: Record<Tur, Bilgi> = {
  anahtar: { ad: 'Anahtar', en: 50, boy: 40, girisler: [], cikislar: [20] },
  dugme: { ad: 'Düğme', en: 50, boy: 40, girisler: [], cikislar: [20] },
  saat: { ad: 'Saat', en: 50, boy: 40, girisler: [], cikislar: [20] },
  ve: kapi('VE', ([a, b]) => a && b),
  veya: kapi('VEYA', ([a, b]) => a || b),
  degil: { ...kapi('DEĞİL', ([a]) => !a), girisler: [20] },
  vedegil: kapi('VE DEĞİL', ([a, b]) => !(a && b)),
  veyadegil: kapi('VEYA DEĞİL', ([a, b]) => !(a || b)),
  ozel: kapi('ÖZEL VEYA', ([a, b]) => a !== b),
  dff: { ad: 'Hafıza (D)', en: 70, boy: 60, girisler: [15, 45], cikislar: [15, 45] },
  lamba: { ad: 'Lamba', en: 40, boy: 40, girisler: [20], cikislar: [] },
  gosterge: { ad: 'Gösterge', en: 60, boy: 90, girisler: [15, 35, 55, 75], cikislar: [] },
}

/** Çalışan devre. Her çıkışın değerini tutar, girişler değişince yeniden oturtur. */
export class Benzetim {
  private deger = new Map<number, boolean[]>()
  private oncekiSaat = new Map<number, boolean>()
  private kaynak = new Map<string, [number, number]>()
  private devre: Devre = { parcalar: [], kablolar: [] }
  /** Devre bir türlü durulmuyor: çıkışı kendi girişini sürekli değiştiriyor */
  kararsiz = false

  kur(d: Devre) {
    this.devre = d
    this.kaynak = new Map(d.kablolar.map((k) => [k.g.join(), k.c]))
    const var_ = new Set(d.parcalar.map((p) => p.id))
    for (const id of this.deger.keys()) if (!var_.has(id)) this.deger.delete(id)
    this.otur()
  }

  cikis(id: number, no = 0) {
    return this.deger.get(id)?.[no] ?? false
  }
  giris(id: number, no = 0) {
    const k = this.kaynak.get(`${id},${no}`)
    return k ? this.cikis(...k) : false
  }

  otur() {
    // Hafızalar yalnızca saat 0'dan 1'e çıkınca değişir. Hepsi girişini aynı anda okur.
    for (let tur = 0; tur < 40; tur++) {
      this.kapilar()
      const yeni: [number, boolean][] = []
      for (const p of this.devre.parcalar) {
        if (p.tur !== 'dff') continue
        const saat = this.giris(p.id, 1)
        if (saat && this.oncekiSaat.get(p.id) === false) yeni.push([p.id, this.giris(p.id, 0)])
        this.oncekiSaat.set(p.id, saat)
      }
      if (!yeni.length) return
      for (const [id, d] of yeni) this.deger.set(id, [d, !d])
    }
  }

  private kapilar() {
    for (let i = 0; i < 200; i++) {
      let degisti = false
      for (const p of this.devre.parcalar) {
        const { islem, girisler } = TURLER[p.tur]
        let y: boolean
        if (islem) y = islem(girisler.map((_, n) => this.giris(p.id, n)))
        else if (p.tur === 'dff') {
          if (!this.deger.has(p.id)) this.deger.set(p.id, [false, true])
          continue
        } else if (TURLER[p.tur].cikislar.length) y = !!p.acik
        else continue
        if (y !== this.cikis(p.id) || !this.deger.has(p.id)) {
          this.deger.set(p.id, [y])
          degisti = true
        }
      }
      if (!degisti) {
        this.kararsiz = false
        return
      }
    }
    this.kararsiz = true
  }
}

const sirali = (d: Devre, tur: Tur) => d.parcalar.filter((p) => p.tur === tur).sort((a, b) => a.y - b.y || a.x - b.x)
export const anahtarlar = (d: Devre) => sirali(d, 'anahtar')
export const lambalar = (d: Devre) => sirali(d, 'lamba')

/** Devrede hafıza ya da dönüp kendine gelen kablo var mı? Varsa çıkış yalnızca girişe bağlı değildir. */
export function hafizali(d: Devre) {
  if (d.parcalar.some((p) => p.tur === 'dff')) return true
  const giden = new Map<number, number[]>()
  for (const k of d.kablolar) giden.set(k.c[0], [...(giden.get(k.c[0]) ?? []), k.g[0]])
  const durum = new Map<number, 1 | 2>()
  const gez = (id: number): boolean => {
    if (durum.get(id) === 1) return true
    if (durum.get(id) === 2) return false
    durum.set(id, 1)
    const donen = (giden.get(id) ?? []).some(gez)
    durum.set(id, 2)
    return donen
  }
  return d.parcalar.some((p) => gez(p.id))
}

export interface Tablo {
  girisler: string[]
  cikislar: string[]
  satirlar: { g: boolean[]; c: boolean[] }[]
}

/** Anahtarların bütün hallerini tek tek deneyip lambaları okur */
export function dogrulukTablosu(d: Devre, enCok = 4): Tablo | null {
  const [a, l] = [anahtarlar(d), lambalar(d)]
  if (!a.length || !l.length || a.length > enCok || hafizali(d)) return null
  const satirlar = Array.from({ length: 2 ** a.length }, (_, n) => {
    const g = a.map((_, i) => !!((n >> (a.length - 1 - i)) & 1))
    const b = new Benzetim()
    b.kur({ ...d, parcalar: d.parcalar.map((p) => (a.includes(p) ? { ...p, acik: g[a.indexOf(p)] } : p)) })
    return { g, c: l.map((p) => b.giris(p.id)) }
  })
  return { girisler: a.map((p) => p.ad ?? '?'), cikislar: l.map((p) => p.ad ?? '?'), satirlar }
}

/** Lambaya giden devreyi yazıya çevirir: (A VE B) VEYA C */
export function ifade(d: Devre, lamba: number): string | null {
  if (hafizali(d)) return null
  const kaynak = new Map(d.kablolar.map((k) => [k.g.join(), k.c[0]]))
  const yaz = (id: number | undefined, ic: boolean): string => {
    const p = d.parcalar.find((q) => q.id === id)
    if (!p) return '0'
    if (!TURLER[p.tur].islem) return p.ad ?? TURLER[p.tur].ad
    const g = TURLER[p.tur].girisler.map((_, n) => yaz(kaynak.get(`${p.id},${n}`), true))
    if (p.tur === 'degil') return `DEĞİL ${g[0]}`
    const degil = p.tur === 'vedegil' || p.tur === 'veyadegil'
    const s = g.join(` ${{ ve: 'VE', vedegil: 'VE', veya: 'VEYA', veyadegil: 'VEYA', ozel: 'ÖZEL VEYA' }[p.tur as 've']} `)
    return degil ? `DEĞİL (${s})` : ic ? `(${s})` : s
  }
  const bas = kaynak.get(`${lamba},0`)
  const s = bas === undefined ? null : yaz(bas, false)
  return s && s.length <= 90 ? s : null
}
