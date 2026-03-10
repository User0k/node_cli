import { createReadStream } from "fs";
import { Transform } from "stream";
import { pipeline } from "stream/promises";
import * as fs from "fs/promises";

import { parseArgs } from "../utils/argParser.js";
import { resolvePath } from "../utils/pathResolver.js";

export async function count(currentDir, args) {
  const { input } = parseArgs(args);
  if (!input) {
    console.log("Operation failed");
    return currentDir;
  }

  const inputPath = resolvePath(input, currentDir);
  await fs.access(inputPath);

  let lines = 0;
  let words = 0;
  let chars = 0;
  let inWord = false;

  const countTransform = new Transform({
    transform(chunk, _, callback) {
      const text = chunk.toString();

      for (const char of text) {
        chars++;
        if (char === "\n") lines++;

        const isWhitespace = /\s/.test(char);
        if (!isWhitespace && !inWord) {
          words++;
        }
        inWord = !isWhitespace;
      }

      callback();
    },
  });

  const readStream = createReadStream(inputPath);
  await pipeline(readStream, countTransform);

  console.log(`Lines: ${lines}`);
  console.log(`Words: ${words}`);
  console.log(`Characters: ${chars}`);
  return currentDir;
}
