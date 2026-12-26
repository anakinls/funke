'use strict';
/* Inhalte: Gedichte (gemeinfrei, behutsam modernisierte Schreibweise), Impulse, Lernkarten, Lernpfade */

const POEMS = [
  { id: 'gipfel', t: 'Wandrers Nachtlied', a: 'Johann Wolfgang von Goethe', y: 1780, ask: 'Acht Zeilen, und alles wird still. Wo in deinem Tag gibt es so eine Stille?',
    x: `Über allen Gipfeln
Ist Ruh,
In allen Wipfeln
Spürest du
Kaum einen Hauch;
Die Vögelein schweigen im Walde.
Warte nur, balde
Ruhest du auch.` },
  { id: 'panther', t: 'Der Panther', a: 'Rainer Maria Rilke', y: 1902, ask: 'Was sind deine Stäbe – und was ist der große Wille, der hinter ihnen betäubt steht?',
    x: `Sein Blick ist vom Vorübergehn der Stäbe
so müd geworden, dass er nichts mehr hält.
Ihm ist, als ob es tausend Stäbe gäbe
und hinter tausend Stäben keine Welt.

Der weiche Gang geschmeidig starker Schritte,
der sich im allerkleinsten Kreise dreht,
ist wie ein Tanz von Kraft um eine Mitte,
in der betäubt ein großer Wille steht.

Nur manchmal schiebt der Vorhang der Pupille
sich lautlos auf –. Dann geht ein Bild hinein,
geht durch der Glieder angespannte Stille –
und hört im Herzen auf zu sein.` },
  { id: 'herbsttag', t: 'Herbsttag', a: 'Rainer Maria Rilke', y: 1902, ask: '«Wer jetzt kein Haus hat, baut sich keines mehr.» Was willst du bauen, solange noch Zeit ist?',
    x: `Herr: es ist Zeit. Der Sommer war sehr groß.
Leg deinen Schatten auf die Sonnenuhren,
und auf den Fluren lass die Winde los.

Befiehl den letzten Früchten voll zu sein;
gib ihnen noch zwei südlichere Tage,
dränge sie zur Vollendung hin und jage
die letzte Süße in den schweren Wein.

Wer jetzt kein Haus hat, baut sich keines mehr.
Wer jetzt allein ist, wird es lange bleiben,
wird wachen, lesen, lange Briefe schreiben
und wird in den Alleen hin und her
unruhig wandern, wenn die Blätter treiben.` },
  { id: 'mondnacht', t: 'Mondnacht', a: 'Joseph von Eichendorff', y: 1837, ask: 'Wohin würde deine Seele fliegen, wenn sie «nach Haus» flöge?',
    x: `Es war, als hätt der Himmel
Die Erde still geküsst,
Dass sie im Blütenschimmer
Von ihm nun träumen müsst.

Die Luft ging durch die Felder,
Die Ähren wogten sacht,
Es rauschten leis die Wälder,
So sternklar war die Nacht.

Und meine Seele spannte
Weit ihre Flügel aus,
Flog durch die stillen Lande,
Als flöge sie nach Haus.` },
  { id: 'wuenschelrute', t: 'Wünschelrute', a: 'Joseph von Eichendorff', y: 1835, ask: 'Welches Ding in deiner Nähe wartet auf sein Zauberwort?',
    x: `Schläft ein Lied in allen Dingen,
Die da träumen fort und fort,
Und die Welt hebt an zu singen,
Triffst du nur das Zauberwort.` },
  { id: 'erists', t: 'Er ist’s', a: 'Eduard Mörike', y: 1829, ask: 'Woran merkst du, dass etwas Neues anfängt, bevor du es siehst?',
    x: `Frühling lässt sein blaues Band
Wieder flattern durch die Lüfte;
Süße, wohlbekannte Düfte
Streifen ahnungsvoll das Land.
Veilchen träumen schon,
Wollen balde kommen.
– Horch, von fern ein leiser Harfenton!
Frühling, ja du bist’s!
Dich hab ich vernommen!` },
  { id: 'september', t: 'Septembermorgen', a: 'Eduard Mörike', y: 1827, ask: 'Was liegt bei dir noch im Nebel – und was siehst du, wenn der Schleier fällt?',
    x: `Im Nebel ruhet noch die Welt,
Noch träumen Wald und Wiesen:
Bald siehst du, wenn der Schleier fällt,
Den blauen Himmel unverstellt,
Herbstkräftig die gedämpfte Welt
In warmem Golde fließen.` },
  { id: 'haelfte', t: 'Hälfte des Lebens', a: 'Friedrich Hölderlin', y: 1804, ask: 'Zwei Strophen, zwei Hälften. In welcher stehst du gerade?',
    x: `Mit gelben Birnen hänget
Und voll mit wilden Rosen
Das Land in den See,
Ihr holden Schwäne,
Und trunken von Küssen
Tunkt ihr das Haupt
Ins heilignüchterne Wasser.

Weh mir, wo nehm ich, wenn
Es Winter ist, die Blumen, und wo
Den Sonnenschein,
Und Schatten der Erde?
Die Mauern stehn
Sprachlos und kalt, im Winde
Klirren die Fahnen.` },
  { id: 'fichtenbaum', t: 'Ein Fichtenbaum steht einsam', a: 'Heinrich Heine', y: 1823, ask: 'Wovon träumst du, das ganz anders ist als du – und dir doch gleicht?',
    x: `Ein Fichtenbaum steht einsam
Im Norden auf kahler Höh.
Ihn schläfert; mit weißer Decke
Umhüllen ihn Eis und Schnee.

Er träumt von einer Palme,
Die, fern im Morgenland,
Einsam und schweigend trauert
Auf brennender Felsenwand.` },
  { id: 'brunnen', t: 'Der römische Brunnen', a: 'Conrad Ferdinand Meyer', y: 1882, ask: '«Und jede nimmt und gibt zugleich.» Wo nimmst du nur – und wo gibst du nur?',
    x: `Aufsteigt der Strahl und fallend gießt
Er voll der Marmorschale Rund,
Die, sich verschleiernd, überfließt
In einer zweiten Schale Grund;
Die zweite gibt, sie wird zu reich,
Der dritten wallend ihre Flut,
Und jede nimmt und gibt zugleich
Und strömt und ruht.` },
  { id: 'ringe', t: 'Ich lebe mein Leben in wachsenden Ringen', a: 'Rainer Maria Rilke', y: 1899, ask: '«Aber versuchen will ich ihn.» Welchen Ring versuchst du gerade?',
    x: `Ich lebe mein Leben in wachsenden Ringen,
die sich über die Dinge ziehn.
Ich werde den letzten vielleicht nicht vollbringen,
aber versuchen will ich ihn.

Ich kreise um Gott, um den uralten Turm,
und ich kreise jahrtausendelang;
und ich weiß noch nicht: bin ich ein Falke, ein Sturm
oder ein großer Gesang.` },
  { id: 'gefunden', t: 'Gefunden', a: 'Johann Wolfgang von Goethe', y: 1813, ask: 'Was hast du gefunden, als du nichts gesucht hast?',
    x: `Ich ging im Walde
So für mich hin,
Und nichts zu suchen,
Das war mein Sinn.

Im Schatten sah ich
Ein Blümchen stehn,
Wie Sterne leuchtend,
Wie Äuglein schön.

Ich wollt es brechen,
Da sagt’ es fein:
Soll ich zum Welken
Gebrochen sein?

Ich grub’s mit allen
Den Würzlein aus,
Zum Garten trug ich’s
Am hübschen Haus.

Und pflanzt’ es wieder
Am stillen Ort;
Nun zweigt es immer
Und blüht so fort.` },
  { id: 'stadt', t: 'Die Stadt', a: 'Theodor Storm', y: 1852, ask: 'Woran hängt dein Herz, obwohl es grau ist?',
    x: `Am grauen Strand, am grauen Meer
Und seitab liegt die Stadt;
Der Nebel drückt die Dächer schwer,
Und durch die Stille braust das Meer
Eintönig um die Stadt.

Es rauscht kein Wald, es schlägt im Mai
Kein Vogel ohn Unterlass;
Die Wandergans mit hartem Schrei
Nur fliegt in Herbstesnacht vorbei,
Am Strande weht das Gras.

Doch hängt mein ganzes Herz an dir,
Du graue Stadt am Meer;
Der Jugend Zauber für und für
Ruht lächelnd doch auf dir, auf dir,
Du graue Stadt am Meer.` },
  { id: 'weltende', t: 'Weltende', a: 'Jakob van Hoddis', y: 1911, ask: 'Katastrophe und Schnupfen in einer Zeile. Was nimmst du zu ernst, was zu leicht?',
    x: `Dem Bürger fliegt vom spitzen Kopf der Hut,
In allen Lüften hallt es wie Geschrei.
Dachdecker stürzen ab und gehn entzwei
Und an den Küsten – liest man – steigt die Flut.

Der Sturm ist da, die wilden Meere hupfen
An Land, um dicke Dämme zu zerdrücken.
Die meisten Menschen haben einen Schnupfen.
Die Eisenbahnen fallen von den Brücken.` },
  { id: 'wiesel', t: 'Das ästhetische Wiesel', a: 'Christian Morgenstern', y: 1905, ask: 'Was hast du zuletzt nur «um des Reimes willen» getan – einfach, weil es schön war?',
    x: `Ein Wiesel
saß auf einem Kiesel
inmitten Bachgeriesel.

Wisst ihr,
weshalb?

Das Mondkalb
verriet es mir
im Stillen:

Das raffinier-
te Tier
tat’s um des Reimes willen.` },
  { id: 'torso', t: 'Archaïscher Torso Apollos', a: 'Rainer Maria Rilke', y: 1908, ask: 'Der letzte Satz kommt ohne Vorwarnung. Was müsstest du ändern, wenn dich etwas so ansähe?',
    x: `Wir kannten nicht sein unerhörtes Haupt,
darin die Augenäpfel reiften. Aber
sein Torso glüht noch wie ein Kandelaber,
in dem sein Schauen, nur zurückgeschraubt,

sich hält und glänzt. Sonst könnte nicht der Bug
der Brust dich blenden, und im leisen Drehen
der Lenden könnte nicht ein Lächeln gehen
zu jener Mitte, die die Zeugung trug.

Sonst stünde dieser Stein entstellt und kurz
unter der Schultern durchsichtigem Sturz
und flimmerte nicht so wie Raubtierfelle;

und bräche nicht aus allen seinen Rändern
aus wie ein Stern: denn da ist keine Stelle,
die dich nicht sieht. Du musst dein Leben ändern.` },
  { id: 'verfall', t: 'Verfall', a: 'Georg Trakl', y: 1913, ask: 'Schönheit und Vergehen im selben Bild. Was ist gerade schön, weil es nicht bleibt?',
    x: `Am Abend, wenn die Glocken Frieden läuten,
Folg ich der Vögel wundervollen Flügen,
Die lang geschart, gleich frommen Pilgerzügen,
Entschwinden in den herbstlich klaren Weiten.

Hinwandelnd durch den dämmervollen Garten
Träum ich nach ihren helleren Geschicken
Und fühl der Stunden Weiser kaum mehr rücken.
So folg ich über Wolken ihren Fahrten.

Da macht ein Hauch mich von Verfall erzittern.
Die Amsel klagt in den entlaubten Zweigen.
Es schwankt der rote Wein an rostigen Gittern,

Indes wie blasser Kinder Todesreigen
Um dunkle Brunnenränder, die verwittern,
Im Wind sich fröstelnd blaue Astern neigen.` },
  { id: 'erinnerung', t: 'Erinnerung', a: 'Johann Wolfgang von Goethe', y: 1789, ask: 'Was Gutes liegt gerade so nah, dass du es übersiehst?',
    x: `Willst du immer weiter schweifen?
Sieh, das Gute liegt so nah.
Lerne nur das Glück ergreifen,
Denn das Glück ist immer da.` },
  { id: 'ameisen', t: 'Die Ameisen', a: 'Joachim Ringelnatz', y: 1912, ask: 'Welche Reise hast du aufgegeben – weise oder zu früh?',
    x: `In Hamburg lebten zwei Ameisen,
Die wollten nach Australien reisen.
Bei Altona auf der Chaussee,
Da taten ihnen die Beine weh,
Und da verzichteten sie weise
Dann auf den letzten Teil der Reise.` },
  { id: 'eccehomo', t: 'Ecce homo', a: 'Friedrich Nietzsche', y: 1882, ask: 'Wofür brennst du – und was lässt du als Kohle zurück?',
    x: `Ja! Ich weiß, woher ich stamme!
Ungesättigt gleich der Flamme
Glühe und verzehr ich mich.
Licht wird alles, was ich fasse,
Kohle alles, was ich lasse:
Flamme bin ich sicherlich.` },
  { id: 'abendlied', t: 'Abendlied (erste Strophe)', a: 'Matthias Claudius', y: 1779, ask: 'Wann hast du zuletzt den Mond wirklich angesehen?',
    x: `Der Mond ist aufgegangen,
Die goldnen Sternlein prangen
Am Himmel hell und klar;
Der Wald steht schwarz und schweiget,
Und aus den Wiesen steiget
Der weiße Nebel wunderbar.` },
  { id: 'meeresstille', t: 'Meeresstille', a: 'Johann Wolfgang von Goethe', y: 1795, ask: 'Stillstand kann Ruhe sein oder Bedrohung. Was ist er für dich gerade?',
    x: `Tiefe Stille herrscht im Wasser,
Ohne Regung ruht das Meer,
Und bekümmert sieht der Schiffer
Glatte Fläche ringsumher.
Keine Luft von keiner Seite!
Todesstille fürchterlich!
In der ungeheuern Weite
Reget keine Welle sich.` },
];

