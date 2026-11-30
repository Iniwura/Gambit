import {defineConfig} from 'vite';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('.',import.meta.url));

// Keep the game and opt-in, wallet-signed testnet deployment helper separate.
export default defineConfig({
  build:{
    rollupOptions:{
      input:{
        game:resolve(root,'index.html'),
        deployment:resolve(root,'deploy.html')
      }
    }
  }
});
