import type { Devre, Kablo, Parca, Tur } from './devre'

/** Örnek devreleri kodla kurmak için küçük yardımcı */
class Kur {
  d: Devre = { parcalar: [], kablolar: [] }
  koy(tur: Tur, x: number, y: number, ad?: string, acik?: boolean) {
    const p: Parca = { id: this.d.parcalar.length + 1, tur, x, y }
    if (ad) p.ad = ad
    if (acik) p.acik = true
    this.d.parcalar.push(p)
    return p.id
  }
  /** kaynaklar sırayla parçanın girişlerine bağlanır */
  bagla(g: number, ...kaynaklar: (number | [number, number])[]) {
    kaynaklar.forEach((k, i) => this.d.kablolar.push({ c: typeof k === 'number' ? [k, 0] : k, g: [g, i] } as Kablo))
    return g
  }
}

function yarimToplayici() {
  const k = new Kur()
  const [a, b] = [k.koy('anahtar', 80, 100, 'A', true), k.koy('anahtar', 80, 220, 'B')]
  k.bagla(k.koy('lamba', 480, 100, 'Toplam'), k.bagla(k.koy('ozel', 280, 100), a, b))
  k.bagla(k.koy('lamba', 480, 220, 'Elde'), k.bagla(k.koy('ve', 280, 220), a, b))
  return k.d
}

/** Dört basamaklı toplama: elde, bir sonraki basamağa geçer */
function toplama() {
  const k = new Kur()
  const [as, bs, toplam]: number[][] = [[], [], []]
  for (let i = 3; i >= 0; i--) as[i] = k.koy('anahtar', 60, 60 + (3 - i) * 50, `A${2 ** i}`, i < 2)
  for (let i = 3; i >= 0; i--) bs[i] = k.koy('anahtar', 60, 320 + (3 - i) * 50, `B${2 ** i}`, i === 2)
  let elde = 0
  for (let i = 0; i < 4; i++) {
    const [x, y] = [420 + i * 50, 480 - i * 140]
    const yari = k.bagla(k.koy('ozel', x, y), as[i], bs[i])
    const ikisi = k.bagla(k.koy('ve', x, y + 60), as[i], bs[i])
    if (!i) {
      toplam[0] = yari
      elde = ikisi
      continue
    }
    toplam[i] = k.bagla(k.koy('ozel', x + 130, y), yari, elde)
    const gecti = k.bagla(k.koy('ve', x + 130, y + 60), yari, elde)
    elde = k.bagla(k.koy('veya', x + 230, y + 60), ikisi, gecti)
  }
  k.bagla(k.koy('gosterge', 240, 100), as[3], as[2], as[1], as[0])
  k.bagla(k.koy('gosterge', 240, 380), bs[3], bs[2], bs[1], bs[0])
  k.bagla(k.koy('gosterge', 920, 240), toplam[3], toplam[2], toplam[1], toplam[0])
  k.bagla(k.koy('lamba', 930, 120, 'Taştı'), elde)
  return k.d
}

/** İki kapı birbirini besler: düğmeyi bıraksan da son hali hatırlar */
function hafiza() {
  const k = new Kur()
  const [sil, yak] = [k.koy('dugme', 80, 100, 'Söndür'), k.koy('dugme', 80, 240, 'Yak')]
  const [q, t] = [k.koy('veyadegil', 280, 110), k.koy('veyadegil', 280, 230)]
  k.bagla(q, sil, t)
  k.bagla(t, q, yak)
  k.bagla(k.koy('lamba', 480, 110, 'Lamba'), q)
  return k.d
}

/** Her hafıza bir öncekinin yarı hızında değişir */
function sayac() {
  const k = new Kur()
  let saat: number | [number, number] = k.koy('saat', 40, 235, 'Saat')
  const q: number[] = []
  for (let i = 0; i < 4; i++) {
    const h = k.koy('dff', 170 + i * 150, 200)
    k.bagla(h, [h, 1], saat)
    saat = [h, 1]
    q.push(h)
  }
  k.bagla(k.koy('gosterge', 860, 80), q[3], q[2], q[1], q[0])
  q.forEach((h, i) => k.bagla(k.koy('lamba', 280 + i * 150, 100, String(2 ** i)), h))
  return k.d
}

