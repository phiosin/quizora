import { pick as pickLang } from './i18n';
import type { Level } from './types';

/**
 * Border Hop stories. Round specs store a key ("@h:<id>" or "@f:<theme>:<n>"), so each
 * player reads the story in their own language. Older games stored plain English text.
 */
type L = { en: string; de: string; es: string };

export interface HistoryRoute {
  id: string;
  from: string;
  to: string;
  levels: [Level, Level];
  text: L;
}

/** Famous journeys only: things most people have heard of. */
export const HISTORY: HistoryRoute[] = [
  {
    id: 'hannibal', from: 'esp', to: 'ita', levels: [1, 4],
    text: {
      en: 'Hannibal sets out from Spain with 37 war elephants to attack Rome. Find his way to Italy!',
      de: 'Hannibal bricht mit 37 Kriegselefanten von Spanien auf, um Rom anzugreifen. Finde seinen Weg nach Italien!',
      es: 'Aníbal sale de Hispania con 37 elefantes de guerra para atacar Roma. ¡Encuentra su camino a Italia!',
    },
  },
  {
    id: 'camino', from: 'deu', to: 'esp', levels: [1, 3],
    text: {
      en: 'A pilgrim walks the Camino all the way from Germany to Santiago de Compostela in Spain. Which way?',
      de: 'Ein Pilger läuft den Jakobsweg von Deutschland bis nach Santiago de Compostela in Spanien. Welcher Weg?',
      es: 'Un peregrino hace el Camino desde Alemania hasta Santiago de Compostela. ¿Por dónde va?',
    },
  },
  {
    id: 'napoleon', from: 'fra', to: 'rus', levels: [2, 6],
    text: {
      en: 'Napoleon marches his Grande Armée on Moscow. Find the shortest way to Russia (it won’t end well).',
      de: 'Napoleon marschiert mit der Grande Armée auf Moskau. Finde den kürzesten Weg nach Russland (es geht nicht gut aus).',
      es: 'Napoleón marcha con la Grande Armée hacia Moscú. Encuentra el camino más corto a Rusia (no acabará bien).',
    },
  },
  {
    id: 'danube', from: 'deu', to: 'rou', levels: [2, 4],
    text: {
      en: 'A drop of water starts in the Black Forest and follows the Danube to the Black Sea. Which countries does it flow past?',
      de: 'Ein Wassertropfen startet im Schwarzwald und folgt der Donau bis ins Schwarze Meer. An welchen Ländern fließt er vorbei?',
      es: 'Una gota de agua nace en la Selva Negra y sigue el Danubio hasta el mar Negro. ¿Por qué países pasa?',
    },
  },
  {
    id: 'orient', from: 'fra', to: 'tur', levels: [3, 6],
    text: {
      en: 'All aboard the Orient Express! It runs from Paris to Istanbul. Which countries does it cross?',
      de: 'Alle einsteigen in den Orient-Express! Er fährt von Paris nach Istanbul. Durch welche Länder?',
      es: '¡Todos al Orient Express! Va de París a Estambul. ¿Qué países cruza?',
    },
  },
  {
    id: 'alexander', from: 'irn', to: 'ind', levels: [3, 6],
    text: {
      en: 'Alexander the Great has conquered Persia and now wants India. Show his army the way!',
      de: 'Alexander der Große hat Persien erobert und will jetzt nach Indien. Zeig seinem Heer den Weg!',
      es: 'Alejandro Magno ha conquistado Persia y ahora quiere la India. ¡Muéstrale el camino a su ejército!',
    },
  },
  {
    id: 'silk', from: 'chn', to: 'irn', levels: [3, 6],
    text: {
      en: 'A Silk Road caravan loads silk in China to sell it in Persia. Which way do the camels go?',
      de: 'Eine Karawane der Seidenstraße lädt Seide in China, um sie in Persien zu verkaufen. Welchen Weg nehmen die Kamele?',
      es: 'Una caravana de la Ruta de la Seda carga seda en China para venderla en Persia. ¿Por dónde van los camellos?',
    },
  },
  {
    id: 'genghis', from: 'mng', to: 'irn', levels: [3, 6],
    text: {
      en: 'Genghis Khan’s riders storm out of Mongolia heading west for Persia. Find the fastest way!',
      de: 'Dschingis Khans Reiter stürmen aus der Mongolei nach Westen Richtung Persien. Finde den schnellsten Weg!',
      es: 'Los jinetes de Gengis Kan salen de Mongolia hacia Persia. ¡Encuentra el camino más rápido!',
    },
  },
  {
    id: 'mongols-java', from: 'mng', to: 'idn', levels: [4, 6],
    text: {
      en: 'Kublai Khan’s Mongols want to attack Java in Indonesia. Help them find the shortest way overland!',
      de: 'Kublai Khans Mongolen wollen Java in Indonesien angreifen. Hilf ihnen, den kürzesten Landweg zu finden!',
      es: 'Los mongoles de Kublai Kan quieren atacar Java, en Indonesia. ¡Ayúdales a encontrar el camino más corto por tierra!',
    },
  },
  {
    id: 'hajj', from: 'pak', to: 'sau', levels: [4, 6],
    text: {
      en: 'Pilgrims from Pakistan set off on the Hajj to Mecca. Which countries do they cross to reach Saudi Arabia?',
      de: 'Pilger aus Pakistan brechen zur Hadsch nach Mekka auf. Welche Länder durchqueren sie bis Saudi-Arabien?',
      es: 'Peregrinos de Pakistán parten hacia La Meca. ¿Qué países cruzan para llegar a Arabia Saudí?',
    },
  },
  {
    id: 'nile', from: 'uga', to: 'egy', levels: [3, 5],
    text: {
      en: 'Follow the Nile, the longest river in Africa, from Lake Victoria in Uganda to the sea in Egypt.',
      de: 'Folge dem Nil, dem längsten Fluss Afrikas, vom Victoriasee in Uganda bis zum Meer in Ägypten.',
      es: 'Sigue el Nilo, el río más largo de África, desde el lago Victoria en Uganda hasta el mar en Egipto.',
    },
  },
  {
    id: 'dakar', from: 'mar', to: 'sen', levels: [3, 5],
    text: {
      en: 'The Dakar Rally roars south through the Sahara from Morocco to Dakar in Senegal. Plan the route!',
      de: 'Die Rallye Dakar donnert von Marokko durch die Sahara nach Dakar im Senegal. Plane die Route!',
      es: 'El Rally Dakar ruge por el Sáhara desde Marruecos hasta Dakar, en Senegal. ¡Planea la ruta!',
    },
  },
  {
    id: 'cape-cairo', from: 'zaf', to: 'egy', levels: [5, 6],
    text: {
      en: 'The legendary Cape-to-Cairo road trip: drive the whole length of Africa through the fewest countries!',
      de: 'Der legendäre Roadtrip von Kapstadt nach Kairo: Durchquere ganz Afrika durch möglichst wenige Länder!',
      es: 'El legendario viaje de Ciudad del Cabo a El Cairo: ¡cruza toda África por el menor número de países!',
    },
  },
  {
    id: 'monarchs', from: 'mex', to: 'can', levels: [1, 3],
    text: {
      en: 'Millions of monarch butterflies fly from Mexico to Canada every spring. Which way do they flutter?',
      de: 'Millionen Monarchfalter fliegen jeden Frühling von Mexiko nach Kanada. Welchen Weg flattern sie?',
      es: 'Millones de mariposas monarca vuelan cada primavera de México a Canadá. ¿Por dónde revolotean?',
    },
  },
  {
    id: 'che', from: 'arg', to: 'ven', levels: [2, 5],
    text: {
      en: 'Young Che Guevara rides his motorcycle from Argentina up to Venezuela. Find the shortest ride!',
      de: 'Der junge Che Guevara fährt mit dem Motorrad von Argentinien bis Venezuela. Finde die kürzeste Strecke!',
      es: 'El joven Che Guevara recorre en moto de Argentina a Venezuela. ¡Encuentra el viaje más corto!',
    },
  },
  {
    id: 'inca', from: 'ecu', to: 'chl', levels: [2, 5],
    text: {
      en: 'Inca messengers run the royal road of the Inca Empire from Ecuador down to Chile. Which way?',
      de: 'Inka-Boten rennen über die Königsstraße des Inkareichs von Ecuador bis nach Chile. Welcher Weg?',
      es: 'Los chasquis corren por el Camino del Inca desde Ecuador hasta Chile. ¿Por dónde?',
    },
  },
  {
    id: 'panamerican', from: 'usa', to: 'arg', levels: [5, 6],
    text: {
      en: 'Drive the Pan-American Highway from the USA all the way to Argentina. Which countries do you pass?',
      de: 'Fahr die Panamericana von den USA bis nach Argentinien. Durch welche Länder kommst du?',
      es: 'Recorre la Carretera Panamericana desde EE. UU. hasta Argentina. ¿Por qué países pasas?',
    },
  },
  {
    id: 'marco-polo', from: 'ita', to: 'chn', levels: [6, 6],
    text: {
      en: 'Marco Polo leaves Venice for the court of Kublai Khan in China. Find the shortest way over land!',
      de: 'Marco Polo bricht von Venedig zum Hof Kublai Khans in China auf. Finde den kürzesten Landweg!',
      es: 'Marco Polo parte de Venecia hacia la corte de Kublai Kan en China. ¡Encuentra el camino más corto por tierra!',
    },
  },
  {
    id: 'alexander-world', from: 'grc', to: 'ind', levels: [6, 6],
    text: {
      en: 'Alexander the Great marches from Greece all the way to India. Which countries lie on his path?',
      de: 'Alexander der Große marschiert von Griechenland bis nach Indien. Welche Länder liegen auf seinem Weg?',
      es: 'Alejandro Magno marcha desde Grecia hasta la India. ¿Qué países hay en su camino?',
    },
  },
];

