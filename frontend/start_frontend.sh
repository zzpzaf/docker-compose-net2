#!/bin/sh

# version 0.0.2 - 261215 - pm2 and the Node (SSR) server run as the non-root user `node`
#                 (runuser -u node: HOME=/home/node, so pm2 uses /home/node/.pm2). NGINX still
#                 starts as root (port 80); its workers run as www-data. Architecture §6.11.
# version 0.0.1 - 241117
# ----------------------------------------------------------------
# This is a bash script that starts up both the nginx daemon and 
# the node (express) server (via pm2) that handles Angular SSR requests 
# ----------------------------------------------------------------


# Start NGINX in the background
nginx -g 'daemon off;' &

# Start the Node.js server with PM2 using the config file
# 261215 - as the user `node` (was: as root)
runuser -u node -- pm2 start /usr/share1/pm2.config.js

# Keep the shell script running
# 261215 - exec: this process becomes `pm2 logs` (as node), and stays the container's main process
exec runuser -u node -- pm2 logs