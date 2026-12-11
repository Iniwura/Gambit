import {defineConfig} from 'vite';
import {nodePolyfills} from 'vite-plugin-node-polyfills';
export default defineConfig({base:'./',define:{'process.env.NODE_ENV':JSON.stringify('production')},plugins:[nodePolyfills({include:['buffer','process'],globals:{Buffer:true,global:true,process:true}})],build:{outDir:'dist/player-access',lib:{entry:'entry.mjs',formats:['es'],fileName:()=> 'gambit-player-access.mjs'},target:'es2022'}});
