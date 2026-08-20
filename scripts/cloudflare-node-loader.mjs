// The production Worker resolves cloudflare:workers natively. Node does not, so
// artifact validation supplies only the binding shape needed to import the bundle.
export async function resolve(specifier, context, nextResolve) {
  if (specifier === "cloudflare:workers") {
    return {
      url: "data:text/javascript,export const env = {};",
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}