const QUESTIONS = [
  'Wovor drückst du dich gerade – und was wäre der kleinste erste Schritt?',
  'Wann hast du zuletzt die Zeit vergessen? Was hast du da getan?',
  'Was würdest du tun, wenn du wüsstest, dass du nicht scheitern kannst?',
  'Was würdest du deinem Ich von vor fünf Jahren sagen?',
  'Welche Gewohnheit kostet dich am meisten – und was gibt sie dir dafür?',
  'Worauf wärst du in einem Jahr stolz?',
  'Was hast du heute gelernt, das du gestern noch nicht wusstest?',
  'Wem bist du dankbar und hast es nie gesagt?',
  'Was bedeutet für dich ein guter Tag – ganz konkret?',
  'Wovon willst du mehr in deinem Leben, wovon weniger?',
  'Was würdest du tun, wenn niemand zuschaut und niemand es je erfährt?',
  'Welche Überzeugung hast du in den letzten Jahren geändert?',
  'Was ist schwer, aber gut für dich?',
  'Was schiebst du auf, weil du Angst hast, es nicht gut genug zu machen?',
  'Wenn heute dein letzter gewöhnlicher Tag wäre: Was würdest du bemerken?',
  'Was macht dich neugierig, ohne dass es nützlich sein muss?',
  'Welche Frage stellst du dir zu selten?',
  'Was ist bei dir der Unterschied zwischen Ausruhen und Ausweichen?',
  'Welche Fähigkeit hättest du gern in einem Jahr? Was wäre die erste Übung?',
  'Wann warst du zuletzt richtig gelangweilt – und was kam danach?',
  'Was würde dein achtzigjähriges Ich über deinen heutigen Tag denken?',
  'Welchen Satz müsstest du öfter zu dir selbst sagen?',
  'Wofür reicht deine Geduld – und wofür nicht?',
  'Was ist genug?',
];

