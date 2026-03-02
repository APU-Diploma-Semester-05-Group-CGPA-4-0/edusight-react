// Inject reusable layout components into the main application

import { setupTheme } from "./theme.js"; // ./ means current directory, ../ means parent directory

window.addEventListener('DOMContentLoaded', async () => {
    setupTheme(); // Initialize theme setup
})