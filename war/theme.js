"use strict";

// Apply before the styles load to avoid flashing the wrong theme.
(function() {
    let theme = null
    try {
        theme = localStorage.getItem("theme")
    } catch (e) {
        // The switch still works when browser storage is unavailable.
    }
    if (theme !== "dark" && theme !== "light")
        theme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    document.documentElement.dataset.theme = theme
})();

function isDarkMode()
{
    return document.documentElement.dataset.theme === "dark"
}

function setDarkMode(dark)
{
    const theme = dark ? "dark" : "light"
    document.documentElement.dataset.theme = theme
    try {
        localStorage.setItem("theme", theme)
    } catch (e) {
        // Keep the selected theme for this page even if it cannot be saved.
    }
}
