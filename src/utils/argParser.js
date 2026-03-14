export function parseArgs(args) {
  const options = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const key = arg.substring(2);

      if (key === "save") {
        options[key] = true;
      } else {
        const value = args[i + 1];
        options[key] = value;
      }

      i++;
    } else {
      continue;
    }
  }

  return options;
}
