
# Dockerfile
# --------------------------------------------------------------------------------------------------------------
# Version 0.0.8 - The NGINX logs go to the container output (Docker log), not to files: access.log and
#                 error.log are symbolic links to /dev/stdout and /dev/stderr. So Docker's log limit
#                 (compose x-logging: 3 x 10 MB) applies to them too. Backlog B3 - 261215.
# Version 0.0.7 - pm2 and the Node (SSR) server run as the non-root user `node` (uid 1000), see
#                 start_frontend.sh. pm2's home and logs: /home/node/.pm2 (was /root/.pm2).
#                 Architecture §6.11 - 261215. The debugging tools stay installed for now
#                 (removing them is backlog B7).
# Version 0.0.6 - pm2-logrotate: the pm2 log files are rotated (max 10 MB, 5 compressed copies). Logging
#                 step 2 - architecture risk §6.7 - 261215
# Version 0.0.5 - Node 24 LTS (copied from the official node:24-bookworm-slim image) replaces Debian's
#                 Node 18 (apt nodejs/npm, end-of-life). Same major version as the build (.nvmrc) - 261214
# Version 0.0.4 - The procps (ps) utility has been adde to the installation list, necessary for pm2 - 250526
# Version 0.0.3 frontend with nginx, node, and PM2 - 241117
# --------------------------------------------------------------------------------------------------------------

# Use Debian 12 (Bookworm) as the base image
FROM arm64v8/debian:bookworm 

# Initial: If you wish you can install some basic utiliies / packages 
# Then if everything is OK you can commend them out in production
# 261215 - Kept on purpose for work inside the container. Backlog B7: remove them from the runtime
# image later (only procps, used by pm2, and curl are needed to run the site).
RUN apt-get update && \
    apt-get install -y sudo procps wget curl iputils-ping net-tools lsof software-properties-common unzip p7zip-full bzip2 mc git && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# 261215 - The non-root user that runs pm2 and the Node (SSR) server (v0.0.7).
# A home folder for pm2 (/home/node/.pm2), no password, not in the sudo group, no login shell.
RUN useradd --create-home --uid 1000 --shell /usr/sbin/nologin node


# Install Nginx (Node is NOT installed from apt: Debian bookworm only has Node 18, which is end-of-life)
RUN apt-get -y update && apt-get -y install nginx && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# 261215 - Backlog B3: send the NGINX logs to the container output instead of files (v0.0.8).
# Why: nothing limited the size of /var/log/nginx/access.log and error.log in the container
# (Debian's logrotate config for nginx exists, but no logrotate or cron program runs here).
# How: nginx.conf keeps writing to /var/log/nginx/access.log and error.log, but these names are now
# symbolic links (names that point to another file) to /dev/stdout and /dev/stderr. The NGINX master
# (root, started by start_frontend.sh) opens them at start-up, so the lines go to the same output
# as `pm2 logs`: Docker stores them, `docker compose logs frontend` shows them, and the compose
# x-logging limit (3 files x 10 MB) applies. The official nginx Docker image uses the same method.
# Requests for existing files under /assets/ are still not logged (`access_log off` in my-default.conf);
# a missing file is logged (one [error] line and one 404 line), because its 404 goes through error_page.
RUN ln -sf /dev/stdout /var/log/nginx/access.log && \
    ln -sf /dev/stderr /var/log/nginx/error.log

# 261204
# Install Node 24 LTS (with npm) from the official Node image (same Debian bookworm base, arm64).
# Keep the major version equal to the build's Node (.nvmrc in the frontend repo).
# Rebuild with --pull to get the latest 24.x: docker compose build --pull frontend
COPY --from=node:24-bookworm-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=node:24-bookworm-slim /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm && \
    ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx && \
    node -v && npm -v

#Install globally the PM2 process manager 
RUN npm install -g pm2 

# 261215 - The next step runs as `node`, so pm2-logrotate and its settings are stored in
# /home/node/.pm2 (the pm2 home of the user that runs pm2). USER root is set again after it.
USER node

# 261215 - Log rotation for the pm2 log files (/home/node/.pm2/logs/node-server-*.log; v0.0.6: /root/.pm2).
# Logging step 2 - architecture risk §6.7 (docs/frontend/logging-design.md, section 12).
# pm2-logrotate is a pm2 module: when a log file reaches max_size, it renames and compresses it,
# and keeps only the newest `retain` copies. The settings are stored in the pm2 home inside the
# image (/home/node/.pm2/ since v0.0.7; was /root/.pm2/), so every new container has them.
# `pm2 install` starts the pm2 daemon during the build; `pm2 kill` stops it again, so the build
# finishes cleanly.
RUN pm2 install pm2-logrotate && \
    pm2 set pm2-logrotate:max_size 10M && \
    pm2 set pm2-logrotate:retain 5 && \
    pm2 set pm2-logrotate:compress true && \
    pm2 kill

# 261215 - Back to root: start_frontend.sh starts the NGINX master as root (it needs root to open
# port 80; its worker processes run as www-data), and then pm2 as `node` with runuser.
USER root

# Copy the configuration for the default server for the NGINX
COPY ./my-default.conf /etc/nginx/sites-available/default

# EXPOSE 80

# *** Add a non-root user ***
# 261215 - Replaced by the user `node` above (v0.0.7): no password and no sudo group.
# Do NOT create a user home directory and put the user inside the SUDO group 
# RUN useradd -M -p "$(openssl passwd -6 passw01)" debanos && usermod -aG sudo debanos	
# or
# Create a user WITH the default home directory and put the user inside the SUDO group 
# RUN useradd -rm -p "$(openssl passwd -6 passw01)" debanos && usermod -aG sudo debanos	


# Run the Nginx server 
# CMD ["nginx", "-g", "daemon off;"]

# Run the Nginx server and Node (Express) server
# CMD ["sh", "-c", "nginx -g 'daemon off;' & node /usr/share1/nginx/wwwroot/server/server.mjs"]
# Use the startup script as the CMD
CMD ["/usr/share1/start_frontend.sh"]



# Switch to user debanos
# USER debanos

# -----------------------------------------------------------------------------------
#
# Build the Dockerfile by running:
# docker build -t debian12gen_front .  
# or
# docker builder prune
# docker build --no-cache -t debian12gen_front .

# Create and start the container - we have defined the initial command via CMD, so we start the container without using /bin/bash
# docker run -it -d -v ~/DOCKER_SHARE1/debian12gen2/frontend:/usr/share1 -p 8000:80 --name front-nginx1 debian12gen_front


# Jump into the container shell
# docker exec -it debian12.7_gen_img2cont2 /bin/bash

# Change the root password (*** passwd is not a password! *** you will be asked to enter a new password!)
# docker exec -itu 0 front-nginx1 passwd




