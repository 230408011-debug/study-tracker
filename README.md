# Study Tracker

Stand-alone full-stack study course and task tracker built with **React + Vite + React Router**, **nginx**, **Express 5 + Mongoose**, **MongoDB**, and **Docker Compose**.

---

## 1. Running the Full Stack with Docker Compose (Clean Clone)

1. Clone the repository and enter the folder:
   ```bash
   git clone https://github.com/230408011-debug/study-tracker.git
   cd study-tracker
   ```
2. Copy the root environment template and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
   Required variables in `.env`:
   - `MONGO_ROOT_USER` — MongoDB root username (e.g., `studyadmin`)
   - `MONGO_ROOT_PASSWORD` — Strong MongoDB root password
   - `MONGO_DB` — Database name (e.g., `study_tracker`)
   - `NGINX_PORT` — Host port published by nginx (defaults to `8080`)
3. Build and start the entire stack:
   ```bash
   docker compose up -d --build
   ```
4. Seed sample courses and tasks (safe to run repeatedly without creating duplicates):
   ```bash
   docker compose exec api node seed.js
   ```
5. Open the application in your browser at **`http://localhost:8080`** (or the port set in `NGINX_PORT`).

---

## 2. Running Without Docker (Local Development)

1. Make sure a local MongoDB instance is running on port `27017` (with matching credentials).
2. Configure and start the Express API (port `3000`):
   ```bash
   cd server
   cp .env.example .env
   # Edit server/.env and set MONGODB_URI
   npm install
   npm run seed   # optional sample data
   npm run dev
   ```
3. In a second terminal, start the React + Vite dev server (port `5173`):
   ```bash
   cd client
   npm install
   npm run dev
   ```
4. Open **`http://localhost:5173`**. Vite proxies all `/api/*` requests to `http://localhost:3000`, so the React code uses relative `/api/...` URLs only.

### Environment Loader Choice (`--env-file` vs `dotenv`)

In local development, this project uses Node.js's built-in **`--env-file=.env`** flag (`node --env-file=.env --watch server.js`) instead of adding the `dotenv` package. Node LTS natively loads `.env` before the application starts, keeps dependencies minimal, and ensures the production container (`CMD ["node", "server.js"]`) never looks for or requires a `.env` file inside the image because Docker Compose injects environment variables directly.

---

## 3. Project Structure

```text
study-tracker/
├── compose.yaml                # Orchestrates mongo, api, and nginx services + named volume
├── .env.example                # Template for root Compose environment variables
├── .gitignore                  # Excludes node_modules, .env, and build artifacts
├── README.md
├── server/
│   ├── config.js               # Single process.env reader; validates & exports frozen config
│   ├── app.js                  # Express 5 app setup, JSON parser, routers, notFound & errorHandler
│   ├── server.js               # Connects to MongoDB, syncs indexes, then listens on 0.0.0.0
│   ├── seed.js                 # Idempotent script that inserts sample courses and tasks
│   ├── models/
│   │   ├── jsonTransform.js    # Shared toJSON transform exposing id and removing _id and __v
│   │   ├── Course.js           # Course schema (name, uppercase unique code, timestamps)
│   │   └── Task.js             # Task schema (title, course ref, status enum, dueDate, timestamps)
│   ├── routes/
│   │   ├── courses.js          # /api/courses router (CRUD, 409 on duplicate code or course with tasks)
│   │   └── tasks.js            # /api/tasks router (CRUD, status/course filters, pagination)
│   ├── middleware/
│   │   ├── HttpError.js        # Custom error class with status, message, and optional details
│   │   ├── notFound.js         # Converts unmatched routes into a 404 HttpError
│   │   └── errorHandler.js     # Central 4-arg error middleware returning one consistent JSON shape
│   ├── Dockerfile              # Pinned node:22-alpine LTS, npm ci --omit=dev, non-root node user
│   ├── .dockerignore
│   └── .env.example
└── client/
    ├── src/
    │   ├── api/
    │   │   ├── request.js      # Shared fetch wrapper parsing JSON and throwing server error.message
    │   │   ├── courses.js      # Relative /api/courses requests
    │   │   └── tasks.js        # Relative /api/tasks requests with filters and pagination
    │   ├── components/         # Layout, CourseForm, TaskForm, TaskFilters, Pagination
    │   ├── pages/
    │   │   ├── TasksPage.jsx   # Main page (/) with filters, pagination, tasks & courses management
    │   │   └── CoursePage.jsx  # Single course page (/courses/:id) with its tasks
    │   ├── App.jsx             # React Router routes (/ and /courses/:id)
    │   ├── main.jsx
    │   └── styles.css
    ├── nginx.conf              # Serves built client with try_files SPA fallback & /api/ reverse proxy
    ├── Dockerfile              # Multi-stage build (node:22-alpine builder -> nginx:1.27-alpine)
    ├── .dockerignore
    ├── index.html
    └── vite.config.js          # Dev proxy forwarding /api to http://localhost:3000
```

