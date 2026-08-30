import "@/styles/globals.css";

export function BuildProbe() {
  return <main><h1>Inner Lens web build</h1></main>;
}

const mount = document.getElementById("root");
if (mount) {
  const { createRoot } = await import("react-dom/client");
  createRoot(mount).render(<BuildProbe />);
}
