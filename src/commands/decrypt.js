import { createReadStream, createWriteStream } from "fs";
import { open, access, constants } from "fs/promises";
import crypto from "crypto";
import { pipeline } from "stream/promises";
import { promisify } from "util";

import { parseArgs } from "../utils/argParser.js";
import { resolvePath } from "../utils/pathResolver.js";

const pbkdf2 = promisify(crypto.pbkdf2);

export async function decrypt(currentDir, args) {
  const { input, output, password } = parseArgs(args);

  if (!input || !output || !password) {
    console.log("Operation failed");
    return currentDir;
  }

  const resolvedInput = resolvePath(input, currentDir);
  const resolvedOutput = resolvePath(output, currentDir);

  await access(resolvedInput, constants.R_OK);

  let fileHandle;
  fileHandle = await open(resolvedInput, "r");
  const stats = await fileHandle.stat();
  const fileSize = stats.size;

  if (fileSize < 44) {
    console.log("Operation failed");
    return currentDir;
  }

  const saltBuffer = Buffer.alloc(16);
  await fileHandle.read(saltBuffer, 0, 16, 0);

  const ivBuffer = Buffer.alloc(12);
  await fileHandle.read(ivBuffer, 0, 12, 16);

  const tagBuffer = Buffer.alloc(16);
  await fileHandle.read(tagBuffer, 0, 16, fileSize - 16);

  const key = await pbkdf2(password, saltBuffer, 100000, 32, "sha256");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, ivBuffer);
  decipher.setAuthTag(tagBuffer);

  const rs = createReadStream(resolvedInput, {
    start: 28,
    end: fileSize - 17,
  });

  const ws = createWriteStream(resolvedOutput);

  await pipeline(rs, decipher, ws);

  if (fileHandle) {
    await fileHandle.close();
  }

  console.log(`Successfully decrypted ${resolvedInput} to ${resolvedOutput}`);
  return currentDir;
}