const WORDS = [
  ['ephemer', 'flüchtig, nur kurze Zeit bestehend'],
  ['Serendipität', 'ein glücklicher Fund, nach dem man gar nicht gesucht hat'],
  ['luzide', 'klar, einleuchtend, hellsichtig'],
  ['Kontemplation', 'versunkenes, beschauliches Nachdenken'],
  ['ambivalent', 'zwiespältig, in sich widersprüchlich'],
  ['Hybris', 'Selbstüberschätzung, Vermessenheit'],
  ['Katharsis', 'innere Reinigung durch das Durchleben starker Gefühle'],
  ['lakonisch', 'knapp und treffend, ohne Umschweife'],
  ['Resilienz', 'seelische Widerstandskraft'],
  ['sublim', 'erhaben, verfeinert; nur mit feinem Gespür wahrnehmbar'],
  ['Akribie', 'höchste Sorgfalt und Genauigkeit'],
  ['Muße', 'freie Zeit und innere Ruhe für das, was einem wichtig ist'],
  ['obsolet', 'überholt, nicht mehr gebräuchlich'],
  ['Prokrastination', 'das Aufschieben von Aufgaben, obwohl man es besser weiß'],
  ['Eudaimonie', 'gelingendes, erfülltes Leben (Aristoteles)'],
  ['stoisch', 'unerschütterlich, gleichmütig'],
  ['Kairos', 'der günstige, entscheidende Augenblick'],
  ['Weltschmerz', 'Trauer über die Unzulänglichkeit der Welt'],
  ['Saumseligkeit', 'Trägheit und Nachlässigkeit beim Erledigen'],
  ['redundant', 'überflüssig, weil mehrfach vorhanden'],
  ['Dichotomie', 'Zweiteilung in zwei gegensätzliche Bereiche'],
  ['Habitus', 'die Gesamtheit von Auftreten und Gewohnheiten eines Menschen'],
  ['Epiphanie', 'plötzliche Erkenntnis, in der einem etwas aufgeht'],
  ['kontingent', 'zufällig; möglich, aber nicht notwendig'],
];

