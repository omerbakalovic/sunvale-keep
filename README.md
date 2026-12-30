# Sunvale Keep

Originalna HTML5 Canvas tower-defense kampanja koja spaja tempo obrane staze s atmosferom klasične fantasy strategije. Svi nazivi, mape, likovi, kule i vizualni identitet napravljeni su posebno za ovaj projekt.

## Igraj online

[Pokreni Sunvale Keep](https://sunvale-keep.vercel.app/)

## Pokretanje

Igru možeš otvoriti izravno preko `index.html`. Za pouzdanije učitavanje asseta pokreni lokalni server iz ove mape:

```powershell
python -m http.server 4173
```

Zatim otvori `http://127.0.0.1:4173`.

## Kontrole

- Klikni kameni krug za gradnju ili upravljanje kulom.
- Prije prvog vala imaš neograničeno vrijeme za gradnju i raspored Lume; pritisni **Pokreni prvi val** kada si spreman.
- Strijelcima i magijskim tornjevima možeš odabrati prioritet **Zrak**. Prvo gađaju harpije u dometu, a zatim kopnene mete.
- Na telefonu koristi dodir; za najbolji pregled okreni uređaj vodoravno.
- Klikni Lumu na mapi ili njen portret, zatim klikni tlo da je premjestiš.
- Dok je Luma odabrana, klik na neprijatelja izdaje naredbu za fokusirani napad.
- Desni klik na mapu uvijek izdaje Lumi naredbu za kretanje.
- `Q` ili sunčani gumb aktivira Luminu sposobnost **Sunčeva nova**.
- Od treće razine `E` aktivira **Sunčani zavjet**, koji liječi i privremeno pojačava obližnju pješadiju.
- `R` ili gumb **Milicija** aktivira postavljanje privremenog pojačanja bilo gdje na mapi.
- `W` pokreće prvi val ili sljedeći val prije isteka odbrojavanja. Bonus zlato dobijaš za ranije pokretanje kasnijih valova.
- `Space` pauzira igru. Meni pauze nudi nastavak, novi pokušaj i izbor mape; `Esc` otkazuje aktivnu komandu ili otvara/zatvara pauzu.
- `1`, `2` i `3` mijenjaju brzinu.
- Gumb **Tehnologije** otvara trajno stablo nadogradnji između nivoa.

## Sadržaj

- četiri odmah dostupne misije i direktan prelazak u sljedeću nakon pobjede
- Sunvale Keep i Prijevoj Dvije Ceste uvode odbranu jednog i dva pravca
- Ledeni zavoj ima 14 placeva i dvije ledene dionice koje kopnene neprijatelje usporavaju za 40%
- Ždrijelo vatre ima 16 placeva i dva prilaza s po jednim Čuvarom u završnom valu
- na mapama s dva pravca brojevi uz ulaze pokazuju koliko neprijatelja tim putem dolazi u idućem valu
- po 10 valova na svakom nivou i završni boss Čuvar trnja
- neprijatelji ulaze u odvojenim grupama i raspoređuju se po širini ceste
- leteće Harpije koje pješadija i milicija ne mogu ciljati ni zaustaviti
- prve Harpije dolaze pojedinačno i razmaknuto, a kasniji valovi prelaze u pune leteće formacije
- četiri klasične vrste kula s tri razine nadogradnje: strijelci, bombe, magija i vojarna
- strijelci i magija gađaju zrak; mortar i pješadija ostaju specijalizovani za zemaljske mete
- jednostavno trajno tehnološko stablo za štetu, domet i brzinu kula te HP, štetu i obuku jedinica
- kontrolisana junakinja sa stvarnim HP-om, blokiranjem jedne mete, padom, respawnom i šest razina napretka
- ručna priprema prvog vala, zatim automatsko pokretanje kasnijih valova s odbrojavanjem i bonusom za raniji početak
- prikaz živih, dolazećih i preostalih neprijatelja te napretka trenutnog vala
- globalno pozivanje tročlane milicije koja privremeno blokira cestu
- proceduralne animacije, čestice i Web Audio efekti
- responsive sučelje te lokalno spremanje najboljeg rezultata, zvjezdica i tehnoloških nadogradnji

## Provjere prije objave

```powershell
npm.cmd run build
npm.cmd test
```

Build provjerava sintaksu kompletne skripte. Testovi pokrivaju pripremu, odbrojavanje i bonus, prioritete meta, napredak vala, pauzu i klik na plac u gužvi. Vercel izvršava oba koraka prije objave.
