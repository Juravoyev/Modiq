import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { Logo } from "../components/Logo";

const UPDATED = "2026-yil 14-dekabr";

/** Oferta, maxfiylik siyosati havolalari va mualliflik belgisi. Kirish sahifalarida va "Bo'limlar"da ko'rinadi. */
export function LegalFooter() {
  return (
    <footer className="legal-foot muted">
      <span>© 2026 Modiq™. Barcha huquqlar himoyalangan.</span>
      <span><Link to="/oferta">Ommaviy oferta</Link> · <Link to="/maxfiylik">Maxfiylik siyosati</Link></span>
    </footer>
  );
}

function LegalShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="legal-page">
      <header className="row">
        <Link to="/" className="row gap-2 legal-logo"><Logo size={28} /> Modiq</Link>
      </header>
      <article className="card stack">
        <div>
          <h1>{title}</h1>
          <p className="muted mt-1">Oxirgi tahrir: {UPDATED}</p>
        </div>
        {children}
      </article>
      <LegalFooter />
    </div>
  );
}

export function OfertaPage() {
  return (
    <LegalShell title="Foydalanish shartlari (ommaviy oferta)">
      <p>
        Ushbu hujjat Modiq xizmati (keyingi o'rinlarda — Ijrochi) tomonidan kiyim, poyabzal va sumka do'konlariga
        (keyingi o'rinlarda — Mijoz) tovar, ombor va kassa hisobini yuritish dasturidan foydalanish huquqini berish
        bo'yicha ommaviy ofertadir (O'zbekiston Respublikasi Fuqarolik kodeksi, 367–370-moddalar). Ro'yxatdan o'tishda
        "roziman" belgisini qo'yish ofertaning to'liq qabul qilinganini (aksept) bildiradi.
      </p>
      <h2>1. Shartnoma predmeti</h2>
      <p>
        Ijrochi Mijozga internet orqali dasturdan (tovarlar katalogi, qoldiq, kirim, ko'chirish, kassa, qaytarish,
        mijozlar, aksiya va hisobotlar) foydalanish huquqini beradi. Dastur "qanday bo'lsa shunday" holatida taqdim
        etiladi. Dastur kodi, nomi va dizayni Ijrochining intellektual mulki bo'lib qoladi, Mijozga faqat foydalanish
        huquqi beriladi.
      </p>
      <h2>2. Tomonlarning majburiyatlari</h2>
      <ul>
        <li>Ijrochi xizmatning uzluksiz ishlashini ta'minlashga, ma'lumotlarning har kungi zaxira nusxasini olishga va texnik ishlar haqida oldindan xabar berishga majbur.</li>
        <li>Mijoz kiritgan tovar, narx va mijozlar ma'lumotlarining to'g'riligi va qonuniyligi uchun o'zi javob beradi.</li>
        <li>Mijoz xodimlariga berilgan parollarni maxfiy saqlaydi va ishdan ketgan xodim hisobini o'chiradi.</li>
        <li>Mijoz xaridorlarning shaxsiy ma'lumotlarini faqat ularning roziligi bilan kiritadi.</li>
      </ul>
      <h2>3. Narx va muddat</h2>
      <p>
        Dasturdan foydalanish bepul: to'lov, obuna yoki yashirin xarajat yo'q. Kelajakda ixtiyoriy pullik qo'shimchalar
        (masalan, Pro tarif) joriy etilsa, Mijoz kamida 30 kun oldin xabardor qilinadi, hozirgi bepul imkoniyatlar esa
        pullik bo'lmaydi. Shartnoma muddatsiz tuziladi. Mijoz
        istalgan vaqtda foydalanishni to'xtatishi mumkin. Ijrochi xizmatni to'xtatmoqchi bo'lsa, bu haqda 30 kun oldin
        xabar beradi va shu muddatda Mijoz so'rovi bilan uning ma'lumotlarini elektron shaklda topshiradi.
      </p>
      <h2>4. Maxfiylik</h2>
      <p>
        Ijrochi Mijozning savdo, narx, tannarx va xaridorlar haqidagi ma'lumotlarini uchinchi shaxslarga bermaydi va
        o'z maqsadlarida ishlatmaydi. Sun'iy intellekt yordamchisiga biznes ma'lumotlari yuborilmaydi. Batafsil:{" "}
        <Link to="/maxfiylik">maxfiylik siyosati</Link>.
      </p>
      <h2>5. Javobgarlik</h2>
      <p>
        Xizmat bepul taqdim etilgani sababli Ijrochi boy berilgan foyda va bilvosita zarar uchun javob bermaydi. Ijrochi
        Mijozning noto'g'ri kiritilgan ma'lumotlari, internet uzilishi yoki fors-major holatlari oqibatida yetkazilgan
        zarar uchun ham javob bermaydi. Nizolar muzokara yo'li bilan, kelishilmasa O'zbekiston Respublikasi qonunchiligiga muvofiq sudda hal
        qilinadi.
      </p>
    </LegalShell>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell title="Maxfiylik siyosati">
      <p>
        Modiq shaxsga doir ma'lumotlarni "Shaxsga doir ma'lumotlar to'g'risida"gi O'zbekiston Respublikasi Qonuni
        (ZRU-547) talablariga muvofiq qayta ishlaydi. Bu yerda qanday ma'lumot, nima uchun va qancha muddat
        saqlanishi yozilgan.
      </p>
      <h2>1. Qanday ma'lumotlar saqlanadi</h2>
      <ul>
        <li><b>Do'kon egasi va xodimlar:</b> telefon raqami, ismi, parolning shifrlangan (hash) ko'rinishi, roli.</li>
        <li><b>Xaridorlar:</b> telefon raqami, ismi (ixtiyoriy), xaridlar va bonus tarixi. Faqat xaridorning roziligi belgilanganda saqlanadi.</li>
        <li><b>Savdo ma'lumotlari:</b> tovarlar, qoldiq, narx, sotuvlar. Ular faqat shu do'konga tegishli va boshqa do'konlarga ko'rinmaydi.</li>
        <li><b>Faoliyat jurnali:</b> xodimlarning tizimga kirishi, savdo, narx o'zgartirish, qaytarish va boshqa muhim amallari (kim, qachon, nima). Uni faqat do'kon egasi va menejer ko'radi.</li>
      </ul>
      <h2>2. Nima uchun ishlatiladi</h2>
      <p>
        Faqat hisob yuritish, chegirma va bonuslarni hisoblash hamda do'kon egasiga hisobot berish uchun. Ma'lumotlar
        reklama uchun sotilmaydi va uchinchi shaxslarga berilmaydi. AI yordamchiga faqat foydalanuvchi savoli yuboriladi,
        do'kon ma'lumotlari yuborilmaydi.
      </p>
      <h2>3. Himoya choralari</h2>
      <ul>
        <li>Barcha ulanishlar HTTPS orqali shifrlanadi, parollar ochiq holda saqlanmaydi.</li>
        <li>Sotuvchi tannarx va foydani ko'rmaydi, faqat o'z filialini ko'radi.</li>
        <li>Har kuni zaxira nusxa olinadi va 14 kun saqlanadi.</li>
        <li>Chekdagi QR-kod havolasi imzolangan: undan boshqa cheklarni ochib bo'lmaydi. Ochiq chekda xaridor ismi, telefoni va tannarx ko'rinmaydi.</li>
      </ul>
      <h2>4. Xaridorning huquqlari</h2>
      <p>
        Xaridor do'kondan o'zi haqidagi ma'lumotni ko'rsatishni yoki o'chirishni so'rashi mumkin. Do'kon egasi yoki
        menejer "Mijozlar" bo'limida "Ma'lumotlarini o'chirish" tugmasi bilan ism va telefonni butunlay o'chiradi.
        Xaridlar tarixi esa soliq va hisobot uchun nomsiz holda qoladi.
      </p>
      <h2>5. Saqlash muddati</h2>
      <p>
        Ma'lumotlar do'kon xizmatdan foydalanayotgan davr mobaynida saqlanadi. Do'kon hisobi yopilganidan 30 kun o'tib
        o'chiriladi.
        Savol va so'rovlar uchun: xizmat ichidagi "Yordamchi" bo'limi yoki do'kon egasi orqali murojaat qiling.
      </p>
    </LegalShell>
  );
}
