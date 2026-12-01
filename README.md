# Crypto Visualizer 

Proiect educațional cu **Spring Boot (Java)** pe backend și **React (Vite)** pe frontend, conceput într-un stil editorial/caiet de notițe pentru vizualizarea pas cu pas a algoritmului AES-128, CHACHA-20, Diffie-Hellman,etc.

## Structura proiectului

- `backend/` — aplicație Spring Boot (`POST /api/aes/steps`) care calculează fiecare pas (`Initial State`, `AddRoundKey`, `SubBytes`, `ShiftRows`, `MixColumns`), matricea 4×4, celulele modificate (`changed`) și formula fiecărei celule (`formulas`).
- `frontend/` — aplicație React + Vite cu player de pași (`«`, `‹ Back`, `▶ Play / ⏸ Pause`, `Next ›`, `»`, slider, viteză `0.5x / 1x / 2x`), animații CSS și inspecție la click pe celulă.

## Cum rulezi proiectul

### 1. Backend (Spring Boot)
Din folderul `backend/`:
```bash
mvn spring-boot:run
```
(Serverul pornește pe `http://localhost:8080`.)

### 2. Frontend (React)
Din folderul `frontend/`:
```bash
npm install
npm run dev
```
(Aplicația se deschide de regulă pe `http://localhost:5173`.)
