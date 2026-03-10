import { createReadStream } from "fs";
import { createHash } from "crypto";
import { pipeline } from "stream/promises";
import * as fs from "fs/promises";

import { parseArgs } from "../utils/argParser.js";
import { resolvePath } from "../utils/pathResolver.js";

const SUPPORTED_ALGOS = ["sha256", "md5", "sha512"];

export async function hashCompare(currentDir, args) {
  const options = parseArgs(args);
  const inputRel = options.input;
  const hashFileRel = options.hash;
  if (!inputRel || !hashFileRel) {
    console.log("Operation failed");
    return currentDir;
  }

  const algorithm = options.algorithm || "sha256";
  if (!SUPPORTED_ALGOS.includes(algorithm)) {
    console.log("Operation failed");
    return currentDir;
  }

  const inputPath = resolvePath(inputRel, currentDir);
  const hashFilePath = resolvePath(hashFileRel, currentDir);

  await fs.access(inputPath);
  await fs.access(hashFilePath);

  const hash = createHash(algorithm);
  const readStream = createReadStream(inputPath);
  await pipeline(readStream, hash);
  const computedDigest = hash.digest("hex");

  const expectedDigest = (await fs.readFile(hashFilePath, "utf8")).trim();

  if (computedDigest.toLowerCase() === expectedDigest.toLowerCase()) {
    console.log("OK");
  } else {
    console.log("MISMATCH");
  }

  return currentDir;
}
