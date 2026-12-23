# Human Matrix Group

![Next.js](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000?logo=threedotjs)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss&logoColor=white)

The company website for **Human Matrix Group**, the Indore-based parent of Human Matrix Securite (integrated facilities and waste management), Apricity Digital Labs and Solaris. It replaces the old Wix site with a fast, animated, accessible build.

The home page opens on a scroll-driven 3D map of India that lights up the places we work. Below it, a scroll-driven timeline carries the company's story from 2011 to today.

## Pages

| Route | What it shows |
|---|---|
| `/` | 3D India network map, pillars, proof band, timeline, who we serve, careers teaser |
| `/services` | Catalogue by pillar, how we work, buyer-specific views |
| `/gallery` | Photo folders from estates, ceremonies, schools and the Solaris facility |
| `/about` | Story, values, leadership |
| `/careers` and `/careers/[role]` | Culture, role search, application form |
| `/contact` | Contact form |
| `/privacy` | Privacy policy |

Old Wix URLs redirect to the nearest new page (see [next.config.ts](next.config.ts)).

## Quick start

Requires Node 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | Does |
|---|---|
| `npm run dev` | Dev server (builds into `.next-dev`, so it never clashes with a build) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |

## How it fits together

```mermaid
flowchart LR
  C[src/content<br/>copy, cities, gallery, clients] --> P[src/app<br/>routes]
  P --> K[src/components<br/>hero, timeline, services, gallery...]
  K --> M[motion: Lenis + Framer Motion]
  K --> T[three.js scenes<br/>map, timeline vehicles]
  B[blender/ + models-src/] -->|exported .glb| T
```

- **Content is data.** Page copy, the 33 work locations, gallery folders, clients and milestones live in [src/content/](src/content/). Edit those files, not the components. Copy must stay within the approved fact sheet; anything unconfirmed needs client sign-off before going live.
- **Components** are grouped per page in [src/components/](src/components/). Shared scroll, reveal and parallax behaviour is in `components/motion/`.
- **3D** uses plain three.js (no wrapper). Models are `.glb` files in `public/models`, with Draco decoders in `public/draco`. They are built from the Blender scripts in [blender/](blender/) and [models-src/](models-src/).

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 3 · three.js · Framer Motion · Lenis smooth scroll · lucide-react icons.

## Project notes

Planning notes (brand, facts, roadmap, phase log) are kept locally and are not in this repo. Model and photo sources are recorded in [public/models/LICENSES.md](public/models/LICENSES.md).

## Working rules

- Keep copy within the approved fact sheet. Do not invent claims, numbers or captions.
- Run `npm run typecheck` and `npm run lint` before committing.
- Photos and 3D assets must be licensed; record sources in the relevant licence file.
