# 🐳 Docker Commands — Invoice Generator

Commands to run in **PowerShell** whenever the code changes.
App URL: **http://localhost:8080**

---

## Step 0 — Before anything (every time)

1. **Start Docker Desktop** (from the Start menu) and wait until it shows *Engine running*.
2. Open PowerShell in the project folder:

```powershell
cd D:\Vidhi_Futentia\invoice\invoice_generator
```

> All commands below must be run from this folder (it contains `docker-compose.yml`).

---

## Step 1 — Rebuild after code changes

Pick the case that matches what you changed.

### A. Changed frontend code (`client/` — React, CSS, components)
```powershell
docker compose up -d --build client
```

### B. Changed backend code (`server/` — controllers, routes, services, PDF, email)
```powershell
docker compose up -d --build server
```

### C. Changed both, or not sure
```powershell
docker compose up -d --build
```

### D. Changed `server/.env` (SMTP, JWT secret, company/bank details)
No rebuild needed, only restart the server with the new values:
```powershell
docker compose up -d --force-recreate server
```

### E. Added or removed an npm package (`package.json` changed)
Same as A or B — the build reinstalls packages:
```powershell
docker compose up -d --build client    # frontend package
docker compose up -d --build server    # backend package
```

### F. Changed `docker-compose.yml`, a `Dockerfile`, or `client/docker/nginx.conf`
```powershell
docker compose up -d --build
```

> Your data in MongoDB is **kept** in all of the cases above.

---

## Step 2 — Check it is running

```powershell
docker compose ps
```
All three should show **Up**: `invoice-mongo` (healthy), `invoice-server`, `invoice-client`.

Check the API and database:
```powershell
curl.exe http://localhost:8080/api/health
```
Expected: `{"status":"Server is running","mongodb":"connected"}`

Then open **http://localhost:8080** and press **Ctrl + Shift + R** (hard refresh) to load the new frontend.

---

## Step 3 — If something is wrong, read the logs

```powershell
docker compose logs -f server     # backend logs (Ctrl + C to stop watching)
docker compose logs -f client     # nginx logs
docker compose logs -f mongo      # database logs
docker compose logs --tail 50 server   # last 50 lines only
```

---

## Daily start / stop

| Task | Command |
|---|---|
| Start (no code changes) | `docker compose up -d` |
| Stop (data kept) | `docker compose down` |
| Restart one service | `docker compose restart server` |
| See running containers | `docker compose ps` |

---

## Clean rebuild (when a normal rebuild does not pick up changes)

```powershell
docker compose build --no-cache
docker compose up -d
```

Free disk space taken by old images (safe — does not touch your data volume):
```powershell
docker image prune -f
```

---

## Database (MongoDB in Docker)

### Back up the database
```powershell
docker compose exec mongo mongodump --db Invoice --archive=/tmp/invoice.archive
docker compose cp mongo:/tmp/invoice.archive .\invoice-backup.archive
```

### Restore a backup
```powershell
docker compose cp .\invoice-backup.archive mongo:/tmp/invoice.archive
docker compose exec mongo mongorestore --drop --archive=/tmp/invoice.archive
```
> `--drop` replaces the current data with the backup.

### Open a Mongo shell
```powershell
docker compose exec mongo mongosh Invoice
```

### ⚠️ Delete ALL data and start fresh
```powershell
docker compose down -v
docker compose up -d --build
```
> `-v` deletes the database volume permanently. Take a backup first.

---

## Common errors

| Error | Fix |
|---|---|
| `failed to connect to the docker API ... dockerDesktopLinuxEngine` | Docker Desktop is not running. Start it and wait for *Engine running*. |
| `no configuration file provided: not found` | You are in the wrong folder. Run `cd D:\Vidhi_Futentia\invoice\invoice_generator` first. |
| `port is already allocated` / `8080` in use | Another app uses 8080. Run with another port: `$env:APP_PORT=9000; $env:APP_URL="http://localhost:9000"; docker compose up -d` then open http://localhost:9000 |
| Page shows old version after rebuild | Hard refresh with **Ctrl + Shift + R**, or use the clean rebuild above. |
| `mongodb: "disconnected"` in health check | `docker compose restart mongo server`, then check `docker compose logs mongo`. |
