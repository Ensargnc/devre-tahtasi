import { describe, expect, it } from 'vitest'
import { Benzetim, dogrulukTablosu, hafizali, ifade, lambalar, type Devre, type Tur } from '../src/devre'
import { GOREVLER, gorevTahtasi, ORNEKLER } from '../src/ornekler'

const ornek = (ad: string) => ORNEKLER.find((o) => o.ad === ad)!.kur()
/** Bir parçayı aç kapa ve devreyi yeniden oturt */
const ayarla = (b: Benzetim, d: Devre, ad: string, acik: boolean) => {
  d.parcalar.find((p) => p.ad === ad && !['lamba'].includes(p.tur))!.acik = acik
  b.kur(d)
}
const hex = (b: Benzetim, d: Devre, n: number) => {
  const g = d.parcalar.filter((p) => p.tur === 'gosterge')[n]
  return [0, 1, 2, 3].reduce((a, i) => a * 2 + Number(b.giris(g.id, i)), 0)
}

describe('devreler', () => {
  it('yarım toplayıcının tablosu doğru', () => {
    const t = dogrulukTablosu(ornek('Yarım toplayıcı'))!
    expect(t.satirlar.map((s) => s.c.map(Number).join(''))).toEqual(['00', '10', '10', '01'])
  })
  it('dört basamaklı toplama 256 toplamın hepsini doğru yapar', () => {
    const d = ornek('Dört basamaklı toplama')
    const b = new Benzetim()
    const tasti = lambalar(d)[0].id
    for (let a = 0; a < 16; a++)
      for (let c = 0; c < 16; c++) {
        for (const p of d.parcalar) if (p.tur === 'anahtar') p.acik = !!((p.ad![0] === 'A' ? a : c) & Number(p.ad!.slice(1)))
        b.kur(d)
        expect(hex(b, d, 2) + 16 * Number(b.giris(tasti))).toBe(a + c)
      }
  })
  it('hafıza düğme bırakılınca da hatırlar', () => {
    const d = ornek('Hafıza')
    const b = new Benzetim()
    const lamba = lambalar(d)[0].id
    for (const [ad, sonuc] of [['Yak', true], ['Söndür', false], ['Yak', true]] as const) {
      ayarla(b, d, ad, true)
      ayarla(b, d, ad, false)
      expect(b.giris(lamba)).toBe(sonuc)
      expect(b.kararsiz).toBe(false)
    }
    expect(hafizali(d)).toBe(true)
    expect(dogrulukTablosu(d)).toBeNull()
  })
  it('sayaç 0dan 15e sayıp başa döner', () => {
    const d = ornek('Sayaç')
    const b = new Benzetim()
    b.kur(d)
    const gorulen: number[] = []
    for (let i = 0; i < 18; i++) {
      gorulen.push(hex(b, d, 0))
      ayarla(b, d, 'Saat', true)
      ayarla(b, d, 'Saat', false)
    }
    expect(gorulen).toEqual(Array.from({ length: 18 }, (_, i) => i % 16))
  })
  it('yürüyen ışıkta herkes aynı anda kayar', () => {
    const d = ornek('Yürüyen ışık')
    const b = new Benzetim()
    b.kur(d)
    const oku = () => lambalar(d).map((l) => Number(b.giris(l.id))).join('')
    const g: string[] = []
    for (let i = 0; i < 6; i++) {
      ayarla(b, d, 'Saat', true)
      ayarla(b, d, 'Saat', false)
      g.push(oku())
    }
    expect(g).toEqual(['10000', '11000', '11100', '11110', '11111', '01111'])
  })
  it('kendini tersine çeviren kapı kararsız sayılır', () => {
    const b = new Benzetim()
    b.kur({ parcalar: [{ id: 1, tur: 'degil', x: 0, y: 0 }], kablolar: [{ c: [1, 0], g: [1, 0] }] })
    expect(b.kararsiz).toBe(true)
  })
  it('ifadeyi yazar', () => {
    const d = ornek('Yarım toplayıcı')
    expect(ifade(d, lambalar(d)[1].id)).toBe('A VE B')
  })
})

describe('görevler', () => {
  // Her görevin çözülebildiğini gösteren birer çözüm: [kapı, kaynak, kaynak], sayı girişi ya da önceki kapıyı gösterir
  const cozumler: { k: [Tur, ...number[]][]; c: number[] }[] = [
    { k: [['ve', 0, 1]], c: [2] },
    { k: [['degil', 1], ['ve', 0, 2]], c: [3] },
    { k: [['ozel', 0, 1], ['ozel', 3, 2]], c: [4] },
    { k: [['ve', 0, 1], ['veya', 0, 1], ['ve', 4, 2], ['veya', 3, 5]], c: [6] },
    { k: [['vedegil', 0, 0], ['vedegil', 1, 1], ['vedegil', 2, 3]], c: [4] },
    { k: [['degil', 0], ['ve', 3, 1], ['ve', 0, 2], ['veya', 4, 5]], c: [6] },
    { k: [['vedegil', 0, 1], ['vedegil', 0, 2], ['vedegil', 1, 2], ['vedegil', 3, 4]], c: [5] },
    { k: [['ozel', 0, 1], ['ozel', 3, 2], ['ve', 0, 1], ['ve', 3, 2], ['veya', 5, 6]], c: [4, 7] },
  ]
  GOREVLER.forEach((g, n) =>
    it(`${g.ad} çözülebilir`, () => {
      const d = gorevTahtasi(g)
      const ids = d.parcalar.filter((p) => p.tur === 'anahtar').map((p) => p.id)
      const { k, c } = cozumler[n]
      k.forEach(([tur, ...kay], i) => {
        if (g.kapilar) expect(g.kapilar).toContain(tur)
        const id = 100 + i
        d.parcalar.push({ id, tur, x: 300, y: i })
        kay.forEach((s, j) => d.kablolar.push({ c: [ids[s], 0], g: [id, j] }))
        ids.push(id)
      })
      lambalar(d).forEach((l, i) => d.kablolar.push({ c: [ids[c[i]], 0], g: [l.id, 0] }))
      for (const s of dogrulukTablosu(d)!.satirlar) expect(s.c).toEqual(g.dogru(s.g))
    }),
  )
})
