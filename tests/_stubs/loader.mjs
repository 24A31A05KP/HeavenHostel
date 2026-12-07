const here = new URL("./", import.meta.url);

export async function resolve(specifier, context, next) {

    if (specifier.startsWith("https://cdn.jsdelivr.net/npm/three")) {
        return { url: new URL("three_stub.mjs", here).href, shortCircuit: true };
    }

    if (specifier === "./haunted.js" && /\/(stairs|atrium)\.js$/.test(context.parentURL || "")) {
        return { url: new URL("haunted_stub.mjs", here).href, shortCircuit: true };
    }

    return next(specifier, context);
}
