import "@radix-ui/themes/styles.css";
import "leaflet/dist/leaflet.css";
import { AuthGate } from "./auth";
import { App } from "./App";

export default function DashboardEntry() {
  return <AuthGate><App /></AuthGate>;
}
