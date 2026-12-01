
import { useNavigate } from "react-router-dom";
import "./Home.css";

export default function Home() {
  const navigate = useNavigate();

  return (
    <main className="container home">
      <div className="eyebrow">
        INTERACTIVE CRYPTOGRAPHY PLATFORM
      </div>

      <h1>
        Explore the world of
        <span className="gradient-text">
          Cryptography.
        </span>
      </h1>

      <p className="subtitle">
        Understand encryption algorithms through interactive
        visualizations. Explore how data is transformed,
        protected and decrypted, one step at a time.
      </p>

      <div className="algorithm-cards">
        <div className="algorithm-card">

          <h2>AES-128</h2>

          <p>
            Explore Advanced Encryption Standard and its
            transformations: SubBytes, ShiftRows,
            MixColumns and AddRoundKey.
          </p>

          <button
            className="primary"
            onClick={() => navigate("/aes")}
          >
            Explore AES →
          </button>
        </div>

        <div className="algorithm-card">

          <h2>Elliptic Curve</h2>

          <p>
            Discover elliptic curve cryptography,
            point addition, scalar multiplication
            and public key generation.
          </p>

          <button
            className="primary"
            onClick={() => navigate("/elliptic-curve")}
          >
            Explore ECC →
          </button>
        </div>
         <div className="algorithm-card">

          <h2>Diffie Hellman</h2>

          <p>
           Explore the Diffie-Hellman key exchange protocol and its core operations: Key Generation, Modular Exponentiation, Public Key Exchange, and Shared Secret Generation.
          </p>

          <button
            className="primary"
            onClick={() => navigate("/diffie-hellman")}
          >
            Explore DIFFIE HELLMAN →
          </button>
        </div>
         <div className="algorithm-card">

          <h2>CHACHA-20</h2>

          <p>
           

Explore ChaCha20 and its core transformations: Quarter Round, Addition, XOR, and Bitwise Rotation. 
</p>
          <button
            className="primary"
            onClick={() => navigate("/chacha-20")}
          >
            Explore CHACHA →
          </button>
        </div>
      </div>

      <section className="info-section">
        <h2>Learn cryptography visually</h2>
        <p>
          Select an algorithm and explore its mathematical
          foundations through interactive demonstrations.
        </p>
      </section>
      
      
    </main>
  );
}
