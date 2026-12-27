# Devre Tahtası

Mantık kapılarını sürükleyip kabloyla bağladığın, kurar kurmaz çalışan sanal devre tahtası.

**[Siteyi aç](https://ensargnc.github.io/devre-tahtasi/)**

![Dört basamaklı toplama devresi, elektrik gelen kablolar sarı](gorseller/ekran.png)

- Kapılar: VE, VEYA, DEĞİL, ÖZEL VEYA, VE DEĞİL, VEYA DEĞİL. Yanında anahtar, düğme, saat, lamba, gösterge ve hafıza var.
- Hazır devreler: toplayıcı, dört basamaklı toplama, hafıza, sayaç, yürüyen ışık.
- Sekiz görev var. Devreyi kurdukça doğruluk tablosu istenenle karşılaştırılır.
- Kurduğun devrenin doğruluk tablosunu ve ifadesini kendisi çıkarır.

## Nasıl çalışıyor?

1. **Devre:** Parçalar ve kablolardan oluşan bir liste. Her kablo bir çıkışı bir girişe bağlar.
2. **Çalıştırma:** Bütün kapılar, hiçbir çıkış değişmeyene kadar yeniden hesaplanır. Hiç durulmayan devre için uyarı çıkar.
3. **Hafıza:** D tipi hafızalar yalnızca saat 0'dan 1'e çıkınca değişir. Hepsi girişini aynı anda okur, yoksa yürüyen ışık tek vuruşta sona kadar koşardı.
4. **Doğruluk tablosu:** Anahtarların bütün halleri tek tek denenir. Hafızalı devrelerde tablo gösterilmez.

Testlerde dört basamaklı toplama devresi 256 toplamın hepsiyle deneniyor, sayaç başa dönene kadar sayıyor, sekiz görevin her biri örnek bir çözümle çözülüyor.

Kapıların gecikmesi hesaba katılmıyor, gerçek devrelerde çok kısa da olsa vardır.

**Kullanılanlar:** TypeScript, React, SVG, Tailwind CSS

Kodu yapay zekâ desteğiyle geliştiriyorum.

## Açmak için

Windows'ta `baslat.bat` dosyasına çift tıkla. Ya da:

```
npm install
npm run dev
```

## Nerede ne var?

- `src/devre.ts`: devrenin çalıştırılması ve doğruluk tablosu
- `src/ornekler.ts`: hazır devreler ve görevler
- `src/Tahta.tsx`, `src/Sekil.tsx`: sürükleme, kablo çekme ve çizim
- `test/`: testler
