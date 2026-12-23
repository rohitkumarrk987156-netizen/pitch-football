# PITCH
Football training and performance tracking for players and coaches. This distribution starts with an empty SQLite database.

## Run on a laptop

Install Python 3.10+ with SQLite support. Extract all files and run Start.bat on Windows, or run `python server.py` in the project directory. Open the printed local address and keep the terminal running. No pip or npm setup is required.

Create a player account. To link a coach, register a second account with Coach as the position. Copy the code from Squad into My coach on the player account. Use separate browser profiles or sign out between roles. To populate the trend chart, record sprint, shooting and running distance for two different dates.

## Hosting

Serve the Python app and frontend from the same HTTPS origin. GitHub Pages cannot run this API. The Dockerfile is for a single server behind a managed HTTPS proxy. Set PUBLIC_ORIGIN to the exact external origin without a path. Set PORT to the container port. Mount persistent writable storage at /data for UID 10001. Keep one instance and back up the database. Without PUBLIC_ORIGIN the app binds to loopback only.

This is a college project. Before accepting personal data on a public service, implement abuse protection, account recovery, consent and deletion workflows, and test backup restoration. Never commit .env files or database contents.

## Design
The browser handles timers, charts, coaching interfaces and reports. Python validates results and checks team membership. PPR scores are custom training estimates. The IFAB summaries are study material. See https://www.theifab.com/laws/latest/ for the rules. jsPDF is bundled with its license. The banner is AI-generated.
Phase 2 - Advanced Football Training and Email OTP Update
