import { Routes, Route } from "react-router";
import ThemeProvider from "./context/ThemeProvider";
import HomePage from "./pages/HomePage";

function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
