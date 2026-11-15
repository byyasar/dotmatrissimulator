# 8x8 Dot Matrix & Animasyon Simülatörü

Çok kareli 8x8 Dot Matrix animasyon editörü, 45°/90°/135°/225°/0° baklava/düz açı simülasyonu ve Arduino / C kodu üreticisi.

## Özellikler

- **Çoklu Display Desteği:** 1 Display (8x8) veya 2 Display (8x16, uç uca, köşe ve çapraz dizilimler).
- **Açı Seçenekleri:** 0°, 45° (Baklava), 90°, 135°, 225° (Baklava).
- **225° Özel Havai Fişek Animasyonu:** MATRIX_B tabanından yükselip MATRIX_A merkezinde patlayan ve korları aşağı dökülen 17 karelik hazır efekt.
- **Canlı Önizleme & Zaman Çizgisi:** Kare ekleme, klonlama, silme, oynatma hızı (ms) ve döngü ayarı.
- **C / Arduino Kodu:** Tek veya çift display için `matrisCiz()` uyumlu `const byte` dizileri ve döngü kodu çıktısı.
- **Kodu Matrise Yükleme (Import):** C dizilerini yapıştırıp simülatöre geri aktarma.
- **Saydam PNG Dışa Aktarım:** Canvas üzerinden saydam matris görüntüsü kaydetme.
