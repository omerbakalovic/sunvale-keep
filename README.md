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
- Na telefonu koristi dodir; za najbolji pregled okreni uređaj vodoravno.
- Klikni Lumu na mapi ili njen portret, zatim klikni tlo da je premjestiš.
- Dok je Luma odabrana, klik na neprijatelja izdaje naredbu za fokusirani napad.
- Desni klik na mapu uvijek izdaje Lumi naredbu za kretanje.
- `Q` ili sunčani gumb aktivira Luminu sposobnost **Sunčeva nova**.
- Od treće razine `E` aktivira **Sunčani zavjet**, koji liječi i privremeno pojačava obližnju pješadiju.
- `R` ili gumb **Milicija** aktivira postavljanje privremenog pojačanja bilo gdje na mapi.
- `W` pokreće sljedeći val prije isteka odbrojavanja i donosi bonus zlato.
- `Space` pauzira igru.
- `1`, `2` i `3` mijenjaju brzinu.
- Gumb **Tehnologije** otvara trajno stablo nadogradnji između nivoa.

## Sadržaj

- dva igriva nivoa: klasična dolina i uravnoteženi Prijevoj Dvije Ceste s dva pravca napada
- po 10 valova na svakom nivou i završni boss Čuvar trnja
- neprijatelji ulaze u odvojenim grupama i raspoređuju se po širini ceste
- leteće Harpije koje pješadija i milicija ne mogu ciljati ni zaustaviti
- prve Harpije dolaze pojedinačno i razmaknuto, a kasniji valovi prelaze u pune leteće formacije
- četiri klasične vrste kula s tri razine nadogradnje: strijelci, bombe, magija i vojarna
- strijelci i magija gađaju zrak; mortar i pješadija ostaju specijalizovani za zemaljske mete
- jednostavno trajno tehnološko stablo za štetu, domet i brzinu kula te HP, štetu i obuku jedinica
- kontrolisana junakinja sa stvarnim HP-om, blokiranjem jedne mete, padom, respawnom i šest razina napretka
- automatsko pokretanje valova s odbrojavanjem i bonusom za raniji početak
- globalno pozivanje tročlane milicije koja privremeno blokira cestu
- proceduralne animacije, čestice i Web Audio efekti
- responsive sučelje te lokalno spremanje najboljeg rezultata, zvjezdica i tehnoloških nadogradnji
