
# Multi-Container Blog project
### frontend: Angular - NGINX / Node.js, cdn: NGINX, backend: Java / Spring Boot, and database: MariaDB
### Updated 261212

This repository contains a Docker Compose setup for 
- an Angular Server-Side Rendering (SSR) application using NGINX and Node.js, 
- a Java Spring Boot backend API, and 
- a MariaDB database. 
- It also includes a separate CDN-like NGINX container for serving static content. 
The project runs four containers on a shared Docker network (`net2`).


<!-- ![app image](containers-mine4.png) -->
<img style="display: block; margin: auto;" src="containers-mine4.png" alt="Project Image" width="600" height="650">

## Project Overview

The setup includes the following services:

1. **Frontend**:
   - NGINX serves the Angular SSR application with a Node.js Express server for server-side rendering.
   - Handles static assets and proxies API requests to the backend service.
   - PM2 starts and monitors the Node.js Express server and restarts it when `server.mjs` changes.

2. **Backend**:
   - Java Spring Boot API running in a separate container.
   - Provides RESTful services for the Angular frontend.
   - Supervisord manages the executable JAR file and restarts it when a newer JAR file is detected.

3. **Database**:
   - MariaDB container for persistent data storage.
   - Used by the backend API for data management.

4. **CDN** :
   - A CDN-like (Content Delivery Network) container for serving static content, e.g.: images, text files, etc.
   - It is configured as a proxy to the main configuration of the NGINX server of the frontend container.

## Prerequisites

Ensure you have the following installed on your host machine:

- [Docker](https://www.docker.com/get-started) (v20.10 or higher)
- [Docker Compose](https://docs.docker.com/compose/install/) (v1.27.0 or higher)

## Project Structure

```
net2/
|-- README.md
|-- docker-compose.yaml
|-- containers-mine3.png
|-- containers-mine4.png
|-- backend/
|   |-- Dockerfile
|   |-- run_jar.sh
|   |-- supervisord.conf
|   |-- api/
|   |   |-- blogbackdemo2-0.0.1-SNAPSHOT.jar
|   |   |-- blogbackdemo3-0.0.1-SNAPSHOT.jar
|   |   |-- blogbackdemo4-0.0.1-SNAPSHOT.jar
|   |   `-- blogbackdemo4-0.0.1-SNAPSHOT_241208.jar
|   `-- older/
|       |-- Dockerfile.01
|       |-- Dockerfile.02
|       `-- logs/
|-- cdn/
|   |-- Dockerfile
|   |-- cdn-nginx.conf
|   `-- content/
|       |-- audio/
|       |-- images/
|       |   `-- app.gif
|       |-- other/
|       `-- video/
|-- database/
|   |-- backup_20241122_133024.sql
|   |-- testblog2_backup_20241122140404.sql
|   |-- create_content_types_table.sql
|   |-- insert_data_into_content_types_table.sql
|   `-- data/
|       |-- backup_20241122_095357.sql
|       `-- mysql/
`-- frontend/
    |-- Dockerfile
    |-- my-default.conf
    |-- pm2.config.js
    |-- start_frontend.sh
    |-- nginx/
    |   |-- default.org
    |   |-- wwwroot/
    |   |-- wwwroot_18.2.11/
    |   |-- wwwroot_ang18-Editor-SupportBlog1/
    |   `-- wwwroot_angular20.0.0-SSR-SEO-SupportBlog2_01/
    `-- older/
        `-- my-default1
```

Runtime data, deployed Angular builds, backup data, and Supervisor logs may differ from this
tree depending on the local environment. Directories such as `backend/api`, `backend/older`,
`database/data`, `frontend/nginx/wwwroot*`, `frontend/older`, secrets under `sec/`, and
deployment documentation under `docs/` are local or ignored where specified in `.gitignore`.

### Services

- **Frontend**:
  - Runs NGINX with Node.js Express for Angular SSR.
  - Accessible at `http://localhost:8001`.
- **CDN**:
  - Runs an internal NGINX server on port `80`.
  - Serves static files from `cdn/content`.
  - Is reachable from the frontend at `http://localhost:8001/cdn/<path>`.
- **Backend**:
  - Runs a Java Spring Boot API.
  - Accessible <u>internally</u> via `http://net2-backend-api:8080`.
- **Database**:
  - Runs MariaDB with exposed port `3306` for <u>internal</u> access.

## Setup Instructions

### 1. Clone the Repository

```bash
git clone https://github.com/zzpzaf/docker-compose-net2.git
cd docker-compose-net2
```


### 2. Build the Docker Images

Run the following command to build the Docker images for all services:

```bash
docker compose build
```

To build without using cached layers:

```bash
docker compose build --no-cache
```

To rebuild only the CDN container:

```bash
docker compose build --no-cache cdn
```


### 3. Start the Services

Start all services in detached mode:

```bash
docker compose up -d
```

### 4. Stop the Services

To stop all running services:

```bash
docker compose stop
```

### 5. Start/Restart the Services

To start all running services:

```bash
docker compose start
```


## Usage

### Access the Frontend

Open your browser and navigate to:

```
http://localhost:8001
```


### Checking the Status

To check the status of all services:

```bash
docker compose ps
```

### Viewing Logs

You can view the logs for each service using:

```bash
docker compose logs frontend
docker compose logs backend
docker compose logs database
docker compose logs cdn
```

### Accessing Static CDN Content

Place files under `cdn/content` and access them through the frontend proxy:

```
http://localhost:8001/cdn/<relative-path>
```

For example, a file stored at `cdn/content/images/app.gif` is available at:

```
http://localhost:8001/cdn/images/app.gif
```

## Configuration Details

### Docker Network: `net2`

All services are part of a user-defined bridge network named `net2`. This allows the containers to communicate with each other using their service names.


## License

This project is licensed under the MIT License.



Read more at my related repos and/or posts: 
---
* **[docker-compose-net2](docker-compose-net2)**
* **[angular20.0.0-SSR-SEO-SupportBlog2](https://github.com/zzpzaf/angular20.0.0-SSR-SEO-SupportBlog2)**
* **[blogbackdemo4](https://github.com/zzpzaf/blogbackdemo4)**
---
* **[Medium](https://medium.com/@zzpzaf.se)**
* **[DevXperiences](https://www.devxperiences.com/developers-posts/)** 


---


