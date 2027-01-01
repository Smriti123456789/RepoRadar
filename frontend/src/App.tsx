import { Navbar } from "./components/navigation/Navbar";
import { ThreeAtmosphere } from "./components/animations/ThreeAtmosphere";
import { NeonCursorTrail } from "./components/animations/NeonCursorTrail";
import { EzraAgent } from "./components/ui/EzraAgent";
import { CinematicVideoSection } from "./components/scenes/CinematicVideoSection";
import { Scene5Dashboard } from "./components/scenes/Scene5Dashboard";
import { Footer } from "./components/layout/Footer";

export function App() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#05040A] text-[#F4F6FB]">
      <ThreeAtmosphere />
      <NeonCursorTrail />
      <Navbar />

      <main>
        <CinematicVideoSection />
        <Scene5Dashboard />
      </main>

      <Footer />
      <EzraAgent />
    </div>
  );
}

export default App;
