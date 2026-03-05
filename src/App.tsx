import { Routes, Route } from "react-router";
import ThemeProvider from "./context/ThemeProvider";
import { GameLobby } from "./pages/GameLobby";
import { GamePage } from "./pages/GamePage";

function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/" element={<GameLobby />} />
        <Route path="/game/:token/:gameType" element={<GamePage />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
