import { createInterface as readline } from "readline/promises";
import { homedir } from "os";
import { handleCommand } from "./repl.js";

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
    try {
      const newDir = await handleCommand(currentDir, input);
      currentDir = newDir;
      console.log(`You are currently in ${currentDir}`);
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
