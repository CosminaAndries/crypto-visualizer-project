
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Dropdown() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const algorithms = [
    {
      name: "AES-128",
      description: "Symmetric encryption",
      path: "/aes",
    },
    {
      name: "DIFFIE-HELLMAN",
      description: "Key exchange algorithm",
      path: "/diffie-hellman",
    },
    {
      name: "CHACHA20",
      description: "Stream cipher",
      path: "/chacha-20",
    },
    {
      name: "Elliptic Curve",
      description: "Asymmetric cryptography",
      path: "/elliptic-curve",
    },
  ];

  return (
    <div className="dropdown">
      <button
        className="dropdown-button"
        onClick={() => setOpen(!open)}
      >
        Algorithms <span>{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="dropdown-menu">
          {algorithms.map((algorithm) => (
            <button
              key={algorithm.path}
              onClick={() => {
                navigate(algorithm.path);
                setOpen(false);
              }}
            >
              <strong>{algorithm.name}</strong>
              <small>{algorithm.description}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
