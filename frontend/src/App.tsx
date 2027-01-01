import { useEffect, useState } from "react";
import type { User } from "./components/ui/AccountButton";
import { Navbar } from "./components/navigation/Navbar";
import { ThreeAtmosphere } from "./components/animations/ThreeAtmosphere";
import { NeonCursorTrail } from "./components/animations/NeonCursorTrail";
import { EzraAgent } from "./components/ui/EzraAgent";
import { CinematicVideoSection } from "./components/scenes/CinematicVideoSection";
import { Scene5Dashboard } from "./components/scenes/Scene5Dashboard";
import { Footer } from "./components/layout/Footer";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    // The pinned story adds its scroll distance after the browser resolves the initial hash.
    if (location.hash !== "#scene-5") return;
    const frame = requestAnimationFrame(() => document.getElementById("scene-5")?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#170F21] text-[#FFF5FC]">
      <ThreeAtmosphere />
      <NeonCursorTrail />
      <Navbar user={user} setUser={setUser} />

      <main>
        <CinematicVideoSection />
        <Scene5Dashboard key={JSON.stringify([user?.email, user?.github])} user={user} />
      </main>

      <Footer />
      <EzraAgent key={user?.email ?? "guest"} firstName={user?.first_name} />
    </div>
  );
}

export default App;