const PROMPTS = {
  frei: [
    'Beschreibe den Raum, in dem du sitzt, als wärst du zum ersten Mal hier.',
    'Schreib einen Brief an jemanden, den es nicht mehr gibt – oder noch nicht.',
    'Ein Geruch aus deiner Kindheit. Folge ihm.',
    'Der beste Fehler, den du je gemacht hast.',
    'Beginne mit: «Niemand hatte mir gesagt, dass …»',
    'Eine Tür, durch die du nicht gegangen bist.',
    'Was das Wetter heute mit dir macht.',
    'Beschreibe eine Farbe, ohne sie zu nennen.',
    'Ein Gespräch, das du gern noch einmal führen würdest.',
    'Der Ort, an dem du am meisten du selbst bist.',
    'Schreibe über deine Hände: was sie können, was sie getan haben.',
    'Was würdest du tun mit einem Tag, den niemand zählt?',
    'Beginne mit: «Es war das Jahr, in dem …»',
    'Etwas, das du verloren hast und nicht vermisst.',
    'Ein Lied, das dich an jemanden erinnert. Wer warst du damals?',
    'Das Geräusch, das du jetzt gerade hörst – und was dahinter liegt.',
    'Eine Anleitung für etwas, das man nicht lernen kann.',
    'Wovor hast du keine Angst mehr?',
    'Erfinde einen Tag im Leben eines Fremden, den du heute gesehen hast.',
    'Zehn Sätze, die alle mit «Ich erinnere mich» beginnen.',
  ],
  tagebuch: [
    'Was war heute – in drei ehrlichen Sätzen?',
    'Was hat dich heute Energie gekostet, was hat dir welche gegeben?',
    'Was hast du heute vermieden – und warum?',
    'Drei Dinge, die heute gut waren. So konkret wie möglich.',
    'Was willst du morgen als Erstes tun – und was brauchst du dafür?',
    'Welcher Moment heute war echt?',
    'Worüber hast du dich geärgert – und was sagt das über das, was dir wichtig ist?',
    'Was würdest du heute anders machen, wenn du den Tag noch einmal hättest?',
  ],
  geschichte: [
    'Eine Frau findet in einem gebrauchten Buch einen Zettel mit ihrem eigenen Namen.',
    'Der letzte Leuchtturmwärter bekommt Besuch.',
    'Jemand wacht auf, und alle Uhren der Stadt zeigen eine andere Zeit.',
    'Zwei Fremde teilen sich bei Stromausfall einen Aufzug.',
    'Ein Kind verkauft am Straßenrand Geheimnisse – eines für fünfzig Cent.',
    'Der Zug hält an einem Bahnhof, der auf keiner Karte steht.',
    'Ein Brief kommt vierzig Jahre zu spät an.',
    'Jemand erbt einen Schlüssel, aber kein Schloss.',
    'Am Strand liegt eines Morgens ein Klavier.',
    'Der Nachtportier weiß etwas über jeden Gast – außer über einen.',
  ],
  gedicht: [
    'Ein Gedicht über das Licht in deinem Zimmer – jetzt, in diesem Moment.',
    'Vier Zeilen über etwas, das du heute fast übersehen hättest.',
    'Schreib über Warten.',
    'Ein Gedicht, in dem jede Zeile mit «Vielleicht» beginnt.',
    'Beschreibe eine Jahreszeit durch ein einziges Ding.',
    'Ein Gedicht an dein Ich in zehn Jahren.',
    'Nur was du gerade siehst und hörst. Kein Gefühl benennen.',
    'Ein Gedicht ohne den Buchstaben E.',
  ],
};

