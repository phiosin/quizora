/** UI texts (screens), keyed by the English text. Placeholders like {n} must be kept. */
export const de: Record<string, string> = {
  "Everything is fine": "Alles ist okay",
  "Image quiz": "Bilderquiz",
  "That was your last heart: run over. You reached {level}.": "Das war dein letztes Herz: Lauf vorbei. Du bist bis {level} gekommen.",
  "Your unlocked games stay. The next run starts at Bronze with 3 hearts.": "Deine freigeschalteten Spiele bleiben. Der nächste Lauf startet bei Bronze mit 3 Herzen.",
  "You lost a heart. The boss rolls its form again, and gets a little weaker.": "Du hast ein Herz verloren. Der Boss würfelt seine Form neu und wird etwas schwächer.",
  "▶ Start a new run": "▶ Neuen Lauf starten",
  "{n} of {max} hearts left": "{n} von {max} Herzen übrig",
  "Run {n}": "Lauf {n}",
  "Last run: you reached {level}. Unlocked games stay with you.": "Letzter Lauf: bis {level}. Freigeschaltete Spiele bleiben dir.",
  // Match: round types
  'name it': 'benennen',
  'find it': 'finden',
  quiz: 'Quiz',
  timeline: 'Zeitstrahl',
  route: 'Route',
  cascade: 'Kaskade',
  music: 'Musik',

  // Match: general
  'Loading…': 'Lädt…',
  'No duel found': 'Kein Duell gefunden',
  'Check the code “{code}”: maybe a typo?': 'Prüf den Code „{code}“: vielleicht ein Tippfehler?',
  'Try another code': 'Anderen Code probieren',
  'Old duel': 'Altes Duell',
  'This duel was set up with the old veto rules. Please open a new game.':
    'Dieses Duell nutzt noch die alten Veto-Regeln. Bitte eröffne ein neues Spiel.',
  'Open a game': 'Spiel eröffnen',
  '← Menu': '← Menü',
  VS: 'VS',
  'waiting…': 'wartet…',

  // Lobby
  'Quizora duel': 'Quizora-Duell',
  'Duel me on Quizora! Code: {code}': 'Fordere mich auf Quizora heraus! Code: {code}',
  'Your game is open': 'Dein Spiel ist offen',
  "It shows up under Open games on everyone's menu. The first person to join plays you.":
    'Es erscheint bei allen im Menü unter „Offene Spiele“. Wer zuerst beitritt, spielt gegen dich.',
  'Or send a friend the code': 'Oder schick einem Freund den Code',
  '📤 Share link': '📤 Link teilen',
  '✓ Copied': '✓ Kopiert',
  '🔗 Copy link': '🔗 Link kopieren',
  'Code copied': 'Code kopiert',
  Lobby: 'Lobby',
  'Stay on this screen: if you leave, your game disappears from the list.':
    'Bleib auf dieser Seite: Wenn du sie verlässt, verschwindet dein Spiel aus der Liste.',
  'Starting with': 'Start mit',

  // Join view
  '{name} challenged you!': '{name} hat dich herausgefordert!',
  Player: 'Spieler',
  'Someone else already joined this duel.': 'Jemand anderes ist diesem Duell schon beigetreten.',
  '{name} challenges you!': '{name} fordert dich heraus!',
  Arcade: 'Arcade',
  'After joining you each add one category of your choice.':
    'Nach dem Beitreten fügt ihr beide je eine Kategorie eurer Wahl hinzu.',
  'Joining…': 'Trete bei…',
  '⚔️ Join duel': '⚔️ Duell beitreten',

  // Rules
  '✓ Ready': '✓ Bereit',
  'How this duel works': 'So läuft das Duell',
  'Arcade:': 'Arcade:',
  "a Chrono order, a Border Hop, a trivia mix and one more geography game, in random order. First you each veto one trivia topic you don't want ({n} seconds).":
    'ein Zeitstrahl, ein Grenzhüpfer, ein Wissensmix und noch ein Geografie-Spiel, in zufälliger Reihenfolge. Zuerst legt ihr beide ein Veto gegen ein Wissensthema ein, das ihr nicht wollt ({n} Sekunden).',
  'Pick:': 'Auswahl:',
  '{n} seconds per pick, or a random one is added.': '{n} Sekunden pro Auswahl, sonst wird eine zufällige hinzugefügt.',
  'Both of you get exactly the same questions.': 'Ihr bekommt beide genau dieselben Fragen.',
  'Play whenever you like, but each round only once: as soon as you press Start, it counts.':
    'Spiel, wann du willst, aber jede Runde nur einmal: Sobald du auf Start tippst, zählt sie.',
  'Maps:': 'Karten:',
  'type the names (English, German or Spanish, one wrong letter is fine) or tap the place. Wrong guesses cost points, finishing fast earns a bonus.':
    'tippe die Namen ein (Deutsch, Englisch oder Spanisch, ein falscher Buchstabe ist okay) oder tippe auf den Ort. Falsche Antworten kosten Punkte, wer schnell fertig ist, bekommt einen Bonus.',
  'Quizzes:': 'Quiz:',
  'faster right answers score more.': 'schnellere richtige Antworten bringen mehr Punkte.',
  'Chrono order:': 'Zeitstrahl:',
  'drag events onto the timeline.': 'zieh Ereignisse auf den Zeitstrahl.',
  'Border Hop:': 'Grenzhüpfer:',
  'name the countries that join two countries over land.': 'nenne die Länder, die zwei Länder über Land verbinden.',
  "You only see your opponent's score for a round after playing it yourself. Most points wins!":
    'Die Punkte deines Gegners für eine Runde siehst du erst, wenn du sie selbst gespielt hast. Die meisten Punkte gewinnen!',
  'Waiting for {name} to get ready…': 'Warte, bis {name} bereit ist…',
  "✋ I'm ready": '✋ Ich bin bereit',
  'nothing is random: you take turns picking {n} category each, {host} first.':
    'nichts ist zufällig: Ihr wählt abwechselnd je {n} Kategorie, {host} fängt an.',
  'nothing is random: you take turns picking {n} categories each, {host} first.':
    'nichts ist zufällig: Ihr wählt abwechselnd je {n} Kategorien, {host} fängt an.',
  'the match starts with {n} random category. Then {host} adds one of their choice, then {guest}.':
    'das Match beginnt mit {n} zufälligen Kategorie. Dann fügt {host} eine nach Wahl hinzu, danach {guest}.',
  'the match starts with {n} random categories. Then {host} adds one of their choice, then {guest}.':
    'das Match beginnt mit {n} zufälligen Kategorien. Dann fügt {host} eine nach Wahl hinzu, danach {guest}.',
  '{n} round': '{n} Runde',
  '{n} rounds': '{n} Runden',

  // Pick phase
  'your pick': 'deine Wahl',
  "{name}'s pick": 'Wahl von {name}',
  random: 'zufällig',
  'The match · {done}/{total} rounds': 'Das Match · {done}/{total} Runden',
  'Your pick…': 'Deine Wahl…',
  "{name}'s pick…": 'Wahl von {name}…',
  'Next pick…': 'Nächste Wahl…',
  'Pick a category!': 'Wähl eine Kategorie!',
  '{name} is picking…': '{name} wählt…',
  'Tap the category you want to add. If time runs out, a random one is added.':
    'Tippe auf die Kategorie, die du hinzufügen willst. Läuft die Zeit ab, kommt eine zufällige dazu.',
  '{name} seems away, picking a random one…': '{name} scheint weg zu sein, eine zufällige wird gewählt…',
  'Wait for {name} to choose.': 'Warte, bis {name} gewählt hat.',
  'Preparing questions…': 'Fragen werden vorbereitet…',
  'Try again': 'Nochmal versuchen',
  'Getting the {n} rounds ready': 'Die {n} Runden werden vorbereitet',
  'Code: {code}': 'Code: {code}',
  'Add {name}?': '{name} hinzufügen?',
  Back: 'Zurück',
  '✓ Add it': '✓ Hinzufügen',

  // Scoreboard
  You: 'Du',
  'After round {n} of {total}': 'Nach Runde {n} von {total}',
  Opponent: 'Gegner',
  "{name} hasn't played round {n} yet.": '{name} hat Runde {n} noch nicht gespielt.',
  '🏆 You won!': '🏆 Du hast gewonnen!',
  '🤝 Draw!': '🤝 Unentschieden!',
  '😅 {name} won': '😅 {name} hat gewonnen',
  'Round {n}': 'Runde {n}',
  '▶ Play round {n}': '▶ Runde {n} spielen',
  "You're done! Waiting for {name}…": 'Du bist fertig! Warte auf {name}…',
  '⚔️ New duel': '⚔️ Neues Duell',
  'Forfeit this duel? Your remaining rounds count as 0 points.':
    'Duell aufgeben? Deine restlichen Runden zählen 0 Punkte.',
  '🏳️ Forfeit duel': '🏳️ Duell aufgeben',
  "This duel already has two players. You're watching.": 'Dieses Duell hat schon zwei Spieler. Du schaust zu.',

  // Arcade veto
  nothing: 'nichts',
  'Building your arcade game…': 'Dein Arcade-Spiel wird gebaut…',
  'Your veto: {veto}.': 'Dein Veto: {veto}.',
  "{name}'s veto: {veto}.": 'Veto von {name}: {veto}.',
  '🚫 Veto a trivia topic': '🚫 Veto gegen ein Wissensthema',
  'Waiting for {name}…': 'Warte auf {name}…',
  "One round is a trivia mix. Veto the topic you're worst at: no questions will come from it (for both of you).":
    'Eine Runde ist ein Wissensmix. Leg ein Veto gegen dein schwächstes Thema ein: Daraus kommen dann keine Fragen (für euch beide).',
  'Veto {name}': 'Veto gegen {name}',
  'No veto': 'Kein Veto',
  '{name} has chosen.': '{name} hat gewählt.',
  '{name} is choosing…': '{name} wählt…',

  // New match
  'Rising ↗ {a}→{b}': 'Steigend ↗ {a}→{b}',
  '← Back': '← Zurück',
  'Online game': 'Online-Spiel',
  'Your game shows up under Open games for everyone. The first to join plays you.':
    'Dein Spiel erscheint bei allen unter „Offene Spiele“. Wer zuerst beitritt, spielt gegen dich.',
  'A random mix of {n} games. Just pick a level.': 'Ein zufälliger Mix aus {n} Spielen. Wähl einfach ein Level.',
  Custom: 'Eigenes',
  'You and your opponent pick the categories.': 'Du und dein Gegner wählt die Kategorien.',
  Level: 'Level',
  '1 · Length': '1 · Länge',
  'Fair: nothing random. You each pick 2 categories, taking turns.':
    'Fair: nichts Zufälliges. Ihr wählt abwechselnd je 2 Kategorien.',
  '{n} random category, then you each pick 1.': '{n} zufällige Kategorie, dann wählt ihr je 1.',
  '{n} random categories, then you each pick 1.': '{n} zufällige Kategorien, dann wählt ihr je 1.',
  '2 · Difficulty': '2 · Schwierigkeit',
  '3 · Starting category': '3 · Startkategorie',
  '3 · Starting categories': '3 · Startkategorien',
  '🎲 Reroll ({n})': '🎲 Neu würfeln ({n})',
  'Picked at random. Once your opponent joins, you each add one category of your choice, so the match has {n} rounds.':
    'Zufällig gewählt. Sobald dein Gegner beitritt, fügt ihr je eine Kategorie eurer Wahl hinzu, also hat das Match {n} Runden.',
  'Creating…': 'Wird erstellt…',
  'Open game': 'Spiel eröffnen',

  // Join
  'Join a duel': 'Duell beitreten',
  'Enter the code your friend sent you (e.g. {code}), or paste the link.':
    'Gib den Code ein, den dir dein Freund geschickt hat (z. B. {code}), oder füge den Link ein.',
  Join: 'Beitreten',

  // Play
  'Could not save your score: {error}': 'Dein Ergebnis konnte nicht gespeichert werden: {error}',
  'Round {n} of {total}': 'Runde {n} von {total}',

  // Match status
  'Waiting for opponent': 'Warte auf Gegner',
  Open: 'Offen',
  'Picking…': 'Auswahl…',
  'You won!': 'Gewonnen!',
  'You lost': 'Verloren',
  Draw: 'Unentschieden',
  'Your turn': 'Du bist dran',
  'Their turn': 'Gegner ist dran',

  // Limits / backend
  'You already have an open game waiting for an opponent.': 'Du hast schon ein offenes Spiel, das auf einen Gegner wartet.',
  'You already have {n} duels going. Finish or forfeit one first.':
    'Du hast schon {n} laufende Duelle. Beende oder gib zuerst eins auf.',
  'Code already in use': 'Code wird schon verwendet',
  "🔊 You can both play sound, so a music round is possible.": "🔊 Ihr könnt beide Ton abspielen, also ist eine Musikrunde möglich.",
  "🔇 Not both of you can play sound: no music rounds.": "🔇 Nicht ihr beide könnt Ton abspielen: keine Musikrunden.",
  "🎧 Can you play sound right now?": "🎧 Kannst du gerade Ton abspielen?",
  "🔊 Yes": "🔊 Ja",
  "🔇 No": "🔇 Nein",
  "Answer the sound question first": "Beantworte zuerst die Ton-Frage",
  "🌱 Could do better": "🌱 Da geht noch mehr",
  "🌱 A tough one": "🌱 Harte Nuss",
  "🌱 Next time!": "🌱 Nächstes Mal!",
  "👍 Not bad": "👍 Nicht schlecht",
  "👍 Solid effort": "👍 Solide",
  "👍 Getting there": "👍 Wird schon",
  "🔥 Great round": "🔥 Starke Runde",
  "🔥 Strong stuff": "🔥 Richtig gut",
  "🔥 Very nice!": "🔥 Sehr schön!",
  "🌟 Perfect!": "🌟 Perfekt!",
  "🌟 Flawless!": "🌟 Fehlerfrei!",
  "🌟 Nailed it!": "🌟 Volltreffer!",
  "Brilliant game!": "Grandioses Spiel!",
  "Great game!": "Starkes Spiel!",
  "Good game!": "Gutes Spiel!",
  "Keep at it!": "Dranbleiben!",
  "Game over!": "Spiel vorbei!",
  "points in total": "Punkte insgesamt",
  "of {n} on the {level} Arcade high score list": "von {n} in der Arcade-Bestenliste ({level})",
  "🏆 You beat {name} ({a} : {b})!": "🏆 Du hast {name} geschlagen ({a} : {b})!",
  "😅 {name} won ({a} : {b})": "😅 {name} hat gewonnen ({a} : {b})",
  "🤝 Draw with {name}!": "🤝 Unentschieden gegen {name}!",
  "⏳ {name} is still playing. You’ll see who won soon.": "⏳ {name} spielt noch. Bald siehst du, wer gewonnen hat.",
  "📣 Enjoying Quizora? Tell your friends!": "📣 Gefällt dir Quizora? Erzähl es deinen Freunden!",
  "📤 Share with friends": "📤 Mit Freunden teilen",
  "See the details": "Details ansehen",
  "Tap to skip": "Tippen zum Überspringen",
  "🏁 Show the summary": "🏁 Zusammenfassung zeigen",
  "Duel": "Duell",
  "I just scored {n} points in the Arcade ({level}). Can you beat that?": "Ich habe gerade {n} Punkte im Arcade ({level}) geholt. Schaffst du mehr?",
  "I found this great trivia game: Quizora! Maps, timelines, music and duels with friends. Free, no ads. Play it yourself:": "Ich hab ein super Quizspiel gefunden: Quizora! Karten, Zeitstrahlen, Musik und Duelle mit Freunden. Kostenlos, ohne Werbung. Spiel selbst:",
  "🏆 View the high score list": "🏆 Bestenliste ansehen",
  "{level} Arcade high scores": "Arcade-Bestenliste: {level}",
  "Place {rank} of {n} games at this level": "Platz {rank} von {n} Spielen auf diesem Level",
  "solo": "solo",
  "duel": "Duell",
  "this game": "dieses Spiel",
  "Close": "Schließen",
};

