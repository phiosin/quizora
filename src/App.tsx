import { useRoute } from './lib/router';
import Home from './screens/Home';
import Join from './screens/Join';
import Match from './screens/Match';
import NewMatch from './screens/NewMatch';
import Play from './screens/Play';
import Practice from './screens/Practice';
import Arcade from './screens/Arcade';
import BossScreen from './screens/Boss';
import Solo from './screens/Solo';
import Language from './screens/Language';
import Lab from './screens/Lab';
import { hasLang } from './lib/i18n';
import Backdrop from './components/Backdrop';

export default function App() {
  return (
    <>
      <Backdrop />
      <Screen />
    </>
  );
}

function Screen() {
  const [a, b, c, d] = useRoute();
  if (a === 'lab') return <Lab />;
  if (!hasLang() || a === 'lang') return <Language />;
  if (a === 'new') return <NewMatch />;
  if (a === 'join') return <Join />;
  if (a === 'practice') return <Practice />;
  if (a === 'arcade') return <Arcade />;
  if (a === 'boss') return <BossScreen />;
  if (a === 'solo') return <Solo />;
  if (a === 'm' && b && c === 'play') return <Play key={`${b}-${d}`} code={b} round={Number(d)} />;
  if (a === 'm' && b) return <Match key={b} code={b} />;
  return <Home />;
}
