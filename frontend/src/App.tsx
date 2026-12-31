import { Navbar } from "./components/navigation/Navbar";
import { ThreeAtmosphere } from "./components/animations/ThreeAtmosphere";
import { CinematicVideoSection } from "./components/scenes/CinematicVideoSection";
import { Scene5Dashboard } from "./components/scenes/Scene5Dashboard";
import { Footer } from "./components/layout/Footer";

export function App() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#040611] text-slate-100">
      <ThreeAtmosphere />
      <Navbar />

      <main>
        <CinematicVideoSection />
        <Scene5Dashboard />
      </main>

      <Footer />
    </div>
  );
}

export default App;
