import Generation from './screens/Generation';
import { hasGen } from './lib/era';
import { useRoute } from './lib/router';
import Home from './screens/Home';
import Join from './screens/Join';
import Match from './screens/Match';
import NewMatch from './screens/NewMatch';
import Play from './screens/Play';
import Practice from './screens/Practice';
import Arcade, { Adventure } from './screens/Arcade';
import Duo from './screens/Duo';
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
  if (!hasGen() || a === 'gen') return <Generation key={String(hasGen())} />;
  if (a === 'new') return <NewMatch key={`${b}-${c}`} mode={b === 'custom' ? 'custom' : b === 'adventure' ? 'adventure' : 'arcade'} coop={c === 'coop'} />;
  if (a === 'join') return <Join />;
  if (a === 'practice') return <Practice />;
  if (a === 'review') return <Practice key="review" review />;
  if (a === 'arcade') return <Arcade />;
  if (a === 'adventure') return <Adventure />;
  if (a === 'duo') return <Duo />;
  if (a === 'boss') return <BossScreen />;
  if (a === 'solo') return <Solo />;
  if (a === 'm' && b && c === 'play') return <Play key={`${b}-${d}`} code={b} round={Number(d)} />;
  if (a === 'm' && b) return <Match key={b} code={b} />;
  return <Home />;
}
