# RepoRadar Scroll-Driven Video Assets

Drop real `.mp4` or `.webm` videos into this directory to activate native
scroll-scrubbed video playback (`HTMLVideoElement.currentTime` synced to GSAP
`ScrollTrigger`). No fake videos are bundled or generated.

Expected optional asset paths:
- `hero-story.mp4` — Full-screen Hero / Scene 1 opening loop or scroll sequence
- `chaos-to-structure.mp4` — Scene 4 chaos-to-architecture transformation clip

Encoding tips for smooth bidirectional scrolling:
- Use **all-intra / short GOP** (keyframe every 1–5 frames, e.g. `-g 1` or `-g 5`)
- H.264 (`libx264`), `yuv420p`, `-movflags +faststart`, muted (`-an`)
- Example ffmpeg command:
  ```bash
  ffmpeg -i input.mp4 -an -c:v libx264 -pix_fmt yuv420p -g 1 -crf 23 -movflags +faststart hero-story.mp4
  ```

When a video file is absent or cannot load, `ScrollScrubVideo` automatically
renders the layered GSAP + ARIA character fallback animation without errors.
