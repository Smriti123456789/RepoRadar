# RepoRadar Architecture

## System Overview

RepoRadar is structured as a decoupled monorepo with clear boundaries between the presentation layer (`frontend/`), the API and analysis engine (`backend/`), and technical documentation (`documentation/`).

## Phase 2 Architecture (Cinematic Experience & Product Preview)

### Frontend (`frontend/src/`)
- **`assets/characters/` & `assets/environments/`**: Canonical character reference sheet (`sora-reference-sheet.jpg`), four consistent pose keyframes for Sora Sato (`sora-typing.jpg`, `sora-overwhelmed.jpg`, `sora-amazed.jpg`, `sora-relieved.jpg`), and the futuristic night-time developer studio (`dev-room-bg.jpg`).
- **`components/animations/`**:
  - `ThreeAtmosphere.tsx`: Lightweight Three.js WebGL 3D particle field responding to scroll depth, disabled automatically when `prefers-reduced-motion` is enabled.
  - `CharacterStage.tsx`: Layered character renderer with volumetric rim-light aura and subtle breathing motion.
  - `FloatingCodeWindow.tsx`: Depth-layered code panels for Scene 2's multiplying chaos.
- **`components/scenes/`**:
  - Five interconnected scroll-driven scenes (`Scene1Developer` through `Scene5Dashboard`) synchronized via GSAP `ScrollTrigger` (`scrub: 1`, desktop-pinned via `gsap.matchMedia()`), supporting bidirectional forward and reverse scrolling.
- **`components/dashboard/`**:
  - Interactive React dashboard components (`ArchitectureGraph` with `@xyflow/react`, `FileExplorer`, `LanguageChart`, `QualityCards`, `AiAssistantPreview`) powered by clearly labeled sample demonstration data in `lib/sampleData.ts`.

### Backend (`backend/`)
- Unchanged from Phase 1 (`app/main.py`, `app/core/config.py`, `app/api/health.py`). Live GitHub ingestion and Gemini AI analysis remain scoped for Phase 3.