---

## 4. Testing Evidence (Section 7)

### 4.1 `docker compose ps` (Only `nginx` publishes a host port)

```text
$ docker compose ps
NAME                    IMAGE                 COMMAND                  SERVICE   CREATED          STATUS                    PORTS
study-tracker-api-1     study-tracker-api     "docker-entrypoint.s…"   api       40 seconds ago   Up 32 seconds             3000/tcp
study-tracker-mongo-1   mongo:8               "docker-entrypoint.s…"   mongo     40 seconds ago   Up 39 seconds (healthy)   27017/tcp
study-tracker-nginx-1   study-tracker-nginx   "/docker-entrypoint.…"   nginx     39 seconds ago   Up 31 seconds             0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
```

Idempotent seeding check:
```text
$ docker compose exec api node seed.js
Seed complete: 3 new course(s), 6 new task(s).

$ docker compose exec api node seed.js
Seed complete: 0 new course(s), 0 new task(s).
```

### 4.2 Error Handling Evidence (Section 3 JSON Shape)

**Malformed JSON (`400`):**
```text
$ curl -i -X POST http://localhost:8080/api/courses -H "Content-Type: application/json" -d '{bad json'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":{"status":400,"message":"Invalid JSON"}}
```

**Malformed ID (`400`):**
```text
$ curl -i http://localhost:8080/api/courses/not-a-valid-id
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":{"status":400,"message":"Invalid id"}}
```

**Unknown ID (`404`):**
```text
$ curl -i http://localhost:8080/api/courses/65f000000000000000000000
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{"error":{"status":404,"message":"Course not found"}}
```

**Validation Failure (`400` with `details`):**
```text
$ curl -i -X POST http://localhost:8080/api/tasks -H "Content-Type: application/json" -d '{}'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":{"status":400,"message":"Validation failed","details":[{"field":"title","message":"Task title is required"},{"field":"course","message":"Course is required"}]}}
```

**Duplicate Course Code (`409`):**
```text
$ curl -i -X POST http://localhost:8080/api/courses -H "Content-Type: application/json" -d '{"name":"Duplicate Web","code":"web101"}'
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"error":{"status":409,"message":"Duplicate value","details":[{"field":"code","message":"code must be unique"}]}}
```

**Deleting a Course That Still Has Tasks (`409`):**
```text
$ curl -i -X DELETE http://localhost:8080/api/courses/6b23b3d86f13ce5fb100340f
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"error":{"status":409,"message":"Cannot delete a course that still has tasks"}}
```

**Unknown URL (`404`):**
```text
$ curl -i http://localhost:8080/api/does-not-exist
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{"error":{"status":404,"message":"Cannot GET /api/does-not-exist"}}
```

### 4.3 Task Listing (Filters & Pagination)

