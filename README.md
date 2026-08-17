# CF-Lockout

**CF-Lockout** is a real-time, competitive 1v1 programming duel and solo practice platform built using the public **Codeforces API**. Duelists enter their handles, choose rating brackets, and battle against each other or the clock.

---

## 🚀 Key Features

*   **1v1 Lockout Duels**: Players race to solve problems on the official Codeforces platform. The first player to solve a problem locks it and secures the points, disabling it for their opponent.
*   **Solo Practice Mode**: Run a private training session against the clock to sharpen your speed and skills.
*   **In-Memory Problem Cache**: Fetches Codeforces' catalog (over 11,000 problems) on startup, filters by rating bounds, and distributes difficulty levels evenly.
*   **Deep White Aesthetics**:
    *   **Minimalist Preloader**: A circular/percentage progress loader counting from 0% to 100% on match entry.
    *   **Cursor spotlights**: Card borders and text glow dynamically as your cursor traverses them.
    *   **Ambient Glow Layers**: Smooth colors floating in the background for dark-theme depth.
    *   **Premium Easing**: Custom spring-like transitions on page mounts and solve updates.
*   **Auto & Manual Polling**: Manual **Sync Submissions** button combined with automated 15-second backend polling checks.

---

## 🛠 Tech Stack

*   **Frontend**: React (Vite), Tailwind CSS v3, Lucide-react
*   **Backend**: Node.js, Express, Socket.io, Axios
*   **Data Source**: Official Codeforces REST API

---

## 📁 Project Structure

```
excited-meitner/
├── client/                     # Vite React Frontend
│   ├── src/
│   │   ├── hooks/
│   │   │   └── useSocket.js    # Client websocket controller
│   │   ├── components/
│   │   │   ├── Lobby.jsx       # Forms & match lobbies
│   │   │   ├── DuelArena.jsx   # Grid arena & preloader
│   │   │   ├── ProblemCard.jsx # Spotlights & locks
│   │   │   └── Scoreboard.jsx  # Personal & vs stats
│   │   ├── App.jsx             # View navigator
│   │   └── index.css           # Custom styles & animations
│   ├── tailwind.config.js
│   └── package.json
├── server/                     # Node/Express Backend
│   ├── services/
│   │   └── codeforces.js       # Cache builder & submission checker
│   ├── rooms.js                # State managers
│   ├── server.js               # Entrypoint & tickers
│   └── package.json
└── README.md
```

---

## ⚡ Quick Start

Follow these steps to run the application locally:

### 1. Set Up the Backend Server
1. Navigate to the `server/` directory:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm run start
   ```
4. Look for the logs in the console:
   ```
   Fetching problems from Codeforces API to build cache...
   CF-Lockout server listening on port 5000
   Successfully cached 11080 rated problems.
   ```

### 2. Set Up the Frontend Client
1. Open a new terminal and navigate to the `client/` directory:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the displayed URL in your browser (typically `http://localhost:5173`).

---

## 🎮 How to Play

### 1v1 Mode
1. **Window 1 (Host)**: Open `http://localhost:5173`. Select **Create Match**, enter your Codeforces handle, choose your difficulty, copy the generated Room ID (or invite link), and click **Create Match Room**.
2. **Window 2 (Challenger)**: Open the invite link or go to **Join Match**, enter your handle and the Room ID, and click **Join Arena**.
3. Once both players are connected to the lobby, click **Set Ready**.
4. A synchronized **10-second countdown** begins, followed by a **minimalist preloader**, after which the arena reveals the problem cards.
5. Solve problems on Codeforces. Click **Sync Submissions** (or wait for the auto-poll ticker) to sync your solves, earn points, and lock problems.

### Solo Practice Mode
1. Open `http://localhost:5173`.
2. Under **Create Match**, select **Solo Practice Mode**.
3. Enter your handle, select options, and click **Start Solo Practice**.
4. Click **Set Ready** in the lobby to start the countdown and begin practicing.
