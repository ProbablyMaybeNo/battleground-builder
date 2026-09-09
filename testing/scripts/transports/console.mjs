export async function consoleTransport(event) {
  const head = `[${event.type}] ${event.runId ?? ''}`.trim();
  process.stdout.write(`\n${head}\n`);
  if (event.summary) process.stdout.write(`${event.summary}\n`);
}
