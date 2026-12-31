import { enableHeroChat } from "./hero-chat.ts";
import "../motion/tour.ts";
import "../motion/orbit.ts";
import "../motion/speech.ts";
import "../motion/comparison.ts";
import "../motion/toys.ts";
import "../motion/pricing.ts";
import "../motion/sparks.ts";
import "../motion/network.ts";
import { navigate } from "./navigation.ts";
import { enableLogin } from "./login.ts";
import { enablePlayers } from "./players.ts";

const pause = enablePlayers();
enableLogin(pause);
enableHeroChat();
navigate();
