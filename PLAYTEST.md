# Kampanja 0.7

Simulacija stvarne borbe s početnim budžetom, bez tehnologija, koristila je kupovinu, nadogradnje i Luminu Novu. Uz mortar na prvom zaleđenom zavoju, magiju na drugom i strijelce u sredini, Ledeni zavoj završen je sa 20 života. U Ždrijelu vatre mortar kod spoja i dva magijska tornja iza njega izdržali su svih deset valova uz 19 preostalih života. Ovo je uzorak jedne strategije po mapi.

U Chromiumu su provjereni izbor nivoa, svih 30 novih placeva, kupovina mortara, pokretanje vala, pauza i povratak u kampanju na 1280 × 720, 844 × 390 i 568 × 320. Mobilne provjere koristile su emulaciju dodira. Meni za gradnju se otvara nasuprot placu kako se prvi dodir ne bi pretvorio u kupovinu.

# Razvojni prolaz — 10. septembar 2026.

Igrano kroz kontrole u Chromiumu pomoću agent-browsera, bez dodavanja novca ili preskakanja valova. Brzina 1×–3×; ovo je kratki razvojni prolaz, ne potvrda ukupnog balansa kampanje.

## Zapažanja prije dorada

- Nivo 1: mortar na unutrašnjem zavoju i vojarna kod silaska. Prvi val završen sa 20 života; na početku četvrtog još 20. Dodan mage, pomjerana Luma, korišteni Nova i milicija. Na petom valu ostala su 4 života. Kasno trošenje zlata i igranje na 3× uticali su na ishod, pa brojke ne opravdavaju automatsko smanjivanje težine.
- Nivo 2: mortar na placu kod račvanja, mage ispod spoja i strijelci iznad. Na drugom valu 18 života; poraz na četvrtom dok je prolaz tekao tokom pregleda koda. Taj poraz nije uporediv s neprekidnim aktivnim igranjem.
- Mapa i raspored zavoja nagrađuju kombinovanje eksplozije i blokiranja. Dvije rute traže zaštitu zajedničkog izlaza. Početnih 15 sekundi nije dovoljno ugodno za upoznavanje mape i kontrola.
- Tokom aktivne borbe panel je pisao „SLJEDEĆI VAL” i prikazivao originalni sastav, bez informacije koliko protivnika još dolazi.
- Pauza nije imala ponovni pokušaj ili izbor nivoa. Plac na cesti mogao je izgubiti klik zbog neprijatelja iznad njega.

## Implementirano

- Priprema bez vremenskog ograničenja prije prvog vala; vrijeme rezultata počinje s napadom. Kasniji valovi zadržavaju automatsko odbrojavanje i bonus. Prvi val nema bonus za raniji početak jer nema roka.
- Prioritet „Zrak” za mage i strijelce, s povratkom na kopnene mete kada nema dostupnih letećih. Mortar i pješadija i dalje ne napadaju zrak.
- Status trenutnog vala: na mapi / tek dolazi / ukupno preostalo i indikator napretka. Preostali broj je i na dugmetu, vidljiv na mobilnom prikazu.
- Meni pauze s nastavkom, ponovnim pokušajem i izborom mape; kontrola tastaturom. Podnaslov prati odabrano bojište.
- Plac dobija prioritet pri običnom kliku kroz gužvu; eksplicitno odabrana Luma i milicija zadržavaju svoje komande.
- Provjera JavaScript sintakse i šest regresijskih testova prije Vercel objave.

## Provjera dorada

- Ponovljen početak nivoa 2: mortar, mage s prioritetom Zrak, strijelci i Luma kod spoja. Do četvrtog vala preostalo je 11 života. Ovaj prolaz također je prekidan pregledom koda i nije dokaz da su svi valovi uravnoteženi.
- Priprema je ostala aktivna duže od starog odbrojavanja, zatim je prvi val pokrenut klikom. Dugme za prioritet pokazuje aktivno stanje, a borba prikazuje stvarni broj preostalih protivnika.
- U mobilnoj emulaciji 844 × 390 provjereni su ponovni pokušaj (20 života i priprema), povratak na izbor mape i čitljivost kontrola. Browser nije zabilježio JavaScript greške.
- `npm run build` i svih šest testova prolaze.

## Sljedeće za balans

Odigrati cijele nivoe na 1× uz redovno trošenje zlata, posebno valove 4–6 i završne bossove. Tek na tom uzorku podešavati nagrade ili sastav valova. Grafika mape je najjači dio; jasnoća borbe i raznovrsnost odluka zaslužuju daljnje poliranje prije dodavanja novih nivoa.
