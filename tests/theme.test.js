const assert = require("node:assert/strict")
const { readFileSync } = require("node:fs")
const { test } = require("node:test")
const { runInNewContext } = require("node:vm")

const source = readFileSync(require.resolve("../war/theme.js"), "utf8")

function setup(savedTheme, systemDark = false, blockedStorage = false)
{
    const storage = { theme: savedTheme }
    const context = {
        document: {
            documentElement: { dataset: {} }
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
    return { context, storage }
}

test("defaults to the system preference without a saved choice", () => {
    for (const dark of [false, true]) {
        const { context } = setup(null, dark)
        assert.equal(context.document.documentElement.dataset.theme, dark ? "dark" : "light")
        assert.equal(context.isDarkMode(), dark)
    }
})

test("saved light and dark choices override the system preference", () => {
    for (const theme of ["light", "dark"]) {
        const { context } = setup(theme, theme === "light")
        assert.equal(context.document.documentElement.dataset.theme, theme)
    }
})

test("changing the setting updates the theme and saved choice", () => {
    const { context, storage } = setup("light")
    for (const theme of ["dark", "light"]) {
        context.setDarkMode(theme === "dark")
        assert.equal(context.document.documentElement.dataset.theme, theme)
        assert.equal(context.isDarkMode(), theme === "dark")
        assert.equal(storage.theme, theme)
    }
})

test("works when storage is unavailable", () => {
    const { context } = setup(null, false, true)
    context.setDarkMode(true)
    assert.equal(context.document.documentElement.dataset.theme, "dark")
})

test("ignores invalid saved choices", () => {
    const { context } = setup("invalid", true)
    assert.equal(context.document.documentElement.dataset.theme, "dark")
})