const EXPERIMENTS = [
  ['Das Schiff des Theseus', 'Planke für Planke wird ein Schiff erneuert, bis kein altes Teil mehr übrig ist. Ist es noch dasselbe Schiff? Und du – nach all den Jahren, in denen sich fast jede Zelle erneuert hat?'],
  ['Die Erlebnismaschine', 'Eine Maschine garantiert dir ein perfektes Leben – als Simulation, die sich völlig echt anfühlt. Du würdest nie merken, dass sie nicht echt ist. Steigst du ein? Was sagt deine Antwort darüber, was dir wirklich wichtig ist?'],
  ['Der Schleier des Nichtwissens', 'Du darfst die Regeln einer Gesellschaft entwerfen – weißt aber nicht, als wer du darin geboren wirst: reich oder arm, gesund oder krank. Welche Regeln wählst du?'],
  ['Das Trolley-Problem', 'Eine Straßenbahn rast auf fünf Menschen zu. Du kannst eine Weiche umlegen – dann stirbt einer statt fünf. Tust du es? Und wenn du dafür jemanden von einer Brücke stoßen müsstest?'],
  ['Marys Zimmer', 'Mary weiß alles, was die Physik über Farben weiß, hat aber ihr Leben in einem schwarz-weißen Raum verbracht. Lernt sie etwas Neues, wenn sie zum ersten Mal Rot sieht?'],
  ['Das chinesische Zimmer', 'Jemand sitzt in einem Raum und beantwortet chinesische Fragen nur nach einem Regelbuch, ohne ein Wort zu verstehen. Von außen wirkt es wie Verstehen. Ist es das? Was ist dann Verstehen?'],
  ['Der Ring des Gyges', 'Ein Ring macht dich unsichtbar. Niemand könnte dich je für etwas belangen. Wärst du noch derselbe Mensch? Was würdest du als Erstes tun?'],
  ['Die ewige Wiederkunft', 'Stell dir vor, du müsstest dein Leben genau so, wie es ist, unendlich oft wieder leben – jeden Tag, auch den heutigen. Wäre das ein Fluch oder das Größte? Was würdest du ab morgen ändern?'],
  ['Der Teleporter', 'Ein Gerät scannt dich, zerstört dich hier und baut dich auf dem Mars Atom für Atom wieder auf – mit allen Erinnerungen. Bist du gereist oder gestorben?'],
  ['Platons Höhle', 'Menschen sitzen ihr Leben lang gefesselt in einer Höhle und sehen nur Schatten an der Wand. Sie halten die Schatten für die Welt. Was sind deine Schatten? Und wer oder was könnte dich umdrehen?'],
  ['Buridans Esel', 'Ein Esel steht genau zwischen zwei gleich großen Heuhaufen – und verhungert, weil er sich nicht entscheiden kann. Wo in deinem Leben stehst du zwischen zwei Heuhaufen?'],
  ['Das Haufen-Paradox', 'Ein Sandkorn ist kein Haufen. Zwei auch nicht. Ab wann wird es einer? Und ab wie vielen aufgeschobenen Tagen wird aus «später» ein «nie»?'],
];

const LIFE = [
  'Geh zehn Minuten ohne Handy raus. Notiere danach drei Dinge, die dir aufgefallen sind.',
  'Räum eine einzige Fläche komplett frei – Schreibtisch, Regalbrett oder Nachttisch.',
  'Schreib jemandem, an den du lange nicht gedacht hast, eine ehrliche Nachricht.',
  'Koch oder bereite etwas zu, das du noch nie gemacht hast.',
  'Zeichne fünf Minuten lang einen Gegenstand vor dir – ohne Radiergummi.',
  'Zwanzig Kniebeugen, zehn Liegestütze oder zwei Minuten Dehnen. Jetzt gleich.',
  'Trink ein Glas Wasser und schau drei Minuten aus dem Fenster. Nur schauen.',
  'Lies zehn Seiten in einem echten Buch.',
  'Erledige die eine Sache, die du seit Tagen vor dir herschiebst – oder nur ihre ersten fünf Minuten.',
  'Hör ein ganzes Album am Stück, ohne nebenbei etwas anderes zu tun.',
  'Schreib mit der Hand eine halbe Seite: Was will ich diese Woche wirklich?',
  'Lern etwas mit den Händen: einen Knoten, einen Papierflieger, einen Kartentrick.',
  'Ruf jemanden an, statt zu schreiben.',
  'Geh einen Weg, den du noch nie gegangen bist.',
  'Sitz fünf Minuten still und zähle deine Atemzüge bis zehn – immer wieder.',
  'Sortiere zehn Dinge aus, die du nicht mehr brauchst.',
  'Lern die Namen von drei Bäumen, Vögeln oder Sternbildern in deiner Umgebung.',
  'Iss eine Mahlzeit ohne Bildschirm.',
  'Leg dein Handy für sechzig Minuten in ein anderes Zimmer.',
  'Sing oder summ ein Lied komplett durch – auswendig.',
  'Mach eine Sache heute langsamer als sonst. Absichtlich.',
];

