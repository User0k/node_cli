import { createReadStream, createWriteStream } from "fs";
import { access, constants } from "fs/promises";
import { Transform } from "stream";
import { pipeline } from "stream/promises";

import { parseArgs } from "../utils/argParser.js";
import { resolvePath } from "../utils/pathResolver.js";

class JsonToCsvTransform extends Transform {
  constructor() {
    super({ objectMode: false });
    this.chunks = [];
  }

  _transform(chunk, encoding, callback) {
    this.chunks.push(chunk);
    callback();
  }

  _flush(callback) {
    try {
      const data = Buffer.concat(this.chunks).toString();
      let jsonArray;
      try {
        jsonArray = JSON.parse(data);
      } catch {
        return callback(new Error("Invalid JSON"));
      }

      if (!Array.isArray(jsonArray)) {
        return callback(new Error("JSON must be an array"));
      }

      if (jsonArray.length === 0) {
        return callback();
      }

      const headers = Object.keys(jsonArray[0]);
      this.push(headers.join(",") + "\n");

      for (const obj of jsonArray) {
        const row = headers
          .map((h) => (obj[h] !== undefined ? obj[h] : ""))
          .join(",");
        this.push(row + "\n");
      }
      callback();
    } catch (err) {
      callback(err);
    }
  }
}

export async function jsonToCsv(currentDir, args) {
  const options = parseArgs(args);
  const { input, output } = options;

  if (!input || !output) {
    console.log("Operation failed");
    return currentDir;
  }

  const resolvedInput = resolvePath(input, currentDir);
  const resolvedOutput = resolvePath(output, currentDir);

  await access(resolvedInput, constants.R_OK);

  const readStream = createReadStream(resolvedInput);
  const writeStream = createWriteStream(resolvedOutput);
  const transform = new JsonToCsvTransform();

  await pipeline(readStream, transform, writeStream);

  console.log(`Successfully converted ${resolvedInput} to ${resolvedOutput}`);
  return currentDir;
}
