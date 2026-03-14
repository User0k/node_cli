import { createReadStream } from "fs";
import { createHash } from "crypto";
import { pipeline } from "stream/promises";
import * as fs from "fs/promises";

import { parseArgs } from "../utils/argParser.js";
import { resolvePath } from "../utils/pathResolver.js";

const SUPPORTED_ALGOS = ["sha256", "md5", "sha512"];

export async function hash(currentDir, args) {
  const options = parseArgs(args);
  const inputRel = options.input;
  if (!inputRel) {
    console.log("Operation failed");
    return currentDir;
  }

  const algorithm = options.algorithm || "sha256";
  if (!SUPPORTED_ALGOS.includes(algorithm)) {
    console.log("Operation failed");
    return currentDir;
  }

  const isSaveOption = options.save === true;

  const inputPath = resolvePath(inputRel, currentDir);
  await fs.access(inputPath);

  const hash = createHash(algorithm);
  const readStream = createReadStream(inputPath);
  await pipeline(readStream, hash);

  const digest = hash.digest("hex");
  console.log(`${algorithm}: ${digest}`);

  if (isSaveOption) {
    const outputPath = inputPath + "." + algorithm;
    await fs.writeFile(outputPath, digest);
  }

  return currentDir;
}
