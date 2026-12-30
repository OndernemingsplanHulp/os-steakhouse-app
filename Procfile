web: node --max-old-space-size=${GEHEUGEN_MB:-160} node_modules/next/dist/bin/next start -p $PORT
postdeploy: node scripts/online.mjs
