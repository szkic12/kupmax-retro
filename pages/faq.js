import { useState } from 'react';
import Layout from 'components/Layout';
import Container from 'components/Container';
import { motion } from 'framer-motion';
import styles from 'styles/pages/FAQ.module.scss';

export default function FAQ() {
  const [openSection, setOpenSection] = useState(null);

  const toggleSection = (section) => {
    setOpenSection(openSection === section ? null : section);
  };

  const faqSections = [
    {
      id: 'basic',
      title: '❓ NAJCZĘSTSZE PYTANIA',
      questions: [
        {
          q: 'Jakie są koszty dostawy?',
          a: `• **Paczkomaty:** od 9,99 zł (InPost, DPD, inne)
• **Kurier:** od 13,99 zł (InPost, DPD, Pocztex)
• **Poczta Polska:** od 8,99 zł (list polecony/paczka)
• **DARMOWA dostawa** od 199 zł
• **Odbiór osobisty:** za darmo (po wcześniejszym umówieniu)`
        },
        {
          q: 'Jak długo trwa realizacja zamówienia?',
          a: `• **Produkty dostępne:** 1-2 dni robocze
• **Na zamówienie:** 3-7 dni roboczych
• **Wysyłka:** następny dzień roboczy
• **Dostawa:** 1-3 dni (zależnie od kuriera i lokalizacji)`
        },
        {
          q: 'Jakie formy płatności akceptujecie?',
          a: `• **BLIK** (natychmiastowa płatność)
• **Karta płatnicza** (Visa, Mastercard, Stripe)
• **Google Pay / Apple Pay**
• **Przelew tradycyjny** (realizacja po wpłacie)
• **Za pobraniem** (większość kurierów, +5-8 zł)`
        },
        {
          q: 'Czy mogę zwrócić produkt?',
          a: `**TAK!** Masz **14 dni** na zwrot bez podania przyczyny.
• Produkt musi być **nieużywany**
• Zachowaj **oryginalne opakowanie**
• Zwrot na nasze konto, zwracamy pieniądze w 14 dni
• **Koszt odesłania:** po stronie klienta`
        },
        {
          q: 'Czy wystawiacie faktury VAT?',
          a: `**OCZYWIŚCIE!** Każde zamówienie z fakturą VAT.
• **Dla firm:** podaje NIP przy zamówieniu
• **Dla osób fizycznych:** paragon lub faktura
• **Wysyłka elektroniczna:** na email w PDF lub link do pobrania`
        },
        {
          q: 'Co z gwarancją na produkty?',
          a: `• **Gwarancja producenta:** zgodnie z kartą gwarancyjną
• **Rękojmia:** 24 miesiące (prawo konsumenckie)
• **Produkty wadliwe:** wymiana lub zwrot pieniędzy
• **Serwis:** pomoc w kontakcie z producentem`
        }
      ]
    },
    {
      id: 'ecosystem',
      title: '🌟 CZYM JEST KUPMAX ECOSYSTEM?',
      questions: [
        {
          q: 'Co to jest cały system KupMax?',
          a: `**3 aplikacje w jednym ekosystemie:**
• **KupMax** - sklep (produkty fizyczne + modele 3D)
• **Vibe3D** - społeczność (dzielenie się skanami 3D) 
• **VibeHub** - edukacyjna gra w Roblox`
        },
        {
          q: 'Dlaczego akurat 3 aplikacje?',
          a: `Każda ma inne zadanie:
• **KupMax** - zarabianie (sprzedaż)
• **Vibe3D** - społeczność (dzielenie się)
• **VibeHub** - edukacja (nauka przez zabawę)`
        },
        {
          q: 'Jak to wszystko się łączy?',
          a: `1. **Skasujesz** przedmiot (nawet nieudany)
2. **Wrzucasz** na Vibe3D (jak na YouTube film)
3. **Grasz** w VibeHub z dziećmi (tylko zabawa!)
4. **Kupujesz** lepsze wersje w KupMax`
        }
      ]
    },
    {
      id: 'vibe3d',
      title: '🎬 VIBE3D - SPOŁECZNOŚĆ',
      questions: [
        {
          q: 'Co to jest Vibe3D?',
          a: '"YouTube dla skanów 3D" - dzielisz się WSZYSTKIMI skanami, nawet nieudanymi, "śmieciowymi".'
        },
        {
          q: 'Dlaczego "śmieciowe" skany są wartościowe?',
          a: `• **Uczą** skanować i przy tym poznają ciekawych ludzi
• **Bawią** społeczność
• **Inspirują** do lepszych prób
• **Łączą** ludzi przez niepowodzenia`
        },
        {
          q: 'Kto może wrzucać skany?',
          a: `**WSZYSCY!** Nie ważne czy:
• Profesjonalista czy amator
• Udany czy nieudany skan
• Drogi sprzęt czy telefon`
        }
      ]
    },
    {
      id: 'vibehub',
      title: '🎮 VIBEHUB - GRA ROBLOX',
      questions: [
        {
          q: 'Co to jest VibeHub?',
          a: 'Gra w **Roblox** gdzie dzieci + rodzice uczą się razem poprzez zabawę z produktami 3D.'
        },
        {
          q: 'Jak wygląda rozgrywka?',
          a: `1. **Produkty się kręcą** w 3D
2. **Zbliżasz się** = włącza interakcja
3. **Pytanie** o produkt (marka, zastosowanie)
4. **Odpowiadasz** z dziećmi
5. **Zdobywasz punkty** (tylko w grze)`
        },
        {
          q: 'Czy są nagrody?',
          a: `**Obecnie:** Tylko zabawa w Roblox (może Robux w przyszłości)
**Regulamin Roblox** ogranicza możliwości nagród zewnętrznych.
**Zostaje w Roblox** - taka jest decyzja!`
        },
        {
          q: 'Przykłady pytań w grze',
          a: `**ŁATWE (dzieci 6-8 lat):**
• "Jakim kolorem jest ta farba?"
• "Czy to zabawka czy narzędzie?"

**ŚREDNIE (dzieci 9-12 lat):**  
• "Jak nazywa się ta marka farb?" (widzi Bostic)
• "Do czego służy ten przedmiot?"

**TRUDNE (rodzice):**
• "Z jakiego materiału wykonano?"
• "Jaka to kategoria produktu?"`
        }
      ]
    },
    {
      id: 'kupmax',
      title: '🛍️ KUPMAX - SKLEP',
      questions: [
        {
          q: 'Czym różni się od zwykłych sklepów?',
          a: '**KAŻDY PRODUKT = FIZYCZNY + 3D** Kupujesz farbę → dostajesz prawdziwą farbę + prosty model 3D (na start). Stopniowo rozwijamy katalog 3D - cel: każdy produkt ma swój cyfrowy odpowiednik'
        },
        {
          q: 'Kto może sprzedawać?',
          a: `**WARUNKI:**
• Musisz mieć model 3D produktu
• Przejść autoryzację przez skan
• Społeczność weryfikuje autentyczność`
        },
        {
          q: 'Autoryzacja - jak to działa?',
          a: `1. **Skanowanie 3D** (trudne do podrobienia)
2. **Weryfikacja AI** (duplikaty)
3. **Społeczność** (zgłaszanie podejrzeń)
4. **Administrator** (finalna decyzja)`
        },
        {
          q: 'Jak złożyć zamówienie?',
          a: `1. Wybierz produkt (fizyczny + 3D model)
2. Dodaj do koszyka
3. Panel klienta: **api.kupmax.pl/account/**
4. Wybierz płatność (BLIK, karta, GooglePay)
5. Otrzymaj produkt fizyczny + dostęp do modelu 3D (jeśli dostępny)

*Na start: materiały budowlane. Stopniowo: więcej kategorii*`
        },
        {
          q: 'Kod rabatowy RODZINA5',
          a: '**10% rabat** dla nowych klientów, jeden raz na konto, bez limitu kwoty.'
        }
      ]
    },
    {
      id: 'rodzina',
      title: '👨‍👩‍👧‍👦 RODZINNY ASPEKT',
      questions: [
        {
          q: 'Dlaczego dla całych rodzin?',
          a: `• **Dzieci** uczą się marek i produktów
• **Rodzice** spędzają czas z dziećmi
• **Wspólne** skanowanie w terenie
• **Edukacja** przez zabawę`
        },
        {
          q: 'Cotygodniowe wyzwania rodzinne',
          a: `**WYZWANIA:**
• "Zeskanuj ulubiony przedmiot córki"
• "Znajdź w lesie coś czego nie ma w grze"
• "Odwiedź sklep z dzieckiem i zeskanujcie coś razem"

**ZABAWA:** Punkty tylko w VibeHub (Roblox)`
        },
        {
          q: 'Co jeśli nie mam dzieci?',
          a: `• **Vibe3D** - społeczność dla wszystkich
• **KupMax** - zakupy jak zwykle
• **VibeHub** - możesz pomagać innym rodzinom`
        }
      ]
    },
    {
      id: 'techniczne',
      title: '💻 TECHNICZNE',
      questions: [
        {
          q: 'Na jakich urządzeniach działa?',
          a: `• **KupMax** - przeglądarka (desktop/mobile)
• **Vibe3D** - przeglądarka + aplikacja
• **VibeHub** - Roblox (PC/mobile/Xbox/PlayStation)`
        },
        {
          q: 'Jakich formatów 3D używamy?',
          a: `• **.glb** (najlepszy - używany przez KupMax)`
        },
        {
          q: 'Hosting i szybkość',
          a: `• **Vercel** - najszybszy hosting
• **CDN** - modele 3D z całego świata
• **GraphQL** - szybkie API`
        }
      ]
    },
    {
      id: 'przyszlosc',
      title: '🎯 CO DALEJ?',
      questions: [
        {
          q: 'Kiedy pełna wersja?',
          a: `• **KupMax** - za kilka dni (Vercel)
• **Vibe3D** - czeka na ostatnie 20 osób dziennie
• **VibeHub** - już działa w Roblox`
        },
        {
          q: 'Dlaczego warto zaufać KupMax?',
          a: `• **6 miesięcy pracy** nad ekosystemem
• **Unikalna koncepcja** - pierwszy taki projekt w Polsce
• **Rodzinne wartości** - czas z dziećmi zamiast przed telefonem
• **Format .glb** - profesjonalne standardy 3D
• **Społeczność** - nie tylko sprzedaż`
        }
      ]
    }
  ];

  return (
    <Layout>
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className={styles.faqContainer}
        >
          <div className={styles.header}>
            <h1 className={styles.title}>🎯 FAQ - Poznaj KupMax Ecosystem</h1>
            <p className={styles.subtitle}>
              Kompletny przewodnik po rewolucyjnej platformie łączącej e-commerce, 
              społeczność 3D i edukacyjną zabawę dla rodzin
            </p>
          </div>

          <div className={styles.sections}>
            {faqSections.map((section) => (
              <motion.div
                key={section.id}
                className={styles.section}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
              >
                <button
                  className={`${styles.sectionHeader} ${
                    openSection === section.id ? styles.active : ''
                  }`}
                  onClick={() => toggleSection(section.id)}
                >
                  <h2>{section.title}</h2>
                  <span className={styles.arrow}>
                    {openSection === section.id ? '−' : '+'}
                  </span>
                </button>

                <motion.div
                  className={styles.sectionContent}
                  initial={false}
                  animate={{
                    height: openSection === section.id ? 'auto' : 0,
                    opacity: openSection === section.id ? 1 : 0,
                  }}
                  transition={{ duration: 0.3 }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className={styles.questions}>
                    {section.questions.map((item, index) => (
                      <div key={index} className={styles.question}>
                        <h3 className={styles.questionTitle}>{item.q}</h3>
                        <div
                          className={styles.answer}
                          dangerouslySetInnerHTML={{
                            __html: item.a.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            ))}
          </div>

          <div className={styles.contact}>
            <h2>💬 Masz więcej pytań?</h2>
            <p>
              📧 <strong>kontakt@kupmax.pl</strong><br />
              📱 <strong>+48 539 977 433</strong><br />
              🌐 <strong>Panel klienta:</strong> api.kupmax.pl/account/
            </p>
          </div>
        </motion.div>
      </Container>
    </Layout>
  );
}
