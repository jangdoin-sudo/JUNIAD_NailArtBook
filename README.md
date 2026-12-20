# JUNIAD Nail Artbook

React + TypeScript mobile nail artbook with local IndexedDB storage, ZIP backup/restore, Beauty UI themes, and the JUNIAD Motion Reorder runtime.

## Production

```sh
npm ci
npm run build
npm run preview
```

The deployable production output is `dist/`.

## Development

```sh
npm run dev
```

## Local editor

The `tools/editor` directory is an ignored local development area and is not part of production builds or public repository contents. If it is present locally, start it with:

```sh
npm run dev:edit
```

The production build remains independent of this directory.

## Data

Application data is stored in browser IndexedDB. ZIP backup/restore is provided in-app; new backups contain a SHA-256 integrity manifest and restore validates file names, sizes, and hashes.
