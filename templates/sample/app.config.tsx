// Sample app used by the kit gallery and as a reference for generated apps.
import { defineApp } from "@maya/app";
import Khata from "./pages/Khata";
import Shop from "./pages/Shop";

export default defineApp({
  name: "Sharma Kirana",
  theme: "saffron",
  routes: [
    { path: "/", label: "Shop", element: <Shop /> },
    { path: "/khata", label: "Khata", element: <Khata /> },
  ],
});
