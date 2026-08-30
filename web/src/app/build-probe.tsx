import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import "@/styles/globals.css";

export function BuildProbe() {
  return <main className="p-8"><Card><CardHeader><CardTitle>Inner Lens web build</CardTitle></CardHeader><CardContent><Button>Verified</Button></CardContent></Card></main>;
}

const mount = document.getElementById("root");
if (mount) {
  const { createRoot } = await import("react-dom/client");
  createRoot(mount).render(<BuildProbe />);
}
