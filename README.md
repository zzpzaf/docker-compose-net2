# docker-compose-net2 – a multi-container blog

The **Docker Compose** setup of a blog site with 4 containers on one Docker network (`net2`):

- **frontend** – NGINX + Node.js, serving the Angular SSR (server-side rendering) app;
- **backend** – the Java Spring Boot REST API;
- **database** – MariaDB;
- **cdn** – a CDN-like NGINX container for static files (images, text, audio, video).

The application code is in two other repositories:
- frontend: **[angular20.0.0-SSR-SEO-SupportBlog2](https://github.com/zzpzaf/angular20.0.0-SSR-SEO-SupportBlog2)** (Angular 21)
- backend: **[blogbackdemo4](https://github.com/zzpzaf/blogbackdemo4)** (Spring Boot 3.5)

This repository holds only the Docker files and the server configuration. The builds of the
frontend and the backend are copied into it by their own deploy scripts.

<img style="display: block; margin: auto;" src="containers-net2.svg" alt="The four containers on the network net2: the applications, ports, bind mounts, NGINX routes, start order and the backend call to the GitHub Gist API" width="720">

---

## Contents

- [Architecture](#architecture)
- [The containers](#the-containers)
- [Technologies](#technologies)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Setup](#setup)
- [Deploying the frontend and the backend](#deploying-the-frontend-and-the-backend)
- [Daily use](#daily-use)
- [Security](#security)
- [Notes and limits](#notes-and-limits)
- [Related repositories and posts](#related-repositories-and-posts)

---

## Architecture

Only the frontend container has a port on the host (**8001**). Its NGINX sends each request to
the right place:

```text
Browser ──► http://localhost:8001 ──► NGINX (frontend container, port 80)
              ├── /assets/   ──► the Angular build's static files (cached for 1 year)
              ├── /blogapi/  ──► backend:  Spring Boot API  (net2-backend-api:8080) ──► MariaDB (net2-database-mariadb:3306)
              ├── /cdn/      ──► cdn:      NGINX            (net2-cdn:80, files of cdn/content/)
              └── /          ──► Node.js SSR server (localhost:4000 inside the container)
                                   └── its own /blogapi/ calls go back through NGINX
```

All containers are on the user-defined bridge network **`net2`**. They reach each other by their
container names (for example `net2-backend-api`).

---

## The containers

| Service | Container name | Built from | Port | What runs in it |
|---|---|---|---|---|
| `frontend` | `net2-frontend-nginx-node` | `frontend/Dockerfile` (Debian bookworm, NGINX 1.22, Node.js 24, pm2) | host **8001** → 80 | NGINX (as root, workers as `www-data`) and **pm2**, which runs the SSR server `server.mjs` as the non-root user `node` |
| `backend` | `net2-backend-api` | `backend/Dockerfile` (Debian bookworm, Java 17, supervisor) | 8080, internal | **supervisord** runs `java -jar /usr/share1/api/app.jar` (program `blogapp`) and restarts it after a crash |
| `database` | `net2-database-mariadb` | image `arm64v8/mariadb:11.5.2-ubi9` | 3306, internal | MariaDB; the data is in `database/data/mysql/` |
| `cdn` | `net2-cdn` | `cdn/Dockerfile` (Debian bookworm, NGINX) | 80, internal | NGINX serving `cdn/content/` |

**Start order and healthchecks.** Every service has a healthcheck (a command Docker runs every
30 s; 3 failures in a row mark it `unhealthy`):

| Service | Healthcheck | Waits for |
|---|---|---|
| `database` | `healthcheck.sh --connect --innodb_initialized` | – |
| `backend` | `GET /blogapi/contenttypes` must answer 200 | a healthy `database` |
| `cdn` | `HEAD /` must answer with an HTTP status line | – |
| `frontend` | `curl http://localhost/` through NGINX | a healthy `cdn` and `backend` |

**Logs.** Every container keeps at most 3 × 10 MB of Docker log (`x-logging` in
`docker-compose.yaml`). The NGINX logs of the frontend go to the Docker log too.

---

## Technologies

| Part | Version |
|---|---|
| Docker Compose | v2 (`docker compose`) |
| Base images | `arm64v8/debian:bookworm` (frontend, backend, cdn) |
| NGINX | 1.22.1 (frontend and cdn) |
| Node.js | 24.24.0 (frontend; the same as the frontend repo's `.nvmrc`) |
| pm2 | 7.x, with pm2-logrotate |
| Java | 17 (Eclipse Temurin) |
| supervisor | Debian package |
| MariaDB | 11.5.2 |

---

## Project structure

```text
net2/
├── docker-compose.yaml        the 4 services, the network, healthchecks, log limits
├── .env.example               template for .env (the database password; .env is git-ignored)
├── .gitignore                keeps the secrets, the data and the deployed builds out of git
├── README.md
├── containers-net2.svg        the diagram in this README (older pictures: containers-mine3/4.png)
├── frontend/
│   ├── Dockerfile
│   ├── my-default.conf        NGINX: the locations above, security headers, CSP
│   ├── start_frontend.sh      starts NGINX, then pm2 as the user node
│   ├── pm2.config.js          the pm2 app "node-server" (server.mjs)
│   └── nginx/wwwroot/         the deployed Angular build (git-ignored; browser/ and server/)
├── backend/
│   ├── Dockerfile
│   ├── blogapp.conf           the supervisord program "blogapp"
│   ├── api/app.jar            the deployed jar (git-ignored)
│   └── older/                 older jars, rollback copies (git-ignored)
├── database/
│   └── data/                  (git-ignored) mysql/ = the MariaDB data, backups/ = dumps and copies
└── cdn/
    ├── Dockerfile
    ├── cdn-nginx.conf
    └── content/               static files: images/, audio/, video/, other/
```

Git-ignored as well: `.env`, `sec/`, `docs/` and log files.

---

## Requirements

- **Docker** with **Docker Compose v2** (`docker compose …`, not the old `docker-compose`).
  Compose must support `depends_on: condition: service_healthy` and `env_file` with `required`
  (Compose 2.24 or newer).
- An **ARM64** computer (for example a Mac with Apple Silicon). The images are `arm64v8/…`; on an
  x86 computer, change them (for example `debian:bookworm`, `mariadb:11.5.2-ubi9`).
- To deploy the code: the frontend and backend repositories, with Node.js 24 + the Angular CLI
  and Java 17 (see their README files).

---

## Setup

### 1. Clone the repository into `~/DOCKER_SHARE1/net2`

`docker-compose.yaml` mounts **absolute paths** (`~/DOCKER_SHARE1/net2/frontend`, …), and the
deploy scripts of the other repositories copy their builds there. So clone it into exactly
this folder (or change the paths in all three repositories):

```bash
git clone https://github.com/zzpzaf/docker-compose-net2.git ~/DOCKER_SHARE1/net2
```

```bash
cd ~/DOCKER_SHARE1/net2
```

### 2. Create the `.env` file and the folders

```bash
cp .env.example .env
```

Then set `SPRING_DATASOURCE_PASSWORD` in `.env` to the password of the database user `user1`
(for a new database: choose one; letters and digits only, because Compose reads a `$` as the
start of a variable). The backend gets it through `env_file` (`required: true`: the stack does
not start without `.env`). Never put the password into git.

The data and jar folders are git-ignored, so a new clone does not have them:

```bash
mkdir -p database/data/mysql backend/api
```

### 3. Create the database (only for a new, empty data folder)

`docker-compose.yaml` expects a database that already exists. With an empty
`database/data/mysql/`, the `database` container stops with
`Database is uninitialized and password option is not specified`. So create the database once
with a temporary container.

Create the file `db-init.env` (git-ignored) with these 4 lines:

```text
MARIADB_ROOT_PASSWORD=<a password for root>
MARIADB_DATABASE=testblog2
MARIADB_USER=user1
MARIADB_PASSWORD=<the same password as in .env>
```

```bash
docker run -d --name db-init --env-file db-init.env -v ~/DOCKER_SHARE1/net2/database/data/mysql:/var/lib/mysql arm64v8/mariadb:11.5.2-ubi9
```

```bash
docker logs -f db-init
```

When `ready for connections` appears for the second time (about 10 seconds), press Ctrl+C and
remove the container and the file:

```bash
docker stop db-init && docker rm db-init && rm db-init.env
```

### 4. Create the tables (only for a new database)

`schema.sql` is in the [backend repository](https://github.com/zzpzaf/blogbackdemo4)
(`src/main/resources/scripts/`). **It drops the tables first: never run it on a database with
posts.** The statement separator of the file is `@`. The 3 content types are needed too: without
them the backend healthcheck gets a 404, and the frontend does not start. Change the first line if
the backend repository is in another folder:

```bash
SCRIPTS=~/blogbackdemo4/src/main/resources/scripts
{
  echo 'DELIMITER @'
  cat "$SCRIPTS/schema.sql"
  echo
  echo 'DELIMITER ;'
  echo "INSERT INTO content_types (cont_type_identifier) VALUES ('plain'), ('mark'), ('html');"
} > database/first-setup.sql
```

```bash
docker compose up -d --wait database
```

```bash
docker compose exec database mariadb -u user1 -p testblog2 -e "source first-setup.sql"
```

```bash
rm database/first-setup.sql
```

If you have a backup of the blog database, load the backup instead of these files.

### 5. Start the backend and deploy the jar

```bash
docker compose up -d --build backend
```

Then run `./build-and-deploy.sh` in the backend repository. The first time it may print
`blogapp: ERROR (not running)` (there was no Java process to stop); it must end with `RUNNING`.

### 6. Start everything and deploy the frontend

```bash
docker compose up -d --build
```

Then run `./build-and-deploy.sh` in the frontend repository (after `nvm install` and
`npm install`). The first time it stops with `Process or Namespace node-server not found`: pm2 had
no build to run when the container started. The build is in its place now, so restart the
container once:

```bash
docker compose restart frontend
```

### 7. Check

```bash
docker compose ps
```

All four should say `(healthy)` after about a minute. Then open **http://localhost:8001**. The blog
is empty: the first post needs at least one row in `categories` and one in `users`.

---

## Deploying the frontend and the backend

The code is not built here. Each application repository has a `build-and-deploy.sh` script:

| Repository | What the script does | Downtime |
|---|---|---|
| frontend | `ng build`; copies the build to `frontend/nginx/wwwroot.new/`; swaps the folders with two `mv` (the old build stays as `wwwroot.prev/`); `pm2 reload node-server`; checks that the new build is served and rendered on the server | about 1 s for SSR pages |
| backend | `./mvnw package`; copies the jar to `backend/api/app.jar.tmp` and renames it to `app.jar`; `supervisorctl restart blogapp`; checks that `blogapp` is RUNNING | about 2 s for the API |

Nothing watches these folders: the scripts reload or restart the processes themselves.

**Rollback** of the frontend (by hand):

```bash
cd ~/DOCKER_SHARE1/net2/frontend/nginx && mv wwwroot wwwroot.bad && mv wwwroot.prev wwwroot
```

```bash
docker compose -f ~/DOCKER_SHARE1/net2/docker-compose.yaml exec -T -u node frontend pm2 reload node-server
```

---

## Daily use

Run these commands in `~/DOCKER_SHARE1/net2`.

**Start, stop, status:**

```bash
docker compose up -d
```

```bash
docker compose stop
```

```bash
docker compose ps
```

**After a change** to a Dockerfile, `docker-compose.yaml`, `frontend/my-default.conf` or
`backend/blogapp.conf` (they are copied into the images), rebuild:

```bash
docker compose up -d --build
```

To rebuild only the frontend (without restarting the others):

```bash
docker compose build frontend
```

```bash
docker compose up -d frontend
```

**Logs:**

```bash
docker compose logs -f frontend
```

The frontend log mixes NGINX and pm2 lines. The backend's own log is inside its container:

```bash
docker compose exec backend tail -n 50 /var/log/supervisor/blogapp.log
```

**pm2** runs as the user `node`, so every pm2 command needs `-u node` (as root, pm2 starts a
second, empty daemon):

```bash
docker compose exec -u node frontend pm2 list
```

**The backend process:**

```bash
docker compose exec backend supervisorctl status blogapp
```

**Static files (cdn):** put a file under `cdn/content/` and open it through the frontend. For
example, `cdn/content/images/app.gif` is
[http://localhost:8001/cdn/images/app.gif](http://localhost:8001/cdn/images/app.gif).

**Database backup** (only the blog database; the file goes to the git-ignored backups folder):

```bash
docker compose exec -T database mariadb-dump -u root -p --databases testblog2 > database/data/backups/testblog2_backup.sql
```

---

## Security

- **Security headers** on every answer of the frontend NGINX: an enforced
  `Content-Security-Policy`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin` and `X-Frame-Options: DENY`; no NGINX
  version (`server_tokens off`).
- **Only port 8001** is published. The backend, the database and the cdn are reachable only
  inside the `net2` network.
- The Node.js server runs as the non-root user `node`.
- **No secrets in git:** the database password is only in `.env`.
- **There is no login yet** in the application: anyone who reaches the site can change posts. Do
  not publish the stack on the internet before a login is added.

---

## Notes and limits

- **Public deployment.** The site builds its SEO addresses from the request's host name, and
  Angular renders on the server only for allowed host names (today `localhost` and
  `127.0.0.1`, set in the frontend's `angular.json`). A public site needs a fixed host name in
  NGINX (`server_name`) and that name in the frontend's allowed hosts.
- **NGINX and Node.js share one container.** The SSR server sends its API calls through the
  NGINX of the same container. Splitting them would need changes in the frontend.
- The frontend image keeps some debugging tools (`git`, `mc`, `sudo`, …) on purpose.
- Supervisor's log files are inside the backend container, so they are lost when the container is
  recreated.

---

## License

This project is licensed under the MIT License.

---

## Related repositories and posts

Repositories:
- **[docker-compose-net2](https://github.com/zzpzaf/docker-compose-net2)** – this Docker stack
- **[angular20.0.0-SSR-SEO-SupportBlog2](https://github.com/zzpzaf/angular20.0.0-SSR-SEO-SupportBlog2)** – the Angular SSR frontend
- **[blogbackdemo4](https://github.com/zzpzaf/blogbackdemo4)** – the Spring Boot backend

Posts:
- **[Medium](https://medium.com/@zzpzaf.se)**
- **[DevXperiences](https://www.devxperiences.com/developers-posts/)**