/** Made-up missions for any pair of countries, per theme ({from} and {to} are filled in). */
export const FUN: Record<string, L[]> = {
  mixed: [
    { en: 'Taylor Swift plays {from} tonight and {to} tomorrow. Find the fastest road for the tour bus!', de: 'Taylor Swift spielt heute in {from} und morgen in {to}. Finde die schnellste Strecke für den Tourbus!', es: 'Taylor Swift actúa hoy en {from} y mañana en {to}. ¡Encuentra la ruta más rápida para el autobús de la gira!' },
    { en: 'A homing pigeon got lost in {from}. Guide it home to {to}, flying only over land.', de: 'Eine Brieftaube hat sich in {from} verflogen. Lotse sie nach Hause nach {to}, nur über Land.', es: 'Una paloma mensajera se perdió en {from}. Guíala a casa, a {to}, volando solo sobre tierra.' },
    { en: 'A runaway goat escaped in {from} and is heading for {to}. Track its shortest path!', de: 'Eine Ziege ist in {from} ausgebüxt und will nach {to}. Verfolge ihren kürzesten Weg!', es: 'Una cabra se escapó en {from} y va hacia {to}. ¡Sigue su camino más corto!' },
    { en: 'Santa’s reindeer are grounded! Deliver the presents from {from} to {to} by sleigh, over land.', de: 'Die Rentiere haben Flugverbot! Bring die Geschenke per Schlitten von {from} nach {to}.', es: '¡Los renos de Papá Noel no pueden volar! Lleva los regalos en trineo de {from} a {to}.' },
    { en: 'A pizza ordered in {to} is baked in {from}. Get it there while it’s still warm!', de: 'Eine in {to} bestellte Pizza wird in {from} gebacken. Bring sie hin, solange sie warm ist!', es: 'Una pizza pedida en {to} se hornea en {from}. ¡Llévala mientras siga caliente!' },
    { en: 'A lost suitcase was sent to {from} instead of {to}. Help it find its way.', de: 'Ein Koffer wurde nach {from} statt nach {to} geschickt. Hilf ihm heim.', es: 'Una maleta perdida llegó a {from} en vez de a {to}. Ayúdala a encontrar el camino.' },
    { en: 'Grandma is driving her camper van from {from} to {to}. Give her the shortest route!', de: 'Oma fährt mit ihrem Wohnmobil von {from} nach {to}. Gib ihr die kürzeste Route!', es: 'La abuela va en autocaravana de {from} a {to}. ¡Dale la ruta más corta!' },
  ],
  history: [
    { en: 'A Roman legion marches from {from} to {to}. Which provinces does it cross?', de: 'Eine römische Legion marschiert von {from} nach {to}. Durch welche Provinzen kommt sie?', es: 'Una legión romana marcha de {from} a {to}. ¿Qué provincias cruza?' },
    { en: 'A medieval knight rides from {from} to {to} to rescue a princess. Show him the way!', de: 'Ein Ritter reitet von {from} nach {to}, um eine Prinzessin zu retten. Zeig ihm den Weg!', es: 'Un caballero medieval cabalga de {from} a {to} para rescatar a una princesa. ¡Muéstrale el camino!' },
    { en: 'A Viking crew dragged its longship ashore in {from} and wants to raid {to} on foot. Which way?', de: 'Wikinger ziehen ihr Langschiff in {from} an Land und wollen zu Fuß nach {to}. Welcher Weg?', es: 'Unos vikingos dejan su barco en {from} y quieren saquear {to} a pie. ¿Por dónde?' },
    { en: 'A time traveller lands in {from} but the time machine is parked in {to}. Hurry!', de: 'Ein Zeitreisender landet in {from}, aber die Zeitmaschine steht in {to}. Beeil dich!', es: 'Un viajero en el tiempo aterriza en {from}, pero la máquina está en {to}. ¡Rápido!' },
    { en: 'A royal messenger must bring a peace treaty from {from} to {to} before the battle starts!', de: 'Ein königlicher Bote muss einen Friedensvertrag von {from} nach {to} bringen, bevor die Schlacht beginnt!', es: '¡Un mensajero real debe llevar un tratado de paz de {from} a {to} antes de la batalla!' },
  ],
  health: [
    { en: 'An ambulance drone may only fly over land. Fly a donor heart from {from} to {to}!', de: 'Eine Notfall-Drohne darf nur über Land fliegen. Bring ein Spenderherz von {from} nach {to}!', es: 'Un dron sanitario solo puede volar sobre tierra. ¡Lleva un corazón de {from} a {to}!' },
    { en: 'A marathon runner trains by jogging from {from} to {to}. Plan the shortest run!', de: 'Eine Marathonläuferin trainiert und joggt von {from} nach {to}. Plane die kürzeste Strecke!', es: 'Una maratoniana entrena corriendo de {from} a {to}. ¡Planea la ruta más corta!' },
    { en: 'The vaccine is ready in {from} and needed urgently in {to}. Keep the cool box cold!', de: 'Der Impfstoff ist in {from} fertig und wird dringend in {to} gebraucht. Halt die Kühlbox kalt!', es: 'La vacuna está lista en {from} y se necesita urgentemente en {to}. ¡Mantén la nevera fría!' },
    { en: 'A doctor on a bike visits patients from {from} to {to}. Which way is shortest?', de: 'Eine Ärztin auf dem Fahrrad besucht Patienten von {from} bis {to}. Welcher Weg ist am kürzesten?', es: 'Una médica en bici visita pacientes de {from} a {to}. ¿Cuál es el camino más corto?' },
    { en: 'A yoga teacher walks barefoot from {from} to {to} for inner peace. Which countries?', de: 'Ein Yogalehrer läuft barfuß von {from} nach {to}, für den inneren Frieden. Welche Länder?', es: 'Un profesor de yoga camina descalzo de {from} a {to} buscando paz interior. ¿Qué países?' },
  ],
  mint: [
    { en: 'A Mars rover test drive: steer it from {from} to {to} without touching the sea!', de: 'Testfahrt für einen Marsrover: Steuere ihn von {from} nach {to}, ohne das Meer zu berühren!', es: 'Prueba de un rover marciano: llévalo de {from} a {to} sin tocar el mar.' },
    { en: 'A fibre-optic cable has to be laid over land from {from} to {to}. Which countries?', de: 'Ein Glasfaserkabel soll über Land von {from} nach {to} verlegt werden. Durch welche Länder?', es: 'Hay que tender un cable de fibra óptica por tierra de {from} a {to}. ¿Por qué países?' },
    { en: 'A self-driving car is on its first long trip, from {from} to {to}. Program the route!', de: 'Ein selbstfahrendes Auto macht seine erste lange Fahrt von {from} nach {to}. Programmier die Route!', es: 'Un coche autónomo hace su primer viaje largo, de {from} a {to}. ¡Programa la ruta!' },
    { en: 'A scientist chases a solar eclipse from {from} to {to}. Which countries does she cross?', de: 'Eine Forscherin jagt eine Sonnenfinsternis von {from} nach {to}. Welche Länder durchquert sie?', es: 'Una científica persigue un eclipse de {from} a {to}. ¿Qué países cruza?' },
    { en: 'A robot built in {from} walks to a robotics fair in {to}. Its battery is low: shortest way!', de: 'Ein Roboter aus {from} läuft zur Robotikmesse in {to}. Akku fast leer: kürzester Weg!', es: 'Un robot construido en {from} camina a una feria en {to}. Batería baja: ¡el camino más corto!' },
  ],
  politics: [
    { en: 'A diplomat must carry a secret letter from {from} to {to}. No planes, no boats!', de: 'Ein Diplomat muss einen Geheimbrief von {from} nach {to} bringen. Keine Flugzeuge, keine Schiffe!', es: 'Un diplomático debe llevar una carta secreta de {from} a {to}. ¡Ni aviones ni barcos!' },
    { en: 'The summit moved from {from} to {to} at the last minute. Drive the president there!', de: 'Der Gipfel wurde kurzfristig von {from} nach {to} verlegt. Fahr die Präsidentin hin!', es: 'La cumbre se trasladó de {from} a {to} en el último momento. ¡Lleva al presidente!' },
    { en: 'A peace dove flies from {from} to {to} and only rests on land. Plan her flight!', de: 'Eine Friedenstaube fliegt von {from} nach {to} und rastet nur an Land. Plane ihren Flug!', es: 'Una paloma de la paz vuela de {from} a {to} y solo descansa en tierra. ¡Planea su vuelo!' },
    { en: 'An election observer team travels by bus from {from} to {to}. Which borders do they cross?', de: 'Wahlbeobachter reisen mit dem Bus von {from} nach {to}. Welche Grenzen überqueren sie?', es: 'Observadores electorales viajan en autobús de {from} a {to}. ¿Qué fronteras cruzan?' },
    { en: 'The UN convoy brings aid from {from} to {to}. Find the shortest road!', de: 'Ein UN-Konvoi bringt Hilfsgüter von {from} nach {to}. Finde die kürzeste Straße!', es: 'Un convoy de la ONU lleva ayuda de {from} a {to}. ¡Encuentra la carretera más corta!' },
  ],
  football: [
    { en: 'Your team’s bus leaves {from} for the cup final in {to}. Which countries does it cross?', de: 'Der Mannschaftsbus fährt von {from} zum Pokalfinale in {to}. Durch welche Länder?', es: 'El autobús del equipo sale de {from} hacia la final en {to}. ¿Qué países cruza?' },
    { en: 'A superfan walks from {from} to {to} to see the Euro final. Plan the route!', de: 'Ein Superfan läuft von {from} nach {to}, um das EM-Finale zu sehen. Plane die Route!', es: 'Un superfan camina de {from} a {to} para ver la final de la Eurocopa. ¡Planea la ruta!' },
    { en: 'The trophy was left in {from} after the party. Bring it to {to} before the ceremony!', de: 'Der Pokal blieb nach der Party in {from} liegen. Bring ihn vor der Siegerehrung nach {to}!', es: 'El trofeo se quedó en {from} tras la fiesta. ¡Llévalo a {to} antes de la ceremonia!' },
    { en: 'A transfer just went through: the new striker must drive from {from} to {to} for the medical!', de: 'Transfer perfekt: Der neue Stürmer muss zum Medizincheck von {from} nach {to} fahren!', es: '¡Fichaje cerrado! El nuevo delantero debe ir de {from} a {to} para el reconocimiento médico.' },
    { en: 'Kick the ball from {from} to {to}, one country at a time. Fewest touches wins!', de: 'Kick den Ball von {from} nach {to}, Land für Land. Die wenigsten Ballkontakte gewinnen!', es: 'Lleva el balón de {from} a {to}, país a país. ¡Gana quien dé menos toques!' },
  ],
  gaming: [
    { en: 'Speedrun! Get your character from {from} to {to} in the fewest levels.', de: 'Speedrun! Bring deine Figur in möglichst wenigen Levels von {from} nach {to}.', es: '¡Speedrun! Lleva a tu personaje de {from} a {to} en el menor número de niveles.' },
    { en: 'The final boss is waiting in {to} and you respawned in {from}. Choose your path!', de: 'Der Endboss wartet in {to} und du bist in {from} respawnt. Wähle deinen Weg!', es: 'El jefe final te espera en {to} y has reaparecido en {from}. ¡Elige tu camino!' },
    { en: 'A gamer drives from {from} to {to} for a LAN party. Don’t forget the cables!', de: 'Ein Gamer fährt von {from} nach {to} zur LAN-Party. Vergiss die Kabel nicht!', es: 'Un gamer viaja de {from} a {to} para una LAN party. ¡No olvides los cables!' },
    { en: 'Your open-world map only shows {from} and {to}. Unlock the countries in between!', de: 'Deine Open-World-Karte zeigt nur {from} und {to}. Schalte die Länder dazwischen frei!', es: 'Tu mapa de mundo abierto solo muestra {from} y {to}. ¡Desbloquea los países de en medio!' },
    { en: 'A kart racer drifts from {from} to {to}. No shortcuts across the water!', de: 'Ein Kartfahrer driftet von {from} nach {to}. Keine Abkürzungen übers Wasser!', es: 'Un piloto de karts derrapa de {from} a {to}. ¡Sin atajos por el agua!' },
  ],
  geography: [
    { en: 'An explorer crosses from {from} to {to} to map the land. Which countries does she chart?', de: 'Eine Forscherin zieht von {from} nach {to}, um das Land zu kartieren. Welche Länder erfasst sie?', es: 'Una exploradora va de {from} a {to} para cartografiar la tierra. ¿Qué países recorre?' },
    { en: 'A migrating stork flies from {from} to {to} and only rests on land. Which way?', de: 'Ein Storch zieht von {from} nach {to} und rastet nur an Land. Welcher Weg?', es: 'Una cigüeña migra de {from} a {to} y solo descansa en tierra. ¿Por dónde?' },
    { en: 'A backpacker travels by train from {from} to {to}. Collect the passport stamps!', de: 'Eine Rucksacktouristin fährt mit dem Zug von {from} nach {to}. Sammle die Passstempel!', es: 'Una mochilera viaja en tren de {from} a {to}. ¡Colecciona los sellos del pasaporte!' },
    { en: 'A geologist follows a mountain range from {from} to {to}. Which countries?', de: 'Ein Geologe folgt einem Gebirge von {from} nach {to}. Welche Länder?', es: 'Un geólogo sigue una cordillera de {from} a {to}. ¿Qué países?' },
    { en: 'A hot-air balloon drifts from {from} to {to} but must land in every country. Plan the stops!', de: 'Ein Heißluftballon treibt von {from} nach {to} und muss in jedem Land landen. Plane die Stopps!', es: 'Un globo viaja de {from} a {to} y debe aterrizar en cada país. ¡Planea las paradas!' },
  ],
  pop: [
    { en: 'A K-pop band plays {from} tonight and {to} tomorrow. Get the tour bus there!', de: 'Eine K-Pop-Band spielt heute in {from} und morgen in {to}. Bring den Tourbus hin!', es: 'Un grupo de K-pop toca hoy en {from} y mañana en {to}. ¡Lleva el autobús de la gira!' },
    { en: 'A film crew shoots a road movie from {from} to {to}. Which countries make it into the film?', de: 'Ein Filmteam dreht ein Roadmovie von {from} nach {to}. Welche Länder kommen in den Film?', es: 'Un equipo rueda una road movie de {from} a {to}. ¿Qué países salen en la película?' },
    { en: 'An influencer live-streams a trip from {from} to {to}. Plan the most viral route!', de: 'Eine Influencerin streamt live eine Reise von {from} nach {to}. Plane die viralste Route!', es: 'Una influencer retransmite en directo un viaje de {from} a {to}. ¡Planea la ruta más viral!' },
    { en: 'Your Eurovision act has to get from {from} to {to} before the rehearsal. Go!', de: 'Dein ESC-Act muss vor der Probe von {from} nach {to}. Los!', es: 'Tu actuación de Eurovisión tiene que llegar de {from} a {to} antes del ensayo. ¡Vamos!' },
    { en: 'A superhero lost the ability to fly. Help them run from {from} to {to}!', de: 'Ein Superheld kann nicht mehr fliegen. Hilf ihm, von {from} nach {to} zu rennen!', es: 'Un superhéroe ha perdido el poder de volar. ¡Ayúdale a correr de {from} a {to}!' },
  ],
  sport: [
    { en: 'A cyclist rides from {from} to {to} in a new Grand Tour. Plan the stages!', de: 'Ein Radprofi fährt eine neue Rundfahrt von {from} nach {to}. Plane die Etappen!', es: 'Un ciclista corre una nueva gran vuelta de {from} a {to}. ¡Planea las etapas!' },
    { en: 'The Olympic torch is carried from {from} to {to}. Which countries does it pass through?', de: 'Die olympische Fackel wird von {from} nach {to} getragen. Durch welche Länder kommt sie?', es: 'La antorcha olímpica viaja de {from} a {to}. ¿Por qué países pasa?' },
    { en: 'An ultrarunner sets a record from {from} to {to}. Find the shortest course!', de: 'Ein Ultraläufer will einen Rekord von {from} nach {to} aufstellen. Finde die kürzeste Strecke!', es: 'Un ultrafondista busca un récord de {from} a {to}. ¡Encuentra el recorrido más corto!' },
    { en: 'A rally car races from {from} to {to}. Every border is a checkpoint!', de: 'Ein Rallyeauto rast von {from} nach {to}. Jede Grenze ist ein Checkpoint!', es: 'Un coche de rally corre de {from} a {to}. ¡Cada frontera es un control!' },
    { en: 'The tennis star’s racket bag went to {from}, but the final is in {to}. Rush it over!', de: 'Die Schlägertasche des Tennisstars landete in {from}, das Finale ist in {to}. Schnell hin!', es: 'La bolsa de raquetas de la estrella acabó en {from}, pero la final es en {to}. ¡Corre!' },
  ],
  arts: [
    { en: 'A stolen painting is smuggled from {from} to {to}. Follow the thieves’ route!', de: 'Ein gestohlenes Gemälde wird von {from} nach {to} geschmuggelt. Folge der Route der Diebe!', es: 'Un cuadro robado se pasa de contrabando de {from} a {to}. ¡Sigue la ruta de los ladrones!' },
    { en: 'A travelling theatre company tours from {from} to {to}. Plan the shows!', de: 'Eine Wanderbühne tourt von {from} nach {to}. Plane die Auftritte!', es: 'Una compañía de teatro ambulante va de {from} a {to}. ¡Planea las funciones!' },
    { en: 'A poet walks from {from} to {to} writing one poem per country. Which countries?', de: 'Ein Dichter wandert von {from} nach {to} und schreibt in jedem Land ein Gedicht. Welche Länder?', es: 'Un poeta camina de {from} a {to} escribiendo un poema por país. ¿Qué países?' },
    { en: 'An orchestra’s grand piano must go by truck from {from} to {to}. Shortest road!', de: 'Der Flügel eines Orchesters muss per Lkw von {from} nach {to}. Kürzester Weg!', es: 'El piano de cola de una orquesta debe ir en camión de {from} a {to}. ¡El camino más corto!' },
    { en: 'A painter looks for the perfect light from {from} to {to}. Which countries does she paint?', de: 'Eine Malerin sucht das perfekte Licht von {from} bis {to}. Welche Länder malt sie?', es: 'Una pintora busca la luz perfecta de {from} a {to}. ¿Qué países pinta?' },
  ],
};

/** A random mission for this theme, stored as a key. */
export function funKey(theme = 'mixed'): string {
  const list = FUN[theme] ? theme : 'mixed';
  return `@f:${list}:${Math.floor(Math.random() * FUN[list].length)}`;
}

/** The story text in the player's language. */
export function storyText(story: string | undefined, from: string, to: string): string {
  if (!story) return '';
  let text = story;
  if (story.startsWith('@h:')) {
    const h = HISTORY.find((x) => x.id === story.slice(3));
    text = h ? pickLang(h.text) : '';
  } else if (story.startsWith('@f:')) {
    const [, theme, n] = story.split(':');
    const f = FUN[theme]?.[Number(n)] ?? FUN.mixed[0];
    text = pickLang(f);
  }
  return text.split('{from}').join(from).split('{to}').join(to);
}
