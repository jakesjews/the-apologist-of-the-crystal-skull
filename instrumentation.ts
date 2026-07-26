export async function register() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.NEXT_RUNTIME !== "nodejs"
  ) {
    return;
  }

  const [{ registerTelemetry }, { DevToolsTelemetry }] = await Promise.all([
    import("ai"),
    import("@ai-sdk/devtools"),
  ]);

  registerTelemetry(DevToolsTelemetry());
}
