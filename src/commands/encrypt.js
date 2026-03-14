import { createReadStream, createWriteStream } from "fs";
import { access, constants } from "fs/promises";
import crypto from "crypto";
import { pipeline } from "stream/promises";
import { promisify } from "util";

import { parseArgs } from "../utils/argParser.js";
import { resolvePath } from "../utils/pathResolver.js";

const pbkdf2 = promisify(crypto.pbkdf2);

export async function encrypt(currentDir, args) {
  const { input, output, password } = parseArgs(args);

  if (!input || !output || !password) {
    console.log("Operation failed");
    return currentDir;
  }

  const resolvedInput = resolvePath(input, currentDir);
  const resolvedOutput = resolvePath(output, currentDir);

  await access(resolvedInput, constants.R_OK);

  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = await pbkdf2(password, salt, 100000, 32, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const rs = createReadStream(resolvedInput);
  const ws = createWriteStream(resolvedOutput);

  ws.write(salt);
  ws.write(iv);

  await pipeline(rs, cipher, ws, { end: false });
  const authTag = cipher.getAuthTag();
  ws.write(authTag);
  ws.end();

  console.log(`Successfully encrypted ${resolvedInput} to ${resolvedOutput}`);
  return currentDir;
}
