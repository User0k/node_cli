import { up, cd, ls } from "./navigation.js";
import { count } from "./commands/count.js";
import { hash } from "./commands/hash.js";
import { hashCompare } from "./commands/hashCompare.js";

export async function handleCommand(currentDir, input) {
  const trimmedInput = input.trim();

  if (!trimmedInput) {
    return currentDir;
  }

  const parts = trimmedInput.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const args = parts.slice(1);

  if (cmd === ".exit") {
    console.log("Thank you for using Data Processing CLI!");
    process.exit(0);
  }

  try {
    switch (cmd) {
      case "up":
        return await up(currentDir);

      case "cd":
        return await cd(currentDir, args[0]);

      case "ls":
        await ls(currentDir);
        return currentDir;

      case "count":
        return await count(currentDir, args);

      case "hash":
        return await hash(currentDir, args);

      case "hash-compare":
        return await hashCompare(currentDir, args);

      default:
        console.log("Invalid input");
        return currentDir;
    }
  } catch (error) {
    console.log("Operation failed");
    return currentDir;
  }
}
