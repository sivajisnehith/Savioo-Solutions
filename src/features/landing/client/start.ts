import { enableHeroChat } from "./hero-chat.ts";
import "../motion/orbit.ts";
import "../motion/speech.ts";
import "../motion/comparison.ts";
import "../motion/toys.ts";
import "../motion/pricing.ts";
import "../motion/sparks.ts";
import "../motion/stack.ts";
import { navigate } from "./navigation.ts";
import { enableLogin } from "./login.ts";
import { enablePilotForm } from "./pilot-form.ts";
import { enablePlayers } from "./players.ts";

const pause = enablePlayers();
enableLogin(pause);
enablePilotForm(pause);
enableHeroChat();
navigate();