export const es: Record<string, string> = {
  "Everything is fine": "Todo me vale",
  "Image quiz": "Quiz de imágenes",
  "That was your last heart: run over. You reached {level}.": "Era tu último corazón: partida terminada. Llegaste hasta {level}.",
  "Your unlocked games stay. The next run starts at Bronze with 3 hearts.": "Tus juegos desbloqueados se quedan. La próxima partida empieza en Bronce con 3 corazones.",
  "You lost a heart. The boss rolls its form again, and gets a little weaker.": "Has perdido un corazón. El jefe vuelve a tirar su forma y se debilita un poco.",
  "▶ Start a new run": "▶ Empezar una nueva partida",
  "{n} of {max} hearts left": "Quedan {n} de {max} corazones",
  "Run {n}": "Partida {n}",
  "Last run: you reached {level}. Unlocked games stay with you.": "Última partida: llegaste hasta {level}. Los juegos desbloqueados se quedan.",
  // Match: round types
  'name it': 'nómbralo',
  'find it': 'encuéntralo',
  quiz: 'quiz',
  timeline: 'cronología',
  route: 'ruta',
  cascade: 'cascada',
  music: 'música',

  // Match: general
  'Loading…': 'Cargando…',
  'No duel found': 'No se encontró el duelo',
  'Check the code “{code}”: maybe a typo?': 'Revisa el código «{code}»: ¿quizá una errata?',
  'Try another code': 'Probar otro código',
  'Old duel': 'Duelo antiguo',
  'This duel was set up with the old veto rules. Please open a new game.':
    'Este duelo usa las reglas de veto antiguas. Abre una partida nueva, por favor.',
  'Open a game': 'Abrir una partida',
  '← Menu': '← Menú',
  VS: 'VS',
  'waiting…': 'esperando…',

  // Lobby
  'Quizora duel': 'Duelo de Quizora',
  'Duel me on Quizora! Code: {code}': '¡Rétame en Quizora! Código: {code}',
  'Your game is open': 'Tu partida está abierta',
  "It shows up under Open games on everyone's menu. The first person to join plays you.":
    'Aparece en «Partidas abiertas» en el menú de todos. Quien se una primero jugará contra ti.',
  'Or send a friend the code': 'O envía el código a un amigo',
  '📤 Share link': '📤 Compartir enlace',
  '✓ Copied': '✓ Copiado',
  '🔗 Copy link': '🔗 Copiar enlace',
  'Code copied': 'Código copiado',
  Lobby: 'Sala',
  'Stay on this screen: if you leave, your game disappears from the list.':
    'Quédate en esta pantalla: si te vas, tu partida desaparece de la lista.',
  'Starting with': 'Para empezar',

  // Join view
  '{name} challenged you!': '¡{name} te ha retado!',
  Player: 'Jugador',
  'Someone else already joined this duel.': 'Otra persona ya se ha unido a este duelo.',
  '{name} challenges you!': '¡{name} te reta!',
  Arcade: 'Arcade',
  'After joining you each add one category of your choice.':
    'Al unirte, cada uno añade una categoría que elija.',
  'Joining…': 'Uniéndote…',
  '⚔️ Join duel': '⚔️ Unirse al duelo',

  // Rules
  '✓ Ready': '✓ Listo',
  'How this duel works': 'Cómo funciona este duelo',
  'Arcade:': 'Arcade:',
  "a Chrono order, a Border Hop, a trivia mix and one more geography game, in random order. First you each veto one trivia topic you don't want ({n} seconds).":
    'una Cronología, un Salto de fronteras, un mix de preguntas y otro juego de geografía, en orden aleatorio. Primero cada uno veta un tema de preguntas que no quiera ({n} segundos).',
  'Pick:': 'Elección:',
  '{n} seconds per pick, or a random one is added.': '{n} segundos por elección; si no, se añade una al azar.',
  'Both of you get exactly the same questions.': 'Los dos recibís exactamente las mismas preguntas.',
  'Play whenever you like, but each round only once: as soon as you press Start, it counts.':
    'Juega cuando quieras, pero cada ronda solo una vez: en cuanto pulses Empezar, cuenta.',
  'Maps:': 'Mapas:',
  'type the names (English, German or Spanish, one wrong letter is fine) or tap the place. Wrong guesses cost points, finishing fast earns a bonus.':
    'escribe los nombres (en español, inglés o alemán; una letra mal no importa) o toca el lugar. Los fallos restan puntos y acabar rápido da un bonus.',
  'Quizzes:': 'Quiz:',
  'faster right answers score more.': 'las respuestas correctas más rápidas dan más puntos.',
  'Chrono order:': 'Cronología:',
  'drag events onto the timeline.': 'arrastra los sucesos a la línea del tiempo.',
  'Border Hop:': 'Salto de fronteras:',
  'name the countries that join two countries over land.': 'nombra los países que unen dos países por tierra.',
  "You only see your opponent's score for a round after playing it yourself. Most points wins!":
    'Solo ves la puntuación de tu rival en una ronda después de jugarla tú. ¡Gana quien tenga más puntos!',
  'Waiting for {name} to get ready…': 'Esperando a que {name} esté listo…',
  "✋ I'm ready": '✋ Estoy listo',
  'nothing is random: you take turns picking {n} category each, {host} first.':
    'nada es aleatorio: elegís por turnos {n} categoría cada uno, empieza {host}.',
  'nothing is random: you take turns picking {n} categories each, {host} first.':
    'nada es aleatorio: elegís por turnos {n} categorías cada uno, empieza {host}.',
  'the match starts with {n} random category. Then {host} adds one of their choice, then {guest}.':
    'la partida empieza con {n} categoría al azar. Luego {host} añade una que elija, y después {guest}.',
  'the match starts with {n} random categories. Then {host} adds one of their choice, then {guest}.':
    'la partida empieza con {n} categorías al azar. Luego {host} añade una que elija, y después {guest}.',
  '{n} round': '{n} ronda',
  '{n} rounds': '{n} rondas',

  // Pick phase
  'your pick': 'tu elección',
  "{name}'s pick": 'elección de {name}',
  random: 'al azar',
  'The match · {done}/{total} rounds': 'La partida · {done}/{total} rondas',
  'Your pick…': 'Tu elección…',
  "{name}'s pick…": 'Elección de {name}…',
  'Next pick…': 'Siguiente elección…',
  'Pick a category!': '¡Elige una categoría!',
  '{name} is picking…': '{name} está eligiendo…',
  'Tap the category you want to add. If time runs out, a random one is added.':
    'Toca la categoría que quieras añadir. Si se acaba el tiempo, se añade una al azar.',
  '{name} seems away, picking a random one…': '{name} parece ausente, se elige una al azar…',
  'Wait for {name} to choose.': 'Espera a que {name} elija.',
  'Preparing questions…': 'Preparando preguntas…',
  'Try again': 'Reintentar',
  'Getting the {n} rounds ready': 'Preparando las {n} rondas',
  'Code: {code}': 'Código: {code}',
  'Add {name}?': '¿Añadir {name}?',
  Back: 'Atrás',
  '✓ Add it': '✓ Añadir',

  // Scoreboard
  You: 'Tú',
  'After round {n} of {total}': 'Tras la ronda {n} de {total}',
  Opponent: 'Rival',
  "{name} hasn't played round {n} yet.": '{name} aún no ha jugado la ronda {n}.',
  '🏆 You won!': '🏆 ¡Has ganado!',
  '🤝 Draw!': '🤝 ¡Empate!',
  '😅 {name} won': '😅 Ha ganado {name}',
  'Round {n}': 'Ronda {n}',
  '▶ Play round {n}': '▶ Jugar ronda {n}',
  "You're done! Waiting for {name}…": '¡Has terminado! Esperando a {name}…',
  '⚔️ New duel': '⚔️ Nuevo duelo',
  'Forfeit this duel? Your remaining rounds count as 0 points.':
    '¿Abandonar este duelo? Tus rondas restantes cuentan como 0 puntos.',
  '🏳️ Forfeit duel': '🏳️ Abandonar duelo',
  "This duel already has two players. You're watching.": 'Este duelo ya tiene dos jugadores. Estás mirando.',

  // Arcade veto
  nothing: 'nada',
  'Building your arcade game…': 'Montando tu partida arcade…',
  'Your veto: {veto}.': 'Tu veto: {veto}.',
  "{name}'s veto: {veto}.": 'Veto de {name}: {veto}.',
  '🚫 Veto a trivia topic': '🚫 Veta un tema de preguntas',
  'Waiting for {name}…': 'Esperando a {name}…',
  "One round is a trivia mix. Veto the topic you're worst at: no questions will come from it (for both of you).":
    'Una ronda es un mix de preguntas. Veta el tema que peor se te da: no saldrán preguntas de él (para ninguno de los dos).',
  'Veto {name}': 'Vetar {name}',
  'No veto': 'Sin veto',
  '{name} has chosen.': '{name} ya ha elegido.',
  '{name} is choosing…': '{name} está eligiendo…',

  // New match
  'Rising ↗ {a}→{b}': 'Creciente ↗ {a}→{b}',
  '← Back': '← Atrás',
  'Online game': 'Partida online',
  'Your game shows up under Open games for everyone. The first to join plays you.':
    'Tu partida aparece para todos en «Partidas abiertas». Quien se una primero jugará contra ti.',
  'A random mix of {n} games. Just pick a level.': 'Una mezcla aleatoria de {n} juegos. Solo elige un nivel.',
  Custom: 'Personalizada',
  'You and your opponent pick the categories.': 'Tú y tu rival elegís las categorías.',
  Level: 'Nivel',
  '1 · Length': '1 · Duración',
  'Fair: nothing random. You each pick 2 categories, taking turns.':
    'Justa: nada al azar. Cada uno elige 2 categorías, por turnos.',
  '{n} random category, then you each pick 1.': '{n} categoría al azar y luego cada uno elige 1.',
  '{n} random categories, then you each pick 1.': '{n} categorías al azar y luego cada uno elige 1.',
  '2 · Difficulty': '2 · Dificultad',
  '3 · Starting category': '3 · Categoría inicial',
  '3 · Starting categories': '3 · Categorías iniciales',
  '🎲 Reroll ({n})': '🎲 Volver a tirar ({n})',
  'Picked at random. Once your opponent joins, you each add one category of your choice, so the match has {n} rounds.':
    'Elegidas al azar. Cuando tu rival se una, cada uno añade una categoría a su elección, así que la partida tendrá {n} rondas.',
  'Creating…': 'Creando…',
  'Open game': 'Abrir partida',

  // Join
  'Join a duel': 'Unirse a un duelo',
  'Enter the code your friend sent you (e.g. {code}), or paste the link.':
    'Escribe el código que te ha enviado tu amigo (p. ej. {code}) o pega el enlace.',
  Join: 'Unirse',

  // Play
  'Could not save your score: {error}': 'No se pudo guardar tu puntuación: {error}',
  'Round {n} of {total}': 'Ronda {n} de {total}',

  // Match status
  'Waiting for opponent': 'Esperando rival',
  Open: 'Abierta',
  'Picking…': 'Eligiendo…',
  'You won!': '¡Has ganado!',
  'You lost': 'Has perdido',
  Draw: 'Empate',
  'Your turn': 'Tu turno',
  'Their turn': 'Su turno',

  // Limits / backend
  'You already have an open game waiting for an opponent.': 'Ya tienes una partida abierta esperando rival.',
  'You already have {n} duels going. Finish or forfeit one first.':
    'Ya tienes {n} duelos en marcha. Termina o abandona uno primero.',
  'Code already in use': 'El código ya está en uso',
  "🔊 You can both play sound, so a music round is possible.": "🔊 Los dos podéis poner sonido, así que puede haber una ronda de música.",
  "🔇 Not both of you can play sound: no music rounds.": "🔇 No los dos podéis poner sonido: no habrá rondas de música.",
  "🎧 Can you play sound right now?": "🎧 ¿Puedes poner sonido ahora?",
  "🔊 Yes": "🔊 Sí",
  "🔇 No": "🔇 No",
  "Answer the sound question first": "Responde primero a la pregunta del sonido",
  "🌱 Could do better": "🌱 Se puede mejorar",
  "🌱 A tough one": "🌱 Hueso duro",
  "🌱 Next time!": "🌱 ¡La próxima vez!",
  "👍 Not bad": "👍 Nada mal",
  "👍 Solid effort": "👍 Buen intento",
  "👍 Getting there": "👍 Vas por buen camino",
  "🔥 Great round": "🔥 Gran ronda",
  "🔥 Strong stuff": "🔥 Muy bien jugado",
  "🔥 Very nice!": "🔥 ¡Muy bien!",
  "🌟 Perfect!": "🌟 ¡Perfecto!",
  "🌟 Flawless!": "🌟 ¡Impecable!",
  "🌟 Nailed it!": "🌟 ¡Clavado!",
  "Brilliant game!": "¡Partida brillante!",
  "Great game!": "¡Gran partida!",
  "Good game!": "¡Buena partida!",
  "Keep at it!": "¡Sigue así!",
  "Game over!": "¡Fin de la partida!",
  "points in total": "puntos en total",
  "of {n} on the {level} Arcade high score list": "de {n} en la clasificación Arcade ({level})",
  "🏆 You beat {name} ({a} : {b})!": "🏆 ¡Has ganado a {name} ({a} : {b})!",
  "😅 {name} won ({a} : {b})": "😅 Ha ganado {name} ({a} : {b})",
  "🤝 Draw with {name}!": "🤝 ¡Empate con {name}!",
  "⏳ {name} is still playing. You’ll see who won soon.": "⏳ {name} sigue jugando. Pronto sabrás quién ha ganado.",
  "📣 Enjoying Quizora? Tell your friends!": "📣 ¿Te gusta Quizora? ¡Cuéntaselo a tus amigos!",
  "📤 Share with friends": "📤 Compartir con amigos",
  "See the details": "Ver los detalles",
  "Tap to skip": "Toca para saltar",
  "🏁 Show the summary": "🏁 Ver el resumen",
  "Duel": "Duelo",
  "I just scored {n} points in the Arcade ({level}). Can you beat that?": "Acabo de hacer {n} puntos en el Arcade ({level}). ¿Puedes superarlo?",
  "I found this great trivia game: Quizora! Maps, timelines, music and duels with friends. Free, no ads. Play it yourself:": "¡He encontrado un juego de preguntas genial: Quizora! Mapas, cronologías, música y duelos con amigos. Gratis y sin anuncios. Pruébalo tú:",
  "🏆 View the high score list": "🏆 Ver la clasificación",
  "{level} Arcade high scores": "Clasificación Arcade: {level}",
  "Place {rank} of {n} games at this level": "Puesto {rank} de {n} partidas en este nivel",
  "solo": "solo",
  "duel": "duelo",
  "this game": "esta partida",
  "Close": "Cerrar",
};