**Status filter (`status=doing`):**
```text
$ curl -s "http://localhost:8080/api/tasks?status=doing"
{"items":[{"title":"Review MongoDB unique indexes and pagination","course":{"name":"Database Systems","code":"DB202","id":"6b23b3d86f13ce5fb1003412"},"status":"doing","dueDate":"2026-12-18T00:00:00.000Z","createdAt":"2026-12-17T10:05:12.202Z","updatedAt":"2026-12-17T10:05:12.202Z","id":"6b23b3d86f13ce5fb1003421"},{"title":"Configure nginx reverse proxy and SPA fallback","course":{"name":"Web Programming","code":"WEB101","id":"6b23b3d86f13ce5fb100340f"},"status":"doing","dueDate":"2026-12-17T00:00:00.000Z","createdAt":"2026-12-17T10:05:12.192Z","updatedAt":"2026-12-17T10:05:12.192Z","id":"6b23b3d86f13ce5fb100341b"}],"page":1,"limit":10,"total":2}
```

**Course filter (`course=6b23b3d86f13ce5fb100340f`):**
```text
$ curl -s "http://localhost:8080/api/tasks?course=6b23b3d86f13ce5fb100340f"
{"items":[{"title":"Write Docker Compose healthcheck notes","course":{"name":"Web Programming","code":"WEB101","id":"6b23b3d86f13ce5fb100340f"},"status":"todo","dueDate":"2026-12-20T00:00:00.000Z","createdAt":"2026-12-17T10:05:12.198Z","updatedAt":"2026-12-17T10:05:12.198Z","id":"6b23b3d86f13ce5fb100341e"},{"title":"Configure nginx reverse proxy and SPA fallback","course":{"name":"Web Programming","code":"WEB101","id":"6b23b3d86f13ce5fb100340f"},"status":"doing","dueDate":"2026-12-17T00:00:00.000Z","createdAt":"2026-12-17T10:05:12.192Z","updatedAt":"2026-12-17T10:05:12.192Z","id":"6b23b3d86f13ce5fb100341b"},{"title":"Build Express 5 routers and error handler","course":{"name":"Web Programming","code":"WEB101","id":"6b23b3d86f13ce5fb100340f"},"status":"done","dueDate":"2026-12-10T00:00:00.000Z","createdAt":"2026-12-17T10:05:12.185Z","updatedAt":"2026-12-17T10:05:12.185Z","id":"6b23b3d86f13ce5fb1003418"}],"page":1,"limit":10,"total":3}
```

**Pagination (`page=2&limit=2`):**
```text
$ curl -s "http://localhost:8080/api/tasks?page=2&limit=2"
{"items":[{"title":"Review MongoDB unique indexes and pagination","course":{"name":"Database Systems","code":"DB202","id":"6b23b3d86f13ce5fb1003412"},"status":"doing","dueDate":"2026-12-18T00:00:00.000Z","createdAt":"2026-12-17T10:05:12.202Z","updatedAt":"2026-12-17T10:05:12.202Z","id":"6b23b3d86f13ce5fb1003421"},{"title":"Write Docker Compose healthcheck notes","course":{"name":"Web Programming","code":"WEB101","id":"6b23b3d86f13ce5fb100340f"},"status":"todo","dueDate":"2026-12-20T00:00:00.000Z","createdAt":"2026-12-17T10:05:12.198Z","updatedAt":"2026-12-17T10:05:12.198Z","id":"6b23b3d86f13ce5fb100341e"}],"page":2,"limit":2,"total":6}
```

### 4.4 Persistence Across `docker compose down` / `up -d`

```text
$ curl -s -X POST http://localhost:8080/api/tasks -H "Content-Type: application/json" \
  -d '{"title":"Verify Mongo persistence","course":"6b23b3d86f13ce5fb100340f","status":"todo"}'
# Created task id: 6b24171f3f1f9e3500044b28

$ docker compose down
$ docker compose up -d

$ curl -i http://localhost:8080/api/tasks/6b24171f3f1f9e3500044b28
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"title":"Verify Mongo persistence","course":{"name":"Web Programming","code":"WEB101","id":"6b23b3d86f13ce5fb100340f"},"status":"todo","createdAt":"2026-12-17T17:08:47.702Z","updatedAt":"2026-12-17T17:08:47.702Z","id":"6b24171f3f1f9e3500044b28"}
```

