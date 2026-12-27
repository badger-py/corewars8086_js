const assert = require("node:assert/strict")
const { readFileSync } = require("node:fs")
const { test } = require("node:test")
const { runInNewContext } = require("node:vm")

const source = readFileSync(require.resolve("../war/theme.js"), "utf8")

function setup(savedTheme, systemDark = false, blockedStorage = false)
{
    const attributes = {}
    const listeners = {}
    const storage = { theme: savedTheme }
    const context = {
        document: {
            documentElement: { dataset: {} },
            addEventListener: (event, callback) => { listeners[event] = callback },
            getElementById: () => ({
                setAttribute: (name, value) => { attributes[name] = value }
            })
        },
        window: { matchMedia: () => ({ matches: systemDark }) },
        localStorage: {
            getItem: key => {
                if (blockedStorage) throw new Error("Storage blocked")
                return storage[key]
            },
            setItem: (key, value) => {
                if (blockedStorage) throw new Error("Storage blocked")
                storage[key] = value
            }
        }
    }
    runInNewContext(source, context)
    listeners.DOMContentLoaded()
    return { context, attributes, storage }
}

test("defaults to the system preference without a saved choice", () => {
    for (const dark of [false, true]) {
        const { context, attributes } = setup(null, dark)
        assert.equal(context.document.documentElement.dataset.theme, dark ? "dark" : "light")
        assert.equal(attributes["aria-pressed"], String(dark))
    }
})

test("saved light and dark choices override the system preference", () => {
    for (const theme of ["light", "dark"]) {
        const { context } = setup(theme, theme === "light")
        assert.equal(context.document.documentElement.dataset.theme, theme)
    }
})

test("toggling updates the theme, accessible state, and saved choice", () => {
    const { context, attributes, storage } = setup("light")
    for (const theme of ["dark", "light"]) {
        context.toggleTheme()
        assert.equal(context.document.documentElement.dataset.theme, theme)
        assert.equal(attributes["aria-pressed"], String(theme === "dark"))
        assert.equal(storage.theme, theme)
    }
})

test("works when storage is unavailable", () => {
    const { context, attributes } = setup(null, false, true)
    context.toggleTheme()
    assert.equal(context.document.documentElement.dataset.theme, "dark")
    assert.equal(attributes["aria-pressed"], "true")
})

test("ignores invalid saved choices", () => {
    const { context } = setup("invalid", true)
    assert.equal(context.document.documentElement.dataset.theme, "dark")
})
