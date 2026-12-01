# DME49C Group 10 — Sea-Chest Valve Simulator

Interactive marine engineering structural simulator for **DME49C — Diploma in Marine Engineering (Group 10)**:
> *Structural Performance Study of an Engine-Room Sea-Chest Cross-Over Valve & Pipe Assembly Bracket*

## Team Profile
- **S1:** Sharon John Lobo (`ALAM024332`) — Geometry & Model Development
- **S2:** Shogun Pudhuseri Ravi (`ALAM024326`) — Simulation & Verification
- **S3:** Soltana Momtaj Mim (`ALAM024365`) — Animation & Communication

## Features
- **3D Labeled Bracket Simulator (`@react-three/fiber` + `@react-three/drei`)**: Single solid L-bracket (200 × 150 × 120 mm, 10 mm default thickness) with live Euler-Bernoulli cantilever bending, stylized brass/copper sea-chest valve & pipe, 50 × 120 mm load patch, optional triangular gusset, OrbitControls, and preset camera angles.
- **Analytical Math Engine (`src/analytical.ts`)**: Real-time calculation of bending moment ($M = P \cdot L$), moment of inertia ($I = bt^3/12$), bending stress, shear stress, von Mises stress ($\sigma_{vm}$), tip deflection ($\delta$), and Factor of Safety ($\text{FoS}$).
- **AI Voice Alarm & Consequence Engine**: Monitors $\delta \le 1.0\text{ mm}$ and $\text{FoS} \ge 2.0$. Crossing into failure drops sea-chest pressure from `3.5 bar` to `0 bar`, flashes critical status, and triggers a debounced `window.speechSynthesis` warning with mute/replay controls.
- **Ansys Verification & Reporting**: Editable mesh independence study (Coarse / Medium / Fine), 2,000 N reaction equilibrium check, baseline vs. gusset comparison, Recharts sensitivity sweep, team contributions & reflections persisted in `localStorage` (`dme49c_g10_*`), and PDF print export.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

The output is generated in `dist/` with `base: './'` configured in `vite.config.ts` for drag-and-drop static deployment on Netlify, Vercel, or GitHub Pages.