function yuruyenIsik() {
  const k = new Kur()
  const saat = k.koy('saat', 40, 335, 'Saat')
  const h = Array.from({ length: 5 }, (_, i) => k.koy('dff', 170 + i * 140, 220))
  h.forEach((p, i) => {
    k.bagla(p, i ? h[i - 1] : [h[4], 1], saat)
    k.bagla(k.koy('lamba', 270 + i * 140, 110, String(i + 1)), p)
  })
  return k.d
}

export const ORNEKLER: { ad: string; kur: () => Devre; anlat: string }[] = [
  { ad: 'Yarım toplayıcı', kur: yarimToplayici, anlat: 'İki basamağı toplar. 1 + 1 olunca Toplam söner, Elde yanar, yani ikilik düzende 10.' },
  { ad: 'Dört basamaklı toplama', kur: toplama, anlat: 'A ve B sayılarını toplar. Göstergeler on altılık yazar: 10 yerine A, 15 yerine F.' },
  { ad: 'Hafıza', kur: hafiza, anlat: 'Yak düğmesine basıp bırak. İki kapı birbirini beslediği için lamba yanık kalır.' },
  { ad: 'Sayaç', kur: sayac, anlat: 'Saat her vuruşta sayıyı bir artırır, F olunca başa döner.' },
  { ad: 'Yürüyen ışık', kur: yuruyenIsik, anlat: 'Her saat vuruşunda herkes solundakinin değerini alır.' },
]

export interface Gorev {
  ad: string
  istek: string
  girisler: string[]
  cikislar: string[]
  dogru: (g: boolean[]) => boolean[]
  kapilar?: Tur[] // yalnızca bunlar kullanılabilir
}

const sayi = (g: boolean[]) => g.filter(Boolean).length
export const GOREVLER: Gorev[] = [
  { ad: 'İki anahtar', istek: 'Lamba yalnızca iki anahtar da açıkken yansın.', girisler: ['A', 'B'], cikislar: ['Lamba'], dogru: ([a, b]) => [a && b] },
  { ad: 'Emniyet kemeri', istek: 'Motor çalışıyor ama kemer takılı değilse uyarı yansın.', girisler: ['Motor', 'Kemer'], cikislar: ['Uyarı'], dogru: ([m, k]) => [m && !k] },
  { ad: 'Merdiven ışığı', istek: 'Üç katta birer anahtar var. Hangisi değişirse değişsin ışık da değişsin.', girisler: ['1. kat', '2. kat', '3. kat'], cikislar: ['Işık'], dogru: (g) => [sayi(g) % 2 === 1] },
  { ad: 'Çoğunluk', istek: 'Üç kişi oy veriyor. En az ikisi evet derse lamba yansın.', girisler: ['Ali', 'Ece', 'Can'], cikislar: ['Kabul'], dogru: (g) => [sayi(g) > 1] },
  { ad: 'Tek çeşit kapı', istek: 'Elinde yalnızca VE DEĞİL kapıları var. Bunlarla VEYA yap.', girisler: ['A', 'B'], cikislar: ['A veya B'], dogru: ([a, b]) => [a || b], kapilar: ['vedegil'] },
  { ad: 'Seçici', istek: 'Seç kapalıyken A, açıkken B lambaya gitsin.', girisler: ['Seç', 'A', 'B'], cikislar: ['Çıkan'], dogru: ([s, a, b]) => [s ? b : a] },
  { ad: 'Kendi ÖZEL VEYA kapın', istek: 'ÖZEL VEYA kapısını, yalnızca VE DEĞİL kapılarıyla yap. Dört tane yetiyor.', girisler: ['A', 'B'], cikislar: ['Farklı mı'], dogru: ([a, b]) => [a !== b], kapilar: ['vedegil'] },
  { ad: 'Tam toplayıcı', istek: 'Üç basamağı topla. Sonuç ikilik düzende Elde ve Toplam.', girisler: ['A', 'B', 'Gelen'], cikislar: ['Toplam', 'Elde'], dogru: (g) => [sayi(g) % 2 === 1, sayi(g) > 1] },
]

export function gorevTahtasi(g: Gorev): Devre {
  const k = new Kur()
  g.girisler.forEach((ad, i) => k.koy('anahtar', 80, 100 + i * 100, ad))
  g.cikislar.forEach((ad, i) => k.koy('lamba', 620, 100 + ((g.girisler.length - g.cikislar.length) * 100) / 2 + i * 100, ad))
  return k.d
}
