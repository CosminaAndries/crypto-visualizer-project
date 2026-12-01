
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./pages/Home/Home";
import AESPage from "./pages/AES/AESPage";
import ECCPage from "./pages/ECC/ECCPage";
import CHACHAPage from "./pages/CHACHA/CHACHAPage";
import DiffieHellmanPage from   "./pages/DIFFIE_HELLMAN/DHPage";

import "./App.css";

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/aes" element={<AESPage />} />
        <Route path="/elliptic-curve" element={<ECCPage />} />
         <Route path="/diffie-hellman" element={<DiffieHellmanPage />} />
        <Route path="/chacha-20" element={<CHACHAPage />} />
        
      </Routes>

   
<footer className="footer">
        Cryptography Visualizer
      </footer>
    </BrowserRouter>
  );
}