const DECKS = [
  { id: 'denkfehler', name: 'Denkfehler', about: 'Kognitive Verzerrungen erkennen – auch die eigenen.', cards: [
    ['Bestätigungsfehler', 'Wir suchen und glauben bevorzugt, was unsere Meinung stützt.'],
    ['Ankereffekt', 'Eine zuerst genannte Zahl beeinflusst spätere Schätzungen – selbst wenn sie zufällig ist.'],
    ['Sunk-Cost-Falle', 'Wir halten an etwas fest, weil wir schon viel investiert haben – nicht, weil es sich noch lohnt.'],
    ['Planungsfehlschluss', 'Wir unterschätzen systematisch, wie lange Aufgaben dauern.'],
    ['Gegenwartspräferenz', 'Die kleine Belohnung jetzt schlägt die große später – der Motor des Aufschiebens.'],
    ['Verfügbarkeitsheuristik', 'Was uns leicht einfällt, halten wir für häufiger oder wahrscheinlicher.'],
    ['Dunning-Kruger-Effekt', 'Wer wenig kann, überschätzt sich oft; wer viel kann, unterschätzt sich eher.'],
    ['Rückschaufehler', 'Im Nachhinein scheint alles vorhersehbar gewesen zu sein.'],
    ['Halo-Effekt', 'Eine hervorstechende Eigenschaft überstrahlt das Gesamturteil über einen Menschen.'],
    ['Survivorship Bias', 'Wir sehen nur die Erfolgreichen und ziehen daraus falsche Schlüsse.'],
    ['Fundamentaler Attributionsfehler', 'Das Verhalten anderer erklären wir mit ihrem Charakter, unser eigenes mit den Umständen.'],
    ['Verlustaversion', 'Verluste schmerzen deutlich stärker, als gleich große Gewinne freuen.'],
    ['Framing-Effekt', 'Dieselbe Information wirkt anders, je nachdem, wie sie formuliert ist.'],
    ['Spielerfehlschluss', 'Der Glaube, nach fünfmal Rot sei Schwarz «fällig» – der Zufall hat kein Gedächtnis.'],
    ['Status-quo-Verzerrung', 'Wir bevorzugen den jetzigen Zustand, auch wenn eine Änderung besser wäre.'],
    ['Zeigarnik-Effekt', 'Angefangenes bleibt im Kopf präsenter als Erledigtes – darum hilft es, einfach anzufangen.'],
  ] },
  { id: 'stilmittel', name: 'Stilmittel', about: 'Das Handwerkszeug der Dichtung.', cards: [
    ['Metapher', 'Bildhafter Ausdruck ohne «wie».\nBeispiel: das Meer der Zeit'],
    ['Vergleich', 'Zwei Dinge verbunden mit «wie» oder «als ob».\nBeispiel: stark wie ein Löwe'],
    ['Personifikation', 'Dinge oder Begriffe handeln wie Menschen.\nBeispiel: Die Sonne lacht.'],
    ['Alliteration', 'Gleicher Anlaut aufeinanderfolgender Wörter.\nBeispiel: Milch macht müde Männer munter.'],
    ['Anapher', 'Wiederholung am Anfang von Versen oder Sätzen.\nBeispiel: Wer jetzt kein Haus hat … / Wer jetzt allein ist …'],
    ['Epipher', 'Wiederholung am Ende von Versen oder Sätzen.\nBeispiel: Ich fordere Moral, du lebst Moral.'],
    ['Enjambement', 'Zeilensprung: Der Satz läuft über das Versende hinaus.\nBeispiel: … Aber / sein Torso glüht noch …'],
    ['Oxymoron', 'Verbindung zweier Gegensätze.\nBeispiel: beredtes Schweigen, bittersüß'],
    ['Hyperbel', 'Starke Übertreibung.\nBeispiel: todmüde, ein Meer von Tränen'],
    ['Euphemismus', 'Beschönigung.\nBeispiel: entschlafen statt sterben'],
    ['Ellipse', 'Auslassung von Satzteilen.\nBeispiel: Je früher, desto besser.'],
    ['Chiasmus', 'Überkreuzstellung.\nBeispiel: Die Kunst ist lang, und kurz ist unser Leben.'],
    ['Synästhesie', 'Vermischung verschiedener Sinne.\nBeispiel: schreiendes Rot, warme Töne'],
    ['Onomatopoesie', 'Lautmalerei.\nBeispiel: Es knistert, zischt und summt.'],
    ['Antithese', 'Gegenüberstellung von Gegensätzen.\nBeispiel: Der Geist ist willig, aber das Fleisch ist schwach.'],
    ['Klimax', 'Steigerung in Stufen.\nBeispiel: Ich kam, ich sah, ich siegte.'],
    ['Paradoxon', 'Scheinbarer Widerspruch mit tieferem Sinn.\nBeispiel: Ich weiß, dass ich nichts weiß.'],
  ] },
  { id: 'woerter', name: 'Schöne Wörter', about: 'Wortschatz, der Gedanken schärft.', cards: WORDS },
  { id: 'hauptstaedte', name: 'Hauptstädte', about: 'Die, bei denen man zögert.', cards: [
    ['Australien', 'Canberra'], ['Kanada', 'Ottawa'], ['Brasilien', 'Brasília'], ['Türkei', 'Ankara'], ['Schweiz', 'Bern (Bundesstadt)'],
    ['Neuseeland', 'Wellington'], ['Marokko', 'Rabat'], ['Nigeria', 'Abuja'], ['Vietnam', 'Hanoi'], ['Myanmar', 'Naypyidaw'],
    ['Kasachstan', 'Astana'], ['Pakistan', 'Islamabad'], ['Tansania', 'Dodoma'], ['Elfenbeinküste', 'Yamoussoukro'], ['Slowakei', 'Bratislava'],
    ['Slowenien', 'Ljubljana'], ['Lettland', 'Riga'], ['Litauen', 'Vilnius'], ['Estland', 'Tallinn'], ['Mongolei', 'Ulaanbaatar'],
    ['Kolumbien', 'Bogotá'], ['Kenia', 'Nairobi'], ['Äthiopien', 'Addis Abeba'], ['Usbekistan', 'Taschkent'], ['Island', 'Reykjavík'],
    ['Malta', 'Valletta'], ['Ecuador', 'Quito'], ['Uruguay', 'Montevideo'], ['Jordanien', 'Amman'], ['Nepal', 'Kathmandu'],
  ] },
  { id: 'morse', name: 'Morsecode', about: 'Ein Alphabet aus kurz und lang.', mono: true, cards: [
    ['A', '· –'], ['B', '– · · ·'], ['C', '– · – ·'], ['D', '– · ·'], ['E', '·'], ['F', '· · – ·'], ['G', '– – ·'], ['H', '· · · ·'], ['I', '· ·'],
    ['J', '· – – –'], ['K', '– · –'], ['L', '· – · ·'], ['M', '– –'], ['N', '– ·'], ['O', '– – –'], ['P', '· – – ·'], ['Q', '– – · –'], ['R', '· – ·'],
    ['S', '· · ·'], ['T', '–'], ['U', '· · –'], ['V', '· · · –'], ['W', '· – –'], ['X', '– · · –'], ['Y', '– · – –'], ['Z', '– – · ·'],
  ] },
  { id: 'nato', name: 'Buchstabieralphabet', about: 'International: Alfa, Bravo, Charlie …', cards: [
    ['A', 'Alfa'], ['B', 'Bravo'], ['C', 'Charlie'], ['D', 'Delta'], ['E', 'Echo'], ['F', 'Foxtrot'], ['G', 'Golf'], ['H', 'Hotel'], ['I', 'India'],
    ['J', 'Juliett'], ['K', 'Kilo'], ['L', 'Lima'], ['M', 'Mike'], ['N', 'November'], ['O', 'Oscar'], ['P', 'Papa'], ['Q', 'Quebec'], ['R', 'Romeo'],
    ['S', 'Sierra'], ['T', 'Tango'], ['U', 'Uniform'], ['V', 'Victor'], ['W', 'Whiskey'], ['X', 'X-ray'], ['Y', 'Yankee'], ['Z', 'Zulu'],
  ] },
];

