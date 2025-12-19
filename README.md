# Agentic Launchpad

Yapay zeka ajanlarını hızlıca tasarlayıp test etmek için hazırlanmış Next.js tabanlı bir MVP. Ajan profilleri oluşturabilir, araç setleri tanımlayabilir, görev blueprint'leri hazırlayabilir ve anında simülasyon çalıştırabilirsiniz.

## Başlarken

```bash
npm install
npm run dev
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır.

## Özellikler

- Ajan profil editörü (misyon, persona, ses tonu, bilgi bankası, güçlü yönler)
- Dinamik araç seti oluşturma ve yönetme
- Görev blueprint'i tanımlama (bağlam, hedef, başarı kriteri, hafıza notları)
- Sunucu tarafında otomatik simülasyon ve çıktı analizi
- Tarayıcı tarafında kalıcı veri saklama (localStorage)

## Dağıtım

Projeyi Vercel üzerinde dağıtmak için:

```bash
npm run build
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-806a39ed
```
