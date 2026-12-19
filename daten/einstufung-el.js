// Einstufung Griechisch: Was kannst du schon? (seit 19.12.2026)
// Themen von leicht nach schwer. Je Aufgabe: [Satz mit ___, Deutsch, richtig, [3 falsche Formen], warum].
// Die deutsche Bedeutung steht immer dabei: geprüft wird die Grammatik, nicht der Wortschatz.
// Falsche Formen müssen zum Deutschen wirklich falsch sein (keine zweite richtige Lösung).
window.PULT_EINSTUFUNG = {
  themen: [
    { id: "artikel", titel: "Artikel: ο, η, το", aufgaben: [
      ["___ σπίτι είναι μεγάλο.", "Das Haus ist groß.", "Το", ["Ο", "Η", "Τα"], "σπίτι ist sächlich → το."],
      ["___ γυναίκα πίνει καφέ.", "Die Frau trinkt Kaffee.", "Η", ["Ο", "Το", "Οι"], "γυναίκα ist weiblich → η."] ] },
    { id: "eimai", titel: "είμαι und έχω", aufgaben: [
      ["Εσείς ___ από τη Γερμανία;", "Sind Sie aus Deutschland?", "είστε", ["είναι", "είμαστε", "είσαι"], "εσείς (ihr/Sie) → είστε."],
      ["Εμείς ___ ένα σκύλο.", "Wir haben einen Hund.", "έχουμε", ["έχετε", "έχουν", "έχω"], "εμείς (wir) → -ουμε: έχουμε."] ] },
    { id: "praesens", titel: "Gegenwart: Verben auf -ω", aufgaben: [
      ["Τα παιδιά ___ στο πάρκο.", "Die Kinder spielen im Park.", "παίζουν", ["παίζει", "παίζουμε", "παίζεις"], "sie (Mehrzahl) → -ουν: παίζουν."],
      ["Τι ___ εσύ;", "Was liest du?", "διαβάζεις", ["διαβάζει", "διαβάζω", "διαβάζετε"], "εσύ (du) → -εις: διαβάζεις."] ] },
    { id: "aw", titel: "Verben auf -άω (μιλάω)", aufgaben: [
      ["Εσύ ___ ελληνικά;", "Sprichst du Griechisch?", "μιλάς", ["μιλάει", "μιλάω", "μιλάνε"], "μιλάω: εγώ μιλάω, εσύ μιλάς, αυτός μιλάει."],
      ["Εμείς ___ πολύ τη θάλασσα.", "Wir lieben das Meer sehr.", "αγαπάμε", ["αγαπάτε", "αγαπάει", "αγαπάς"], "Bei -άω heißt „wir“ -άμε: αγαπάμε."] ] },
    { id: "mehrzahl", titel: "Mehrzahl der Nomen", aufgaben: [
      ["Έχω δύο ___.", "Ich habe zwei Schwestern.", "αδελφές", ["αδελφή", "αδελφής", "αδελφούς"], "Weiblich auf -η → Mehrzahl -ες: αδελφές."],
      ["Τα ___ είναι στο τραπέζι.", "Die Bücher liegen auf dem Tisch.", "βιβλία", ["βιβλίο", "βιβλίου", "βιβλίων"], "Sächlich auf -ο → Mehrzahl -α: βιβλία."] ] },
    { id: "akkusativ", titel: "Akkusativ (wen? wohin?)", aufgaben: [
      ["Βλέπω ___.", "Ich sehe den Mann.", "τον άντρα", ["ο άντρας", "του άντρα", "τον άντρας"], "Wen sehe ich? → Akkusativ: τον, und das -ς fällt weg."],
      ["Πάμε ___ θάλασσα.", "Wir gehen ans Meer.", "στη", ["η", "της", "στο"], "σε + τη(ν) = στη(ν); θάλασσα ist weiblich."] ] },
    { id: "adjektiv", titel: "Adjektive anpassen", aufgaben: [
      ["Η πόλη είναι πολύ ___.", "Die Stadt ist sehr schön.", "ωραία", ["ωραίος", "ωραίο", "ωραίοι"], "πόλη ist weiblich → ωραία."],
      ["Έχουμε ένα ___ σπίτι.", "Wir haben ein großes Haus.", "μεγάλο", ["μεγάλος", "μεγάλη", "μεγάλα"], "σπίτι ist sächlich, Einzahl → μεγάλο."] ] },
    { id: "besitz", titel: "Besitz: μου, σου und Genitiv", aufgaben: [
      ["Πώς λένε τη μητέρα ___;", "Wie heißt deine Mutter?", "σου", ["σε", "εσύ", "μου"], "„dein“ steht hinter dem Nomen: η μητέρα σου."],
      ["Αυτό είναι το αυτοκίνητο ___.", "Das ist das Auto meines Vaters.", "του πατέρα μου", ["ο πατέρας μου", "τον πατέρα μου", "του πατέρας μου"], "„des Vaters“ → Genitiv: του πατέρα (ohne -ς)."] ] },
    { id: "pronomen", titel: "με, σε, τον, την (mich, dich, ihn, sie)", aufgaben: [
      ["Τη Μαρία; Ναι, ___ ξέρω.", "Maria? Ja, ich kenne sie.", "την", ["της", "τον", "αυτή"], "„sie“ als Objekt → την, vor dem Verb."],
      ["___ βλέπεις;", "Siehst du mich?", "Με", ["Μου", "Σε", "Μας"], "„mich“ → με, vor dem Verb. μου heißt „mir/mein“."] ] },
    { id: "zukunft", titel: "Zukunft mit θα", aufgaben: [
      ["Αύριο θα σου ___.", "Morgen rufe ich dich an.", "τηλεφωνήσω", ["τηλεφώνησα", "τηλεφωνήσεις", "τηλεφωνήσαμε"], "θα + Aorist-Stamm mit Gegenwarts-Endung: θα τηλεφωνήσω."],
      ["Το Σάββατο ___ στο χωριό.", "Am Samstag fahren wir ins Dorf.", "θα πάμε", ["πήγαμε", "θα πάνε", "θα πάω"], "wir + Zukunft → θα πάμε."] ] },
    { id: "aorist", titel: "Vergangenheit (Aorist)", aufgaben: [
      ["Χθες ___ στη θάλασσα.", "Gestern bin ich ans Meer gegangen.", "πήγα", ["πάω", "θα πάω", "πήγες"], "πάω → πήγα (ich ging)."],
      ["Χθες ___ ένα ωραίο βιβλίο.", "Gestern habe ich ein schönes Buch gelesen.", "διάβασα", ["διαβάζω", "διαβάσω", "διάβασε"], "Aorist: Akzent rückt nach vorn, -ζ- wird -σ-: διάβασα."] ] },
    { id: "na", titel: "να + Verb (ich will, ich muss …)", aufgaben: [
      ["Θέλω να ___ έναν καφέ.", "Ich möchte einen Kaffee trinken.", "πιω", ["ήπια", "πιει", "έπινα"], "Nach να steht keine Vergangenheit: να πιω (ich)."],
      ["Πρέπει να ___ τώρα.", "Ich muss jetzt gehen.", "φύγω", ["έφυγα", "φύγει", "θα φύγω"], "πρέπει να + Verb in der „ich“-Form: να φύγω."] ] },
    { id: "imperfekt", titel: "Imperfekt (immer wieder, gerade)", aufgaben: [
      ["Όταν ήμουν μικρός, ___ κάθε μέρα ποδόσφαιρο.", "Als ich klein war, habe ich jeden Tag Fußball gespielt.", "έπαιζα", ["έπαιξα", "παίζω", "παίξω"], "Jeden Tag = immer wieder → Imperfekt έπαιζα."],
      ["___ τηλεόραση, όταν χτύπησε το τηλέφωνο.", "Ich sah gerade fern, als das Telefon klingelte.", "Έβλεπα", ["Είδα", "Βλέπω", "Θα δω"], "Lief gerade, als etwas passierte → Imperfekt έβλεπα."] ] },
    { id: "befehl", titel: "Befehlsform", aufgaben: [
      ["___ μου το νερό, παρακαλώ!", "Gib mir bitte das Wasser!", "Δώσε", ["Δίνεις", "Έδωσε", "Δώσω"], "δίνω → δώσε (gib!)."],
      ["___ εδώ, παιδιά!", "Kommt her, Kinder!", "Ελάτε", ["Έλα", "Έρχεστε", "Ήρθατε"], "έλα = komm (einer), ελάτε = kommt (mehrere)."] ] },
    { id: "omai", titel: "Verben auf -ομαι", aufgaben: [
      ["Πώς ___;", "Wie heißt du?", "λέγεσαι", ["λέγομαι", "λέγεται", "λες"], "λέγομαι: εγώ λέγομαι, εσύ λέγεσαι, αυτός λέγεται."],
      ["Πότε ___ η Ελένη;", "Wann kommt Eleni?", "έρχεται", ["έρχομαι", "έρχεσαι", "ήρθα"], "Sie (eine Person) → -εται: έρχεται."] ] },
    { id: "steigerung", titel: "Steigerung (größer, am besten)", aufgaben: [
      ["Η Αθήνα είναι ___ από τη Θεσσαλονίκη.", "Athen ist größer als Thessaloniki.", "μεγαλύτερη", ["μεγαλύτερος", "μεγάλη", "πιο μεγάλος"], "größer = μεγαλύτερ- + Endung passend zu η Αθήνα."],
      ["Ο Νίκος είναι ο ___ μαθητής της τάξης.", "Nikos ist der beste Schüler der Klasse.", "καλύτερος", ["καλός", "καλύτερη", "καλύτερα"], "der beste = ο καλύτερος (Artikel + Steigerung)."] ] },
  ],
};