Running `docker compose down -v` instead of `docker compose down` would also remove the named `mongo_data` volume, permanently wiping all stored MongoDB collections and documents.

### 4.5 Client Refresh on `/courses/:id`

Requesting `/courses/6b23b3d86f13ce5fb100340f` directly from nginx (as happens on a hard browser refresh or bookmark visit) returns `200 OK` with `index.html`, allowing React Router to mount `CoursePage` and fetch `/api/courses/:id` and its tasks cleanly:

```text
$ curl -i http://localhost:8080/courses/6b23b3d86f13ce5fb100340f
HTTP/1.1 200 OK
Server: nginx/1.27.5
Content-Type: text/html

<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Study Tracker</title>
    <script type="module" crossorigin src="/assets/index-BwARt1S-.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-DHtMj_YB.css">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
```

### 4.6 Deliberate Failure (`docker compose stop api`)

```text
$ docker compose stop api
Container study-tracker-api-1 Stopped

$ curl -i http://localhost:8080/api/tasks
HTTP/1.1 504 Gateway Time-out
Server: nginx/1.27.5
Content-Type: text/html

<html>
<head><title>504 Gateway Time-out</title></head>
<body>
<center><h1>504 Gateway Time-out</h1></center>
<hr><center>nginx/1.27.5</center>
</body>
</html>

$ docker compose start api
Container study-tracker-api-1 Started

$ curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/courses
200
```

**Explanation:** Because nginx resolved `api` to its internal Docker IP at startup, stopping the `api` container left that IP unreachable and nginx's upstream connection attempt timed out, returning `504 Gateway Time-out` (a `502 Bad Gateway` can also occur if the connection is immediately refused). After `docker compose start api`, the upstream became reachable again and `/api/courses` immediately returned `200`.

### 4.7 MongoDB Authentication

```text
$ docker compose exec mongo mongosh --quiet --eval "db.getSiblingDB('study_tracker').courses.countDocuments()"
MongoServerError: Command aggregate requires authentication

$ docker compose exec mongo mongosh --quiet -u studyadmin -p "<MONGO_ROOT_PASSWORD>" --authenticationDatabase admin --eval "db.getSiblingDB('study_tracker').courses.countDocuments()"
3
```

---

## 5. Reasoning Questions (Section 8)

1. **Why are `app.js` and `server.js` separate files?**  
   `app.js` is responsible only for configuring the Express application (middleware, routers, and error handlers), while `server.js` handles runtime concerns like connecting to MongoDB, binding to a network port, and graceful shutdown. Keeping them separate makes the Express app easy to import and test without starting a real TCP listener or mixing startup side effects with routing logic.

2. **Why must the error-handling middleware be registered last? What would happen if it were registered before the routers?**  
   Express processes middleware and routes in the exact order they are registered and forwards errors downward through the middleware stack. If the error handler were placed before the routers, any error thrown or passed to `next(err)` inside a router would never flow backward to it, so Express would fall back to its built-in default error handler (which returns HTML instead of our consistent JSON error format).

3. **Why does refreshing the browser on `/courses/:id` return `404` when the server only serves files, and how does `try_files` fix it?**  
   React Router routes exist only in client-side JavaScript; there is no physical file or directory named `/courses/6b23...` inside `/usr/share/nginx/html`. A plain static file server checks the disk, finds nothing, and replies with `404 Not Found`. Adding `try_files $uri $uri/ /index.html;` tells nginx to serve real static assets when they exist and otherwise return `index.html`, letting React Router inspect the browser URL and render `CoursePage`.

