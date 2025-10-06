# Bomberman-DOM

## Authors

- Erlend Nukke
- Keiti Leppik
- Sandra Kannik
- Elin Katriin Luik

## Project Description

**Bomberman-DOM** is a multiplayer game inspired by the classic Bomberman, built using a custom framework. The game supports up to 4 players, with each player starting with 3 health points. Players can collect power-ups such as increased flame range, additional bombs, and speed boosts to gain an advantage.

Real-time communication is handled using websockets, ensuring smooth gameplay for all players.

### Game Controls

- **Movement**: WASD or Arrow Keys
- **Place Bomb**: Space Bar

## Getting Started

To run the game locally, follow these steps:

### 1. Clone the Repository

Clone the project repository to your local machine:

```bash
git clone https://01.kood.tech/git/enukke/bomberman-dom
cd bomberman-dom/
```
### 2. Run the Frontend

To run the frontend, you need a live server extension. Follow these steps:
1. Install a live server extension for your code editor or browser.
2. Navigate to the index.html file located in the src/frontend folder.
3. Right-click on index.html and select Open with Live Server, or click Go Live (if using VSCode or a similar editor) and navigate to index.html when the browser opens.

### 3. Run the Backend

To start the backend server, open a terminal and run the following commands:

```bash
cd src/backend/server
go run .
```

## Technical Details
- Frontend: Custom DOM manipulation framework.
- Backend: Go server managing real-time communication with websockets.
- Multiplayer: Supports up to 4 players.
- Power-Ups: Flame range, extra bombs, and speed boosts.

### Enjoy playing!
