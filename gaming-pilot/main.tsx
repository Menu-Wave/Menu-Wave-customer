import { createRoot } from "react-dom/client";
import Arcade from "./src/gaming/Arcade";
import "./pilot.css";

const mount = document.getElementById("root")!;
const root = createRoot(mount);
root.render(<Arcade />);

let running = false;
let locked = false;

async function checkAccess() {
  if (running || locked) return;
  running = true;
  try {
    const response = await fetch("/_menu-wave/pilot/status", {
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(2500),
    });
    if (response.status === 204) return;
  } catch {
    // An unreachable access check closes the pilot UI.
  } finally {
    running = false;
  }
  locked = true;
  clearInterval(timer);
  document.removeEventListener("visibilitychange", onVisibility);
  root.unmount();
  const message = document.createElement("p");
  message.className = "pilot-closed";
  message.textContent = "Gaming pilot access has ended.";
  mount.replaceChildren(message);
}

function onVisibility() {
  if (!document.hidden) void checkAccess();
}

const timer = window.setInterval(checkAccess, 10_000);
document.addEventListener("visibilitychange", onVisibility);
