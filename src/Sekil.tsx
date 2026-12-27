import type { ReactNode } from 'react'
import { TURLER, type Benzetim, type Parca, type Tur } from './devre'

export const YANIK = '#ffe14d'
const ZEMIN = '#1b45c4'
const cizgi = { stroke: '#fff', strokeWidth: 2.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

const VEYA = 'M8 2 Q32 2 50 20 Q32 38 8 38 Q18 20 8 2z'
const GOVDE: Partial<Record<Tur, ReactNode>> = {
  ve: <path d="M10 2 H28 A18 18 0 0 1 28 38 H10z" />,
  vedegil: <path d="M10 2 H26 A18 18 0 0 1 26 38 H10z" />,
  veya: <path d={VEYA} />,
  veyadegil: <path d={VEYA.replace('50 20', '46 20')} />,
  ozel: (
    <>
      <path d="M13 2 Q35 2 50 20 Q35 38 13 38 Q23 20 13 2z" />
      <path d="M6 2 Q16 20 6 38" fill="none" />
    </>
  ),
  degil: <path d="M12 4 L42 20 L12 36z" />,
}
const YUVARLAK: Partial<Record<Tur, number>> = { vedegil: 48.5, veyadegil: 50, degil: 46.5 }

/** Bir parçanın çizimi. `b` yoksa (alet kutusunda) sönük çizilir. */
export function Sekil({ p, b, secili }: { p: Parca; b?: Benzetim; secili?: boolean }) {
  const { en, boy, girisler, cikislar } = TURLER[p.tur]
  const acik = p.tur === 'lamba' ? b?.giris(p.id) : b?.cikis(p.id)
  const renk = (v?: boolean) => (v ? YANIK : '#fff')
  return (
    <g {...cizgi} fill={ZEMIN}>
      {girisler.map((y, i) => (
        <path key={i} d={`M0 ${y} H16`} stroke={renk(b?.giris(p.id, i))} />
      ))}
      {cikislar.map((y, i) => (
        <path key={i} d={`M${en - 16} ${y} H${en}`} stroke={renk(b?.cikis(p.id, i))} />
      ))}
      {secili && <rect x={-7} y={-7} width={en + 14} height={boy + 14} rx={8} fill="rgb(255 255 255 / .16)" stroke="none" />}
      {GOVDE[p.tur]}
      {YUVARLAK[p.tur] && <circle cx={YUVARLAK[p.tur]} cy={20} r={4} />}
      {p.tur === 'anahtar' && (
        <>
          <rect x={1} y={8} width={40} height={24} rx={12} fill={acik ? YANIK : ZEMIN} stroke={renk(acik)} />
          <circle cx={acik ? 29 : 13} cy={20} r={7} fill={acik ? ZEMIN : '#fff'} stroke="none" />
        </>
      )}
      {p.tur === 'dugme' && (
        <>
          <rect x={2} y={2} width={36} height={36} rx={5} />
          <circle cx={20} cy={20} r={acik ? 9 : 12} fill={acik ? YANIK : '#fff'} stroke="none" />
        </>
      )}
      {p.tur === 'saat' && (
        <>
          <rect x={2} y={2} width={38} height={36} rx={5} />
          <path d="M9 26 V14 H17 V26 H25 V14 H33 V26" fill="none" stroke={renk(acik)} />
        </>
      )}
      {p.tur === 'lamba' && (
        <>
          {acik && <circle cx={22} cy={20} r={27} fill={YANIK} opacity={0.28} stroke="none" />}
          <circle cx={22} cy={20} r={16} fill={acik ? YANIK : ZEMIN} stroke={renk(acik)} />
          <path d="M11 9 L33 31 M33 9 L11 31" stroke={acik ? ZEMIN : '#fff'} strokeWidth={1.6} />
        </>
      )}
      {p.tur === 'dff' && (
        <>
          <rect x={10} y={2} width={50} height={56} rx={4} />
          <path d="M10 38 L20 45 L10 52" fill="none" />
          <g fill="#fff" stroke="none" fontSize={13} fontWeight={600}>
            <text x={16} y={20}>D</text>
            <text x={45} y={20}>Q</text>
            <text x={38} y={50}>Q</text>
          </g>
          <path d="M38 37 H48" strokeWidth={1.6} />
        </>
      )}
      {p.tur === 'gosterge' && <Gosterge n={b ? [0, 1, 2, 3].reduce((a, i) => a * 2 + Number(b.giris(p.id, i)), 0) : 8} />}
    </g>
  )
}

const PARCALAR = ['M22 14 H46', 'M48 16 V42', 'M48 48 V74', 'M22 76 H46', 'M20 48 V74', 'M20 16 V42', 'M22 45 H46']
const RAKAM = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg', 'abcefg', 'cdefg', 'adef', 'bcdeg', 'adefg', 'aefg']

function Gosterge({ n }: { n: number }) {
  return (
    <>
      <rect x={10} y={2} width={48} height={86} rx={5} fill="#0b1f63" />
      {PARCALAR.map((d, i) => (
        <path key={d} d={d} strokeWidth={5} stroke={RAKAM[n].includes('abcdefg'[i]) ? YANIK : '#1c3a9c'} />
      ))}
    </>
  )
}