const PATHS = [
  { id: 'loci', name: 'Gedächtnispalast', about: 'Die Loci-Methode: Merken wie die Gedächtnissportler.', steps: [
    ['Den Palast wählen', 'Nimm einen Ort, den du blind kennst – deine Wohnung. Lege zehn feste Stationen in fester Reihenfolge fest (Tür, Garderobe, Spiegel …). Geh sie im Kopf dreimal vorwärts und einmal rückwärts durch.'],
    ['Bilder bauen', 'Schreib eine Liste mit zehn Dingen. Stelle jedes Ding übertrieben, bewegt und absurd an eine Station. Je seltsamer das Bild, desto länger hält es. Leg die Liste weg und geh den Palast ab.'],
    ['Abrufen am nächsten Tag', 'Geh ohne Liste durch deinen Palast. Wie viele der zehn sind noch da? Baue schwache Bilder neu – größer, lauter, verrückter.'],
    ['Zahlen als Formen', 'Lerne: 0 Ei, 1 Kerze, 2 Schwan, 3 Dreizack, 4 Segelboot, 5 Haken, 6 Elefantenrüssel, 7 Fahne, 8 Schneemann, 9 Luftballon. Merke dir damit eine zehnstellige Zahl im Palast.'],
    ['Der Ernstfall', 'Lerne die erste Strophe eines Gedichts (Poesie → Auswendig): ein Bild pro Zeile, eine Station pro Bild.'],
  ] },
  { id: 'rechnen', name: 'Kopfrechnen-Tricks', about: 'Fünf Abkürzungen, die sofort wirken.', steps: [
    ['Mal 11', '11 × 36: Schreib 3 und 6 auseinander und setz ihre Summe in die Mitte → 3 | 9 | 6 = 396. Ist die Summe zweistellig, gibt es einen Übertrag (11 × 78 = 7 | 15 | 8 → 858). Rechne zehn Aufgaben.'],
    ['Quadrate auf 5', '65²: Zehnerziffer mal nächste Zahl (6 × 7 = 42), dann 25 anhängen → 4225. Rechne 15², 25², … bis 95².'],
    ['Mal 5 durch Halbieren', '5 × 68 = die Hälfte von 68 mal 10 = 340. Rechne zehn Aufgaben mit geraden und ungeraden Zahlen.'],
    ['Prozente umdrehen', '8 % von 50 ist dasselbe wie 50 % von 8 = 4. Such dir fünf Beispiele, bei denen Umdrehen leichter ist.'],
    ['Von links rechnen', '47 + 38: erst 40 + 30 = 70, dann 7 + 8 = 15 → 85. Danach: ein Sprint unter Denken → Kopfrechnen.'],
  ] },
  { id: 'zeichnen', name: 'Sehen lernen (Zeichnen)', about: 'Papier, Stift, fünf Übungen. Offline.', steps: [
    ['Blindkontur', 'Fünf Minuten: Zeichne deine Hand, ohne aufs Blatt zu schauen. Der Stift folgt nur dem Auge. Das Ergebnis darf schief sein – es geht ums Sehen.'],
    ['Negativraum', 'Zeichne einen Stuhl, indem du nur die Zwischenräume zeichnest – die Formen der Luft zwischen den Beinen und Streben.'],
    ['Dreißig-Sekunden-Gesten', 'Zehn Skizzen, je 30 Sekunden: Gegenstände, Menschen, Tiere. Nur die große Bewegung, keine Details.'],
    ['Licht und Schatten', 'Ein Ei oder eine Tasse, eine Lichtquelle. Nur drei Tonwerte: hell, mittel, dunkel.'],
    ['Ein Alltagsding', 'Zwanzig Minuten, ein Gegenstand, so genau du kannst. Starte dafür eine Fokus-Sitzung.'],
  ] },
  { id: 'aufmerksamkeit', name: 'Aufmerksamkeit zurückholen', about: 'Die Spanne wächst wie ein Muskel: durch Reiz und Pause.', steps: [
    ['Atem zählen', 'Fünf Minuten: Zähle Ausatmungen von eins bis zehn. Wenn du abschweifst – und das wirst du –, fang freundlich wieder bei eins an. Das Zurückkehren ist die Übung.'],
    ['Eine Sache', 'Trink einen Tee oder Kaffee und tu dabei nichts anderes. Kein Bildschirm, keine Musik. Nur das.'],
    ['Langes Lesen', 'Zwanzig Minuten Buch, Handy in einem anderen Raum. Jedes Abschweifen: ein Strich auf einem Zettel. Zähl am Ende.'],
    ['Langeweile aushalten', 'Zehn Minuten nichts tun. Kein Handy, kein Buch, keine Musik. Schreib danach auf, was in dir vorging.'],
    ['Die tiefe Stunde', 'Sechzig Minuten Fokus an einem einzigen Vorhaben. Parke jede Ablenkung auf dem Zettel, statt ihr zu folgen.'],
  ] },
];

