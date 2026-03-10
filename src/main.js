import { createInterface as readline } from "readline/promises";
import { homedir } from "os";
import { up, cd, ls } from "./navigation.js";

let currentDir = homedir();

function init() {
  console.log("Welcome to Data Processing CLI!");
  console.log(`You are currently in ${currentDir}`);

  const rl = readline({
    input: process.stdin,
    output: process.stdout,
    prompt: ">",
  });

  rl.on("line", async (input) => {
    const trimmedInput = input.trim();

    if (!trimmedInput) {
      rl.prompt();
      return;
    }

    const parts = trimmedInput.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    if (cmd === ".exit") {
      rl.close();
      process.exit(0);
    }

    try {
      switch (cmd) {
        case "up":
          currentDir = await up(currentDir);
          break;

        case "cd":
          currentDir = await cd(currentDir, args[0]);
          break;

        case "ls":
          await ls(currentDir);
          break;

        default:
          console.log("Unknown command");
      }
    } catch (error) {
      console.log("Operation failed");
    }

    rl.prompt();
  });

  rl.on("close", () => {
    console.log("Thank you for using Data Processing CLI!");
    process.exit(0);
  });

  rl.prompt();
}

init();
