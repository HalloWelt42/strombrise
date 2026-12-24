import { mount } from "svelte";
import App from "./App.svelte";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-500-italic.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-700.css";
import "./stil/marken.css";
import "./stil/bausteine.css";
import "./stil/ansicht.css";
import "./stil/wissen.css";
import "./stil/schnitte.css";
import "./stil/handy.css";

export default mount(App, { target: document.getElementById("app")! });