4. **Why does the API connect to `mongo:27017` inside Compose, and why would `localhost:27017` fail?**  
   Every container in Docker Compose has its own isolated network namespace, so `localhost` inside the `api` container refers only to the `api` container itself, where no MongoDB server is running. Compose attaches all services in the stack to a shared bridge network with built-in DNS, so the service name `mongo` resolves directly to the MongoDB container's internal IP address.

5. **Why must the database have no published port? Why is a firewall rule on the host not a reliable protection for a port that a container publishes?**  
   The database only needs to be reachable by the `api` container over the private Compose network; publishing `27017` exposes MongoDB to the host network and potentially the public internet, enlarging the attack surface. On Linux hosts, Docker inserts its own `iptables` NAT/FORWARD rules (`DOCKER` / `DOCKER-USER` chains) that route published container ports before standard host `INPUT` firewall rules (such as UFW), meaning a port published with `ports:` can bypass normal host firewall rules.

6. **Compare serving the React build from Express with serving it from nginx. For which kind of project would you choose each?**  
   Serving the React build from Express is simpler to deploy as a single Node process, which works well for small local tools, prototypes, or single-container student apps with light traffic. Serving static files from nginx while reverse-proxying `/api/` to Express separates static delivery from application logic—nginx handles static caching, compression, TLS termination, and high concurrency much more efficiently, making it the better choice for production or multi-service containerized applications.

7. **What is the difference between `docker compose down` and `docker compose down -v`?**  
   `docker compose down` stops and removes the stack's containers and default network, but preserves named volumes such as `mongo_data` so database records survive restarts. `docker compose down -v` removes the named volumes declared in `compose.yaml` as well, permanently deleting all stored database data.

---

## 6. Self-Study Notes

- **Waiting for MongoDB in Compose:**  
  `depends_on` alone only waits for the `mongo` container process to start, not for MongoDB to finish booting and accepting connections. Adding a `healthcheck` (`mongosh --quiet --eval "db.adminCommand('ping').ok"`) on `mongo` together with `depends_on: { mongo: { condition: service_healthy } }` on `api` ensures Compose starts the API only once MongoDB actually answers ping commands. Combined with `restart: unless-stopped`, this guarantees reliable cold starts without manual ordering.

- **Pagination with Mongoose:**  
  Pagination combines `.sort({ createdAt: -1 })`, `.skip((page - 1) * limit)`, and `.limit(limit)` to fetch a deterministic slice of documents, paired with `Task.countDocuments(filter)` (using the exact same filter object) to return the `total` matching records. Enforcing a hard upper bound on `limit` (maximum `50`) prevents clients from requesting thousands of documents in one query and exhausting API memory or database I/O.

- **Compose Environment Handling:**  
  `${VARIABLE}` interpolation inside `compose.yaml` reads values from the root `.env` file (or host shell) before Compose parses the file, letting us assemble values like `MONGODB_URI` or `${NGINX_PORT:-8080}:80`. The `environment:` block passes explicit key-value pairs into a specific container, whereas `env_file:` loads an entire file of variables into a container at runtime. Using root `.env` interpolation with explicit `environment:` blocks gives each service only the variables it needs without leaking credentials to unrelated containers.

---

## 7. Challenges Faced

- **Ensuring unique index errors return `409` cleanly:** Mongoose creates unique indexes asynchronously unless `Course.syncIndexes()` is awaited at startup. Calling `await Course.syncIndexes()` in `server.js` and `seed.js` ensured duplicate course codes reliably trigger MongoDB error code `11000` and map to `409 Conflict` in the central error handler.
- **Preserving `/api` prefix in nginx `proxy_pass`:** Including a trailing slash (`proxy_pass http://api:3000/;`) causes nginx to strip `/api/` from the forwarded path, which breaks Express routes mounted under `/api/courses` and `/api/tasks`. Using `proxy_pass http://api:3000;` without a trailing slash preserved the full path cleanly.
- **Windows shell quoting when testing JSON with `curl`:** PowerShell parses quotes differently from bash, so piping JSON via `--data-binary "@-"` ensured exact JSON payloads were tested accurately against the running nginx proxy.
