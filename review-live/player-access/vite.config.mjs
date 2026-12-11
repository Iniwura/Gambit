import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{outDir:'dist/player-access',lib:{entry:'entry.mjs',formats:['es'],fileName:()=> 'gambit-player-access.mjs'},target:'es2022'}});
