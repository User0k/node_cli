import { createInterface as readline } from "readline/promises";
import { homedir } from "os";

const currentDir = homedir();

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

    if (trimmedInput === ".exit") {
      rl.close();
      process.exit(0);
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