const FORMS = [
  { id: 'haiku', name: 'Haiku', about: 'Drei Zeilen mit 5, 7 und 5 Silben. Ein Augenblick, meist aus der Natur, ohne Erklärung.', ex: 'Erster Schnee am Dach.\nDie Krähe schüttelt sich kurz,\ndann wird es ganz still.', lines: 3, syl: [5, 7, 5] },
  { id: 'elfchen', name: 'Elfchen', about: 'Elf Wörter auf fünf Zeilen: 1 – 2 – 3 – 4 – 1. Vom Ding zum Gedanken zum Schlusswort.', ex: 'Regen\nam Fenster\nzeichnet langsam Wege\nich sehe ihnen nach\nStille', lines: 5, wc: [1, 2, 3, 4, 1] },
  { id: 'akrostichon', name: 'Akrostichon', about: 'Die Anfangsbuchstaben der Zeilen ergeben, von oben nach unten gelesen, ein Wort.', ex: 'Feuer fängt klein an\nUnd wartet nicht auf Wind\nNur ein Atemzug\nKaum zu sehen\nEndlich Licht', acro: true },
  { id: 'vierzeiler', name: 'Vierzeiler', about: 'Vier Zeilen mit Reim – als Kreuzreim (a b a b) oder Paarreim (a a b b).', ex: 'Der Morgen kommt auf leisen Sohlen,\ndie Stadt liegt still, das Licht ist neu.\nWas gestern war, ist nicht zu holen –\nich bleibe meinem Vorsatz treu.', lines: 4, rhyme: true },
  { id: 'sonett', name: 'Sonett', about: 'Vierzehn Zeilen: zwei Vierzeiler, zwei Dreizeiler. These, Gegenthese, Wendung.', ex: '', lines: 14 },
  { id: 'frei', name: 'Freier Vers', about: 'Kein Reim, kein Metrum – nur Zeilenbrüche, die atmen. Dafür mit einer Einschränkung, die dich zwingt, genau hinzusehen.', ex: '', free: true },
];
