# Validera gemensam Chans (#119)

Vikterna i modellfilen skattades på slutodds. Vikten för tidigare odds är
tills vidare en regel, inte en ny skattning. Den gamla justeringen för
systemtäckning hör ihop med de gamla vikterna och används inte av appen
med den nya beräkningen. Släpp inte systemförslagen till fler i det här steget.

Kör migration `supabase/migration_v18_latest_odds_fetches.sql` före driftsättning
så att utvärderingen kan använda samma hämtningstid som loppvyn. Utan den
räknas där med den försiktiga vikten för okänd tid. Migrationen ändrar
inga lagrade startfält eller resultat.

## Utvärdering på nya omgångar

Exportera förhandsbilder från `odds_snapshots`, en post per kombination av
`race_id` och `captured_at` med hela fältet i posten. Koppla starttid från
`races` och den ensamma vinnaren från resultatet. Använd ett fast startdatum
efter underlaget som användes när regeln valdes, inte en träningsperiod.

JSON-formatet är en lista av objekt med `race_id`, `start_time` (ISO),
`captured_at` (ISO), `winner_start_number` och `starters`. Varje start har
`start_number`, `streck` (procent), `odds`, `grund` (andel 0–1) samt
`scratched` från förhandsbilden. Grund och vilka som är strukna får inte
bestämmas med information från efter hämtningen. Saknas en tidsenlig Grund
ska den vara `null`; rapportera då att bara marknadsdelen har prövats.
Använd inte den sparade slutbilden som ersättning för en förhandsbild.

```sh
npx tsx scripts/validate-app-chance.ts snapshots.json 2026-11-10
```

Skriptet jämför log-loss (lägre är bättre) för tidigare 50/50, fasta vikter
och gemensam Chans. Alla tre får exakt samma startfält och ögonblicksbild.
Senaste förhandsbilden per lopp och tidsintervall räknas en gång; samma
lopp kan förekomma i olika tidsintervall. Tabellen visar både totalt och per
kalendermånad. Kontrollera antalet lopp i varje grupp och pröva den valda
regeln på ytterligare en tidsperiod utan att justera den på facit. Pröva
även systemens täckning på nya omgångar innan #117 tas upp.

## Första körningen (2026-12-05)

Lopp med start 2026-11-10–2026-12-05 och en ensam vinnare, senaste förhandsbild per
lopp och tidsintervall. Ingen tidsenlig Grund fanns (`grund` = `null`), så bara
marknadsdelen är prövad. Log-loss, lägre är bättre:

| Tidsintervall | Lopp | Tidigare 50/50 | Fasta vikter | Gemensam Chans |
|---------------|-----:|---------------:|-------------:|---------------:|
| 0–30 min      |   44 |         1,7100 |       1,7156 |         1,7156 |
| 30 min–6 h    |  279 |         1,7817 |       1,7975 |         1,7892 |
| 6 h eller mer |  278 |         1,8634 |       1,9182 |         1,8532 |

Dämpningen gör nytta mot de fasta vikterna i båda de tidiga intervallen. Mot
tidigare 50/50 är gemensam Chans bättre från 6 timmar före start men något
sämre närmare start; skillnaderna är små i förhållande till urvalet. December
(32 lopp per intervall) gick åt andra hållet från 6 timmar. Ingen förbättring
mot 50/50 är alltså visad än; följ upp på nästa period utan att justera regeln.
